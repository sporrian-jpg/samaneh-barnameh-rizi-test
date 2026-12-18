import {
  COMPANIES,
  CompanyCode,
  DegreeLevel,
  EmploymentType,
  MISSING_DATA_LABEL,
  POST_TYPES,
  Position,
  User
} from '../types';
import { getFieldTitle } from '../data/fieldsOfStudy';
import {
  comparePositionGrades,
  isKeyNaturePosition,
  normalizeForSearch,
  normalizePositionGrade,
  toEnglishDigits
} from './formatters';

interface BucketStat {
  label: string;
  total: number;
  vacant: number;
  occupied: number;
}

export interface MatchedQuerySlice {
  appliedCriteria: string[];
  matchedCount: number;
  vacantCount: number;
  occupiedCount: number;
  blockedCount: number;
  byCompany: BucketStat[];
  byGrade: BucketStat[];
  byProvince: BucketStat[];
  byJobFamily: BucketStat[];
  byDegreeLevel: BucketStat[];
  byEmploymentType: BucketStat[];
  byRequestStatus: BucketStat[];
  samplePositions: Array<{
    positionNumber: string;
    title: string;
    company: string;
    management: string;
    province: string;
    grade: string;
    occupancyStatus: string;
    occupantName?: string;
    employmentType?: string;
    degreeLevel: string;
    requestStatus: string;
  }>;
}

export interface PositionsStatsSnapshot {
  meta: {
    isUsingRealData: boolean;
    accessScope: string;
    datasetScope: string;
    totalPositions: number;
    vacantCount: number;
    occupiedCount: number;
    unknownOccupancyCount: number;
    vacancyRatePercent: number;
    blockedCount: number;
    keyPositionCount: number;
    nearRetirementCount: number;
    retirementDeferralCount: number;
  };
  byCompany: BucketStat[];
  byManagementTop: BucketStat[];
  byJobFamily: Array<BucketStat & { code: string }>;
  byJobSubFamilyTop: BucketStat[];
  byJobLevel: BucketStat[];
  byGrade: BucketStat[];
  byDegreeLevel: BucketStat[];
  byAlternativeDegreeLevel: BucketStat[];
  byOccupantDegreeLevel: Array<{ label: string; count: number }>;
  byEmploymentType: Array<{ label: string; count: number }>;
  byOccupantPersonalGrade: Array<{ label: string; count: number }>;
  byProvince: BucketStat[];
  byRegionTop: BucketStat[];
  byGenderRequirement: BucketStat[];
  byRotational: BucketStat[];
  byShiftWork: BucketStat[];
  byRequestStatus: Array<{ label: string; count: number }>;
  byRecruitmentPlan: Array<{ label: string; count: number }>;
  byPostType: BucketStat[];
  topFieldsOfStudy: Array<{ label: string; count: number }>;
  missingFieldsCounts: Array<{ field: string; missingCount: number }>;
  matchedQuerySlice: MatchedQuerySlice | null;
}

function aggregateBuckets(
  positions: Position[],
  getLabel: (pos: Position) => string,
  limit?: number
): BucketStat[] {
  const map = new Map<string, BucketStat>();
  for (const pos of positions) {
    const raw = getLabel(pos).trim();
    const label = raw || MISSING_DATA_LABEL;
    let entry = map.get(label);
    if (!entry) {
      entry = { label, total: 0, vacant: 0, occupied: 0 };
      map.set(label, entry);
    }
    entry.total += 1;
    if (pos.occupancyStatus === 'بلاتصدی') entry.vacant += 1;
    else if (pos.occupancyStatus === 'دارای شاغل') entry.occupied += 1;
  }
  const arr = Array.from(map.values()).sort((a, b) => b.total - a.total);
  return typeof limit === 'number' ? arr.slice(0, limit) : arr;
}

