import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Search,
  SendHorizontal,
  CheckCircle2,
  AlertCircle,
  Lock,
  Sparkles,
  Award,
  FileCheck2,
  Scale,
  FileClock,
  MapPin,
  Users,
  Building2,
  Briefcase,
  ChevronDown,
  Check,
  RotateCcw,
  Hash,
  XCircle,
  Trash2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  COMPANIES,
  CompanyCode,
  DEGREE_LEVELS,
  DegreeLevel,
  GENDER_REQUIREMENTS,
  GenderRequirement,
  OIL_JOB_FAMILIES,
  OIL_POSITION_GRADES,
  Position,
  RecruitmentPlan,
  RequestPriority,
  getLevelLabel
} from '../types';
import {
  ALL_PREDEFINED_FIELDS_OF_STUDY,
  FieldOfStudyDef,
  getFieldCode,
  getFieldTitle
} from '../data/fieldsOfStudy';
import {
  IRAN_PROVINCES_CITIES,
  IranCityDivisionItem,
  IranCountyItem,
  OFFICIAL_IRAN_PROVINCES,
  PROVINCE_CAPITALS,
  findIranCounty,
  findProvinceByCity,
  getCitiesByCounty,
  getCitiesByProvince,
  getCityDivisionsByScope,
  getCountiesByProvince,
  getCountyDivisionsByProvince,
  isCityInCounty,
  normalizeProvinceName,
  resolvePositionCountyOptions
} from '../data/iranCities';
import {
  OIL_REGIONS,
  REGION_BY_CODE
} from '../data/regionsData';
import {
  buildHierarchyBreadcrumb,
  getManagementsForCompany,
  getOrganizationsForManagement
} from '../data/organizationHierarchy';
import {
  computeJobFullCode,
  formatPositionGrade,
  getOccupancyBadgeClass,
  getRequestStatusBadgeClass,
  getTodayPersianDate,
  matchesNormalizedSearch,
  normalizeForSearch,
  toEnglishDigits,
  toPersianDigits
} from '../utils/formatters';
import {
  getApprovalStagesForPosition,
  getUserApprovalLevel
} from '../utils/approvalWorkflow';

interface ManualMethodOption {
  value: RecruitmentPlan;
  title: string;
  badgeText: string;
  description: string;
  accentClass: string;
  activeCardClass: string;
  icon: React.FC<{ className?: string }>;
}

const MANUAL_RECRUITMENT_METHODS: ManualMethodOption[] = [
  {
    value: 'جذب نخبگان',
    title: 'جذب نخبگان',
    badgeText: 'نخبگان',
    description: 'جذب استعدادهای برتر، رتبه‌های ممتاز علمی و برگزیدگان بنیاد ملی نخبگان',
    accentClass: 'text-purple-700 bg-purple-100 border-purple-200',
    activeCardClass: 'border-purple-600 bg-purple-50/70 ring-2 ring-purple-500/20',
    icon: Sparkles
  },
  {
    value: 'فراخوان آزمون استخدامی',
    title: 'فراخوان آزمون استخدامی',
    badgeText: 'آزمون استخدامی',
    description: 'تامین نیروی انسانی مورد نیاز از طریق آزمون سراسری استخدامی صنعت نفت',
    accentClass: 'text-blue-700 bg-blue-100 border-blue-200',
    activeCardClass: 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20',
    icon: FileCheck2
  },
  {
    value: 'جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور',
    title: 'جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور',
    badgeText: 'بند (ج) ماده ۸۷',
    description: 'به‌کارگیری و جذب نیروی تخصصی در چارچوب مجوزها و سهمیه‌های قانونی بند (ج) ماده 87 برنامه ششم توسعه کشور',
    accentClass: 'text-rose-700 bg-rose-100 border-rose-200',
    activeCardClass: 'border-rose-600 bg-rose-50/70 ring-2 ring-rose-500/20',
    icon: Scale
  },
  {
    value: 'جذب نیروی قرارداد مدت معین',
    title: 'قرارداد مدت معین',
    badgeText: 'مدت معین',
    description: 'جذب و تامین نیروی متخصص به‌صورت قرارداد مدت معین متناسب با نیاز عملیاتی',
    accentClass: 'text-indigo-700 bg-indigo-100 border-indigo-200',
    activeCardClass: 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20',
    icon: FileClock
  }
];

const CITY_DIVISION_ENTRIES = Object.entries(IRAN_PROVINCES_CITIES)
  .flatMap(([province, cities]) =>
    cities.map(city => ({
      province,
      city,
      norm: normalizeForSearch(city, false),
      normCollapsed: normalizeForSearch(city, true)
    }))
  )
  .sort((a, b) => b.normCollapsed.length - a.normCollapsed.length);

const OIL_REGION_CITY_ALIASES: Array<{ keywords: string[]; province: string; city: string }> = [
  { keywords: ['خارک', 'خارگ', 'بندرخارک'], province: 'بوشهر', city: 'جزیره خارک' },
  { keywords: ['عسلویه', 'پارس جنوبی', 'نخل تقی'], province: 'بوشهر', city: 'عسلویه' },
  { keywords: ['کنگان'], province: 'بوشهر', city: 'بندرکنگان' },
  { keywords: ['سیراف'], province: 'بوشهر', city: 'سیراف' },
  { keywords: ['بندر امام', 'امام خمینی'], province: 'خوزستان', city: 'بندر امام خمینی' },
  { keywords: ['ماهشهر', 'بندرماهشهر', 'بندر ماهشهر'], province: 'خوزستان', city: 'بندر ماهشهر' },
  { keywords: ['بیدبلند', 'بهبهان'], province: 'خوزستان', city: 'بهبهان' },
  { keywords: ['دارخوین'], province: 'خوزستان', city: 'دارخوین' },
  { keywords: ['آزادگان', 'سوسنگرد'], province: 'خوزستان', city: 'سوسنگرد' },
  { keywords: ['یادآوران', 'خرمشهر'], province: 'خوزستان', city: 'خرمشهر' },
  { keywords: ['آغاجاری'], province: 'خوزستان', city: 'آغاجاری' },
  { keywords: ['مسجدسلیمان'], province: 'خوزستان', city: 'مسجدسلیمان' },
  { keywords: ['امیدیه'], province: 'خوزستان', city: 'امیدیه' },
  { keywords: ['آبادان'], province: 'خوزستان', city: 'آبادان' },
  { keywords: ['اهواز', 'نفتخیز جنوب', 'مناطق نفتخیز'], province: 'خوزستان', city: 'اهواز' },
  { keywords: ['لاوان'], province: 'هرمزگان', city: 'جزیره لاوان' },
  { keywords: ['سیری'], province: 'هرمزگان', city: 'جزیره سیری' },
  { keywords: ['تازیان', 'بندرعباس', 'بندر عباس'], province: 'هرمزگان', city: 'بندر عباس' },
  { keywords: ['قشم'], province: 'هرمزگان', city: 'قشم' },
  { keywords: ['گچساران'], province: 'کهگیلویه و بویراحمد', city: 'گچساران' },
  { keywords: ['خانگیران', 'سرخس'], province: 'خراسان رضوی', city: 'سرخس' },
  { keywords: ['شازند'], province: 'مرکزی', city: 'شازند' },
  { keywords: ['اراک'], province: 'مرکزی', city: 'اراک' },
  { keywords: ['فلات قاره'], province: 'بوشهر', city: 'جزیره خارک' },
  { keywords: ['ستاد وزارت نفت', 'تهران'], province: 'تهران', city: 'تهران' }
];

const findCityInDivisions = (
  rawText?: string | null,
  preferredProvince?: string
): { province: string; city: string } | null => {
  if (!rawText) return null;
  const textNorm = normalizeForSearch(rawText, false);
  const textCollapsed = normalizeForSearch(rawText, true);
  if (!textCollapsed) return null;

  const prefProv = normalizeProvinceName(preferredProvince);
  const candidates = prefProv
    ? [
        ...CITY_DIVISION_ENTRIES.filter(e => e.province === prefProv),
        ...CITY_DIVISION_ENTRIES.filter(e => e.province !== prefProv)
      ]
    : CITY_DIVISION_ENTRIES;

  // 1. Exact match against official city names
  const exact = candidates.find(
    c => c.norm === textNorm || c.normCollapsed === textCollapsed
  );
  if (exact) return { province: exact.province, city: exact.city };

  // 2. Oil hub / operational region aliases verified against official divisions
  for (const alias of OIL_REGION_CITY_ALIASES) {
    if (
      alias.keywords.some(kw => {
        const kwCollapsed = normalizeForSearch(kw, true);
        return kwCollapsed && textCollapsed.includes(kwCollapsed);
      })
    ) {
      const provCities = getCitiesByProvince(alias.province);
      if (provCities.includes(alias.city)) {
        return { province: alias.province, city: alias.city };
      }
    }
  }

  // 3. Substring match against official cities (longest city name first, min 3 chars)
  const substr = candidates.find(
    c => c.normCollapsed.length >= 3 && textCollapsed.includes(c.normCollapsed)
  );
  if (substr) return { province: substr.province, city: substr.city };

  return null;
};

