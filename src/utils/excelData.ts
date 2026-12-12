import * as XLSX from 'xlsx';
import {
  COMPANIES,
  CompanyCode,
  DEGREE_LEVELS,
  DegreeLevel,
  ELITE_CATEGORIES,
  EliteCategory,
  ELITE_TRACK_STATUSES,
  EliteTrackStatus,
  EMPLOYMENT_TYPES,
  EmploymentType,
  GenderRequirement,
  JobGroupingStatus,
  MISSING_DATA_LABEL,
  OIL_JOB_FAMILIES,
  OccupancyStatus,
  Position,
  RECRUITMENT_PLANS,
  RecruitmentPlan,
  REQUEST_STATUSES,
  RequestPriority,
  RequestStatus,
  VETERAN_CONVERSION_LICENSES,
  VeteranConversionLicense,
  hasPersonalGrade
} from '../types';
import { PastRetirementRecord } from '../data/mockData';
import { FacilityWorkforceStats } from '../data/oilFacilitiesMapData';
import {
  computeJobFullCode,
  formatCompactJalaliDate,
  normalizeForSearch,
  normalizePersonalGradeForEmployment,
  normalizePositionGrade,
  toEnglishDigits,
  toPersianDigits
} from './formatters';
import { getFieldByCodeOrTitle, getFieldCode } from '../data/fieldsOfStudy';
import { buildHierarchyBreadcrumb } from '../data/organizationHierarchy';
import { normalizeLegacyRequestStatus } from './approvalWorkflow';

export type ImportedFacilityStatsMap = Record<string, FacilityWorkforceStats>;

export function makeFacilityStatsKey(
  company: CompanyCode,
  provinceOrMapId: string,
  facilityName: string
): string {
  return `${company}::${normalizeForSearch(provinceOrMapId, true)}::${normalizeForSearch(
    facilityName,
    true
  )}`;
}

export interface ParsedExcelImportResult {
  positions: Position[];
  pastRetirements: PastRetirementRecord[];
  facilityStats: ImportedFacilityStatsMap;
  facilityStatsCount: number;
  detectedSheets: string[];
  hasPastRetirementsSheet: boolean;
  hasFacilityStatsSheet: boolean;
  warnings: string[];
  missingFieldsSummary: { fieldLabel: string; missingCount: number }[];
}

const POSITION_TEMPLATE_HEADERS = [
  'شماره سمت',
  'عنوان سمت',
  'کد شرکت اصلی (NIOC/NIGC/NPC/NIORDC/HQ)',
  'مدیریت / شرکت فرعی',
  'سازمان / منطقه',
  'سازمان فرعی / اداره',
  'لایه پنجم',
  'عنوان سمت سرپرست',
  'وضعیت تصدی (بلاتصدی / دارای شاغل)',
  'تاریخ خالی شدن سمت',
  'بلوکه ساختار سازمانی (بله / خیر)',
  'سمت کلیدی (بله / خیر)',
  'پایه سمت',
  'کد سمت (Post Type)',
  'جنسیت مجاز (مرد / زن / زن یا مرد)',
  'استان محل خدمت',
  'کد منطقه',
  'نام منطقه',
  'محل خدمت',
  'اقماری (بله / خیر)',
  'برنامه اقماری',
  'نوبتکاری (بله / خیر)',
  'الگوی شیفت',
  'کد خانواده شغلی (۲ رقم)',
  'نام خانواده شغلی',
  'کد زیرخانواده شغلی (۲ رقم)',
  'نام زیرخانواده شغلی',
  'کد سطح شغلی (۱ رقم)',
  'بررسی جانمایی گروه‌بندی شغل',
  'مقطع تحصیلی مبنا',
  'رشته و گرایش مبنا ۱ (کد یا عنوان)',
  'رشته و گرایش مبنا ۲ (کد یا عنوان)',
  'رشته و گرایش مبنا ۳ (کد یا عنوان)',
  'مقطع تحصیلی جایگزین',
  'رشته و گرایش جایگزین ۱ (کد یا عنوان)',
  'رشته و گرایش جایگزین ۲ (کد یا عنوان)',
  'رشته و گرایش جایگزین ۳ (کد یا عنوان)',
  'نام شاغل',
  'رابطه استخدامی شاغل',
  'پایه شخصی شاغل',
  'تحصیلات شاغل',
  'تاریخ بازنشستگی شاغل',
  'در آستانه بازنشستگی (بله / خیر)',
  'دارای تعویق بازنشستگی (بله / خیر)',
  'مدت تعویق بازنشستگی',
  'تعداد دفعات تعویق بازنشستگی',
  'تاریخ بازنشستگی با تعویق',
  'مجوز تبدیل وضعیت ایثارگری',
  'وضعیت درخواست جذب',
  'برنامه جذب (اولویت ۱)',
  'برنامه جذب (اولویت ۲)',
  'برنامه جذب (اولویت ۳)',
  'اولویت جذب (عادی / فوری)',
  'تاریخ درخواست',
  'توضیحات درخواست',
  'مقطع تحصیلی پیشنهادی جذب',
  'رشته و گرایش پیشنهادی ۱',
  'رشته و گرایش پیشنهادی ۲',
  'رشته و گرایش پیشنهادی ۳',
  'استان محل خدمت درخواستی',
  'شهر محل خدمت درخواستی',
  'جنسیت مورد نظر جذب'
];

const PAST_RETIREMENT_TEMPLATE_HEADERS = [
  'کد شرکت اصلی (NIOC/NIGC/NPC/NIORDC/HQ)',
  'مدیریت / شرکت فرعی',
  'کد خانواده شغلی',
  'نام خانواده شغلی',
  'سال بازنشستگی',
  'تعداد بازنشستگان'
];

const FACILITY_STATS_TEMPLATE_HEADERS = [
  'کد شرکت اصلی (NIOC/NIGC/NPC/NIORDC)',
  'نام یا شناسه استان',
  'نام تاسیسات',
  'سمت‌های مصوب سازمانی',
  'سمت‌های بلاتصدی',
  'سمت‌های دارای شاغل',
  'شاغلین رسمی و پیمانی',
  'شاغلین کارگری (رسمی)',
  'قرارداد مدت معین',
  'قرارداد مدت موقت',
  'نیروهای پیمانکاری'
];