function aggregateSimpleCounts(
  items: string[],
  limit?: number
): Array<{ label: string; count: number }> {
  const map = new Map<string, number>();
  for (const raw of items) {
    const label = raw.trim() || MISSING_DATA_LABEL;
    map.set(label, (map.get(label) || 0) + 1);
  }
  const arr = Array.from(map.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
  return typeof limit === 'number' ? arr.slice(0, limit) : arr;
}

function extractQuestionSliceStats(
  positions: Position[],
  question: string
): MatchedQuerySlice | null {
  const qNorm = normalizeForSearch(question, true);
  const qSpace = normalizeForSearch(question, false);
  const qEng = toEnglishDigits(question).toUpperCase();
  if (!qNorm) return null;

  const appliedCriteria: string[] = [];
  let filtered = positions;

  // 1. Company filter
  const matchedCompanies: CompanyCode[] = [];
  if (qNorm.includes('ملی نفت') || qNorm.includes('nioc')) matchedCompanies.push('NIOC');
  if (qNorm.includes('ملی گاز') || qNorm.includes('شرکت گاز') || qNorm.includes('nigc')) matchedCompanies.push('NIGC');
  if (qNorm.includes('پتروشیمی') || qNorm.includes('npc')) matchedCompanies.push('NPC');
  if (qNorm.includes('پالایش') || qNorm.includes('پخش') || qNorm.includes('niordc')) matchedCompanies.push('NIORDC');
  if (qNorm.includes('ستاد وزارت') || qNorm.includes('ستاد') || qNorm.includes('hq')) matchedCompanies.push('HQ');
  if (qNorm.includes('واحدهای مستقل') || qNorm.includes('مستقل') || qNorm.includes('indep')) matchedCompanies.push('INDEP');

  if (matchedCompanies.length > 0) {
    filtered = filtered.filter(p => matchedCompanies.includes(p.company));
    appliedCriteria.push(`شرکت: ${matchedCompanies.map(c => COMPANIES[c].shortName).join('، ')}`);
  }

  // 2. Occupancy filter
  if (qNorm.includes('بلاتصدی') || qNorm.includes('بدون شاغل') || qNorm.includes('سمت خالی') || qNorm.includes('سمتهای خالی')) {
    filtered = filtered.filter(p => p.occupancyStatus === 'بلاتصدی');
    appliedCriteria.push('وضعیت تصدی: بلاتصدی');
  } else if (qNorm.includes('دارای شاغل') || qNorm.includes('متصدی')) {
    filtered = filtered.filter(p => p.occupancyStatus === 'دارای شاغل');
    appliedCriteria.push('وضعیت تصدی: دارای شاغل');
  }

  // 3. Structural / flags
  if (qNorm.includes('غیربلوکه') || qNorm.includes('غیر بلوکه')) {
    filtered = filtered.filter(p => !p.isOrgStructureBlocked);
    appliedCriteria.push('ساختار: غیربلوکه');
  } else if (qNorm.includes('بلوکه')) {
    filtered = filtered.filter(p => Boolean(p.isOrgStructureBlocked));
    appliedCriteria.push('ساختار: بلوکه');
  }

  if (qNorm.includes('کلیدی')) {
    filtered = filtered.filter(p => isKeyNaturePosition(p));
    appliedCriteria.push('سمت‌های کلیدی');
  }

  if (qNorm.includes('غیراقماری') || qNorm.includes('غیر اقماری')) {
    filtered = filtered.filter(p => p.isRotational === false);
    appliedCriteria.push('غیراقماری');
  } else if (qNorm.includes('اقماری')) {
    filtered = filtered.filter(p => p.isRotational === true);
    appliedCriteria.push('اقماری');
  }

  if (qNorm.includes('نوبتکار') || qNorm.includes('شیفت')) {
    filtered = filtered.filter(p => p.isShiftWork === true);
    appliedCriteria.push('نوبتکار / شیفتی');
  }

  if (qNorm.includes('استانه بازنشستگی') || qNorm.includes('آستانه بازنشستگی') || qNorm.includes('نزدیک بازنشستگی')) {
    filtered = filtered.filter(p => Boolean(p.isNearRetirement));
    appliedCriteria.push('در آستانه بازنشستگی');
  }

  if (qNorm.includes('تعویق بازنشستگی') || qNorm.includes('تمدید بازنشستگی')) {
    filtered = filtered.filter(p => Boolean(p.hasRetirementDeferral));
    appliedCriteria.push('دارای تعویق بازنشستگی');
  }

  // 4. Explicit grades ("پایه 16", "پایه A", etc.)
  const gradeMatches = Array.from(qEng.matchAll(/(?:پایه|GRADE)\s*([0-9]{1,2}|[A-D])/g)).map(m =>
    normalizePositionGrade(m[1])
  );
  if (gradeMatches.length > 0) {
    const gradeSet = new Set(gradeMatches);
    filtered = filtered.filter(p => gradeSet.has(normalizePositionGrade(p.grade)));
    appliedCriteria.push(`پایه سمت: ${Array.from(gradeSet).join('، ')}`);
  }

  // 5. Degree level
  let matchedDegree: DegreeLevel | null = null;
  if (qNorm.includes('دکتری') || qNorm.includes('دکترا')) matchedDegree = 'دکتری';
  else if (qNorm.includes('کارشناسی ارشد') || qNorm.includes('ارشد') || qNorm.includes('فوق لیسانس')) matchedDegree = 'کارشناسی ارشد';
  else if (qNorm.includes('کارشناسی') || qNorm.includes('لیسانس')) matchedDegree = 'کارشناسی';
  else if (qNorm.includes('کاردانی') || qNorm.includes('فوق دیپلم')) matchedDegree = 'کاردانی';
  else if (qNorm.includes('دیپلم')) matchedDegree = 'دیپلم';

  if (matchedDegree) {
    filtered = filtered.filter(
      p => p.degreeLevel === matchedDegree || p.occupantDegreeLevel === matchedDegree
    );
    appliedCriteria.push(`مقطع تحصیلی (مبنا یا شاغل): ${matchedDegree}`);
  }

  // 6. Employment type
  let matchedEmp: EmploymentType | null = null;
  if (qNorm.includes('پیمانکاری') || qNorm.includes('پیمانکار')) matchedEmp = 'پیمانکاری';
  else if (qNorm.includes('مدت معین')) matchedEmp = 'قرارداد مدت معین';
  else if (qNorm.includes('مدت موقت')) matchedEmp = 'قرارداد مدت موقت';
  else if (qNorm.includes('پیمانی')) matchedEmp = 'پیمانی';
  else if (qNorm.includes('کارگر')) matchedEmp = 'کارگر (رسمی)';
  else if (qNorm.includes('رسمی')) matchedEmp = 'رسمی';

  if (matchedEmp) {
    filtered = filtered.filter(p => p.employmentType === matchedEmp);
    appliedCriteria.push(`رابطه استخدامی: ${matchedEmp}`);
  }

  // 7. Provinces present in dataset
  const uniqueProvinces = Array.from(new Set(positions.map(p => p.province).filter(Boolean) as string[]));
  const matchedProvinces = uniqueProvinces.filter(prov => {
    const pNorm = normalizeForSearch(prov, true);
    return pNorm.length >= 2 && qNorm.includes(pNorm);
  });
  if (matchedProvinces.length > 0) {
    const provSet = new Set(matchedProvinces);
    filtered = filtered.filter(p => p.province && provSet.has(p.province));
    appliedCriteria.push(`استان: ${matchedProvinces.join('، ')}`);
  }

  // 8. Job families present in dataset
  const uniqueFamilies = Array.from(
    new Set(positions.map(p => p.jobFamilyName).filter(Boolean))
  );
  const matchedFamilies = uniqueFamilies.filter(fam => {
    const fNorm = normalizeForSearch(fam, true);
    return fNorm.length >= 3 && qNorm.includes(fNorm);
  });
  if (matchedFamilies.length > 0) {
    const famSet = new Set(matchedFamilies);
    filtered = filtered.filter(p => famSet.has(p.jobFamilyName));
    appliedCriteria.push(`خانواده شغلی: ${matchedFamilies.join('، ')}`);
  }

  // 9. Managements present in dataset
  const uniqueManagements = Array.from(
    new Set(positions.map(p => p.management).filter(Boolean) as string[])
  );
  const matchedManagements = uniqueManagements.filter(mgt => {
    const mNorm = normalizeForSearch(mgt, true);
    return mNorm.length >= 4 && qNorm.includes(mNorm);
  });
  if (matchedManagements.length > 0) {
    const mgtSet = new Set(matchedManagements);
    filtered = filtered.filter(p => p.management && mgtSet.has(p.management));
    appliedCriteria.push(`مدیریت/شرکت فرعی: ${matchedManagements.join('، ')}`);
  }

  // 10. Request statuses
  if (qNorm.includes('تایید نهایی')) {
    filtered = filtered.filter(p => p.requestStatus === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی');
    appliedCriteria.push('وضعیت درخواست: تایید نهایی معاونت');
  } else if (qNorm.includes('عدم تایید') || qNorm.includes('عدم تائید') || qNorm.includes('رد شده')) {
    filtered = filtered.filter(p => p.requestStatus === 'عدم تائید');
    appliedCriteria.push('وضعیت درخواست: عدم تائید');
  } else if (qNorm.includes('بدون درخواست')) {
    filtered = filtered.filter(p => p.requestStatus === 'بدون درخواست');
    appliedCriteria.push('وضعیت درخواست: بدون درخواست');
  } else if (qNorm.includes('در انتظار تایید')) {
    filtered = filtered.filter(p => p.requestStatus === 'در انتظار تایید رئیس برنامه‌ریزی');
    appliedCriteria.push('وضعیت درخواست: در انتظار تایید رئیس برنامه‌ریزی');
  }

  // 11. Position number (6+ consecutive digits)
  const digitMatches = qEng.match(/\d{6,14}/g);
  if (digitMatches && digitMatches.length > 0) {
    const numQuery = digitMatches[0];
    const matchedByNum = filtered.filter(p => p.positionNumber.includes(numQuery));
    if (matchedByNum.length > 0) {
      filtered = matchedByNum;
      appliedCriteria.push(`شماره سمت شامل: ${numQuery}`);
    }
  }

  // 12. Gender requirement
  if (qSpace.includes('زن یا مرد') || qSpace.includes('هر دو جنس')) {
    filtered = filtered.filter(p => p.genderRequirement === 'زن یا مرد');
    appliedCriteria.push('جنسیت مجاز: زن یا مرد');
  } else if (/(?:فقط\s*)?(?:مرد|آقا|اقا)/.test(qSpace)) {
    filtered = filtered.filter(p => p.genderRequirement === 'مرد');
    appliedCriteria.push('جنسیت مجاز: مرد');
  } else if (/(?:فقط\s*)?(?:زن|خانم|بانوان)/.test(qSpace)) {
    filtered = filtered.filter(p => p.genderRequirement === 'زن');
    appliedCriteria.push('جنسیت مجاز: زن');
  }

  if (appliedCriteria.length === 0) {
    return null;
  }

  const gradeBuckets = aggregateBuckets(filtered, p => normalizePositionGrade(p.grade) || MISSING_DATA_LABEL)
    .sort((a, b) => comparePositionGrades(a.label, b.label));

  return {
    appliedCriteria,
    matchedCount: filtered.length,
    vacantCount: filtered.filter(p => p.occupancyStatus === 'بلاتصدی').length,
    occupiedCount: filtered.filter(p => p.occupancyStatus === 'دارای شاغل').length,
    blockedCount: filtered.filter(p => Boolean(p.isOrgStructureBlocked)).length,
    byCompany: aggregateBuckets(filtered, p => COMPANIES[p.company]?.shortName || p.company),
    byGrade: gradeBuckets,
    byProvince: aggregateBuckets(filtered, p => p.province || MISSING_DATA_LABEL, 15),
    byJobFamily: aggregateBuckets(filtered, p => p.jobFamilyName || MISSING_DATA_LABEL, 15),
    byDegreeLevel: aggregateBuckets(filtered, p => p.degreeLevel || MISSING_DATA_LABEL),
    byEmploymentType: aggregateBuckets(
      filtered.filter(p => p.occupancyStatus === 'دارای شاغل'),
      p => p.employmentType || MISSING_DATA_LABEL
    ),
    byRequestStatus: aggregateBuckets(filtered, p => p.requestStatus),
    samplePositions: filtered.slice(0, 20).map(p => ({
      positionNumber: p.positionNumber || MISSING_DATA_LABEL,
      title: p.title || MISSING_DATA_LABEL,
      company: COMPANIES[p.company]?.shortName || p.company,
      management: p.management || MISSING_DATA_LABEL,
      province: p.province || MISSING_DATA_LABEL,
      grade: normalizePositionGrade(p.grade) || MISSING_DATA_LABEL,
      occupancyStatus: p.occupancyStatus || MISSING_DATA_LABEL,
      ...(p.occupantName ? { occupantName: p.occupantName } : {}),
      ...(p.employmentType ? { employmentType: p.employmentType } : {}),
      degreeLevel: p.degreeLevel || MISSING_DATA_LABEL,
      requestStatus: p.requestStatus
    }))
  };
}

export function buildPositionsStatsSnapshot(params: {
  positions: Position[];
  currentUser: User;
  isUsingRealData: boolean;
  datasetScopeLabel: string;
  question: string;
}): PositionsStatsSnapshot {
  const { positions, currentUser, isUsingRealData, datasetScopeLabel, question } = params;

  const totalPositions = positions.length;
  const vacantCount = positions.filter(p => p.occupancyStatus === 'بلاتصدی').length;
  const occupiedCount = positions.filter(p => p.occupancyStatus === 'دارای شاغل').length;
  const unknownOccupancyCount = totalPositions - vacantCount - occupiedCount;
  const vacancyRatePercent =
    totalPositions > 0 ? Math.round((vacantCount / totalPositions) * 1000) / 10 : 0;

  const accessScope =
    currentUser.role === 'manager' && currentUser.company
      ? COMPANIES[currentUser.company].name
      : 'کل صنعت نفت (ستاد وزارت نفت و ۴ شرکت اصلی)';

  const byCompany = aggregateBuckets(
    positions,
    p => COMPANIES[p.company]?.shortName || p.company
  );
  const byManagementTop = aggregateBuckets(
    positions,
    p => p.management || MISSING_DATA_LABEL,
    30
  );

  // Job families with codes
  const famMap = new Map<string, BucketStat & { code: string }>();
  for (const pos of positions) {
    const name = pos.jobFamilyName || MISSING_DATA_LABEL;
    const code = pos.jobFamilyCode || '';
    const key = `${code}::${name}`;
    let entry = famMap.get(key);
    if (!entry) {
      entry = { code, label: name, total: 0, vacant: 0, occupied: 0 };
      famMap.set(key, entry);
    }
    entry.total += 1;
    if (pos.occupancyStatus === 'بلاتصدی') entry.vacant += 1;
    else if (pos.occupancyStatus === 'دارای شاغل') entry.occupied += 1;
  }
  const byJobFamily = Array.from(famMap.values()).sort((a, b) => b.total - a.total);

  const byJobSubFamilyTop = aggregateBuckets(
    positions,
    p => p.jobSubFamilyName || MISSING_DATA_LABEL,
    25
  );
  const byJobLevel = aggregateBuckets(
    positions,
    p => (p.jobLevelCode ? `سطح ${p.jobLevelCode}` : MISSING_DATA_LABEL)
  );

  const byGrade = aggregateBuckets(
    positions,
    p => normalizePositionGrade(p.grade) || MISSING_DATA_LABEL
  ).sort((a, b) => comparePositionGrades(a.label, b.label));

  const occupiedPositions = positions.filter(p => p.occupancyStatus === 'دارای شاغل');

  const byOccupantPersonalGrade = aggregateSimpleCounts(
    occupiedPositions.map(p => normalizePositionGrade(p.occupantPersonalGrade) || 'بدون پایه شخصی')
  ).sort((a, b) => comparePositionGrades(a.label, b.label));

  const fieldTitles: string[] = [];
  for (const p of positions) {
    if (p.fieldOfStudy1) fieldTitles.push(getFieldTitle(p.fieldOfStudy1));
    if (p.fieldOfStudy2) fieldTitles.push(getFieldTitle(p.fieldOfStudy2));
    if (p.fieldOfStudy3) fieldTitles.push(getFieldTitle(p.fieldOfStudy3));
  }

  const missingFieldsCounts: Array<{ field: string; missingCount: number }> = [
    { field: 'پایه سمت', missingCount: positions.filter(p => !normalizePositionGrade(p.grade)).length },
    { field: 'مقطع تحصیلی مبنا', missingCount: positions.filter(p => !p.degreeLevel).length },
    { field: 'رشته تحصیلی مبنا', missingCount: positions.filter(p => !p.fieldOfStudy1).length },
    { field: 'استان محل خدمت', missingCount: positions.filter(p => !p.province).length },
    { field: 'محل خدمت دقیق', missingCount: positions.filter(p => !p.location).length },
    { field: 'عنوان سمت سرپرست', missingCount: positions.filter(p => !p.supervisorTitle).length },
    { field: 'کدگذاری ۵ رقمی شغل', missingCount: positions.filter(p => !p.jobFullCode).length },
    { field: 'تاریخ بازنشستگی شاغلین', missingCount: occupiedPositions.filter(p => !p.occupantRetirementDate).length },
    { field: 'تحصیلات شاغلین', missingCount: occupiedPositions.filter(p => !p.occupantDegreeLevel).length },
    { field: 'رابطه استخدامی شاغلین', missingCount: occupiedPositions.filter(p => !p.employmentType).length }
  ].filter(item => item.missingCount > 0);

  return {
    meta: {
      isUsingRealData,
      accessScope,
      datasetScope: datasetScopeLabel,
      totalPositions,
      vacantCount,
      occupiedCount,
      unknownOccupancyCount,
      vacancyRatePercent,
      blockedCount: positions.filter(p => Boolean(p.isOrgStructureBlocked)).length,
      keyPositionCount: positions.filter(p => isKeyNaturePosition(p)).length,
      nearRetirementCount: positions.filter(p => Boolean(p.isNearRetirement)).length,
      retirementDeferralCount: positions.filter(p => Boolean(p.hasRetirementDeferral)).length
    },
    byCompany,
    byManagementTop,
    byJobFamily,
    byJobSubFamilyTop,
    byJobLevel,
    byGrade,
    byDegreeLevel: aggregateBuckets(positions, p => p.degreeLevel || MISSING_DATA_LABEL),
    byAlternativeDegreeLevel: aggregateBuckets(
      positions,
      p => p.alternativeDegreeLevel || MISSING_DATA_LABEL
    ),
    byOccupantDegreeLevel: aggregateSimpleCounts(
      occupiedPositions.map(p => p.occupantDegreeLevel || MISSING_DATA_LABEL)
    ),
    byEmploymentType: aggregateSimpleCounts(
      occupiedPositions.map(p => p.employmentType || MISSING_DATA_LABEL)
    ),
    byOccupantPersonalGrade,
    byProvince: aggregateBuckets(positions, p => p.province || MISSING_DATA_LABEL),
    byRegionTop: aggregateBuckets(positions, p => p.regionName || MISSING_DATA_LABEL, 20),
    byGenderRequirement: aggregateBuckets(
      positions,
      p => p.genderRequirement || MISSING_DATA_LABEL
    ),
    byRotational: aggregateBuckets(positions, p =>
      p.isRotational === null ? MISSING_DATA_LABEL : p.isRotational ? 'اقماری' : 'غیراقماری'
    ),
    byShiftWork: aggregateBuckets(positions, p =>
      p.isShiftWork === null ? MISSING_DATA_LABEL : p.isShiftWork ? 'نوبتکار' : 'غیرنوبتکار (روزکار)'
    ),
    byRequestStatus: aggregateSimpleCounts(positions.map(p => p.requestStatus)),
    byRecruitmentPlan: aggregateSimpleCounts(
      positions.map(p => p.recruitmentPlan || 'تعیین‌نشده')
    ),
    byPostType: aggregateBuckets(positions, p => {
      if (!p.postType) return 'فاقد کد سمت';
      const info = POST_TYPES.find(pt => pt.code === p.postType);
      return info?.name ? `${p.postType} (${info.name})` : `کد ${p.postType}`;
    }),
    topFieldsOfStudy: aggregateSimpleCounts(fieldTitles, 20),
    missingFieldsCounts,
    matchedQuerySlice: extractQuestionSliceStats(positions, question)
  };
}