const resolveGeoFromRegionAndDivisions = (input: {
  serviceProvince?: string;
  serviceCity?: string;
  regionCode?: string;
  regionName?: string;
  location?: string;
  province?: string;
  department?: string;
}): { province: string; city: string; regionLabel: string } => {
  const regionByCode = input.regionCode ? REGION_BY_CODE.get(input.regionCode.trim())?.[0]?.name : undefined;
  const effectiveRegionName = (input.regionName || regionByCode || '').trim();

  // Check if saved serviceCity + serviceProvince are already valid
  const savedProv = normalizeProvinceName(input.serviceProvince) || findProvinceByCity(input.serviceCity);
  if (savedProv && input.serviceCity) {
    const validCity = getCitiesByProvince(savedProv).find(
      c => normalizeForSearch(c, true) === normalizeForSearch(input.serviceCity, true)
    );
    if (validCity) {
      return {
        province: savedProv,
        city: validCity,
        regionLabel: effectiveRegionName || input.location || validCity
      };
    }
  }

  const baseProv = normalizeProvinceName(input.province);

  // Resolve primarily from regionName -> location -> department -> serviceCity
  const sources = [effectiveRegionName, input.location, input.department, input.serviceCity];
  for (const src of sources) {
    const found = findCityInDivisions(src, baseProv);
    if (found) {
      return {
        province: found.province,
        city: found.city,
        regionLabel: effectiveRegionName || input.location || found.city
      };
    }
  }

  // Check if any official province name appears in province / regionName / location / department
  const provSources = [baseProv, effectiveRegionName, input.location, input.department];
  for (const src of provSources) {
    if (!src) continue;
    const srcCollapsed = normalizeForSearch(src, true);
    const matchedProv = OFFICIAL_IRAN_PROVINCES.find(p =>
      srcCollapsed.includes(normalizeForSearch(p, true))
    );
    if (matchedProv) {
      const cities = getCitiesByProvince(matchedProv);
      const cap = PROVINCE_CAPITALS[matchedProv];
      return {
        province: matchedProv,
        city: cap && cities.includes(cap) ? cap : cities[0] || '',
        regionLabel: effectiveRegionName || matchedProv
      };
    }
  }

  return {
    province: 'تهران',
    city: 'تهران',
    regionLabel: effectiveRegionName || 'تهران'
  };
};

const synthesizeAutoPositionTitle = (
  posNumber: string,
  jobLevelCode: string,
  jobSubFamilyName: string,
  jobFamilyName: string,
  unitName: string
): string => {
  if (!posNumber) return '';
  const prefixesByLevel: Record<string, string[]> = {
    '0': ['کارور', 'متصدی عملیات', 'اپراتور'],
    '1': ['کارشناس', 'متخصص اجرایی', 'کاردان فنی'],
    '2': ['کارشناس تخصصی', 'مهندس', 'تحلیل‌گر'],
    '3': ['کارشناس ارشد', 'مهندس ارشد', 'مسئول فنی'],
    '4': ['سرپرست', 'مهندس ارشد پروژه', 'مسئول واحد'],
    '5': ['رئیس اداره', 'رئیس', 'مدیر عملیاتی'],
    '8': ['مشاور تخصصی', 'مسئول طرح ویژه'],
    '9': ['مسئول اجرایی', 'متصدی امور عمومی']
  };
  let seed = 0;
  for (let i = 0; i < posNumber.length; i += 1) {
    seed = (seed * 31 + posNumber.charCodeAt(i)) >>> 0;
  }
  const prefixes = prefixesByLevel[jobLevelCode] || ['کارشناس', 'کارشناس ارشد', 'مهندس', 'سرپرست'];
  const prefix = prefixes[seed % prefixes.length];
  const subject = jobSubFamilyName || jobFamilyName || 'امور تخصصی';
  return unitName ? `${prefix} ${subject} (${unitName})` : `${prefix} ${subject}`;
};