function cleanCell(val: unknown): string {
  if (val === undefined || val === null) return '';
  const str = String(val)
    .replace(/€/g, ' - ')
    .replace(/á/g, '، ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!str || str === MISSING_DATA_LABEL || str === '—' || str === '-') return '';
  return str;
}

function normalizeHeaderKey(header: string): string {
  return normalizeForSearch(header, true).replace(/[:()\-_/.,]/g, '');
}

const HEADER_ALIASES: Record<string, string[]> = {
  positionNumber: ['شماره سمت', 'کد سمت سازمانی', 'positionnumber', 'position_number'],
  title: ['عنوان سمت', 'عنوان سمت سازمانی', 'title', 'positiontitle'],
  company: [
    'کد شرکت اصلی',
    'کد شرکت',
    'نام شرکت',
    'شرکت',
    'شرکت اصلی',
    'کد شرکت اصلی niocnigcnpcnior dchq',
    'کد شرکت اصلی niocnigcnpcniordchq',
    'company',
    'companycode'
  ],
  management: ['مدیریت شرکت فرعی', 'کد مدیریتشرکت فرعی', 'کد مدیریت شرکت فرعی', 'کد مدیریت', 'مدیریت', 'شرکت فرعی', 'management'],
  organization: ['سازمان منطقه', 'کد سازمان', 'سازمان', 'organization'],
  subOrganization: ['سازمان فرعی اداره', 'کد سازمان فرعی', 'سازمان فرعی', 'اداره', 'suborganization'],
  layer5: ['لایه پنجم', 'لایه ۵', 'لایه 5', 'layer5'],
  supervisorTitle: ['عنوان سمت سرپرست', 'سمت سرپرست', 'supervisortitle'],
  occupancyStatus: ['وضعیت تصدی', 'وضعیت تصدی بلاتصدی دارای شاغل', 'وضعیت اشتغال', 'occupancystatus'],
  vacantDate: ['تاریخ خالی شدن سمت', 'تاریخ بلاتصدی', 'vacantdate'],
  vacantReason: ['علت بلاسمتی', 'دلیل بلاسمتی', 'vacantreason'],
  isOrgStructureBlocked: ['بلوکه ساختار سازمانی', 'بلوکه ساختار', 'isorgstructureblocked'],
  isKeyPosition: ['سمت کلیدی', 'ماهیت کلیدی سمت', 'iskeyposition'],
  grade: ['پایه سمت', 'پایه', 'grade'],
  mainGrade: ['پایه اصلی', 'maingrade'],
  postType: ['کد سمت post type', 'کد نوع سمت', 'کد سمت', 'posttype'],
  genderRequirement: ['جنسیت مجاز', 'جنسیت مرتبط', 'جنسیت مجاز مرد زن زن یا مرد', 'genderrequirement'],
  occupantGender: ['جنسیت', 'کد جنسیت', 'occupantgender'],
  province: ['استان محل خدمت', 'عنوان استان', 'استان', 'province'],
  regionCode: ['کد منطقه', 'regioncode'],
  regionName: ['نام منطقه', 'منطقه محل خدمت', 'regionname'],
  location: ['محل خدمت', 'موقعیت جغرافیایی', 'موقعیت شهر', 'location'],
  isRotational: ['اقماری', 'اقماری بله خیر', 'نوع اقماری', 'isrotational'],
  rotationalSchedule: ['برنامه اقماری', 'جدول اقماری', 'rotationalschedule'],
  isShiftWork: ['نوبتکاری', 'نوبتکاری بله خیر', 'نوع نوبت کاری', 'isshiftwork'],
  shiftPattern: ['الگوی شیفت', 'نوع شیفت', 'shiftpattern'],
  jobFamilyCode: ['کد خانواده شغلی ۲ رقم', 'کد خانواده شغلی', 'خانواده شغلی ۲ رقم', 'jobfamilycode'],
  jobFamilyName: ['نام خانواده شغلی', 'خانواده شغلی', 'خاواده شغلی', 'jobfamilyname'],
  jobSubFamilyCode: ['کد زیرخانواده شغلی ۲ رقم', 'کد زیرخانواده شغلی', 'زیرخانواده شغلی ۲ رقم', 'jobsubfamilycode'],
  jobSubFamilyName: ['نام زیرخانواده شغلی', 'زیرخانواده شغلی', 'شرح 2', 'jobsubfamilyname'],
  jobGroupingCode: ['کد گروه بندی سمت', 'کد گروه‌بندی سمت', 'jobgroupingcode'],
  jobFullCode: ['کد سطح', 'کد کلی شغل', 'jobfullcode'],
  jobLevelCode: ['کد سطح شغلی ۱ رقم', 'کد سطح شغلی', 'سطح شغلی ۱ رقم', 'کد نوع فعالیت سمت', 'joblevelcode'],
  jobGroupingReview: ['بررسی جانمایی گروه بندی شغل', 'بررسی جانمایی گروه‌بندی شغل', 'جانمایی شغل', 'jobgroupingreview'],
  degreeLevel: ['مقطع تحصیلی مبنا', 'سطح تحصیل مبنا', 'مقطع مبنا', 'degreelevel'],
  fieldOfStudy1: ['رشته و گرایش مبنا ۱', 'رشته و گرایش مبنا ۱ کد یا عنوان', 'رشته و گرایش تحصیلی مبنا ۱', 'رشتهگرایش مبنا 1', 'رشته گرایش مبنا 1', 'fieldofstudy1'],
  fieldOfStudyCode1: ['کد رشته و گرایش مبنا ۱', 'fieldofstudycode1'],
  fieldOfStudy2: ['رشته و گرایش مبنا ۲', 'رشته و گرایش مبنا ۲ کد یا عنوان', 'رشته و گرایش تحصیلی مبنا ۲', 'رشتهگرایش مبنا 2', 'رشته گرایش مبنا 2', 'fieldofstudy2'],
  fieldOfStudyCode2: ['کد رشته و گرایش مبنا ۲', 'fieldofstudycode2'],
  fieldOfStudy3: ['رشته و گرایش مبنا ۳', 'رشته و گرایش مبنا ۳ کد یا عنوان', 'رشته و گرایش تحصیلی مبنا ۳', 'رشتهگرایش مبنا 3', 'رشته گرایش مبنا 3', 'fieldofstudy3'],
  fieldOfStudyCode3: ['کد رشته و گرایش مبنا ۳', 'fieldofstudycode3'],
  alternativeDegreeLevel: ['مقطع تحصیلی جایگزین', 'سطح تحصیل جایگزین', 'مقطع جایگزین', 'alternativedegreelevel'],
  altFieldOfStudy1: ['رشته و گرایش جایگزین ۱', 'رشته و گرایش جایگزین ۱ کد یا عنوان', 'رشته و گرایش تحصیلی جایگزین ۱', 'رشتهگرایش جایگزین 1', 'رشته گرایش جایگزین 1', 'altfieldofstudy1'],
  altFieldOfStudyCode1: ['کد رشته و گرایش جایگزین ۱', 'altfieldofstudycode1'],
  altFieldOfStudy2: ['رشته و گرایش جایگزین ۲', 'رشته و گرایش جایگزین ۲ کد یا عنوان', 'رشته و گرایش تحصیلی جایگزین ۲', 'رشتهگرایش جایگزین 2', 'رشته گرایش جایگزین 2', 'altfieldofstudy2'],
  altFieldOfStudyCode2: ['کد رشته و گرایش جایگزین ۲', 'altfieldofstudycode2'],
  altFieldOfStudy3: ['رشته و گرایش جایگزین ۳', 'رشته و گرایش جایگزین ۳ کد یا عنوان', 'رشته و گرایش تحصیلی جایگزین ۳', 'رشتهگرایش جایگزین 3', 'رشته گرایش جایگزین 3', 'altfieldofstudy3'],
  altFieldOfStudyCode3: ['کد رشته و گرایش جایگزین ۳', 'altfieldofstudycode3'],
  occupantPersonnelCode: ['شماره کارمندی', 'کد پرسنلی', 'شماره پرسنلی', 'occupantpersonnelcode', 'personnelcode'],
  occupantFirstName: ['نام', 'نام کوچک'],
  occupantLastName: ['نام خانوادگی'],
  occupantName: ['نام شاغل', 'نام و نام خانوادگی شاغل', 'occupantname'],
  employmentType: ['رابطه استخدامی شاغل', 'رابطه استخدامی', 'employmenttype'],
  occupantPersonalGrade: ['پایه شخصی شاغل', 'پایه شخصی', 'occupantpersonalgrade'],
  occupantDegreeLevel: ['تحصیلات شاغل', 'سطح تحصیلات شاغل', 'سطح تحصیل', 'occupantdegreelevel'],
  occupantFieldOfStudy: ['رشتهگرایش', 'رشته گرایش', 'رشته تحصیلی شاغل', 'occupantfieldofstudy'],
  occupantBirthDate: ['تاریخ تولد', 'occupantbirthdate'],
  occupantHireDate: ['تاریخ استخدام', 'تاریخ شروع به کار', 'تاریخ ورود به خدمت', 'occupanthiredate'],
  occupantServiceYears: ['سابقه خدمت', 'سابقه کار', 'سنوات خدمت', 'مدت خدمت', 'occupantserviceyears', 'serviceyears'],
  occupantRetirementDate: ['تاریخ بازنشستگی شاغل', 'موعد بازنشستگی', 'occupantretirementdate'],
  isNearRetirement: ['در آستانه بازنشستگی', 'در آستانه بازنشستگی بله خیر', 'isnearretirement'],
  hasRetirementDeferral: ['دارای تعویق بازنشستگی', 'دارای مجوز تعویق بازنشستگی', 'hasretirementdeferral'],
  retirementDeferralDuration: ['مدت تعویق بازنشستگی', 'retirementdeferralduration'],
  retirementDeferralCount: ['تعداد دفعات تعویق بازنشستگی', 'retirementdeferralcount'],
  deferredRetirementDate: ['تاریخ بازنشستگی با تعویق', 'موعد بازنشستگی با تعویق', 'deferredretirementdate'],
  veteranConversionLicense: ['مجوز تبدیل وضعیت ایثارگری', 'تبدیل وضعیت ایثارگری', 'veteranconversionlicense'],
  permitNumber: ['شماره مجوز', 'permitnumber'],
  permitRow: ['ردیف مجوز', 'permitrow'],
  confidentialRecruitmentType: ['نوع جذب محرمانه', 'confidentialrecruitmenttype'],
  generalRecruitmentType: ['نوع جذب کلی', 'نوع استخدام شاغل', 'نوع استخدام', 'نحوه استخدام', 'روش استخدام', 'generalrecruitmenttype'],
  isElite: ['نخبه', 'مشمول نخبگان', 'وضعیت نخبگی', 'iselite'],
  eliteCategory: ['گروه نخبگان', 'نوع نخبگان', 'رده نخبگی', 'elitecategory'],
  eliteStatus: ['وضعیت مسیر نخبگان', 'وضعیت نگهداشت نخبه', 'elitestatus'],
  eliteUniversity: ['دانشگاه محل تحصیل نخبه', 'دانشگاه نخبه', 'eliteuniversity'],
  eliteAwardYear: ['سال تاییدیه نخبگان', 'سال جذب نخبگان', 'eliteawardyear'],
  requestStatus: ['وضعیت درخواست جذب', 'وضعیت درخواست', 'requeststatus'],
  recruitmentPlan: ['برنامه جذب اولویت ۱', 'برنامه جذب', 'recruitmentplan'],
  recruitmentPlan2: ['برنامه جذب اولویت ۲', 'recruitmentplan2'],
  recruitmentPlan3: ['برنامه جذب اولویت ۳', 'recruitmentplan3'],
  requestPriority: ['اولویت جذب', 'اولویت جذب عادی فوری', 'requestpriority'],
  requestDate: ['تاریخ درخواست', 'requestdate'],
  requestNotes: ['توضیحات درخواست', 'requestnotes'],
  proposedDegreeLevel: ['مقطع تحصیلی پیشنهادی جذب', 'proposeddegreelevel'],
  proposedFieldOfStudy1: ['رشته و گرایش پیشنهادی ۱', 'رشته پیشنهادی ۱', 'proposedfieldofstudy1'],
  proposedFieldOfStudyCode1: ['کد رشته پیشنهادی ۱', 'proposedfieldofstudycode1'],
  proposedFieldOfStudy2: ['رشته و گرایش پیشنهادی ۲', 'proposedfieldofstudy2'],
  proposedFieldOfStudyCode2: ['کد رشته پیشنهادی ۲', 'proposedfieldofstudycode2'],
  proposedFieldOfStudy3: ['رشته و گرایش پیشنهادی ۳', 'proposedfieldofstudy3'],
  proposedFieldOfStudyCode3: ['کد رشته پیشنهادی ۳', 'proposedfieldofstudycode3'],
  serviceProvince: ['استان محل خدمت درخواستی', 'serviceprovince'],
  serviceCity: ['شهر محل خدمت درخواستی', 'servicecity'],
  desiredGender: ['جنسیت مورد نظر جذب', 'desiredgender'],
  // Past retirement columns
  retirementYear: ['سال بازنشستگی', 'سال', 'retirementyear'],
  retirementCount: ['تعداد بازنشستگان', 'تعداد', 'count'],
  // Facility stats columns
  facilityProvince: ['نام یا شناسه استان', 'استان', 'provincemapid', 'province'],
  facilityName: ['نام تاسیسات', 'تاسیسات', 'facilityname'],
  approvedPositions: ['سمت های مصوب سازمانی', 'سمت‌های مصوب سازمانی', 'approvedpositions'],
  vacantPositions: ['سمت های بلاتصدی', 'سمت‌های بلاتصدی', 'vacantpositions'],
  occupiedPositions: ['سمت های دارای شاغل', 'سمت‌های دارای شاغل', 'occupiedpositions'],
  officialAndPeymani: ['شاغلین رسمی و پیمانی', 'officialandpeymani'],
  officialWorker: ['شاغلین کارگری رسمی', 'شاغلین کارگری (رسمی)', 'officialworker'],
  fixedTerm: ['قرارداد مدت معین', 'fixedterm'],
  tempTerm: ['قرارداد مدت موقت', 'tempterm'],
  contractor: ['نیروهای پیمانکاری', 'contractor']
};

const NORMALIZED_TO_CANONICAL: Map<string, string> = (() => {
  const m = new Map<string, string>();
  Object.entries(HEADER_ALIASES).forEach(([canonical, aliases]) => {
    m.set(normalizeHeaderKey(canonical), canonical);
    aliases.forEach(alias => {
      m.set(normalizeHeaderKey(alias), canonical);
    });
  });
  return m;
})();

function detectHeaderRowIndex(rows: unknown[][]): number {
  let bestRowIdx = 0;
  let bestScore = -1;
  const maxScan = Math.min(rows.length, 10);

  for (let r = 0; r < maxScan; r += 1) {
    const row = rows[r] || [];
    let score = 0;
    for (let c = 0; c < row.length; c += 1) {
      const cellStr = cleanCell(row[c]);
      if (!cellStr) continue;
      const norm = normalizeHeaderKey(cellStr);
      if (NORMALIZED_TO_CANONICAL.has(norm)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestRowIdx = r;
    }
  }
  return bestScore >= 2 ? bestRowIdx : 0;
}

function buildColumnIndexMap(headerRow: unknown[]): Map<string, number[]> {
  const map = new Map<string, number[]>();
  headerRow.forEach((rawHeader, colIdx) => {
    const headerStr = String(rawHeader ?? '').trim();
    if (!headerStr) return;
    const norm = normalizeHeaderKey(headerStr);
    const canonical = NORMALIZED_TO_CANONICAL.get(norm);
    if (canonical) {
      const existing = map.get(canonical) || [];
      existing.push(colIdx);
      map.set(canonical, existing);
    }
  });
  return map;
}

function getAllVals(row: unknown[], colMap: Map<string, number[]>, key: string): string[] {
  const indices = colMap.get(key);
  if (!indices || indices.length === 0) return [];
  return indices.map(idx => cleanCell(row[idx]));
}

function getVal(row: unknown[], colMap: Map<string, number[]>, key: string): string {
  const vals = getAllVals(row, colMap, key);
  for (let i = vals.length - 1; i >= 0; i -= 1) {
    if (vals[i]) return vals[i];
  }
  return '';
}

function getFirstVal(row: unknown[], colMap: Map<string, number[]>, key: string): string {
  const vals = getAllVals(row, colMap, key);
  for (let i = 0; i < vals.length; i += 1) {
    if (vals[i]) return vals[i];
  }
  return '';
}

function getPairedCodeAndTitle(
  row: unknown[],
  colMap: Map<string, number[]>,
  titleKey: string,
  explicitCodeKey?: string
): { title: string; code: string } {
  const indices = colMap.get(titleKey) || [];
  const explicitCode = explicitCodeKey ? getFirstVal(row, colMap, explicitCodeKey) : '';

  if (indices.length >= 2) {
    const firstVal = cleanCell(row[indices[0]]);
    const secondVal = cleanCell(row[indices[1]]);
    return {
      code: explicitCode || firstVal,
      title: secondVal
    };
  }

  return {
    title: getVal(row, colMap, titleKey),
    code: explicitCode
  };
}

function parseCompanyCode(raw: string, fallbackCompany?: CompanyCode): CompanyCode | null {
  if (!raw) return fallbackCompany || null;
  const trimmed = toEnglishDigits(raw).trim();
  const upper = trimmed.toUpperCase();
  if (upper === 'NIOC' || upper === 'NIGC' || upper === 'NPC' || upper === 'NIORDC' || upper === 'HQ') {
    return upper as CompanyCode;
  }
  if (trimmed === '0' || trimmed === '00') return 'HQ';
  const norm = normalizeForSearch(raw, true);
  if (norm.includes('ستاد وزارت') || norm.includes('وزارت نفت') || norm === 'ستاد') return 'HQ';
  if (norm.includes('ملی نفت') || norm === 'نفت') return 'NIOC';
  if (norm.includes('ملی گاز') || norm === 'گاز') return 'NIGC';
  if (norm.includes('پتروشیمی')) return 'NPC';
  if (norm.includes('پالایش') || norm.includes('پخش')) return 'NIORDC';
  if (norm.includes('ستاد') || norm.includes('وزارت')) return 'HQ';
  return fallbackCompany || null;
}

function parseOptionalBool(raw: string): boolean | null {
  if (!raw) return null;
  const norm = normalizeForSearch(raw, true);
  if (
    norm === 'خیر' ||
    norm === 'نه' ||
    norm === 'false' ||
    norm === '0' ||
    norm === '00' ||
    norm === 'no' ||
    norm === 'ندارد' ||
    norm === 'عادی' ||
    norm.includes('روزکار') ||
    norm.includes('غیراقماری') ||
    norm.includes('غیر اقماری') ||
    norm.includes('غیرنوبت')
  ) {
    return false;
  }
  if (
    norm === 'بله' ||
    norm === 'true' ||
    norm === '1' ||
    norm === '01' ||
    norm === 'yes' ||
    norm.includes('اقماری') ||
    norm.includes('نوبتکار') ||
    norm.includes('نوبته') ||
    norm.includes('شیفت') ||
    norm.includes('بلوکه') ||
    norm === 'دارد'
  ) {
    return true;
  }
  return null;
}

function parseOccupancy(raw: string): OccupancyStatus | '' {
  if (!raw) return '';
  const eng = toEnglishDigits(raw).trim();
  if (eng === '01' || eng === '1') return 'دارای شاغل';
  const norm = normalizeForSearch(raw, true);
  if (norm.includes('بلاتصدی') || norm.includes('خالی') || norm.includes('بلاسمت')) return 'بلاتصدی';
  if (norm.includes('شاغل') || norm.includes('متصدی')) return 'دارای شاغل';
  return '';
}

function parseGender(raw: string): GenderRequirement | '' {
  if (!raw) return '';
  const eng = toEnglishDigits(raw).trim();
  if (eng === '1' || eng === '01') return 'مرد';
  if (eng === '2' || eng === '02') return 'زن';
  const norm = normalizeForSearch(raw, true);
  if (norm.includes('زن یامرد') || norm.includes('زن یا مرد') || norm.includes('هردو')) return 'زن یا مرد';
  if (norm === 'مرد' || norm === 'آقا') return 'مرد';
  if (norm === 'زن' || norm === 'خانم') return 'زن';
  return '';
}

function parseDegree(raw: string): DegreeLevel | '' {
  if (!raw) return '';
  const eng = toEnglishDigits(raw).trim();
  if (eng === '20') return 'دکتری';
  if (eng === '18') return 'کارشناسی ارشد';
  if (eng === '16') return 'کارشناسی';
  if (eng === '14') return 'کاردانی';
  if (eng === '12') return 'دیپلم';

  const norm = normalizeForSearch(raw, true);
  if (norm.includes('دکتری') || norm.includes('دکترا')) return 'دکتری';
  if (norm.includes('ارشد') || norm.includes('فوقلیسانس') || norm.includes('فوق لیسانس')) return 'کارشناسی ارشد';
  if (norm.includes('کارشناسی') || norm.includes('لیسانس')) return 'کارشناسی';
  if (norm.includes('کاردانی') || norm.includes('فوقدیپلم') || norm.includes('فوق دیپلم')) return 'کاردانی';
  if (norm.includes('دیپلم')) return 'دیپلم';
  const exact = DEGREE_LEVELS.find(d => d === raw.trim());
  return exact || '';
}

function parseEmploymentType(raw: string): EmploymentType | undefined {
  if (!raw) return undefined;
  const norm = normalizeForSearch(raw, true);
  if (norm.includes('پیمانکار')) return 'پیمانکاری';
  if (norm.includes('معین')) return 'قرارداد مدت معین';
  if (norm.includes('موقت')) return 'قرارداد مدت موقت';
  if (norm.includes('پیمانی')) return 'پیمانی';
  if (norm.includes('کارگر') && norm.includes('رسمی')) return 'کارگر (رسمی)';
  if (norm.includes('قرارداد') || norm.includes('قراداد')) return 'قرارداد مدت معین';
  if (norm.includes('رسمی')) return 'رسمی';
  if (norm.includes('کارگر')) return 'کارگر (رسمی)';
  const exact = EMPLOYMENT_TYPES.find(e => e === raw.trim());
  return exact;
}

function parseJobGroupingReview(raw: string): JobGroupingStatus | '' {
  if (!raw) return '';
  const norm = normalizeForSearch(raw, true);
  if (norm.includes('مشروط')) return 'تایید مشروط کارگروه';
  if (norm.includes('بازنگری')) return 'نیازمند بازنگری ساختار';
  if (norm.includes('بررسی')) return 'در دست بررسی';
  if (norm.includes('تایید') || norm.includes('تائید')) return 'تایید شده';
  return '';
}

function parseRecruitmentPlan(raw: string): RecruitmentPlan | null {
  if (!raw) return null;
  const norm = normalizeForSearch(raw, true);
  if (norm === 'تعیین نشده') return null;
  if (norm.includes('بندج') || norm.includes('بند(ج)') || norm.includes('ماده87')) {
    return 'جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور';
  }
  if (norm.includes('نخبگان')) return 'جذب نخبگان';
  const matched = RECRUITMENT_PLANS.find(
    p => normalizeForSearch(p, true) === norm || normalizeForSearch(p, true).includes(norm)
  );
  return matched || null;
}

function parseRequestStatus(raw: string): RequestStatus {
  if (!raw) return 'بدون درخواست';
  const normalized = normalizeLegacyRequestStatus(raw.trim());
  if ((REQUEST_STATUSES as readonly string[]).includes(normalized)) {
    return normalized;
  }
  return 'بدون درخواست';
}

function parseVeteranLicense(raw: string): VeteranConversionLicense | undefined {
  if (!raw) return undefined;
  const norm = normalizeForSearch(raw, true);
  const found = VETERAN_CONVERSION_LICENSES.find(
    v => normalizeForSearch(v, true) === norm || normalizeForSearch(v, true).includes(norm)
  );
  return found;
}

function parseNonNegativeNumber(raw: string): number {
  if (!raw) return 0;
  const digits = toEnglishDigits(raw).replace(/[^0-9]/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10) || 0;
}

function resolveFieldOfStudy(rawVal: string, explicitCode?: string): { value: string; code: string } {
  const val = rawVal.trim();
  const codeRaw = explicitCode ? toEnglishDigits(explicitCode).trim() : '';
  if (!val && !codeRaw) return { value: '', code: '' };

  // When both explicit title and explicit code are provided (e.g. SAP HR export: "5600" + "مهندسی نفت"),
  // preserve both faithfully so the organization's real codes/titles are never overwritten.
  if (val && codeRaw) {
    return {
      value: val,
      code: codeRaw
    };
  }

  const foundByCode = codeRaw ? getFieldByCodeOrTitle(codeRaw) : undefined;
  const foundByVal = val ? getFieldByCodeOrTitle(val) : undefined;
  const found = foundByCode || foundByVal;
  if (found) {
    return { value: found.code, code: found.code };
  }
  const inferredCode = codeRaw || getFieldCode(val);
  return {
    value: val || inferredCode,
    code: inferredCode
  };
}

export async function parseExcelWorkbook(
  file: File,
  options?: { scopedCompany?: CompanyCode }
): Promise<ParsedExcelImportResult> {
  const buffer = await file.arrayBuffer();
  const lowerName = file.name.toLowerCase();
  const isDelimitedText =
    lowerName.endsWith('.csv') || lowerName.endsWith('.tsv') || lowerName.endsWith('.txt');

  const workbook = isDelimitedText
    ? XLSX.read(new TextDecoder('utf-8').decode(buffer), { type: 'string' })
    : XLSX.read(buffer, { type: 'array' });

  const detectedSheets = workbook.SheetNames || [];
  const warnings: string[] = [];

  if (detectedSheets.length === 0) {
    throw new Error('فایل اکسل فاقد کاربرگ (Sheet) معتبر است.');
  }

  // Identify sheets
  const positionsSheetName =
    detectedSheets.find(name => {
      const n = normalizeForSearch(name, true);
      return n.includes('سمت') || n.includes('شاغل') || n.includes('position');
    }) || detectedSheets[0];

  const pastRetSheetName = detectedSheets.find(name => {
    const n = normalizeForSearch(name, true);
    return n.includes('بازنشستگی') || n.includes('retirement');
  });

  const facilityStatsSheetName = detectedSheets.find(name => {
    const n = normalizeForSearch(name, true);
    return n.includes('تاسیسات') || n.includes('نقشه') || n.includes('facilit');
  });

  // 1. Parse Positions Sheet as 2D array to preserve duplicate paired headers (code + text)
  const posSheet = workbook.Sheets[positionsSheetName];
  const rawPosMatrix = XLSX.utils.sheet_to_json<unknown[]>(posSheet, {
    header: 1,
    defval: '',
    raw: false
  });

  const posHeaderRowIdx = detectHeaderRowIndex(rawPosMatrix);
  const posHeaderRow = rawPosMatrix[posHeaderRowIdx] || [];
  const colMap = buildColumnIndexMap(posHeaderRow);
  const dataRows = rawPosMatrix.slice(posHeaderRowIdx + 1);

  const isHrPersonnelExport =
    colMap.has('occupantPersonnelCode') ||
    colMap.has('occupantFirstName') ||
    colMap.has('occupantLastName') ||
    colMap.has('occupantGender');

  const positions: Position[] = [];
  const missingCounts: Record<string, number> = {
    grade: 0,
    degreeLevel: 0,
    province: 0,
    location: 0,
    supervisorTitle: 0,
    jobClassification: 0,
    employmentType: 0,
    occupantPersonalGrade: 0,
    occupantDegreeLevel: 0,
    occupantRetirementDate: 0
  };

  let occupiedRowsCount = 0;
  let officialOccupiedCount = 0;

  dataRows.forEach((rawRow, idx) => {
    const excelRowNumber = posHeaderRowIdx + idx + 2;
    const positionNumber = toEnglishDigits(getVal(rawRow, colMap, 'positionNumber'));
    const title = getVal(rawRow, colMap, 'title');
    if (!positionNumber && !title) {
      return; // skip completely blank rows
    }

    // Company parsing: check all paired `company` columns (prefer descriptive text column, fallback code)
    const companyVals = getAllVals(rawRow, colMap, 'company');
    let parsedCompany: CompanyCode | null = null;
    for (let i = companyVals.length - 1; i >= 0; i -= 1) {
      if (companyVals[i]) {
        parsedCompany = parseCompanyCode(companyVals[i]);
        if (parsedCompany) break;
      }
    }
    if (!parsedCompany && options?.scopedCompany) {
      parsedCompany = options.scopedCompany;
    }
    if (!parsedCompany) {
      warnings.push(
        `ردیف ${excelRowNumber}: کد شرکت اصلی معتبر نیست و با دسترسی فعلی همخوانی ندارد (ردیف نادیده گرفته شد).`
      );
      return;
    }
    if (options?.scopedCompany && parsedCompany !== options.scopedCompany) {
      warnings.push(
        `ردیف ${excelRowNumber}: متعلق به شرکت دیگری است و به دلیل محدودیت دسترسی شرکتی نادیده گرفته شد.`
      );
      return;
    }

    const management = getVal(rawRow, colMap, 'management');
    const organization = getVal(rawRow, colMap, 'organization');
    const subOrganization = getVal(rawRow, colMap, 'subOrganization');
    const layer5 = getVal(rawRow, colMap, 'layer5');
    const department = buildHierarchyBreadcrumb({
      management,
      organization,
      subOrganization,
      layer5
    });

    // Region code + name (supports paired duplicate `کد منطقه` columns as well as distinct `نام منطقه`)
    const regionVals = getAllVals(rawRow, colMap, 'regionCode');
    let regionCode = '';
    let regionName = getVal(rawRow, colMap, 'regionName');
    if (regionVals.length >= 2) {
      regionCode = toEnglishDigits(regionVals[0]);
      if (!regionName) regionName = regionVals[1];
    } else if (regionVals.length === 1) {
      const single = regionVals[0];
      if (/^\d+$/.test(toEnglishDigits(single))) {
        regionCode = toEnglishDigits(single);
      } else if (!regionName) {
        regionName = single;
      }
    }

    const province = getVal(rawRow, colMap, 'province');
    const location = getVal(rawRow, colMap, 'location');
    const supervisorTitle = getVal(rawRow, colMap, 'supervisorTitle');

    // Grade: primary `پایه سمت`, fallback `پایه اصلی`
    const gradeRaw = getVal(rawRow, colMap, 'grade') || getVal(rawRow, colMap, 'mainGrade');
    const grade = normalizePositionGrade(gradeRaw);

    // Base degree level (supports paired code + title)
    const degreeVals = getAllVals(rawRow, colMap, 'degreeLevel');
    let degreeLevel: DegreeLevel | '' = '';
    for (let i = degreeVals.length - 1; i >= 0; i -= 1) {
      const parsedDeg = parseDegree(degreeVals[i]);
      if (parsedDeg) {
        degreeLevel = parsedDeg;
        break;
      }
    }

    // Occupant identity
    const occupantPersonnelCode = toEnglishDigits(getVal(rawRow, colMap, 'occupantPersonnelCode')) || undefined;
    const explicitOccupantName = getVal(rawRow, colMap, 'occupantName');
    const firstName = getVal(rawRow, colMap, 'occupantFirstName');
    const lastName = getVal(rawRow, colMap, 'occupantLastName');
    const occupantName =
      explicitOccupantName || [firstName, lastName].filter(Boolean).join(' ').trim() || undefined;

    const employmentType = parseEmploymentType(getVal(rawRow, colMap, 'employmentType'));

    // Occupancy status (supports paired code + text, and SAP convention where empty `وضعیت اشتغال` + empty occupant = vacant)
    const occupancyVals = getAllVals(rawRow, colMap, 'occupancyStatus');
    let occupancyStatus: OccupancyStatus | '' = '';
    for (let i = occupancyVals.length - 1; i >= 0; i -= 1) {
      const parsedOcc = parseOccupancy(occupancyVals[i]);
      if (parsedOcc) {
        occupancyStatus = parsedOcc;
        break;
      }
    }
    if (!occupancyStatus) {
      if (occupantName || occupantPersonnelCode || employmentType) {
        occupancyStatus = 'دارای شاغل';
      } else if (colMap.has('occupancyStatus')) {
        occupancyStatus = 'بلاتصدی';
      }
    }

    // Gender requirement vs occupant gender
    const parsedOccGenderRaw = parseGender(getVal(rawRow, colMap, 'occupantGender'));
    const occupantGender: 'مرد' | 'زن' | undefined =
      parsedOccGenderRaw === 'مرد' || parsedOccGenderRaw === 'زن' ? parsedOccGenderRaw : undefined;
    let genderRequirement = parseGender(getVal(rawRow, colMap, 'genderRequirement'));
    if (!genderRequirement && !isHrPersonnelExport) {
      genderRequirement = parsedOccGenderRaw;
    }

    // Job classification
    const groupingCodeRaw = toEnglishDigits(getVal(rawRow, colMap, 'jobGroupingCode')).replace(/\D/g, '');
    const explicitFullCodeRaw = toEnglishDigits(getVal(rawRow, colMap, 'jobFullCode')).replace(/\D/g, '');

    const rawFamCode = toEnglishDigits(getVal(rawRow, colMap, 'jobFamilyCode')).replace(/\D/g, '');
    const jobFamilyCode = rawFamCode
      ? rawFamCode.padStart(2, '0')
      : groupingCodeRaw.length >= 2
      ? groupingCodeRaw.slice(0, 2)
      : explicitFullCodeRaw.length >= 2
      ? explicitFullCodeRaw.slice(0, 2)
      : '';
    const famDef = jobFamilyCode
      ? OIL_JOB_FAMILIES.find(f => f.familyCode === jobFamilyCode)
      : undefined;
    const jobFamilyName = getVal(rawRow, colMap, 'jobFamilyName') || famDef?.familyName || '';

    const rawSubCode = toEnglishDigits(getVal(rawRow, colMap, 'jobSubFamilyCode')).replace(/\D/g, '');
    const jobSubFamilyCode = rawSubCode
      ? rawSubCode.padStart(2, '0')
      : groupingCodeRaw.length >= 4
      ? groupingCodeRaw.slice(2, 4)
      : explicitFullCodeRaw.length >= 4
      ? explicitFullCodeRaw.slice(2, 4)
      : '';
    const subFamDef =
      famDef && jobSubFamilyCode
        ? famDef.subFamilies.find(sf => sf.subFamilyCode === jobSubFamilyCode)
        : undefined;
    const jobSubFamilyName =
      getVal(rawRow, colMap, 'jobSubFamilyName') || subFamDef?.subFamilyName || '';

    const rawLvlCode = toEnglishDigits(getVal(rawRow, colMap, 'jobLevelCode')).replace(/\D/g, '');
    const jobLevelCode =
      rawLvlCode || (explicitFullCodeRaw.length === 5 ? explicitFullCodeRaw.slice(4, 5) : '');
    const jobFullCode =
      computeJobFullCode(jobFamilyCode, jobSubFamilyCode, jobLevelCode) || explicitFullCodeRaw;

    const jobGroupingReview = parseJobGroupingReview(getVal(rawRow, colMap, 'jobGroupingReview'));
    const postTypeRaw = toEnglishDigits(getVal(rawRow, colMap, 'postType')).replace(/\D/g, '');
    const postType = postTypeRaw ? postTypeRaw.padStart(2, '0') : '';

    // Rotational & Shift work (supports paired `نوع اقماری` / `نوع نوبت کاری` columns)
    const rotVals = getAllVals(rawRow, colMap, 'isRotational');
    let isRotational: boolean | null = null;
    for (let i = rotVals.length - 1; i >= 0; i -= 1) {
      const parsedRot = parseOptionalBool(rotVals[i]);
      if (parsedRot !== null) {
        isRotational = parsedRot;
        break;
      }
    }
    const explicitRotSchedule = getVal(rawRow, colMap, 'rotationalSchedule');
    const rotTextVal = rotVals.length >= 2 ? rotVals[1] : '';
    const rotationalSchedule =
      explicitRotSchedule ||
      (isRotational && rotTextVal && rotTextVal !== 'بله' ? rotTextVal : undefined);

    const shiftVals = getAllVals(rawRow, colMap, 'isShiftWork');
    let isShiftWork: boolean | null = null;
    for (let i = shiftVals.length - 1; i >= 0; i -= 1) {
      const parsedShift = parseOptionalBool(shiftVals[i]);
      if (parsedShift !== null) {
        isShiftWork = parsedShift;
        break;
      }
    }
    const explicitShiftPattern = getVal(rawRow, colMap, 'shiftPattern');
    const shiftTextVal = shiftVals.length >= 2 ? shiftVals[1] : '';
    const shiftPattern =
      explicitShiftPattern ||
      (isShiftWork && shiftTextVal && shiftTextVal !== 'بله' ? shiftTextVal : undefined);

    const isOrgStructureBlocked =
      parseOptionalBool(getVal(rawRow, colMap, 'isOrgStructureBlocked')) ?? false;
    const isKeyPosRaw = parseOptionalBool(getVal(rawRow, colMap, 'isKeyPosition'));

    // Base & alternative fields of study (paired code + title supported)
    const f1Pair = getPairedCodeAndTitle(rawRow, colMap, 'fieldOfStudy1', 'fieldOfStudyCode1');
    const f1 = resolveFieldOfStudy(f1Pair.title, f1Pair.code);
    const f2Pair = getPairedCodeAndTitle(rawRow, colMap, 'fieldOfStudy2', 'fieldOfStudyCode2');
    const f2 = resolveFieldOfStudy(f2Pair.title, f2Pair.code);
    const f3Pair = getPairedCodeAndTitle(rawRow, colMap, 'fieldOfStudy3', 'fieldOfStudyCode3');
    const f3 = resolveFieldOfStudy(f3Pair.title, f3Pair.code);

    const altDegVals = getAllVals(rawRow, colMap, 'alternativeDegreeLevel');
    let alternativeDegreeLevel = '';
    for (let i = altDegVals.length - 1; i >= 0; i -= 1) {
      const rawAlt = altDegVals[i];
      if (!rawAlt) continue;
      if (rawAlt === 'فاقد جایگزین') {
        alternativeDegreeLevel = 'فاقد جایگزین';
        break;
      }
      const parsedAlt = parseDegree(rawAlt);
      if (parsedAlt) {
        alternativeDegreeLevel = parsedAlt;
        break;
      }
      if (!alternativeDegreeLevel) alternativeDegreeLevel = rawAlt;
    }

    const af1Pair = getPairedCodeAndTitle(rawRow, colMap, 'altFieldOfStudy1', 'altFieldOfStudyCode1');
    const af1 = resolveFieldOfStudy(af1Pair.title, af1Pair.code);
    const af2Pair = getPairedCodeAndTitle(rawRow, colMap, 'altFieldOfStudy2', 'altFieldOfStudyCode2');
    const af2 = resolveFieldOfStudy(af2Pair.title, af2Pair.code);
    const af3Pair = getPairedCodeAndTitle(rawRow, colMap, 'altFieldOfStudy3', 'altFieldOfStudyCode3');
    const af3 = resolveFieldOfStudy(af3Pair.title, af3Pair.code);

    // Occupant details
    const occupantPersonalGradeRaw = getVal(rawRow, colMap, 'occupantPersonalGrade');
    const occupantPersonalGrade = employmentType
      ? hasPersonalGrade(employmentType)
        ? normalizePersonalGradeForEmployment(occupantPersonalGradeRaw, employmentType) ||
          normalizePositionGrade(occupantPersonalGradeRaw) ||
          undefined
        : undefined
      : normalizePositionGrade(occupantPersonalGradeRaw) || undefined;

    const occDegVals = getAllVals(rawRow, colMap, 'occupantDegreeLevel');
    let occupantDegreeLevel: DegreeLevel | undefined;
    for (let i = occDegVals.length - 1; i >= 0; i -= 1) {
      const parsedOccDeg = parseDegree(occDegVals[i]);
      if (parsedOccDeg) {
        occupantDegreeLevel = parsedOccDeg;
        break;
      }
    }

    const occFieldPair = getPairedCodeAndTitle(rawRow, colMap, 'occupantFieldOfStudy');
    const occField = resolveFieldOfStudy(occFieldPair.title, occFieldPair.code);

    const occupantBirthDate =
      formatCompactJalaliDate(getVal(rawRow, colMap, 'occupantBirthDate')) || undefined;
    const occupantHireDate =
      formatCompactJalaliDate(getVal(rawRow, colMap, 'occupantHireDate')) || undefined;
    const serviceYearsRaw = getVal(rawRow, colMap, 'occupantServiceYears');
    const occupantServiceYears = serviceYearsRaw
      ? parseNonNegativeNumber(serviceYearsRaw)
      : undefined;
    const occupantRetirementDate =
      formatCompactJalaliDate(getVal(rawRow, colMap, 'occupantRetirementDate')) || undefined;
    const isNearRetirement =
      parseOptionalBool(getVal(rawRow, colMap, 'isNearRetirement')) ?? undefined;
    const hasRetirementDeferral =
      parseOptionalBool(getVal(rawRow, colMap, 'hasRetirementDeferral')) ?? undefined;
    const retirementDeferralDuration =
      getVal(rawRow, colMap, 'retirementDeferralDuration') || undefined;
    const deferralCountStr = getVal(rawRow, colMap, 'retirementDeferralCount');
    const retirementDeferralCount = deferralCountStr
      ? parseNonNegativeNumber(deferralCountStr)
      : undefined;
    const deferredRetirementDate =
      formatCompactJalaliDate(getVal(rawRow, colMap, 'deferredRetirementDate')) || undefined;
    const veteranConversionLicense = parseVeteranLicense(
      getVal(rawRow, colMap, 'veteranConversionLicense')
    );
    const vacantDate = formatCompactJalaliDate(getVal(rawRow, colMap, 'vacantDate')) || undefined;
    const vacantReason = getVal(rawRow, colMap, 'vacantReason') || undefined;

    const permitNum = toEnglishDigits(getVal(rawRow, colMap, 'permitNumber'));
    const permitRowNum = toEnglishDigits(getVal(rawRow, colMap, 'permitRow'));
    const permitNumber = permitNum
      ? permitRowNum
        ? `${permitNum} (ردیف ${permitRowNum})`
        : permitNum
      : undefined;
    const rawGeneralRecruitmentType =
      getVal(rawRow, colMap, 'confidentialRecruitmentType') ||
      getVal(rawRow, colMap, 'generalRecruitmentType') ||
      undefined;
    const fallbackEmpFromGeneral =
      !employmentType && rawGeneralRecruitmentType
        ? parseEmploymentType(rawGeneralRecruitmentType)
        : undefined;
    const resolvedEmploymentType = employmentType || fallbackEmpFromGeneral;
    const generalRecruitmentType =
      rawGeneralRecruitmentType && !fallbackEmpFromGeneral
        ? rawGeneralRecruitmentType
        : undefined;

    // Recruitment request fields
    const requestStatus = parseRequestStatus(getVal(rawRow, colMap, 'requestStatus'));
    const plan1 = parseRecruitmentPlan(getVal(rawRow, colMap, 'recruitmentPlan'));
    const plan2 = parseRecruitmentPlan(getVal(rawRow, colMap, 'recruitmentPlan2'));
    const plan3 = parseRecruitmentPlan(getVal(rawRow, colMap, 'recruitmentPlan3'));
    const recruitmentPlans = [plan1, plan2, plan3].filter(
      (p): p is RecruitmentPlan => p !== null
    );

    const isEliteCol = parseOptionalBool(getVal(rawRow, colMap, 'isElite'));
    const eliteCatRaw = getVal(rawRow, colMap, 'eliteCategory');
    const eliteStatusRaw = getVal(rawRow, colMap, 'eliteStatus');
    const eliteUniversity = getVal(rawRow, colMap, 'eliteUniversity') || undefined;
    const rawEliteAwardYear = getVal(rawRow, colMap, 'eliteAwardYear');
    const eliteAwardYear = rawEliteAwardYear ? toPersianDigits(toEnglishDigits(rawEliteAwardYear)) : undefined;
    const inferredElite =
      isEliteCol === true ||
      Boolean(eliteCatRaw) ||
      Boolean(generalRecruitmentType && generalRecruitmentType.includes('نخبگان')) ||
      recruitmentPlans.includes('جذب نخبگان');
    const isElite = isEliteCol === false ? false : inferredElite || undefined;
    const eliteCategory: EliteCategory | undefined = eliteCatRaw
      ? ((ELITE_CATEGORIES.find(c => normalizeForSearch(c, true).includes(normalizeForSearch(eliteCatRaw, true)) || normalizeForSearch(eliteCatRaw, true).includes(normalizeForSearch(c, true))) as EliteCategory | undefined) || undefined)
      : undefined;
    const eliteStatus: EliteTrackStatus | undefined = eliteStatusRaw
      ? ((ELITE_TRACK_STATUSES.find(s => normalizeForSearch(s, true).includes(normalizeForSearch(eliteStatusRaw, true)) || normalizeForSearch(eliteStatusRaw, true).includes(normalizeForSearch(s, true))) as EliteTrackStatus | undefined) || undefined)
      : undefined;

    const priorityRaw = getVal(rawRow, colMap, 'requestPriority');
    const requestPriority: RequestPriority | undefined = priorityRaw.includes('فوری')
      ? 'فوری'
      : priorityRaw.includes('عادی')
      ? 'عادی'
      : undefined;

    const requestDate = formatCompactJalaliDate(getVal(rawRow, colMap, 'requestDate')) || undefined;
    const requestNotes = getVal(rawRow, colMap, 'requestNotes') || undefined;
    const proposedDegreeLevel =
      parseDegree(getVal(rawRow, colMap, 'proposedDegreeLevel')) || undefined;

    const pf1Pair = getPairedCodeAndTitle(
      rawRow,
      colMap,
      'proposedFieldOfStudy1',
      'proposedFieldOfStudyCode1'
    );
    const pf1 = resolveFieldOfStudy(pf1Pair.title, pf1Pair.code);
    const pf2Pair = getPairedCodeAndTitle(
      rawRow,
      colMap,
      'proposedFieldOfStudy2',
      'proposedFieldOfStudyCode2'
    );
    const pf2 = resolveFieldOfStudy(pf2Pair.title, pf2Pair.code);
    const pf3Pair = getPairedCodeAndTitle(
      rawRow,
      colMap,
      'proposedFieldOfStudy3',
      'proposedFieldOfStudyCode3'
    );
    const pf3 = resolveFieldOfStudy(pf3Pair.title, pf3Pair.code);

    const serviceProvince = getVal(rawRow, colMap, 'serviceProvince') || undefined;
    const serviceCity = getVal(rawRow, colMap, 'serviceCity') || undefined;
    const desiredGender = parseGender(getVal(rawRow, colMap, 'desiredGender')) || undefined;

    // Track missing fields accurately
    if (!grade) missingCounts.grade += 1;
    if (!degreeLevel) missingCounts.degreeLevel += 1;
    if (!province) missingCounts.province += 1;
    if (!location) missingCounts.location += 1;
    if (!supervisorTitle) missingCounts.supervisorTitle += 1;
    if (!jobFamilyCode || !jobSubFamilyCode || !jobLevelCode) missingCounts.jobClassification += 1;
    if (occupancyStatus === 'دارای شاغل') {
      occupiedRowsCount += 1;
      if (!resolvedEmploymentType) missingCounts.employmentType += 1;
      if (hasPersonalGrade(resolvedEmploymentType)) {
        officialOccupiedCount += 1;
        if (!occupantPersonalGrade) missingCounts.occupantPersonalGrade += 1;
      }
      if (!occupantDegreeLevel) missingCounts.occupantDegreeLevel += 1;
      if (!occupantRetirementDate) missingCounts.occupantRetirementDate += 1;
    }

    positions.push({
      id: `real-pos-${idx + 1}-${positionNumber || Date.now()}`,
      positionNumber: positionNumber || '',
      title: title || '',
      company: parsedCompany,
      companyName: COMPANIES[parsedCompany].name,
      management: management || '',
      organization: organization || '',
      subOrganization: subOrganization || '',
      layer5: layer5 || '',
      department,
      province: province || '',
      regionCode: regionCode || '',
      regionName: regionName || '',
      genderRequirement,
      desiredGender,
      location: location || '',
      serviceProvince,
      serviceCity,
      occupancyStatus,
      occupantName,
      occupantPersonnelCode,
      employmentType: resolvedEmploymentType,
      occupantPersonalGrade,
      occupantDegreeLevel,
      occupantFieldOfStudy: occField.value || undefined,
      occupantFieldOfStudyCode: occField.code || undefined,
      occupantGender,
      occupantBirthDate,
      occupantHireDate,
      occupantServiceYears,
      occupantRetirementDate,
      hasRetirementDeferral,
      retirementDeferralDuration,
      retirementDeferralCount,
      deferredRetirementDate,
      veteranConversionLicense,
      vacantDate,
      vacantReason,
      permitNumber,
      generalRecruitmentType,
      isElite,
      eliteCategory,
      eliteStatus,
      eliteUniversity,
      eliteAwardYear,
      recruitmentPlan: recruitmentPlans[0] || null,
      ...(recruitmentPlans.length > 0 ? { recruitmentPlans } : {}),
      grade,
      isRotational,
      rotationalSchedule,
      isShiftWork,
      shiftPattern,
      supervisorTitle,
      degreeLevel,
      fieldOfStudy1: f1.value,
      fieldOfStudyCode1: f1.code,
      fieldOfStudy2: f2.value || undefined,
      fieldOfStudyCode2: f2.code || undefined,
      fieldOfStudy3: f3.value || undefined,
      fieldOfStudyCode3: f3.code || undefined,
      alternativeDegreeLevel: alternativeDegreeLevel || undefined,
      altFieldOfStudy1: af1.value || undefined,
      altFieldOfStudyCode1: af1.code || undefined,
      altFieldOfStudy2: af2.value || undefined,
      altFieldOfStudyCode2: af2.code || undefined,
      altFieldOfStudy3: af3.value || undefined,
      altFieldOfStudyCode3: af3.code || undefined,
      proposedDegreeLevel,
      proposedFieldOfStudy1: pf1.value || undefined,
      proposedFieldOfStudyCode1: pf1.code || undefined,
      proposedFieldOfStudy2: pf2.value || undefined,
      proposedFieldOfStudyCode2: pf2.code || undefined,
      proposedFieldOfStudy3: pf3.value || undefined,
      proposedFieldOfStudyCode3: pf3.code || undefined,
      jobGroupingReview,
      postType,
      jobFamilyCode,
      jobFamilyName,
      jobSubFamilyCode,
      jobSubFamilyName,
      jobLevelCode,
      jobFullCode,
      isOrgStructureBlocked,
      ...(isKeyPosRaw !== null ? { isKeyPosition: isKeyPosRaw } : {}),
      ...(isNearRetirement !== undefined ? { isNearRetirement } : {}),
      requestStatus,
      requestPriority,
      requestDate,
      requestNotes,
      history: []
    });
  });

  // 2. Parse Optional Past Retirements Sheet
  const pastRetirements: PastRetirementRecord[] = [];
  if (pastRetSheetName) {
    const sheet = workbook.Sheets[pastRetSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', raw: false });
    const hdrIdx = detectHeaderRowIndex(matrix);
    const retColMap = buildColumnIndexMap(matrix[hdrIdx] || []);
    matrix.slice(hdrIdx + 1).forEach(rawRow => {
      const compVals = getAllVals(rawRow, retColMap, 'company');
      let comp: CompanyCode | null = null;
      for (let i = compVals.length - 1; i >= 0; i -= 1) {
        if (compVals[i]) {
          comp = parseCompanyCode(compVals[i]);
          if (comp) break;
        }
      }
      if (!comp && options?.scopedCompany) comp = options.scopedCompany;
      const year = parseNonNegativeNumber(getVal(rawRow, retColMap, 'retirementYear'));
      const count = parseNonNegativeNumber(getVal(rawRow, retColMap, 'retirementCount'));
      if (!comp || !year || count <= 0) return;
      if (options?.scopedCompany && comp !== options.scopedCompany) return;

      const rawFamCode = toEnglishDigits(getVal(rawRow, retColMap, 'jobFamilyCode')).replace(
        /\D/g,
        ''
      );
      const jobFamilyCode = rawFamCode ? rawFamCode.padStart(2, '0') : '';
      const famDef = jobFamilyCode
        ? OIL_JOB_FAMILIES.find(f => f.familyCode === jobFamilyCode)
        : undefined;
      const jobFamilyName = getVal(rawRow, retColMap, 'jobFamilyName') || famDef?.familyName || '';

      pastRetirements.push({
        company: comp,
        management: getVal(rawRow, retColMap, 'management'),
        jobFamilyCode,
        jobFamilyName,
        retirementYear: year,
        count
      });
    });
  }

  // 3. Parse Optional Facility Stats Sheet
  const facilityStats: ImportedFacilityStatsMap = {};
  let facilityStatsCount = 0;
  if (facilityStatsSheetName) {
    const sheet = workbook.Sheets[facilityStatsSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', raw: false });
    const hdrIdx = detectHeaderRowIndex(matrix);
    const facColMap = buildColumnIndexMap(matrix[hdrIdx] || []);
    matrix.slice(hdrIdx + 1).forEach(rawRow => {
      const compVals = getAllVals(rawRow, facColMap, 'company');
      let comp: CompanyCode | null = null;
      for (let i = compVals.length - 1; i >= 0; i -= 1) {
        if (compVals[i]) {
          comp = parseCompanyCode(compVals[i]);
          if (comp) break;
        }
      }
      if (!comp && options?.scopedCompany) comp = options.scopedCompany;
      const prov = getVal(rawRow, facColMap, 'facilityProvince');
      const facName = getVal(rawRow, facColMap, 'facilityName');
      if (!comp || !prov || !facName) return;
      if (options?.scopedCompany && comp !== options.scopedCompany) return;

      const key = makeFacilityStatsKey(comp, prov, facName);
      facilityStats[key] = {
        approvedPositions: parseNonNegativeNumber(getVal(rawRow, facColMap, 'approvedPositions')),
        vacantPositions: parseNonNegativeNumber(getVal(rawRow, facColMap, 'vacantPositions')),
        occupiedPositions: parseNonNegativeNumber(getVal(rawRow, facColMap, 'occupiedPositions')),
        officialAndPeymani: parseNonNegativeNumber(getVal(rawRow, facColMap, 'officialAndPeymani')),
        officialWorker: parseNonNegativeNumber(getVal(rawRow, facColMap, 'officialWorker')),
        fixedTerm: parseNonNegativeNumber(getVal(rawRow, facColMap, 'fixedTerm')),
        tempTerm: parseNonNegativeNumber(getVal(rawRow, facColMap, 'tempTerm')),
        contractor: parseNonNegativeNumber(getVal(rawRow, facColMap, 'contractor'))
      };
      facilityStatsCount += 1;
    });
  }

  const missingFieldLabels: {
    key: keyof typeof missingCounts;
    label: string;
    scopeCount: number;
  }[] = [
    { key: 'grade', label: 'پایه سمت سازمانی', scopeCount: positions.length },
    { key: 'degreeLevel', label: 'مقطع تحصیلی مبنا', scopeCount: positions.length },
    { key: 'province', label: 'استان محل خدمت', scopeCount: positions.length },
    { key: 'location', label: 'محل خدمت دقیق', scopeCount: positions.length },
    { key: 'supervisorTitle', label: 'عنوان سمت سرپرست', scopeCount: positions.length },
    { key: 'jobClassification', label: 'کدگذاری ۵ رقمی خانواده/سطح شغل', scopeCount: positions.length },
    { key: 'employmentType', label: 'رابطه استخدامی شاغلین', scopeCount: occupiedRowsCount },
    { key: 'occupantPersonalGrade', label: 'پایه شخصی شاغلین رسمی', scopeCount: officialOccupiedCount },
    { key: 'occupantDegreeLevel', label: 'سطح تحصیلات شاغلین', scopeCount: occupiedRowsCount },
    { key: 'occupantRetirementDate', label: 'تاریخ بازنشستگی شاغلین', scopeCount: occupiedRowsCount }
  ];

  const missingFieldsSummary = missingFieldLabels
    .filter(item => item.scopeCount > 0 && missingCounts[item.key] > 0)
    .map(item => ({
      fieldLabel: item.label,
      missingCount: missingCounts[item.key]
    }));

  return {
    positions,
    pastRetirements,
    facilityStats,
    facilityStatsCount,
    detectedSheets,
    hasPastRetirementsSheet: Boolean(pastRetSheetName),
    hasFacilityStatsSheet: Boolean(facilityStatsSheetName),
    warnings,
    missingFieldsSummary
  };
}

export function downloadExcelTemplate() {
  const wb = XLSX.utils.book_new();

  const positionsSheet = XLSX.utils.aoa_to_sheet([POSITION_TEMPLATE_HEADERS]);
  positionsSheet['!cols'] = POSITION_TEMPLATE_HEADERS.map(() => ({ wch: 24 }));
  XLSX.utils.book_append_sheet(wb, positionsSheet, 'سمت‌ها و شاغلین');

  const pastRetSheet = XLSX.utils.aoa_to_sheet([PAST_RETIREMENT_TEMPLATE_HEADERS]);
  pastRetSheet['!cols'] = PAST_RETIREMENT_TEMPLATE_HEADERS.map(() => ({ wch: 26 }));
  XLSX.utils.book_append_sheet(wb, pastRetSheet, 'بازنشستگی گذشته');

  const facilitySheet = XLSX.utils.aoa_to_sheet([FACILITY_STATS_TEMPLATE_HEADERS]);
  facilitySheet['!cols'] = FACILITY_STATS_TEMPLATE_HEADERS.map(() => ({ wch: 24 }));
  XLSX.utils.book_append_sheet(wb, facilitySheet, 'آمار تاسیسات نقشه');

  const guideRows = [
    ['بخش', 'توضیح و مقادیر مجاز'],
    [
      'قانون نمایش داده‌های ناقص',
      `هر سلول یا کاربرگی که در فایل اکسل تکمیل نشود، بدون ساخت داده فرضی در سامانه با عبارت «${MISSING_DATA_LABEL}» نمایش داده می‌شود.`
    ],
    [
      'پشتیبانی از خروجی مستقیم سامانه کارگزینی',
      'فایل‌های خروجی مستقیم ساختار/کارگزینی وزارت نفت (حتی با ستون‌های کد/شرح تکراری مانند کد شرکت، کد منطقه، سطح تحصیل مبنا، رشته/گرایش و وضعیت اشتغال) به‌صورت خودکار شناسایی و خوانده می‌شوند.'
    ],
    [
      'کد شرکت اصلی',
      'NIOC (ملی نفت) | NIGC (ملی گاز) | NPC (پتروشیمی) | NIORDC (پالایش و پخش) | HQ یا 0 (ستاد وزارت نفت)'
    ],
    ['وضعیت تصدی', 'بلاتصدی | دارای شاغل (یا شاغل / 01)'],
    [
      'رابطه استخدامی',
      'رسمی | پیمانی | کارگر (رسمی) | قرارداد مدت موقت | قرارداد مدت معین | پیمانکاری'
    ],
    [
      'پایه سمت و پایه شخصی',
      'کارمندی/سمت: 02 تا 17، A، B، C، D، 21 تا 24، 99 | کارگر رسمی: 01 تا 12'
    ],
    [
      'مقطع تحصیلی',
      'دیپلم | کاردانی | کارشناسی | کارشناسی ارشد | دکتری (برای جایگزین: یا فاقد جایگزین)'
    ],
    ['جنسیت مجاز', 'مرد | زن | زن یا مرد'],
    ['اقماری / نوبتکاری / بلوکه', 'بله | خیر'],
    [
      'کد نوع سمت (Post Type)',
      '02, 03, 04, 07, 08, 13, 18, 20, 22, 25, 26, 28, 31 (یا خالی)'
    ],
    [
      'کاربرگ‌های اختیاری',
      'کاربرگ‌های «بازنشستگی گذشته» و «آمار تاسیسات نقشه» اختیاری هستند؛ در صورت نبود آن‌ها، بخش‌های متناظر عبارت «فاقد اطلاعات لازم» را نمایش می‌دهند.'
    ]
  ];
  const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
  guideSheet['!cols'] = [{ wch: 30 }, { wch: 95 }];
  XLSX.utils.book_append_sheet(wb, guideSheet, 'راهنمای تکمیل');

  XLSX.writeFile(wb, 'mop_real_data_template.xlsx');
}