export const ManualRecruitmentRequestModal: React.FC = () => {
  const {
    isManualRequestModalOpen,
    setIsManualRequestModalOpen,
    positions,
    currentUser,
    users,
    submitRecruitmentRequest,
    rejectRecruitmentRequest,
    requestRemovalFromRecruitmentNeed,
    updateRequestStatus,
    addPosition
  } = useApp();

  // Position lookup / manual number entry
  const [positionNumberInput, setPositionNumberInput] = useState<string>('');
  const [isPosDropdownOpen, setIsPosDropdownOpen] = useState<boolean>(false);
  const posDropdownRef = useRef<HTMLDivElement>(null);

  // Selected recruitment method (1 of the 4 allowed methods)
  const [selectedMethod, setSelectedMethod] = useState<RecruitmentPlan>('جذب نخبگان');

  // Manual position attributes (used when positionNumber does not exist yet in positions)
  const defaultCompany: CompanyCode = currentUser.company || 'NIOC';
  const [manualTitle, setManualTitle] = useState<string>('');
  const [isManualTitleEdited, setIsManualTitleEdited] = useState<boolean>(false);
  const [manualCompany, setManualCompany] = useState<CompanyCode>(defaultCompany);
  const [manualManagement, setManualManagement] = useState<string>('');
  const [manualOrganization, setManualOrganization] = useState<string>('');
  const [manualGrade, setManualGrade] = useState<string>('14');
  const [manualJobFamilyCode, setManualJobFamilyCode] = useState<string>(OIL_JOB_FAMILIES[0]?.familyCode || '10');
  const [manualJobSubFamilyCode, setManualJobSubFamilyCode] = useState<string>(
    OIL_JOB_FAMILIES[0]?.subFamilies[0]?.subFamilyCode || '12'
  );
  const [manualJobLevelCode, setManualJobLevelCode] = useState<string>('2');
  const [manualRegionCode, setManualRegionCode] = useState<string>('');
  const [manualRegionName, setManualRegionName] = useState<string>('');

  // Request fields (both existing and new manual positions)
  const [proposedDegreeLevel, setProposedDegreeLevel] = useState<DegreeLevel>('کارشناسی');
  const [proposedFieldCode1, setProposedFieldCode1] = useState<string>(
    ALL_PREDEFINED_FIELDS_OF_STUDY[0]?.code || ''
  );
  const [isFieldDropdownOpen, setIsFieldDropdownOpen] = useState<boolean>(false);
  const [fieldSearchQuery, setFieldSearchQuery] = useState<string>('');
  const fieldDropdownRef = useRef<HTMLDivElement>(null);

  const [serviceProvince, setServiceProvince] = useState<string>('');
  const [serviceCounty, setServiceCounty] = useState<string>('');
  const [serviceCity, setServiceCity] = useState<string>('');
  const [isLocationAutoFilled, setIsLocationAutoFilled] = useState<boolean>(false);
  const [autoLocationSource, setAutoLocationSource] = useState<string>('');
  const [isCountyDropdownOpen, setIsCountyDropdownOpen] = useState<boolean>(false);
  const [countySearchQuery, setCountySearchQuery] = useState<string>('');
  const countyDropdownRef = useRef<HTMLDivElement>(null);
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState<boolean>(false);
  const [citySearchQuery, setCitySearchQuery] = useState<string>('');
  const cityDropdownRef = useRef<HTMLDivElement>(null);
  const formBodyRef = useRef<HTMLDivElement>(null);

  const [desiredGender, setDesiredGender] = useState<GenderRequirement>('زن یا مرد');
  const [priority, setPriority] = useState<RequestPriority>('عادی');
  const [notes, setNotes] = useState<string>('');

  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [showRejectConfirm, setShowRejectConfirm] = useState<boolean>(false);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [showRemoveNeedConfirm, setShowRemoveNeedConfirm] = useState<boolean>(false);
  const [removeNeedReason, setRemoveNeedReason] = useState<string>('');
  const [submittedSummary, setSubmittedSummary] = useState<{
    positionNumber: string;
    title: string;
    methodLabel: string;
    isNewPosition: boolean;
    companyName: string;
  } | null>(null);

  const normalizedPosNumber = useMemo(
    () =>
      toEnglishDigits(positionNumberInput)
        .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
        .trim(),
    [positionNumberInput]
  );

  const scopedPositionsPool = useMemo(() => {
    if (currentUser.role === 'manager' && currentUser.company) {
      return positions.filter(p => p.company === currentUser.company);
    }
    return positions;
  }, [positions, currentUser.role, currentUser.company]);

  const matchedPosition = useMemo<Position | null>(() => {
    if (!normalizedPosNumber) return null;
    const normalizeCode = (val: string) =>
      toEnglishDigits(val)
        .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
        .trim()
        .toLowerCase();

    const targetLower = normalizeCode(normalizedPosNumber);
    const exactMatch = scopedPositionsPool.find(p => normalizeCode(p.positionNumber) === targetLower);
    if (exactMatch) return exactMatch;

    if (/^\d{5,}$/.test(targetLower)) {
      const targetNoLeadingZeros = targetLower.replace(/^0+/, '');
      const candidates = scopedPositionsPool.filter(p => {
        const pNorm = normalizeCode(p.positionNumber);
        return /^\d+$/.test(pNorm) && pNorm.replace(/^0+/, '') === targetNoLeadingZeros;
      });
      if (candidates.length === 1) return candidates[0];
    }

    return null;
  }, [normalizedPosNumber, scopedPositionsPool]);

  const isExistingPosition = Boolean(matchedPosition);
  const hasPositionNumber = normalizedPosNumber.length > 0;

  const availableManagements = useMemo(
    () => getManagementsForCompany(manualCompany),
    [manualCompany]
  );

  const availableOrganizations = useMemo(
    () => (manualManagement ? getOrganizationsForManagement(manualCompany, manualManagement) : []),
    [manualCompany, manualManagement]
  );

  const currentJobFamily = useMemo(
    () => OIL_JOB_FAMILIES.find(f => f.familyCode === manualJobFamilyCode) || OIL_JOB_FAMILIES[0],
    [manualJobFamilyCode]
  );

  const currentSubFamily = useMemo(
    () =>
      currentJobFamily?.subFamilies.find(sf => sf.subFamilyCode === manualJobSubFamilyCode) ||
      currentJobFamily?.subFamilies[0],
    [currentJobFamily, manualJobSubFamilyCode]
  );

  const availableJobLevels = useMemo(() => {
    const lvls = currentSubFamily?.levels || [1, 2, 3];
    return lvls.map(n => String(n));
  }, [currentSubFamily]);

  const positionSuggestions = useMemo(() => {
    const q = positionNumberInput.trim();
    if (!q) {
      return scopedPositionsPool.filter(p => !p.isOrgStructureBlocked).slice(0, 25);
    }

    return scopedPositionsPool
      .filter(p => {
        if (matchesNormalizedSearch(p.positionNumber, q)) return true;
        return matchesNormalizedSearch(p.title, q) || matchesNormalizedSearch(p.department, q);
      })
      .slice(0, 30);
  }, [positionNumberInput, scopedPositionsPool]);

  const filteredFields = useMemo(() => {
    const q = fieldSearchQuery.trim().toLowerCase();
    const qEn = toEnglishDigits(q);
    if (!q) return ALL_PREDEFINED_FIELDS_OF_STUDY;
    return ALL_PREDEFINED_FIELDS_OF_STUDY.filter(
      f =>
        f.title.toLowerCase().includes(q) ||
        f.code.includes(qEn) ||
        toPersianDigits(f.code).includes(q)
    );
  }, [fieldSearchQuery]);

  const normalizedServiceProvince = useMemo(
    () => normalizeProvinceName(serviceProvince),
    [serviceProvince]
  );

  const provinceCounties = useMemo(
    () => (normalizedServiceProvince ? getCountiesByProvince(normalizedServiceProvince) : []),
    [normalizedServiceProvince]
  );

  const countyDivisions = useMemo<IranCountyItem[]>(
    () => getCountyDivisionsByProvince(normalizedServiceProvince),
    [normalizedServiceProvince]
  );

  const filteredCountyDivisions = useMemo(() => {
    const q = countySearchQuery.trim().replace(/^شهرستان\s+/, '');
    if (!q) return countyDivisions;
    return countyDivisions.filter(
      item =>
        matchesNormalizedSearch(item.county, q) ||
        (!normalizedServiceProvince && matchesNormalizedSearch(item.province, q))
    );
  }, [countyDivisions, countySearchQuery, normalizedServiceProvince]);

  const cityDivisions = useMemo<IranCityDivisionItem[]>(
    () => getCityDivisionsByScope(normalizedServiceProvince, serviceCounty),
    [normalizedServiceProvince, serviceCounty]
  );

  const filteredCityDivisions = useMemo(() => {
    const q = citySearchQuery.trim();
    if (!q) return cityDivisions;
    return cityDivisions.filter(
      item =>
        matchesNormalizedSearch(item.city, q) ||
        (!serviceCounty && matchesNormalizedSearch(item.county, q)) ||
        (!normalizedServiceProvince && matchesNormalizedSearch(item.province, q))
    );
  }, [cityDivisions, citySearchQuery, serviceCounty, normalizedServiceProvince]);

  const countyResolution = useMemo(
    () =>
      resolvePositionCountyOptions({
        province: serviceProvince,
        regionName: matchedPosition?.regionName || manualRegionName,
        location:
          matchedPosition?.location ||
          matchedPosition?.serviceCity ||
          serviceCity ||
          manualOrganization ||
          manualManagement
      }),
    [
      serviceProvince,
      matchedPosition?.regionName,
      matchedPosition?.location,
      matchedPosition?.serviceCity,
      manualRegionName,
      serviceCity,
      manualOrganization,
      manualManagement
    ]
  );

  const resetForm = () => {
    const comp: CompanyCode = currentUser.company || 'NIOC';
    const mgts = getManagementsForCompany(comp);
    const firstMgt = mgts[0] || '';
    const orgs = firstMgt ? getOrganizationsForManagement(comp, firstMgt) : [];
    const firstFam = OIL_JOB_FAMILIES[0];
    const firstSub = firstFam?.subFamilies[0];

    setPositionNumberInput('');
    setIsPosDropdownOpen(false);
    setSelectedMethod('جذب نخبگان');
    setManualTitle('');
    setIsManualTitleEdited(false);
    setManualCompany(comp);
    setManualManagement(firstMgt);
    setManualOrganization(orgs[0] || '');
    setManualGrade('14');
    setManualJobFamilyCode(firstFam?.familyCode || '10');
    setManualJobSubFamilyCode(firstSub?.subFamilyCode || '12');
    setManualJobLevelCode(String(firstSub?.levels?.[0] ?? 2));
    setManualRegionCode('');
    setManualRegionName('');
    setProposedDegreeLevel('کارشناسی');
    setProposedFieldCode1(ALL_PREDEFINED_FIELDS_OF_STUDY[0]?.code || '');
    setIsFieldDropdownOpen(false);
    setFieldSearchQuery('');
    setServiceProvince('');
    setServiceCounty('');
    setServiceCity('');
    setIsLocationAutoFilled(false);
    setAutoLocationSource('');
    setIsCountyDropdownOpen(false);
    setCountySearchQuery('');
    setIsCityDropdownOpen(false);
    setCitySearchQuery('');
    setDesiredGender('زن یا مرد');
    setPriority('عادی');
    setNotes('');
    setValidationErrors([]);
    setShowRejectConfirm(false);
    setRejectReason('');
    setShowRemoveNeedConfirm(false);
    setRemoveNeedReason('');
    setSubmittedSummary(null);
  };

  // Initialize form whenever modal opens or active user changes
  useEffect(() => {
    if (isManualRequestModalOpen) {
      resetForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isManualRequestModalOpen, currentUser.personnelCode]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (posDropdownRef.current && !posDropdownRef.current.contains(e.target as Node)) {
        setIsPosDropdownOpen(false);
      }
      if (fieldDropdownRef.current && !fieldDropdownRef.current.contains(e.target as Node)) {
        setIsFieldDropdownOpen(false);
        setFieldSearchQuery('');
      }
      if (countyDropdownRef.current && !countyDropdownRef.current.contains(e.target as Node)) {
        setIsCountyDropdownOpen(false);
        setCountySearchQuery('');
      }
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target as Node)) {
        setIsCityDropdownOpen(false);
        setCitySearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Pre-fill details when matching an existing position
  useEffect(() => {
    if (!matchedPosition) return;

    const existingPlans = matchedPosition.recruitmentPlans?.length
      ? matchedPosition.recruitmentPlans
      : matchedPosition.recruitmentPlan
      ? [matchedPosition.recruitmentPlan]
      : [];
    const allowedMatch = MANUAL_RECRUITMENT_METHODS.find(m => existingPlans.includes(m.value));
    if (allowedMatch) {
      setSelectedMethod(allowedMatch.value);
    }

    setProposedDegreeLevel(matchedPosition.proposedDegreeLevel || matchedPosition.degreeLevel || 'کارشناسی');

    const resolvedField =
      matchedPosition.proposedFieldOfStudyCode1 ||
      getFieldCode(matchedPosition.proposedFieldOfStudy1 || '') ||
      matchedPosition.proposedMajorCode ||
      matchedPosition.fieldOfStudyCode1 ||
      getFieldCode(matchedPosition.fieldOfStudy1 || '') ||
      ALL_PREDEFINED_FIELDS_OF_STUDY[0]?.code ||
      '';
    setProposedFieldCode1(resolvedField);

    const resolvedGeo = resolveGeoFromRegionAndDivisions(matchedPosition);
    setServiceProvince(resolvedGeo.province);
    const normResolvedProv = normalizeProvinceName(resolvedGeo.province);
    const provCounties = normResolvedProv ? getCountiesByProvince(normResolvedProv) : [];
    const savedCounty = (matchedPosition.serviceCounty || '').trim();
    const validSavedCounty = savedCounty && provCounties.includes(savedCounty) ? savedCounty : '';
    setServiceCounty(validSavedCounty);
    if (validSavedCounty) {
      const allowedCities = getCitiesByCounty(normResolvedProv, validSavedCounty);
      const validSavedCity = allowedCities.find(
        c => normalizeForSearch(c, true) === normalizeForSearch(resolvedGeo.city, true)
      );
      setServiceCity(validSavedCity || allowedCities[0] || '');
    } else {
      setServiceCity('');
    }
    setIsCountyDropdownOpen(false);
    setCountySearchQuery('');
    setIsCityDropdownOpen(false);
    setCitySearchQuery('');
    setIsLocationAutoFilled(true);
    setAutoLocationSource(
      matchedPosition.regionName
        ? `منطقه ${matchedPosition.regionName}`
        : resolvedGeo.regionLabel || 'تقسیمات کشوری'
    );

    setDesiredGender(matchedPosition.desiredGender || matchedPosition.genderRequirement || 'زن یا مرد');
    setPriority(
      matchedPosition.requestPriority ||
        (matchedPosition.occupancyStatus === 'بلاتصدی' ? 'فوری' : 'عادی')
    );
    setNotes(matchedPosition.requestNotes || '');
    setShowRejectConfirm(false);
    setRejectReason('');
    setShowRemoveNeedConfirm(false);
    setRemoveNeedReason('');
    setValidationErrors([]);
  }, [matchedPosition]);

  // Auto-generate position title for unregistered position numbers
  useEffect(() => {
    if (matchedPosition) return;
    if (!normalizedPosNumber) {
      if (!isManualTitleEdited) setManualTitle('');
      return;
    }

    if (!isManualTitleEdited) {
      const autoTitle = synthesizeAutoPositionTitle(
        normalizedPosNumber,
        manualJobLevelCode,
        currentSubFamily?.subFamilyName || '',
        currentJobFamily?.familyName || '',
        manualOrganization || manualManagement
      );
      setManualTitle(autoTitle);
    }
  }, [
    normalizedPosNumber,
    matchedPosition,
    isManualTitleEdited,
    manualJobLevelCode,
    currentSubFamily,
    currentJobFamily,
    manualOrganization,
    manualManagement
  ]);

  // Auto-fill province/county/city hint for unregistered position numbers when org/region changes
  useEffect(() => {
    if (matchedPosition) return;
    if (!normalizedPosNumber) return;

    const hierarchyHint = buildHierarchyBreadcrumb({
      management: manualManagement,
      organization: manualOrganization
    });
    const resolvedGeo = resolveGeoFromRegionAndDivisions({
      regionCode: manualRegionCode,
      regionName: manualRegionName,
      department: hierarchyHint || COMPANIES[manualCompany]?.name
    });
    setServiceProvince(resolvedGeo.province);
    const normAutoProv = normalizeProvinceName(resolvedGeo.province);
    const autoProvCounties = normAutoProv ? getCountiesByProvince(normAutoProv) : [];
    const nextValidCounty =
      serviceCounty && autoProvCounties.includes(serviceCounty) ? serviceCounty : '';
    setServiceCounty(nextValidCounty);
    if (nextValidCounty) {
      const allowedCities = getCitiesByCounty(normAutoProv, nextValidCounty);
      const validAutoCity = allowedCities.find(
        c => normalizeForSearch(c, true) === normalizeForSearch(resolvedGeo.city, true)
      );
      setServiceCity(validAutoCity || allowedCities[0] || '');
    } else {
      setServiceCity('');
    }
    setIsLocationAutoFilled(true);
    setAutoLocationSource(
      manualRegionName
        ? `منطقه ${manualRegionName}`
        : manualOrganization || manualManagement || 'تقسیمات کشوری'
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    normalizedPosNumber,
    matchedPosition,
    manualOrganization,
    manualManagement,
    manualRegionCode,
    manualRegionName,
    manualCompany
  ]);

  if (!isManualRequestModalOpen) return null;

  const handleSelectSuggestion = (pos: Position) => {
    const normalized = toEnglishDigits(pos.positionNumber)
      .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .trim();
    setPositionNumberInput(normalized);
    setIsPosDropdownOpen(false);
    setIsManualTitleEdited(false);
    setValidationErrors([]);
  };

  const handleCompanyChange = (newComp: CompanyCode) => {
    setManualCompany(newComp);
    const mgts = getManagementsForCompany(newComp);
    const nextMgt = mgts[0] || '';
    setManualManagement(nextMgt);
    const orgs = nextMgt ? getOrganizationsForManagement(newComp, nextMgt) : [];
    setManualOrganization(orgs[0] || '');
  };

  const handleManagementChange = (newMgt: string) => {
    setManualManagement(newMgt);
    const orgs = newMgt ? getOrganizationsForManagement(manualCompany, newMgt) : [];
    setManualOrganization(orgs[0] || '');
  };

  const handleJobFamilyChange = (famCode: string) => {
    setManualJobFamilyCode(famCode);
    const fam = OIL_JOB_FAMILIES.find(f => f.familyCode === famCode);
    const firstSub = fam?.subFamilies[0];
    setManualJobSubFamilyCode(firstSub?.subFamilyCode || '');
    setManualJobLevelCode(String(firstSub?.levels?.[0] ?? 1));
  };

  const handleSubFamilyChange = (subCode: string) => {
    setManualJobSubFamilyCode(subCode);
    const sub = currentJobFamily?.subFamilies.find(sf => sf.subFamilyCode === subCode);
    if (sub && sub.levels.length > 0 && !sub.levels.map(String).includes(manualJobLevelCode)) {
      setManualJobLevelCode(String(sub.levels[0]));
    }
  };

  const handleProvinceChange = (prov: string) => {
    setServiceProvince(prov);
    setServiceCounty('');
    setServiceCity('');
    setIsCountyDropdownOpen(false);
    setCountySearchQuery('');
    setIsCityDropdownOpen(false);
    setCitySearchQuery('');
    setIsLocationAutoFilled(false);
    setAutoLocationSource('');
    setValidationErrors([]);
  };

  const handleCountyChange = (countyItem: IranCountyItem | null) => {
    if (!countyItem || !countyItem.county) {
      setServiceCounty('');
      setServiceCity('');
      setIsCountyDropdownOpen(false);
      setCountySearchQuery('');
      setIsCityDropdownOpen(false);
      setCitySearchQuery('');
      setValidationErrors([]);
      return;
    }

    const targetProv = normalizeProvinceName(countyItem.province || serviceProvince);
    const targetCounty = countyItem.county;

    setServiceProvince(targetProv);
    setServiceCounty(targetCounty);
    setIsCountyDropdownOpen(false);
    setCountySearchQuery('');
    setIsCityDropdownOpen(false);
    setCitySearchQuery('');
    setIsLocationAutoFilled(false);
    setAutoLocationSource('');
    setValidationErrors([]);

    const nextCities = getCitiesByCounty(targetProv, targetCounty);
    const currentCityStillValid =
      serviceCity && isCityInCounty(targetProv, targetCounty, serviceCity);

    if (currentCityStillValid) {
      return;
    }

    const preferredCitySource =
      matchedPosition?.serviceCity || matchedPosition?.location || '';
    const matchedPreferredCity = preferredCitySource
      ? nextCities.find(
          c => normalizeForSearch(c, true) === normalizeForSearch(preferredCitySource, true)
        )
      : undefined;

    if (matchedPreferredCity) {
      setServiceCity(matchedPreferredCity);
      return;
    }

    const countyCenterCity = nextCities.find(
      c => normalizeForSearch(c, true) === normalizeForSearch(targetCounty, true)
    );
    setServiceCity(countyCenterCity || nextCities[0] || '');
  };

  const handleCityChange = (cityItem: IranCityDivisionItem | null) => {
    if (!cityItem || !cityItem.city) {
      setServiceCity('');
      setIsCityDropdownOpen(false);
      setCitySearchQuery('');
      setValidationErrors([]);
      return;
    }

    setServiceProvince(cityItem.province);
    setServiceCounty(cityItem.county);
    setServiceCity(cityItem.city);
    setIsLocationAutoFilled(false);
    setAutoLocationSource('');
    setIsCityDropdownOpen(false);
    setCitySearchQuery('');
    setIsCountyDropdownOpen(false);
    setCountySearchQuery('');
    setValidationErrors([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];

    if (!hasPositionNumber) {
      errors.push('لطفاً شماره سمت سازمانی معتبر وارد یا انتخاب کنید.');
    }

    if (matchedPosition?.isOrgStructureBlocked) {
      errors.push('این سمت در ساختار سازمانی بلوکه شده است و امکان ثبت درخواست جذب برای آن وجود ندارد.');
    }

    if (!matchedPosition && hasPositionNumber && !manualTitle.trim()) {
      errors.push('عنوان سمت برای شماره سمت جدید الزامی است.');
    }

    if (!serviceProvince) {
      errors.push('انتخاب استان محل خدمت الزامی است.');
    }

    const trimmedCounty = serviceCounty.trim();
    const isValidCounty =
      Boolean(trimmedCounty) &&
      (provinceCounties.length > 0
        ? provinceCounties.includes(trimmedCounty)
        : Boolean(findIranCounty(trimmedCounty)));

    if (!isValidCounty) {
      errors.push(
        serviceProvince
          ? `انتخاب شهرستان محل خدمت متناسب با استان ${serviceProvince} الزامی است.`
          : 'انتخاب شهرستان محل خدمت الزامی است.'
      );
    }

    const trimmedCity = serviceCity.trim();
    const isValidCity =
      Boolean(trimmedCity) &&
      Boolean(serviceProvince) &&
      isValidCounty &&
      isCityInCounty(serviceProvince, trimmedCounty, trimmedCity);

    if (!trimmedCity) {
      errors.push('انتخاب شهر محل خدمت الزامی است.');
    } else if (isValidCounty && !isValidCity) {
      errors.push(
        `شهر انتخاب‌شده (${trimmedCity}) متعلق به شهرستان ${trimmedCounty} در استان ${serviceProvince} نیست. لطفاً شهر متناسب با شهرستان را انتخاب کنید.`
      );
    }

    if (!desiredGender) {
      errors.push('تعیین جنسیت مورد نظر الزامی است.');
    }

    if (!proposedFieldCode1) {
      errors.push('انتخاب رشته تحصیلی پیشنهادی الزامی است.');
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      formBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const activeMethodOption = MANUAL_RECRUITMENT_METHODS.find(m => m.value === selectedMethod);
    const resolvedFieldTitle = getFieldTitle(proposedFieldCode1);

    if (matchedPosition) {
      submitRecruitmentRequest(matchedPosition.id, {
        recruitmentPlan: selectedMethod,
        recruitmentPlans: [selectedMethod],
        priority,
        notes:
          notes.trim() ||
          `ثبت دستی درخواست جذب بر مبنای شماره سمت (${toPersianDigits(normalizedPosNumber)}) به شیوه «${activeMethodOption?.title || selectedMethod}»`,
        proposedDegreeLevel,
        proposedMajor: resolvedFieldTitle,
        proposedFieldOfStudy1: proposedFieldCode1,
        proposedFieldOfStudyCode1: proposedFieldCode1,
        serviceProvince,
        serviceCounty: trimmedCounty,
        serviceCity: trimmedCity,
        desiredGender
      });

      setSubmittedSummary({
        positionNumber: normalizedPosNumber,
        title: matchedPosition.title,
        methodLabel: activeMethodOption?.title || selectedMethod,
        isNewPosition: false,
        companyName: COMPANIES[matchedPosition.company]?.name || matchedPosition.company
      });
    } else {
      const compInfo = COMPANIES[manualCompany];
      const departmentBreadcrumb =
        buildHierarchyBreadcrumb({
          management: manualManagement,
          organization: manualOrganization
        }) || compInfo.name;
      const jobFamName = currentJobFamily?.familyName || 'مدیریت';
      const jobSubName = currentSubFamily?.subFamilyName || 'اجرایی';
      const jobFullCode = computeJobFullCode(manualJobFamilyCode, manualJobSubFamilyCode, manualJobLevelCode);
      const requestNoteText =
        notes.trim() ||
        `ثبت دستی سمت و درخواست جذب بر مبنای شماره سمت (${toPersianDigits(normalizedPosNumber)}) به شیوه «${activeMethodOption?.title || selectedMethod}»`;

      addPosition({
        positionNumber: normalizedPosNumber,
        title: manualTitle.trim(),
        company: manualCompany,
        companyName: compInfo.name,
        management: manualManagement || undefined,
        organization: manualOrganization || undefined,
        department: departmentBreadcrumb,
        province: serviceProvince,
        regionCode: manualRegionCode || '101',
        regionName: manualRegionName || trimmedCity || serviceProvince,
        genderRequirement: desiredGender,
        desiredGender,
        location: trimmedCity,
        serviceProvince,
        serviceCounty: trimmedCounty,
        serviceCity: trimmedCity,
        occupancyStatus: 'بلاتصدی',
        vacantDate: getTodayPersianDate(),
        recruitmentPlan: selectedMethod,
        recruitmentPlans: [selectedMethod],
        grade: manualGrade,
        isRotational: false,
        isShiftWork: false,
        supervisorTitle: '',
        degreeLevel: proposedDegreeLevel,
        fieldOfStudy1: proposedFieldCode1,
        fieldOfStudyCode1: proposedFieldCode1,
        alternativeDegreeLevel: 'فاقد جایگزین',
        proposedDegreeLevel,
        proposedMajorPlanning: proposedFieldCode1,
        proposedMajorCode: proposedFieldCode1,
        proposedFieldOfStudy1: proposedFieldCode1,
        proposedFieldOfStudyCode1: proposedFieldCode1,
        jobGroupingReview: 'تایید شده',
        jobFamilyCode: manualJobFamilyCode,
        jobFamilyName: jobFamName,
        jobSubFamilyCode: manualJobSubFamilyCode,
        jobSubFamilyName: jobSubName,
        jobLevelCode: manualJobLevelCode,
        jobFullCode,
        isOrgStructureBlocked: false,
        requestStatus: 'در انتظار تایید رئیس برنامه‌ریزی',
        requestPriority: priority,
        requestDate: getTodayPersianDate(),
        requestNotes: requestNoteText,
        requestedByPersonnelCode: currentUser.personnelCode,
        requestedByName: currentUser.name
      });

      setSubmittedSummary({
        positionNumber: normalizedPosNumber,
        title: manualTitle.trim(),
        methodLabel: activeMethodOption?.title || selectedMethod,
        isNewPosition: true,
        companyName: compInfo.name
      });
    }
  };

  const selectedFieldTitle = getFieldTitle(proposedFieldCode1);
  const selectedMethodInfo = MANUAL_RECRUITMENT_METHODS.find(m => m.value === selectedMethod);

  const activeCompanyCode = matchedPosition ? matchedPosition.company : manualCompany;
  const activeCompanyInfo = COMPANIES[activeCompanyCode];
  const currentRequestStatus = matchedPosition ? matchedPosition.requestStatus : 'بدون درخواست';
  const userApprovalLevel = getUserApprovalLevel(currentUser);
  const isPlanningHead = userApprovalLevel === 'planning_head';
  const isDeputy = userApprovalLevel === 'deputy';
  const isRemovalPending = currentRequestStatus === 'درخواست حذف از نیاز جذب';
  const isStage1Completed =
    currentRequestStatus === 'تایید رئیس برنامه‌ریزی' ||
    currentRequestStatus === 'تایید مدیر منابع انسانی' ||
    currentRequestStatus === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی' ||
    currentRequestStatus === 'در حال اجرای فرایند جذب' ||
    currentRequestStatus === 'تکمیل جذب';
  const isFinalApproved =
    currentRequestStatus === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی' ||
    currentRequestStatus === 'در حال اجرای فرایند جذب' ||
    currentRequestStatus === 'تکمیل جذب';
  const isBlockedPosition = Boolean(matchedPosition?.isOrgStructureBlocked);
  const isActionButtonsActive = !isBlockedPosition;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full text-right overflow-hidden my-6 max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md">
              <SendHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">ثبت دستی درخواست جذب بر مبنای شماره سمت</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  ۴ شیوه ویژه
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsManualRequestModalOpen(false)}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="بستن پنجره"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Confirmation View */}
        {submittedSummary ? (
          <div className="p-6 sm:p-8 space-y-5 overflow-y-auto">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="text-center space-y-1.5">
              <h4 className="text-lg font-bold text-slate-900">
                درخواست جذب دستی با موفقیت ثبت شد
              </h4>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                {submittedSummary.isNewPosition
                  ? 'سمت جدید به همراه درخواست جذب به مرحله اول گردش کار (در انتظار تایید رئیس برنامه‌ریزی) ارسال شد.'
                  : 'درخواست جذب برای سمت انتخاب‌شده به مرحله اول گردش کار (در انتظار تایید رئیس برنامه‌ریزی) ارسال شد.'}
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">شماره سمت:</span>
                <span className="font-vazir-fd font-bold text-slate-900 tracking-wider">
                  {toPersianDigits(submittedSummary.positionNumber)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">عنوان سمت:</span>
                <span className="font-bold text-slate-900">{submittedSummary.title}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">شرکت:</span>
                <span className="font-medium text-slate-800">{submittedSummary.companyName}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">شیوه جذب انتخاب‌شده:</span>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold">
                  {submittedSummary.methodLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">اقدام‌کننده:</span>
                <span className="font-medium text-slate-800">
                  {currentUser.name} ({toPersianDigits(currentUser.personnelCode)})
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>ثبت درخواست دستی دیگر</span>
              </button>
              <button
                type="button"
                onClick={() => setIsManualRequestModalOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors shadow-sm"
              >
                بستن و مشاهده جدول
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div ref={formBodyRef} className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1">
              {/* Validation Banner */}
              {validationErrors.length > 0 && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-xs text-rose-800 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>لطفاً موارد زیر را بررسی کنید:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 pr-1">
                    {validationErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Section 1: Position Number Entry & Automatic Title Display */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                      ۱
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">
                      ورود شماره سمت و نمایش خودکار عنوان سمت
                    </h4>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                  {/* Position Number Input & Quick Suggestions */}
                  <div ref={posDropdownRef} className="relative">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      شماره سمت سازمانی <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <Hash className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
                      <input
                        type="text"
                        value={positionNumberInput}
                        onFocus={() => setIsPosDropdownOpen(true)}
                        onChange={e => {
                          const nextVal = e.target.value;
                          setPositionNumberInput(nextVal);
                          setValidationErrors([]);
                          const nextNorm = toEnglishDigits(nextVal)
                            .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
                            .trim()
                            .toLowerCase();
                          const hasExact = Boolean(
                            nextNorm &&
                              scopedPositionsPool.some(
                                p =>
                                  toEnglishDigits(p.positionNumber)
                                    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
                                    .trim()
                                    .toLowerCase() === nextNorm
                              )
                          );
                          setIsPosDropdownOpen(!hasExact);
                        }}
                        placeholder="شماره سمت را وارد یا جستجو کنید..."
                        className="w-full pr-9 pl-24 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none bg-white font-vazir-fd"
                        dir="rtl"
                      />
                      <div className="absolute left-2 flex items-center gap-1">
                        {positionNumberInput && (
                          <button
                            type="button"
                            onClick={() => {
                              setPositionNumberInput('');
                              setIsManualTitleEdited(false);
                              setIsPosDropdownOpen(true);
                            }}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
                            title="پاک کردن شماره سمت"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsPosDropdownOpen(prev => !prev)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                        >
                          <Search className="w-3.5 h-3.5" />
                          <span>فهرست</span>
                        </button>
                      </div>
                    </div>

                    {/* Quick Suggestions Dropdown */}
                    {isPosDropdownOpen && positionSuggestions.length > 0 && (
                      <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-30 max-h-60 overflow-y-auto divide-y divide-slate-100">
                        <div className="px-3 py-1.5 bg-slate-50 text-[11px] font-semibold text-slate-500 flex items-center justify-between sticky top-0">
                          <span>انتخاب سریع از سمت‌های موجود در سامانه</span>
                          <span>{toPersianDigits(positionSuggestions.length)} مورد</span>
                        </div>
                        {positionSuggestions.map(p => {
                          const occ = getOccupancyBadgeClass(p.occupancyStatus);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => handleSelectSuggestion(p)}
                              className="w-full px-3 py-2.5 text-right hover:bg-emerald-50/70 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-vazir-fd text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                                    {toPersianDigits(p.positionNumber)}
                                  </span>
                                  <span className="text-xs font-bold text-slate-800 truncate">
                                    {p.title}
                                  </span>
                                  {p.isOrgStructureBlocked && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-bold">
                                      <Lock className="w-2.5 h-2.5" />
                                      بلوکه
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {COMPANIES[p.company]?.shortName} — {p.department}
                                </div>
                              </div>
                              <span className={`text-[10px] px-2 py-0.5 rounded border shrink-0 font-semibold ${occ.bg}`}>
                                {p.occupancyStatus}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Automatic Position Title Display / Input */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        عنوان سمت سازمانی <span className="text-rose-600">*</span>
                      </label>
                      {matchedPosition ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                          عنوان صحیح از سامانه
                        </span>
                      ) : hasPositionNumber ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200">
                            {isManualTitleEdited ? 'ویرایش دستی عنوان' : 'تکمیل خودکار متناسب با شماره سمت'}
                          </span>
                          {isManualTitleEdited && (
                            <button
                              type="button"
                              onClick={() => setIsManualTitleEdited(false)}
                              className="text-[10px] font-semibold text-indigo-700 hover:text-indigo-900 underline"
                            >
                              بازنشانی
                            </button>
                          )}
                        </div>
                      ) : null}
                    </div>

                    {matchedPosition ? (
                      <div className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-emerald-300 bg-emerald-50/70 text-slate-900 font-bold flex items-center justify-between gap-2 min-h-[42px]">
                        <span className="truncate" title={matchedPosition.title}>
                          {matchedPosition.title}
                        </span>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={manualTitle}
                        disabled={!hasPositionNumber}
                        onChange={e => {
                          setManualTitle(e.target.value);
                          setIsManualTitleEdited(true);
                          setValidationErrors([]);
                        }}
                        placeholder="پس از ورود شماره سمت، عنوان سمت خودکار نمایش داده می‌شود..."
                        className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none bg-white disabled:bg-slate-50 disabled:text-slate-400 font-medium"
                      />
                    )}
                  </div>
                </div>

                {/* Case A: Matched Existing Position Card */}
                {matchedPosition && (
                  <div
                    className={`rounded-xl border p-4 space-y-3 ${
                      matchedPosition.isOrgStructureBlocked
                        ? 'bg-rose-50/70 border-rose-300'
                        : 'bg-emerald-50/50 border-emerald-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                              matchedPosition.isOrgStructureBlocked
                                ? 'bg-rose-100 text-rose-800 border-rose-300'
                                : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            }`}
                          >
                            {matchedPosition.isOrgStructureBlocked
                              ? 'سمت شناسایی شد (بلوکه ساختار سازمانی)'
                              : 'سمت در سامانه شناسایی شد'}
                          </span>
                          <span className="font-vazir-fd text-xs font-bold text-slate-700">
                            {toPersianDigits(matchedPosition.positionNumber)}
                          </span>
                        </div>
                        <h5 className="text-sm font-bold text-slate-900 mt-1.5">
                          {matchedPosition.title}
                        </h5>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded border font-semibold ${
                            getOccupancyBadgeClass(matchedPosition.occupancyStatus).bg
                          }`}
                        >
                          {matchedPosition.occupancyStatus}
                        </span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded font-semibold ${
                            getRequestStatusBadgeClass(matchedPosition.requestStatus).bg
                          }`}
                        >
                          {matchedPosition.requestStatus}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-700 pt-1 border-t border-slate-200/70">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">
                          <strong className="text-slate-900">شرکت:</strong>{' '}
                          {COMPANIES[matchedPosition.company]?.shortName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          <strong className="text-slate-900">پایه سمت:</strong>{' '}
                          {formatPositionGrade(matchedPosition.grade)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-vazir-fd">
                          <strong className="text-slate-900">خانواده و زیر خانواده:</strong>{' '}
                          {[matchedPosition.jobFamilyName, matchedPosition.jobSubFamilyName]
                            .filter(Boolean)
                            .join(' / ') || toPersianDigits(matchedPosition.jobFullCode)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                      <div>
                        <strong className="text-slate-800">واحد سازمانی:</strong> {matchedPosition.department}
                      </div>
                      {(matchedPosition.regionName || matchedPosition.province) && (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-emerald-200 text-emerald-800 font-semibold">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>
                            منطقه محل خدمت:{' '}
                            {matchedPosition.regionName || matchedPosition.province}
                            {matchedPosition.regionCode ? ` (${toPersianDigits(matchedPosition.regionCode)})` : ''}
                          </span>
                        </div>
                      )}
                    </div>

                    {matchedPosition.isOrgStructureBlocked && (
                      <div className="flex items-center gap-2 bg-rose-100/90 border border-rose-300 text-rose-900 rounded-lg p-2.5 text-xs font-semibold">
                        <Lock className="w-4 h-4 text-rose-700 shrink-0" />
                        <span>
                          این سمت در ساختار سازمانی بلوکه شده است و مطابق ضوابط، امکان ثبت درخواست جذب برای آن وجود ندارد.
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Case B: New Manual Position Number */}
                {hasPositionNumber && !isExistingPosition && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-indigo-600" />
                        ثبت دستی سمت جدید با شماره {toPersianDigits(normalizedPosNumber)}
                      </span>
                      <span className="text-[11px] text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded font-medium">
                        در فهرست فعلی یافت نشد — ایجاد همزمان سمت و درخواست
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          شرکت اصلی
                        </label>
                        <select
                          value={manualCompany}
                          disabled={currentUser.role === 'manager' && Boolean(currentUser.company)}
                          onChange={e => handleCompanyChange(e.target.value as CompanyCode)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-indigo-500 outline-none bg-white disabled:bg-slate-100"
                        >
                          {(Object.keys(COMPANIES) as CompanyCode[]).map(code => (
                            <option key={code} value={code}>
                              {COMPANIES[code].name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          مدیریت / شرکت فرعی
                        </label>
                        <select
                          value={manualManagement}
                          onChange={e => handleManagementChange(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-indigo-500 outline-none bg-white"
                        >
                          {availableManagements.length === 0 ? (
                            <option value="">ستاد / عمومی</option>
                          ) : (
                            availableManagements.map(m => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))
                          )}
                        </select>
                      </div>

                      {availableOrganizations.length > 0 && (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            واحد / سازمان
                          </label>
                          <select
                            value={manualOrganization}
                            onChange={e => setManualOrganization(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-indigo-500 outline-none bg-white"
                          >
                            {availableOrganizations.map(org => (
                              <option key={org} value={org}>
                                {org}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          پایه سمت سازمانی
                        </label>
                        <select
                          value={manualGrade}
                          onChange={e => setManualGrade(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-indigo-500 outline-none bg-white font-vazir-fd"
                        >
                          {OIL_POSITION_GRADES.map(g => (
                            <option key={g} value={g}>
                              پایه {toPersianDigits(g)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          خانواده شغلی
                        </label>
                        <select
                          value={manualJobFamilyCode}
                          onChange={e => handleJobFamilyChange(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-indigo-500 outline-none bg-white"
                        >
                          {OIL_JOB_FAMILIES.map(f => (
                            <option key={f.familyCode} value={f.familyCode}>
                              {toPersianDigits(f.familyCode)} — {f.familyName}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          زیرخانواده شغلی و سطح
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={manualJobSubFamilyCode}
                            onChange={e => handleSubFamilyChange(e.target.value)}
                            className="flex-1 min-w-0 px-2.5 py-2 text-xs rounded-lg border border-slate-300 focus:border-indigo-500 outline-none bg-white"
                          >
                            {(currentJobFamily?.subFamilies || []).map(sf => (
                              <option key={sf.subFamilyCode} value={sf.subFamilyCode}>
                                {sf.subFamilyName}
                              </option>
                            ))}
                          </select>
                          <select
                            value={manualJobLevelCode}
                            onChange={e => setManualJobLevelCode(e.target.value)}
                            className="w-28 px-2 py-2 text-xs rounded-lg border border-slate-300 focus:border-indigo-500 outline-none bg-white"
                            title={getLevelLabel(manualJobLevelCode)}
                          >
                            {availableJobLevels.map(lvl => (
                              <option key={lvl} value={lvl}>
                                سطح {toPersianDigits(lvl)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          منطقه جغرافیایی محل خدمت سمت (برای تطبیق خودکار با تقسیمات کشوری)
                        </label>
                        <select
                          value={manualRegionCode ? `${manualRegionCode}::${manualRegionName}` : ''}
                          onChange={e => {
                            const val = e.target.value;
                            if (!val) {
                              setManualRegionCode('');
                              setManualRegionName('');
                              return;
                            }
                            const [code, ...rest] = val.split('::');
                            setManualRegionCode(code);
                            setManualRegionName(rest.join('::'));
                          }}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-indigo-500 outline-none bg-white"
                        >
                          <option value="">تشخیص خودکار بر اساس واحد سازمانی...</option>
                          {OIL_REGIONS.slice(0, 180).map((reg, idx) => (
                            <option key={`${reg.code}-${reg.name}-${idx}`} value={`${reg.code}::${reg.name}`}>
                              {reg.name} (کد منطقه: {toPersianDigits(reg.code)})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Section 2: Choose 1 of the 4 Recruitment Methods */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                      ۲
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">
                      درخواست جذب نیرو از طریق:
                    </h4>
                  </div>
                  {selectedMethodInfo && (
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${selectedMethodInfo.accentClass}`}>
                      انتخاب‌شده: {selectedMethodInfo.title}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {MANUAL_RECRUITMENT_METHODS.map(method => {
                    const Icon = method.icon;
                    const isSelected = selectedMethod === method.value;
                    return (
                      <button
                        key={method.value}
                        type="button"
                        onClick={() => setSelectedMethod(method.value)}
                        className={`text-right p-3.5 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                          isSelected
                            ? method.activeCardClass
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${method.accentClass}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">{method.title}</span>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                            {method.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Section 3: Request Specifications */}
              <section className="space-y-3.5">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                    ۳
                  </span>
                  <h4 className="text-sm font-bold text-slate-900">
                    مشخصات تکمیلی درخواست جذب
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  {/* Degree Level */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      مقطع تحصیلی پیشنهادی جذب
                    </label>
                    <select
                      value={proposedDegreeLevel}
                      onChange={e => setProposedDegreeLevel(e.target.value as DegreeLevel)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-emerald-500 outline-none bg-white"
                    >
                      {DEGREE_LEVELS.map(deg => (
                        <option key={deg} value={deg}>
                          {deg}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Field of Study Combobox */}
                  <div ref={fieldDropdownRef} className="relative">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      رشته تحصیلی پیشنهادی <span className="text-rose-600">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsFieldDropdownOpen(prev => !prev)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-right flex items-center justify-between gap-2 hover:border-slate-400"
                    >
                      <span className="truncate text-slate-800">
                        {selectedFieldTitle || 'انتخاب رشته تحصیلی...'}
                      </span>
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>

                    {isFieldDropdownOpen && (
                      <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden">
                        <div className="p-2 border-b border-slate-100">
                          <input
                            type="text"
                            value={fieldSearchQuery}
                            onChange={e => setFieldSearchQuery(e.target.value)}
                            placeholder="جستجوی نام یا کد رشته..."
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 outline-none focus:border-emerald-500"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto divide-y divide-slate-50">
                          {filteredFields.slice(0, 40).map((item: FieldOfStudyDef) => {
                            const active = item.code === proposedFieldCode1;
                            return (
                              <button
                                key={item.code}
                                type="button"
                                onClick={() => {
                                  setProposedFieldCode1(item.code);
                                  setIsFieldDropdownOpen(false);
                                  setFieldSearchQuery('');
                                }}
                                className={`w-full px-3 py-2 text-right text-xs flex items-center justify-between gap-2 hover:bg-emerald-50 ${
                                  active ? 'bg-emerald-50 font-bold text-emerald-800' : 'text-slate-700'
                                }`}
                              >
                                <span className="truncate">{item.title}</span>
                                <span className="font-vazir-fd text-[10px] text-slate-400 shrink-0">
                                  {toPersianDigits(item.code)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Geographic Location: Bidirectional Province <-> County <-> City */}
                  <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {/* Service Province */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" />
                          <span>استان محل خدمت</span>
                          <span className="text-rose-600">*</span>
                        </span>
                        {isLocationAutoFilled && (
                          <span
                            className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200"
                            title={autoLocationSource ? `تطبیق خودکار از ${autoLocationSource} و تقسیمات کشوری` : undefined}
                          >
                            تکمیل خودکار
                          </span>
                        )}
                      </label>
                      <select
                        value={serviceProvince}
                        onChange={e => handleProvinceChange(e.target.value)}
                        className={`w-full px-3 py-2 text-xs rounded-lg border focus:border-emerald-500 outline-none ${
                          !serviceProvince && validationErrors.length > 0
                            ? 'border-rose-400 bg-rose-50/40 text-rose-700'
                            : serviceProvince
                            ? 'border-emerald-300 bg-emerald-50/40 font-semibold text-slate-900'
                            : 'border-slate-300 bg-white text-slate-600'
                        }`}
                      >
                        <option value="">همه استان‌ها (انتخاب آزاد)...</option>
                        {OFFICIAL_IRAN_PROVINCES.map(prov => (
                          <option key={prov} value={prov}>
                            {prov}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Service County Combobox (Bidirectional: auto-fills Province & filters City) */}
                    <div ref={countyDropdownRef} className="relative">
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between gap-1.5 flex-wrap">
                        <span>
                          شهرستان محل خدمت <span className="text-rose-600">*</span>
                        </span>
                        <span className="text-[10px] font-medium text-rose-600">الزامی</span>
                      </label>
                      <div className="relative">
                        <button
                          type="button"
                          aria-required={true}
                          onClick={() => {
                            setIsCountyDropdownOpen(prev => !prev);
                            setIsCityDropdownOpen(false);
                            setValidationErrors([]);
                          }}
                          className={`w-full py-2 text-xs rounded-lg border text-right flex items-center justify-between gap-2 hover:border-slate-400 cursor-pointer ${
                            serviceCounty ? 'pr-3 pl-12' : 'px-3'
                          } ${
                            !serviceCounty && validationErrors.length > 0
                              ? 'border-rose-400 bg-rose-50/40 text-rose-700'
                              : serviceCounty
                              ? 'border-emerald-400 bg-white font-semibold text-slate-900'
                              : 'border-slate-300 bg-white text-slate-500'
                          }`}
                        >
                          <span className="truncate">
                            {serviceCounty || (serviceProvince ? `انتخاب شهرستان (${serviceProvince})...` : 'انتخاب شهرستان...')}
                          </span>
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                        {serviceCounty && (
                          <button
                            type="button"
                            onClick={() => handleCountyChange(null)}
                            title="پاک کردن شهرستان و باز کردن انتخاب آزاد شهر"
                            aria-label="پاک کردن شهرستان"
                            className="absolute left-7 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {!serviceCounty && countyResolution.matchedCounties.length > 0 && (
                        <div className="mt-1 flex items-center justify-between gap-1.5 text-[10px] text-slate-600">
                          <span className="truncate">
                            پیشنهاد: <strong className="text-emerald-800">{countyResolution.matchedCounties[0].county}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCountyChange(countyResolution.matchedCounties[0])}
                            className="text-emerald-700 hover:text-emerald-800 font-bold hover:underline shrink-0 cursor-pointer"
                          >
                            انتخاب سریع
                          </button>
                        </div>
                      )}

                      {isCountyDropdownOpen && (
                        <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden">
                          <div className="p-2 border-b border-slate-100">
                            <input
                              type="text"
                              value={countySearchQuery}
                              onChange={e => setCountySearchQuery(e.target.value)}
                              placeholder={
                                serviceProvince
                                  ? `جستجوی شهرستان در استان ${serviceProvince}...`
                                  : 'جستجوی نام شهرستان یا استان...'
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 outline-none focus:border-emerald-500"
                              autoFocus
                            />
                          </div>
                          <div className="max-h-44 overflow-y-auto divide-y divide-slate-50">
                            {filteredCountyDivisions.length === 0 ? (
                              <div className="p-2.5 text-center text-xs text-rose-600 bg-rose-50 space-y-1.5">
                                <div>شهرستانی با این نام {serviceProvince ? 'در استان انتخاب‌شده ' : ''}یافت نشد.</div>
                                {serviceProvince && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setServiceProvince('');
                                      setServiceCounty('');
                                      setServiceCity('');
                                    }}
                                    className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                                  >
                                    جستجو در شهرستان‌های کل کشور
                                  </button>
                                )}
                              </div>
                            ) : (
                              filteredCountyDivisions.slice(0, 120).map(item => {
                                const isActive =
                                  item.county === serviceCounty &&
                                  (!normalizedServiceProvince || item.province === normalizedServiceProvince);
                                return (
                                  <button
                                    key={`${item.province}::${item.county}`}
                                    type="button"
                                    onClick={() => handleCountyChange(item)}
                                    className={`w-full px-3 py-2 text-right text-xs flex items-center justify-between gap-2 hover:bg-emerald-50 cursor-pointer ${
                                      isActive ? 'bg-emerald-50 font-bold text-emerald-800' : 'text-slate-700'
                                    }`}
                                  >
                                    <span className="truncate">{item.county}</span>
                                    <span className="flex items-center gap-1.5 shrink-0">
                                      {!normalizedServiceProvince && (
                                        <span className="text-[10px] text-slate-400 font-normal">
                                          {item.province}
                                        </span>
                                      )}
                                      {isActive && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                                    </span>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Service City Combobox (Bidirectional: restricted to County when selected, OR auto-fills County & Province on selection) */}
                    <div ref={cityDropdownRef} className="relative">
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between gap-1.5 flex-wrap">
                        <span>
                          شهر محل خدمت <span className="text-rose-600">*</span>
                        </span>
                        {serviceCounty ? (
                          <span className="text-[10px] font-medium text-emerald-700">
                            محدود به شهرستان {serviceCounty}
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-indigo-700">
                            تعیین خودکار استان و شهرستان
                          </span>
                        )}
                      </label>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => {
                            setIsCityDropdownOpen(prev => !prev);
                            setIsCountyDropdownOpen(false);
                            setValidationErrors([]);
                          }}
                          className={`w-full py-2 text-xs rounded-lg border text-right flex items-center justify-between gap-2 hover:border-slate-400 cursor-pointer ${
                            serviceCity ? 'pr-3 pl-12' : 'px-3'
                          } ${
                            !serviceCity && validationErrors.length > 0
                              ? 'border-rose-400 bg-rose-50/40 text-rose-700'
                              : serviceCity
                              ? 'border-emerald-300 bg-emerald-50/40 font-semibold text-slate-900'
                              : 'border-slate-300 bg-white text-slate-500'
                          }`}
                        >
                          <span className="truncate">
                            {serviceCity ||
                              (serviceCounty
                                ? `انتخاب شهر (${serviceCounty})...`
                                : serviceProvince
                                ? `انتخاب شهر (${serviceProvince})...`
                                : 'انتخاب شهر...')}
                          </span>
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                        {serviceCity && (
                          <button
                            type="button"
                            onClick={() => handleCityChange(null)}
                            title="پاک کردن شهر"
                            aria-label="پاک کردن شهر"
                            className="absolute left-7 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {isCityDropdownOpen && (
                        <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden">
                          <div className="p-2 border-b border-slate-100">
                            <input
                              type="text"
                              value={citySearchQuery}
                              onChange={e => setCitySearchQuery(e.target.value)}
                              placeholder={
                                serviceCounty
                                  ? `جستجوی شهر در شهرستان ${serviceCounty}...`
                                  : serviceProvince
                                  ? `جستجوی شهر در استان ${serviceProvince}...`
                                  : 'جستجوی نام شهر، شهرستان یا استان...'
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 outline-none focus:border-emerald-500"
                              autoFocus
                            />
                          </div>
                          <div className="max-h-44 overflow-y-auto divide-y divide-slate-50">
                            {filteredCityDivisions.length === 0 ? (
                              <div className="p-2.5 text-center text-xs text-rose-600 bg-rose-50 space-y-1.5">
                                <div>
                                  {serviceCounty
                                    ? `شهری با این نام در شهرستان ${serviceCounty} یافت نشد.`
                                    : serviceProvince
                                    ? `شهری با این نام در استان ${serviceProvince} یافت نشد.`
                                    : 'شهری با این نام یافت نشد.'}
                                </div>
                                {(serviceCounty || serviceProvince) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (serviceCounty) {
                                        setServiceCounty('');
                                        setServiceCity('');
                                      } else {
                                        setServiceProvince('');
                                        setServiceCounty('');
                                        setServiceCity('');
                                      }
                                    }}
                                    className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                                  >
                                    {serviceCounty
                                      ? `جستجو در همه شهرهای استان ${serviceProvince}`
                                      : 'جستجو در شهرهای کل کشور'}
                                  </button>
                                )}
                              </div>
                            ) : (
                              filteredCityDivisions.slice(0, 120).map(item => {
                                const isActive =
                                  item.city === serviceCity &&
                                  item.county === serviceCounty &&
                                  item.province === normalizedServiceProvince;
                                return (
                                  <button
                                    key={`${item.province}::${item.county}::${item.city}`}
                                    type="button"
                                    onClick={() => handleCityChange(item)}
                                    className={`w-full px-3 py-2 text-right text-xs flex items-center justify-between gap-2 hover:bg-emerald-50 cursor-pointer ${
                                      isActive ? 'bg-emerald-50 font-bold text-emerald-800' : 'text-slate-700'
                                    }`}
                                  >
                                    <span className="truncate">{item.city}</span>
                                    <span className="flex items-center gap-1.5 shrink-0">
                                      {!serviceCounty && (
                                        <span className="text-[10px] text-slate-400 font-normal">
                                          {normalizedServiceProvince
                                            ? `شهرستان ${item.county}`
                                            : `${item.county}، ${item.province}`}
                                        </span>
                                      )}
                                      {isActive && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                                    </span>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Gender */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-500" />
                      <span>جنسیت مورد نظر</span>
                      <span className="text-rose-600">*</span>
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {GENDER_REQUIREMENTS.map(opt => {
                        const active = desiredGender === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setDesiredGender(opt.value)}
                            className={`py-2 px-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {opt.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Priority */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      اولویت اجرایی درخواست
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['عادی', 'فوری'] as RequestPriority[]).map(pVal => {
                        const active = priority === pVal;
                        return (
                          <button
                            key={pVal}
                            type="button"
                            onClick={() => setPriority(pVal)}
                            className={`py-2 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                              active
                                ? pVal === 'فوری'
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {pVal}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      توضیحات و مستندات تکمیلی درخواست
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="شرح ضرورت جذب، شماره نامه یا مستندات مرتبط با این درخواست..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none bg-white resize-none"
                    />
                  </div>
                </div>
              </section>

              {/* روند سه‌مرحله‌ای تائید درخواست در شرکت و ستاد (دقیقاً منطبق با برنامه‌های تامین نیروی انسانی) */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 space-y-2.5 text-[11px] transition-all">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>روند تائید درخواست جذب ({activeCompanyInfo.name}):</span>
                  </div>
                  {currentRequestStatus === 'عدم تائید' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-bold">
                      <XCircle className="w-3 h-3 text-rose-600" />
                      <span>عدم تائید شده</span>
                    </span>
                  )}
                  {currentRequestStatus === 'درخواست حذف از نیاز جذب' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200 text-[10px] font-bold">
                      <Trash2 className="w-3 h-3 text-orange-600" />
                      <span>درخواست حذف از نیاز جذب ثبت شده</span>
                    </span>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="text-[10px] text-slate-600 bg-white/80 border border-slate-200/80 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-slate-700">ترتیب تائید:</span>
                    <span className="font-semibold text-amber-800">۱. رئیس برنامه‌ریزی شرکت‌ها و ستاد</span>
                    <span className="text-slate-400">←</span>
                    <span className="font-semibold text-sky-800">۲. مدیر منابع انسانی شرکت‌ها و ستاد</span>
                    <span className="text-slate-400">←</span>
                    <span className="font-semibold text-emerald-800">۳. معاون طرح و برنامه‌ریزی وزارت نفت</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {getApprovalStagesForPosition(
                      activeCompanyCode,
                      currentRequestStatus === 'بدون درخواست' || currentRequestStatus === 'عدم تائید'
                        ? 'در انتظار تایید رئیس برنامه‌ریزی'
                        : currentRequestStatus === 'درخواست حذف از نیاز جذب'
                        ? (matchedPosition?.preRemovalRequestStatus || 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی')
                        : currentRequestStatus,
                      users
                    ).map(stage => {
                      const isCompleted = stage.status === 'completed';
                      const isCurrent = stage.status === 'current';

                      return (
                        <div
                          key={stage.stageNumber}
                          className={`p-2.5 rounded-xl flex flex-col gap-1 transition-all ${
                            isCompleted
                              ? 'bg-emerald-50/60 border border-emerald-200 text-emerald-900 shadow-2xs ring-1 ring-emerald-200/50'
                              : isCurrent
                              ? 'bg-amber-50/45 border border-amber-200/90 text-amber-900 shadow-2xs ring-1 ring-amber-200/40'
                              : 'bg-white/60 border border-dashed border-slate-200 text-slate-400 opacity-75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-vazir-fd ${
                                isCompleted
                                  ? 'bg-emerald-100/70 text-emerald-700 border border-emerald-200/70'
                                  : isCurrent
                                  ? 'bg-amber-100/70 text-amber-800'
                                  : 'bg-slate-100/80 text-slate-400'
                              }`}
                            >
                              {stage.title}
                            </span>

                            {isCompleted ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100/60 text-emerald-700 border border-emerald-200/70">
                                <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                                <span>تائید شده</span>
                              </span>
                            ) : isCurrent ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50/80 text-amber-700 border border-amber-200/80">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                                <span>{currentRequestStatus === 'بدون درخواست' ? 'نقطه شروع تائید' : 'در انتظار تائید'}</span>
                              </span>
                            ) : (
                              <span className="text-[10px] font-medium text-slate-400">
                                در صف تائید
                              </span>
                            )}
                          </div>

                          <span
                            className={`font-bold text-[11px] mt-0.5 ${
                              isCompleted ? 'text-emerald-900' : isCurrent ? 'text-slate-800' : 'text-slate-400'
                            }`}
                          >
                            تائید {stage.roleTitle}
                          </span>

                          {stage.approverName && (
                            <span
                              className={`text-[10px] truncate ${
                                isCompleted ? 'text-emerald-700/80' : isCurrent ? 'text-slate-500' : 'text-slate-400'
                              }`}
                              title={stage.approverName}
                            >
                              {stage.approverName}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {isFinalApproved && (
                  <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow-2xs">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>شروع فرایند جذب</span>
                  </div>
                )}

                {matchedPosition && isRemovalPending && (
                  <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 space-y-2.5 text-right">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold text-orange-950 flex items-center gap-1.5">
                        <Trash2 className="w-4 h-4 text-orange-600 shrink-0" />
                        <span>درخواست حذف از نیاز جذب در انتظار تائید معاون طرح و برنامه‌ریزی وزارت نفت</span>
                      </span>
                    </div>
                    {matchedPosition.removalRequestNotes && (
                      <p className="text-[11px] text-orange-900 bg-white/80 border border-orange-200/80 rounded-lg px-2.5 py-1.5 leading-relaxed">
                        <strong className="font-bold">دلیل درخواست حذف از نیاز جذب:</strong> {matchedPosition.removalRequestNotes}
                      </p>
                    )}
                    {isDeputy ? (
                      <div className="flex items-center justify-end gap-2 flex-wrap pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const restoreStatus =
                              matchedPosition.preRemovalRequestStatus || 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی';
                            updateRequestStatus(
                              matchedPosition.id,
                              restoreStatus,
                              `درخواست حذف از نیاز جذب توسط ${currentUser.name} تائید نشد و سمت در برنامه جذب باقی ماند.`
                            );
                            setIsManualRequestModalOpen(false);
                          }}
                          className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 shadow-2xs transition-colors flex items-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          <span>عدم تائید حذف (ابقا در نیاز جذب)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateRequestStatus(
                              matchedPosition.id,
                              'بدون درخواست',
                              `درخواست حذف از نیاز جذب توسط ${currentUser.name} تائید شد؛ سمت از نیاز جذب خارج و به مرحله اول بازگردانده شد.`
                            );
                            setIsManualRequestModalOpen(false);
                          }}
                          className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-orange-600 hover:bg-orange-500 shadow-xs transition-colors flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>تائید خروج از نیاز جذب و بازگشت به مرحله اول</span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-orange-800 font-medium">
                        خروج این سمت از نیاز جذب و بازگشت به مرحله اول منوط به تائید معاون طرح و برنامه‌ریزی وزارت نفت است؛ در غیر این صورت امکان حذف سمت از نیاز وجود ندارد.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* کادر ثبت دلیل عدم تائید (فقط پس از تکمیل مرحله اول) */}
              {matchedPosition && isStage1Completed && isActionButtonsActive && showRejectConfirm && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-2.5 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>ثبت عدم تائید درخواست جذب</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowRejectConfirm(false)}
                      className="text-[11px] text-rose-700 hover:underline font-medium"
                    >
                      بستن
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    placeholder="توضیح دلیل عدم تائید را بنویسید..."
                    className="w-full py-2 px-3 bg-white border border-rose-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-500 text-xs text-slate-800"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRejectConfirm(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
                    >
                      بازگشت
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        rejectRecruitmentRequest(matchedPosition.id, rejectReason);
                        setShowRejectConfirm(false);
                        setIsManualRequestModalOpen(false);
                      }}
                      className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-xs transition-colors flex items-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>تائید و ثبت عدم تائید</span>
                    </button>
                  </div>
                </div>
              )}

              {/* کادر ثبت درخواست حذف از نیاز جذب (ویژه روسای برنامه‌ریزی) */}
              {matchedPosition && isActionButtonsActive && isPlanningHead && isFinalApproved && showRemoveNeedConfirm && (
                <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 space-y-2.5 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-orange-950 flex items-center gap-1.5">
                      <Trash2 className="w-4 h-4 text-orange-600 shrink-0" />
                      <span>ثبت درخواست حذف از نیاز جذب (ویژه رئیس برنامه‌ریزی)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowRemoveNeedConfirm(false)}
                      className="text-[11px] text-orange-700 hover:underline font-medium"
                    >
                      بستن
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={removeNeedReason}
                    onChange={e => setRemoveNeedReason(e.target.value)}
                    placeholder="دلیل و توجیه درخواست حذف این سمت از نیاز جذب را بنویسید..."
                    className="w-full py-2 px-3 bg-white border border-orange-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs text-slate-800"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRemoveNeedConfirm(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
                    >
                      بازگشت
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        requestRemovalFromRecruitmentNeed(matchedPosition.id, removeNeedReason);
                        setShowRemoveNeedConfirm(false);
                        setIsManualRequestModalOpen(false);
                      }}
                      className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-orange-600 hover:bg-orange-500 shadow-xs transition-colors flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>تائید و ثبت درخواست حذف از نیاز جذب</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions (دقیقاً مطابق روند تائید در برنامه‌های تامین نیروی انسانی) */}
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
              {isPlanningHead && matchedPosition && (
                <button
                  type="button"
                  disabled={!(isFinalApproved && isActionButtonsActive)}
                  title={
                    !isActionButtonsActive
                      ? 'امکان اقدام برای سمت بلوکه وجود ندارد'
                      : isFinalApproved
                      ? 'ثبت درخواست حذف این سمت از نیاز جذب جهت تائید معاون طرح و برنامه‌ریزی وزارت نفت'
                      : 'امکان درخواست حذف از نیاز جذب فقط پس از تائید سمت در هر سه مرحله وجود دارد'
                  }
                  onClick={() => {
                    if (!(isFinalApproved && isActionButtonsActive)) return;
                    setShowRejectConfirm(false);
                    setShowRemoveNeedConfirm(prev => !prev);
                  }}
                  className={`ml-auto px-4 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                    isFinalApproved && isActionButtonsActive
                      ? 'text-orange-950 bg-orange-100 hover:bg-orange-200 border-orange-300 shadow-xs cursor-pointer'
                      : 'text-slate-400 bg-slate-100 border-slate-200 cursor-not-allowed opacity-70'
                  }`}
                >
                  <Trash2 className={`w-4 h-4 ${isFinalApproved && isActionButtonsActive ? 'text-orange-700' : 'text-slate-400'}`} />
                  <span>درخواست حذف از نیاز جذب</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsManualRequestModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                انصراف
              </button>
              {matchedPosition && isStage1Completed && (
                <button
                  type="button"
                  disabled={!isActionButtonsActive}
                  title={isActionButtonsActive ? 'ثبت عدم تائید درخواست جذب' : 'این سمت بلوکه است'}
                  onClick={() => {
                    if (!isActionButtonsActive) return;
                    setShowRemoveNeedConfirm(false);
                    setShowRejectConfirm(prev => !prev);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                    isActionButtonsActive
                      ? 'text-white bg-rose-600 hover:bg-rose-500 shadow-sm cursor-pointer'
                      : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed opacity-60'
                  }`}
                >
                  <XCircle className="w-4 h-4" />
                  <span>عدم تائید</span>
                </button>
              )}
              {!isFinalApproved && (
                <button
                  type="submit"
                  disabled={!isActionButtonsActive}
                  className={`px-5 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                    isActionButtonsActive
                      ? 'text-white bg-emerald-700 hover:bg-emerald-600 shadow-sm cursor-pointer'
                      : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed opacity-60'
                  }`}
                >
                  <SendHorizontal className="w-4 h-4" />
                  <span>تایید و ارسال درخواست جذب</span>
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
