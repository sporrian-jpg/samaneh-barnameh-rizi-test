import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart3, 
  PieChart, 
  TrendingUp, 
  Users, 
  Building2,
  GraduationCap, 
  Briefcase, 
  Compass,
  ShieldCheck,
  MapPin,
  Tag,
  Lock,
  UserCheck,
  Maximize2,
  X,
  Eye,
  RotateCcw,
  Layers,
  AlertTriangle,
  Clock,
  ChevronDown,
  Award,
  Search
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PAST_RETIREMENT_YEARS, PastRetirementRecord } from '../data/mockData';
import { CompanyCode, DegreeLevel, ELITE_CATEGORIES, ELITE_TRACK_STATUSES, EMPLOYMENT_TYPES, EmploymentType, HIRING_TYPES, MISSING_DATA_LABEL, RECRUITMENT_PLANS, COMPANIES, OIL_JOB_FAMILIES, OIL_POSITION_GRADES, IRAN_PROVINCES, POST_TYPES, VETERAN_CONVERSION_LICENSES, REQUEST_STATUSES, hasPersonalGrade } from '../types';
import { toPersianDigits, toEnglishDigits, getOccupancyBadgeClass, getRequestStatusBadgeClass, normalizePositionGrade, normalizePersonalGradeForEmployment, formatPositionGrade, comparePositionGrades, getTodayPersianDate, parsePersianDateParts, matchesNormalizedSearch } from '../utils/formatters';
import { EmploymentTypeSCurveChart } from './EmploymentTypeSCurveChart';
import { DomainSCurveChart, SCurveCategoryItem, SCurveCompanySeries, SCurveSubView } from './DomainSCurveChart';

type KpiModalType = 'total' | 'occupied' | 'vacant' | 'requests_blocked' | null;
type SectionModalType = 'plans' | 'degrees' | 'work_conditions' | 'gender' | 'provinces' | 'employment_type' | 'hiring_type' | 'grades' | 'post_types' | 'retirement_past_10_years' | 'retirement_10_years' | 'retirement_deferrals' | 'education_matrix' | 'occupants_demographics' | 'veteran_conversions' | 'veteran_demographics' | 'elites_overview' | 'elites_families' | 'elites_grades' | 'elites_demographics' | 'elites_roster' | null;
type DashboardSectionTab = 'positions_occupants' | 'retirement' | 'veterans' | 'elites' | null;

const COMPANY_ORDER: CompanyCode[] = ['HQ', 'NIOC', 'NIORDC', 'NIGC', 'NPC', 'INDEP'];
const ORDERED_DEGREES: DegreeLevel[] = ['دیپلم', 'کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکتری'];
const ELITE_AGE_BUCKETS = [
  { key: 'UNDER_30', label: 'زیر ۳۰ سال', match: (age: number) => age < 30 },
  { key: '30_39', label: '۳۰ تا ۳۹ سال', match: (age: number) => age >= 30 && age <= 39 },
  { key: '40_49', label: '۴۰ تا ۴۹ سال', match: (age: number) => age >= 40 && age <= 49 },
  { key: '50_59', label: '۵۰ تا ۵۹ سال', match: (age: number) => age >= 50 && age <= 59 },
  { key: '60_PLUS', label: '۶۰ سال و بالاتر', match: (age: number) => age >= 60 }
] as const;
const ELITE_SERVICE_BUCKETS = [
  { key: 'UNDER_5', label: 'کمتر از ۵ سال', match: (yrs: number) => yrs < 5 },
  { key: '5_10', label: '۵ تا ۱۰ سال', match: (yrs: number) => yrs >= 5 && yrs <= 10 },
  { key: '11_20', label: '۱۱ تا ۲۰ سال', match: (yrs: number) => yrs >= 11 && yrs <= 20 },
  { key: '21_29', label: '۲۱ تا ۲۹ سال', match: (yrs: number) => yrs >= 21 && yrs <= 29 },
  { key: '30_PLUS', label: '۳۰ سال و بالاتر', match: (yrs: number) => yrs >= 30 }
] as const;
const isValidDegreeLevel = (deg?: string | null): deg is DegreeLevel =>
  Boolean(deg && (ORDERED_DEGREES as readonly string[]).includes(deg));

export const AnalyticsDashboard: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { positions, currentUser, setDetailModalPosition, isUsingRealData, pastRetirementRecords } = useApp();
  const isCompanyScoped = currentUser.role === 'manager' && Boolean(currentUser.company);
  const scopedCompanyInfo = isCompanyScoped && currentUser.company ? COMPANIES[currentUser.company] : null;
  const scopedCompanyOrder = useMemo<CompanyCode[]>(() => {
    if (isCompanyScoped && currentUser.company) {
      return [currentUser.company];
    }
    return COMPANY_ORDER;
  }, [isCompanyScoped, currentUser.company]);

  const dashboardPositions = useMemo(() => {
    if (isCompanyScoped && currentUser.company) {
      return positions.filter(p => p.company === currentUser.company);
    }
    return positions;
  }, [positions, isCompanyScoped, currentUser.company]);

  const [activeKpiModal, setActiveKpiModal] = useState<KpiModalType>(null);
  const [activeSectionModal, setActiveSectionModal] = useState<SectionModalType>(null);
  const [modalCompanyCode, setModalCompanyCode] = useState<'ALL' | CompanyCode>('ALL');
  const [modalManagement, setModalManagement] = useState<'ALL' | string>('ALL');
  const [modalSectionManagement, setModalSectionManagement] = useState<'ALL' | string>('ALL');
  const [modalFamilyCode, setModalFamilyCode] = useState<string>('ALL');
  const [box4Filter, setBox4Filter] = useState<'ALL' | 'ACTIVE_REQUESTS' | 'BLOCKED'>('ALL');
  const [activePlanSlice, setActivePlanSlice] = useState<string | null>(null);
  const [activePostTypeSlice, setActivePostTypeSlice] = useState<string | null>(null);
  const [eduMatrixViewMode, setEduMatrixViewMode] = useState<'BOTH' | 'COMPANIES' | 'FAMILIES'>('BOTH');
  const [activeDashboardTab, setActiveDashboardTab] = useState<DashboardSectionTab>(null);
  const [eliteRosterSearch, setEliteRosterSearch] = useState('');
  const [eliteCategoryFilter, setEliteCategoryFilter] = useState<'ALL' | string>('ALL');

  useEffect(() => {
    setModalCompanyCode('ALL');
    setModalManagement('ALL');
    setModalSectionManagement('ALL');
    setModalFamilyCode('ALL');
    setBox4Filter('ALL');
    setActivePlanSlice(null);
    setActivePostTypeSlice(null);
    setEduMatrixViewMode('BOTH');
    setActiveDashboardTab(null);
    setEliteRosterSearch('');
    setEliteCategoryFilter('ALL');
  }, [currentUser.personnelCode]);

  const openKpiModal = (type: Exclude<KpiModalType, null>) => {
    setActiveSectionModal(null);
    setActiveKpiModal(type);
    setModalCompanyCode('ALL');
    setModalManagement('ALL');
    setModalFamilyCode('ALL');
    setBox4Filter('ALL');
  };

  const openSectionModal = (type: Exclude<SectionModalType, null>) => {
    setActiveKpiModal(null);
    setActiveSectionModal(type);
    setModalCompanyCode('ALL');
    setModalSectionManagement('ALL');
    setModalFamilyCode('ALL');
    setEduMatrixViewMode('BOTH');
  };

  useEffect(() => {
    if (!activeKpiModal && !activeSectionModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveKpiModal(null);
        setActiveSectionModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeKpiModal, activeSectionModal]);

  const normalizeProvinceName = (name?: string) => {
    const trimmed = (name || '').trim();
    if (trimmed === 'کهگیلویه و بویراحمد' || trimmed === 'کهگیلویه و بویر احمد') {
      return 'کهگیلویه بویر احمد';
    }
    return trimmed;
  };

  // Distribution by Provinces (hide provinces where total, occupied, and vacant are all zero)
  const provinceStats = IRAN_PROVINCES.map(prov => {
    const normalizedTarget = normalizeProvinceName(prov);
    const list = dashboardPositions.filter(p => normalizeProvinceName(p.province) === normalizedTarget);
    const vacant = list.filter(p => p.occupancyStatus === 'بلاتصدی').length;
    const occupied = list.filter(p => p.occupancyStatus === 'دارای شاغل').length;
    return {
      province: prov === 'کهگیلویه بویر احمد' ? 'کهگیلویه و بویراحمد' : prov,
      total: list.length,
      occupied,
      vacant
    };
  })
    .filter(p => !(p.total === 0 && p.occupied === 0 && p.vacant === 0))
    .sort((a, b) => (b.total - a.total) || a.province.localeCompare(b.province, 'fa'));

  const provinceColumns: { items: typeof provinceStats; startIndex: number }[] = [];
  if (provinceStats.length > 0) {
    const colCount = Math.min(3, provinceStats.length);
    const baseSize = Math.floor(provinceStats.length / colCount);
    const remainder = provinceStats.length % colCount;
    let cursor = 0;
    for (let c = 0; c < colCount; c++) {
      const size = baseSize + (c < remainder ? 1 : 0);
      provinceColumns.push({
        items: provinceStats.slice(cursor, cursor + size),
        startIndex: cursor
      });
      cursor += size;
    }
  }

  // Distribution by 9 Active Recruitment Plans (شیوه‌ها و برنامه‌های نه‌گانه جذب)
  const PLAN_COLORS = [
    '#059669',
    '#2563eb',
    '#d97706',
    '#7c3aed',
    '#0891b2',
    '#db2777',
    '#ea580c',
    '#4f46e5',
    '#65a30d'
  ];

  const activeRecruitmentPlans = RECRUITMENT_PLANS.filter(plan => plan !== 'جذب مشمولین ایثارگری');

  const getPrimaryPlan = (p: (typeof dashboardPositions)[number]) =>
    p.recruitmentPlans && p.recruitmentPlans.length > 0 ? p.recruitmentPlans[0] : p.recruitmentPlan;

  const planCounts = activeRecruitmentPlans
    .map((plan, index) => {
      const count = dashboardPositions.filter(p => getPrimaryPlan(p) === plan).length;
      const priorityMatchCount = dashboardPositions.filter(
        p => (p.recruitmentPlans && p.recruitmentPlans.includes(plan)) || p.recruitmentPlan === plan
      ).length;
      return {
        plan,
        count,
        priorityMatchCount,
        color: PLAN_COLORS[index % PLAN_COLORS.length]
      };
    })
    .sort((a, b) => b.count - a.count);

  const totalPlannedPositions = planCounts.reduce((sum, item) => sum + item.count, 0);
  const unplannedPositionsCount = Math.max(0, dashboardPositions.length - totalPlannedPositions);

  // Distribution by Job Family (کل، دارای شاغل، بلاتصدی، درخواست فعال، بلوکه)
  const jobFamilyBreakdown = OIL_JOB_FAMILIES.map(fam => {
    const list = dashboardPositions.filter(p => p.jobFamilyCode === fam.familyCode);
    const total = list.length;
    const occupied = list.filter(p => p.occupancyStatus === 'دارای شاغل').length;
    const vacant = list.filter(p => p.occupancyStatus === 'بلاتصدی').length;
    const activeRequests = list.filter(p => p.requestStatus !== 'بدون درخواست').length;
    const blocked = list.filter(p => p.isOrgStructureBlocked).length;
    return { fam, count: total, total, occupied, vacant, activeRequests, blocked };
  }).filter(f => f.total > 0).sort((a, b) => b.total - a.total);

  // Base Degree breakdown (مقطع تحصیلی مبنا)
  const degreeLevels = ['کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکتری'] as const;
  const degreeCounts = degreeLevels.map(deg => ({
    degree: deg,
    count: dashboardPositions.filter(p => p.degreeLevel === deg).length
  }));
  const missingBaseDegreeCount = dashboardPositions.filter(p => !p.degreeLevel).length;

  // Alternative Degree breakdown (مقطع تحصیلی جایگزین)
  const altDegrees = ['فاقد جایگزین', 'کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکتری'] as const;
  const altDegreeCounts = altDegrees.map(alt => ({
    degree: alt,
    count: dashboardPositions.filter(p =>
      isUsingRealData
        ? p.alternativeDegreeLevel === alt
        : (p.alternativeDegreeLevel || 'فاقد جایگزین') === alt
    ).length
  }));
  const missingAltDegreeCount = isUsingRealData
    ? dashboardPositions.filter(p => !p.alternativeDegreeLevel).length
    : 0;

  // Work conditions breakdown (اقماری / ساکن و نوبتکار / روزکار)
  const rotationalCount = dashboardPositions.filter(p => p.isRotational === true).length;
  const residentCount = dashboardPositions.filter(p => p.isRotational === false).length;
  const unknownRotationalCount = dashboardPositions.filter(p => p.isRotational === null || p.isRotational === undefined).length;
  const shiftWorkCount = dashboardPositions.filter(p => p.isShiftWork === true).length;
  const dayWorkCount = dashboardPositions.filter(p => p.isShiftWork === false).length;
  const unknownShiftWorkCount = dashboardPositions.filter(p => p.isShiftWork === null || p.isShiftWork === undefined).length;

  // Gender breakdown: 1. All organizational positions & 2. All current occupants
  const maleCount = dashboardPositions.filter(p => p.genderRequirement === 'مرد').length;
  const femaleCount = dashboardPositions.filter(p => p.genderRequirement === 'زن').length;
  const anyGenderCount = dashboardPositions.filter(p =>
    isUsingRealData ? p.genderRequirement === 'زن یا مرد' : !p.genderRequirement || p.genderRequirement === 'زن یا مرد'
  ).length;
  const unspecifiedPosGenderCount = isUsingRealData
    ? dashboardPositions.filter(p => !p.genderRequirement).length
    : 0;

  const occupiedPositionsList = dashboardPositions.filter(p => p.occupancyStatus === 'دارای شاغل');
  const getOccupantGender = (p: (typeof dashboardPositions)[number]): 'مرد' | 'زن' | typeof MISSING_DATA_LABEL => {
    if (p.occupantGender === 'مرد' || p.occupantGender === 'زن') return p.occupantGender;
    if (!isUsingRealData) {
      const name = (p.occupantName || '').trim();
      const femaleKeywords = ['خانم', 'سارا', 'مریم', 'زهرا', 'فاطمه', 'سمیه', 'نازنین', 'لیلا', 'نگار', 'شیما', 'مینا', 'الهام', 'نیلوفر', 'مهسا', 'پریسا', 'نرگس'];
      const maleKeywords = ['آقای', 'رضا', 'علی', 'حسین', 'حسن', 'محمد', 'داود', 'کامران', 'آرین', 'مهدی', 'سعید', 'امیر', 'حمید', 'محسن', 'احمد', 'جواد'];
      if (femaleKeywords.some(k => name.includes(k))) return 'زن';
      if (maleKeywords.some(k => name.includes(k))) return 'مرد';
    }
    if (p.genderRequirement === 'زن') return 'زن';
    if (p.genderRequirement === 'مرد') return 'مرد';
    return MISSING_DATA_LABEL;
  };
  const occupiedMaleCount = occupiedPositionsList.filter(p => getOccupantGender(p) === 'مرد').length;
  const occupiedFemaleCount = occupiedPositionsList.filter(p => getOccupantGender(p) === 'زن').length;
  const occupiedUnspecifiedCount = occupiedPositionsList.length - occupiedMaleCount - occupiedFemaleCount;

  // Employment Type distribution among occupied positions
  const getPositionEmploymentType = (p: (typeof dashboardPositions)[number]): EmploymentType | typeof MISSING_DATA_LABEL => {
    if (p.employmentType && (EMPLOYMENT_TYPES as readonly string[]).includes(p.employmentType)) {
      return p.employmentType;
    }
    if (isUsingRealData) {
      return MISSING_DATA_LABEL;
    }
    const name = p.occupantName || '';
    if (name.includes('کارگر')) return 'کارگر (رسمی)';
    if (name.includes('پیمانی')) return 'پیمانی';
    if (name.includes('مدت موقت')) return 'قرارداد مدت موقت';
    if (name.includes('مدت معین')) return 'قرارداد مدت معین';
    if (name.includes('پیمانکاری')) return 'پیمانکاری';
    return 'رسمی';
  };

  const employmentTypeStats = EMPLOYMENT_TYPES.map(type => {
    const count = occupiedPositionsList.filter(p => getPositionEmploymentType(p) === type).length;
    const percent = occupiedPositionsList.length > 0
      ? Math.round((count / occupiedPositionsList.length) * 100)
      : 0;
    return { type, count, percent };
  });
  const missingEmploymentTypeCount = occupiedPositionsList.filter(
    p => getPositionEmploymentType(p) === MISSING_DATA_LABEL
  ).length;

  // Hiring Type (نوع استخدام / نحوه جذب) distribution among occupied positions
  const getPositionHiringType = (p: (typeof dashboardPositions)[number]): string => {
    const raw = (p.generalRecruitmentType || '').trim();
    if (raw) return raw;
    if (p.veteranConversionLicense) return 'تبدیل وضعیت ایثارگران';
    if (isUsingRealData) return MISSING_DATA_LABEL;
    const emp = getPositionEmploymentType(p);
    if (emp === 'قرارداد مدت معین' || emp === 'قرارداد مدت موقت') {
      return 'قرارداد مدت معین / خرید خدمت';
    }
    return 'آزمون استخدامی';
  };

  const allHiringTypeCategories = useMemo(() => {
    const known = new Set<string>(HIRING_TYPES);
    const extras: string[] = [];
    dashboardPositions.forEach(p => {
      if (p.occupancyStatus !== 'دارای شاغل') return;
      const ht = getPositionHiringType(p);
      if (ht !== MISSING_DATA_LABEL && !known.has(ht)) {
        known.add(ht);
        extras.push(ht);
      }
    });
    return [...HIRING_TYPES, ...extras.sort((a, b) => a.localeCompare(b, 'fa'))];
  }, [dashboardPositions, isUsingRealData]);

  const hiringTypeStats = allHiringTypeCategories
    .map(type => {
      const count = occupiedPositionsList.filter(p => getPositionHiringType(p) === type).length;
      const percent = occupiedPositionsList.length > 0
        ? Math.round((count / occupiedPositionsList.length) * 100)
        : 0;
      return { type, count, percent };
    })
    .sort((a, b) => b.count - a.count);
  const missingHiringTypeCount = occupiedPositionsList.filter(
    p => getPositionHiringType(p) === MISSING_DATA_LABEL
  ).length;

  // Grade breakdown across all visible positions (based on official oil industry grades)
  const buildGradeStats = (list: typeof dashboardPositions, includeAllOfficial = true) => {
    const map = new Map<string, { gradeEn: string; total: number; occupied: number; personalOccupied: number; vacant: number }>();
    if (includeAllOfficial) {
      OIL_POSITION_GRADES.forEach(g => {
        map.set(g, { gradeEn: g, total: 0, occupied: 0, personalOccupied: 0, vacant: 0 });
      });
      map.set('بدون پایه شخصی', { gradeEn: 'بدون پایه شخصی', total: 0, occupied: 0, personalOccupied: 0, vacant: 0 });
    }
    list.forEach(p => {
      const gradeEn = normalizePositionGrade(p.grade) || MISSING_DATA_LABEL;
      const entry = map.get(gradeEn) || { gradeEn, total: 0, occupied: 0, personalOccupied: 0, vacant: 0 };
      entry.total += 1;
      if (p.occupancyStatus === 'دارای شاغل') {
        entry.occupied += 1;
        const empType = getPositionEmploymentType(p);
        const personalGradeEn =
          empType === MISSING_DATA_LABEL
            ? MISSING_DATA_LABEL
            : hasPersonalGrade(empType)
            ? (
                normalizePersonalGradeForEmployment(p.occupantPersonalGrade, empType) ||
                (isUsingRealData ? '' : normalizePersonalGradeForEmployment(p.grade, empType)) ||
                (isUsingRealData ? MISSING_DATA_LABEL : 'بدون پایه شخصی')
              )
            : 'بدون پایه شخصی';
        const personalEntry = map.get(personalGradeEn) || { gradeEn: personalGradeEn, total: 0, occupied: 0, personalOccupied: 0, vacant: 0 };
        personalEntry.personalOccupied += 1;
        map.set(personalGradeEn, personalEntry);
      } else {
        entry.vacant += 1;
      }
      map.set(gradeEn, entry);
    });
    return Array.from(map.values()).sort((a, b) => comparePositionGrades(a.gradeEn, b.gradeEn));
  };

  const gradeStats = buildGradeStats(dashboardPositions, true);
  const totalPersonalOccupiedCount = gradeStats.reduce((sum, g) => sum + g.personalOccupied, 0);

  const getGradeAlignmentCounts = (occupiedList: typeof dashboardPositions) => {
    let sameGradeCount = 0;
    let downGradeCount = 0;
    let officialPersonalCount = 0;
    let noPersonalGradeCount = 0;
    occupiedList.forEach(p => {
      const empType = getPositionEmploymentType(p);
      if (empType === MISSING_DATA_LABEL || !hasPersonalGrade(empType)) {
        noPersonalGradeCount += 1;
        return;
      }
      const posGrade = normalizePositionGrade(p.grade);
      const personalGrade =
        normalizePersonalGradeForEmployment(p.occupantPersonalGrade, empType) ||
        (isUsingRealData ? '' : normalizePersonalGradeForEmployment(p.grade, empType));
      if (!posGrade || !personalGrade) {
        noPersonalGradeCount += 1;
        return;
      }
      officialPersonalCount += 1;
      const cmp = comparePositionGrades(posGrade, personalGrade);
      if (cmp === 0) sameGradeCount += 1;
      else if (cmp < 0) downGradeCount += 1;
    });
    return { sameGradeCount, downGradeCount, officialPersonalCount, noPersonalGradeCount };
  };

  const { sameGradeCount, downGradeCount, officialPersonalCount, noPersonalGradeCount } = useMemo(
    () => getGradeAlignmentCounts(occupiedPositionsList),
    [occupiedPositionsList]
  );

  const calcRetirementHorizonInfo = (pos: typeof dashboardPositions[number]) => {
    const calcJalaliDiff = (sy: number, sm: number, sd: number, ry: number, rm: number, rd: number) => {
      let years = ry - sy;
      let months = rm - sm;
      let days = rd - sd;
      if (days < 0) {
        months -= 1;
        const prevMonth = rm - 1 <= 0 ? 12 : rm - 1;
        const prevMonthDays = prevMonth <= 6 ? 31 : prevMonth <= 11 ? 30 : 29;
        days += prevMonthDays;
      }
      if (months < 0) {
        years -= 1;
        months += 12;
      }
      const totalDays = years * 365 + months * 30 + days;
      return { years, months, days, totalDays };
    };

    const formatRemainingDuration = (years: number, months: number, days: number) => {
      if (years > 0 && months > 0) {
        return `${toPersianDigits(years)} سال و ${toPersianDigits(months)} ماه`;
      }
      if (years > 0) {
        return `${toPersianDigits(years)} سال`;
      }
      if (months > 0 && days > 0) {
        return `${toPersianDigits(months)} ماه و ${toPersianDigits(days)} روز`;
      }
      if (months > 0) {
        return `${toPersianDigits(months)} ماه`;
      }
      if (days > 0) {
        return `${toPersianDigits(days)} روز`;
      }
      return 'کمتر از ۱ روز';
    };

    if (pos.occupancyStatus !== 'دارای شاغل') {
      return { sortDays: 99999, remainingText: '' };
    }

    const todayParts = parsePersianDateParts(getTodayPersianDate());
    const ty = parseInt(todayParts.year, 10);
    const tm = parseInt(todayParts.month, 10);
    const td = parseInt(todayParts.day, 10);

    let remainingText = pos.isNearRetirement ? 'کمتر از ۳ سال' : MISSING_DATA_LABEL;
    let sortDays = pos.isNearRetirement ? 365 : 99999;

    if (pos.occupantRetirementDate) {
      const retParts = parsePersianDateParts(pos.occupantRetirementDate);
      const ry = parseInt(retParts.year, 10);
      const rm = parseInt(retParts.month, 10);
      const rd = parseInt(retParts.day, 10);

      const liveDiff = calcJalaliDiff(ty, tm, td, ry, rm, rd);
      if (liveDiff.totalDays >= 0) {
        remainingText = formatRemainingDuration(liveDiff.years, liveDiff.months, liveDiff.days);
        sortDays = liveDiff.totalDays;
      } else if (pos.isNearRetirement) {
        const baseDiff = calcJalaliDiff(1403, 8, 15, ry, rm, rd);
        if (baseDiff.totalDays >= 0) {
          remainingText = formatRemainingDuration(baseDiff.years, baseDiff.months, baseDiff.days);
          sortDays = baseDiff.totalDays;
        } else {
          remainingText = 'در شرف بازنشستگی (فوری)';
          sortDays = 0;
        }
      } else {
        sortDays = -1;
      }
    }

    return { sortDays, remainingText };
  };

  const retirementBaseYear = useMemo(() => {
    const parsed = parseInt(parsePersianDateParts(getTodayPersianDate()).year, 10);
    return Number.isNaN(parsed) ? 1405 : parsed;
  }, []);

  const getRetirementMatrixYear = (
    pos: typeof dashboardPositions[number],
    maxYears: 3 | 5 | 10
  ): number | null => {
    if (pos.occupancyStatus !== 'دارای شاغل') return null;
    const endYear = retirementBaseYear + maxYears - 1;
    let retYear = pos.occupantRetirementDate
      ? parseInt(parsePersianDateParts(pos.occupantRetirementDate).year, 10)
      : NaN;

    if (pos.isNearRetirement && (Number.isNaN(retYear) || retYear < retirementBaseYear)) {
      retYear = retirementBaseYear;
    }

    if (!Number.isNaN(retYear) && retYear >= retirementBaseYear && retYear <= endYear) {
      return retYear;
    }
    return null;
  };

  const isWithinRetirementHorizon = (pos: typeof dashboardPositions[number], maxYears: 3 | 5 | 10) => {
    return getRetirementMatrixYear(pos, maxYears) !== null;
  };

  type RetirementYearMatrixRow = {
    familyKey: string;
    familyName: string;
    countsByYear: Record<number, number>;
    total: number;
  };

  type RetirementYearMatrix = {
    years: number[];
    rows: RetirementYearMatrixRow[];
    totalsByYear: Record<number, number>;
    grandTotal: number;
  };

  const buildRetirementYearMatrix = (
    list: typeof dashboardPositions,
    maxYears: 3 | 5 | 10
  ): RetirementYearMatrix => {
    const years = Array.from({ length: maxYears }, (_, i) => retirementBaseYear + i);
    const totalsByYear: Record<number, number> = {};
    years.forEach((y) => {
      totalsByYear[y] = 0;
    });

    const rowMap = new Map<string, RetirementYearMatrixRow>();

    list.forEach((pos) => {
      const retYear = getRetirementMatrixYear(pos, maxYears);
      if (retYear === null) return;

      const familyKey = pos.jobFamilyCode || 'UNKNOWN';
      const familyName =
        pos.jobFamilyName ||
        OIL_JOB_FAMILIES.find((f) => f.familyCode === pos.jobFamilyCode)?.familyName ||
        MISSING_DATA_LABEL;

      let row = rowMap.get(familyKey);
      if (!row) {
        const countsByYear: Record<number, number> = {};
        years.forEach((y) => {
          countsByYear[y] = 0;
        });
        row = { familyKey, familyName, countsByYear, total: 0 };
        rowMap.set(familyKey, row);
      }

      row.countsByYear[retYear] = (row.countsByYear[retYear] || 0) + 1;
      row.total += 1;
      totalsByYear[retYear] = (totalsByYear[retYear] || 0) + 1;
    });

    const rows = Array.from(rowMap.values()).sort(
      (a, b) => b.total - a.total || a.familyName.localeCompare(b.familyName, 'fa')
    );

    const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);

    return { years, rows, totalsByYear, grandTotal };
  };

  const renderRetirementYearMatrix = (
    matrix: RetirementYearMatrix,
    accent: 'rose' | 'indigo' | 'blue',
    totalLabel: string,
    emptyMessage: string,
    maxHeightClass = 'max-h-64'
  ) => {
    const accentStyles =
      accent === 'indigo'
        ? {
            rowHover: 'hover:bg-indigo-50/40',
            cellBadge: 'bg-indigo-50 text-indigo-800 border-indigo-200/80',
            totalText: 'text-indigo-800'
          }
        : accent === 'blue'
        ? {
            rowHover: 'hover:bg-blue-50/40',
            cellBadge: 'bg-blue-50 text-blue-800 border-blue-200/80',
            totalText: 'text-blue-800'
          }
        : {
            rowHover: 'hover:bg-rose-50/40',
            cellBadge: 'bg-rose-50 text-rose-800 border-rose-200/80',
            totalText: 'text-rose-800'
          };

    return (
      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white flex-1 flex flex-col">
        <div className={`overflow-x-auto ${maxHeightClass} overflow-y-auto flex-1`}>
          <table className="w-full text-right border-collapse text-xs">
            <thead className="sticky top-0 z-20">
              <tr className="bg-slate-100/95 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                <th className="py-2.5 px-3 sticky right-0 z-30 bg-slate-100/95 border-l border-slate-200 min-w-[170px] whitespace-nowrap">
                  خانواده شغلی
                </th>
                {matrix.years.map((year) => (
                  <th
                    key={year}
                    className="py-2.5 px-2.5 text-center font-vazir-fd tabular-nums whitespace-nowrap min-w-[64px]"
                  >
                    {toPersianDigits(year)}
                  </th>
                ))}
                <th className="py-2.5 px-3 text-center font-bold whitespace-nowrap border-r border-slate-200 min-w-[68px]">
                  جمع
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrix.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={matrix.years.length + 2}
                    className="py-6 px-3 text-center text-slate-500"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                matrix.rows.map((row) => (
                  <tr key={row.familyKey} className={`${accentStyles.rowHover} transition-colors`}>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 sticky right-0 z-10 bg-white border-l border-slate-100 whitespace-nowrap">
                      {row.familyName}
                    </td>
                    {matrix.years.map((year) => {
                      const count = row.countsByYear[year] || 0;
                      return (
                        <td
                          key={year}
                          className="py-2.5 px-2.5 text-center font-vazir-fd tabular-nums whitespace-nowrap"
                        >
                          {count > 0 ? (
                            <span
                              className={`inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-md border font-bold text-[11px] ${accentStyles.cellBadge}`}
                            >
                              {toPersianDigits(count)}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      );
                    })}
                    <td
                      className={`py-2.5 px-3 text-center font-vazir-fd tabular-nums font-bold border-r border-slate-100 whitespace-nowrap ${accentStyles.totalText}`}
                    >
                      {toPersianDigits(row.total)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {matrix.rows.length > 0 && (
              <tfoot className="sticky bottom-0 z-10">
                <tr className="bg-slate-50 border-t border-slate-200 text-xs font-bold text-slate-800">
                  <td className="py-2.5 px-3 sticky right-0 z-20 bg-slate-50 border-l border-slate-200 whitespace-nowrap">
                    {totalLabel}
                  </td>
                  {matrix.years.map((year) => {
                    const colTotal = matrix.totalsByYear[year] || 0;
                    return (
                      <td
                        key={year}
                        className="py-2.5 px-2.5 text-center font-vazir-fd tabular-nums whitespace-nowrap text-slate-700"
                      >
                        {colTotal > 0 ? toPersianDigits(colTotal) : '۰'}
                      </td>
                    );
                  })}
                  <td
                    className={`py-2.5 px-3 text-center font-vazir-fd tabular-nums border-r border-slate-200 whitespace-nowrap ${accentStyles.totalText}`}
                  >
                    {toPersianDigits(matrix.grandTotal)} نفر
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    );
  };

  const scopedPastRetirements = useMemo(() => {
    if (isCompanyScoped && currentUser.company) {
      return pastRetirementRecords.filter(r => r.company === currentUser.company);
    }
    return pastRetirementRecords;
  }, [pastRetirementRecords, isCompanyScoped, currentUser.company]);

  const buildPastRetirementYearMatrix = (records: PastRetirementRecord[]): RetirementYearMatrix => {
    const years = [...PAST_RETIREMENT_YEARS];
    const totalsByYear: Record<number, number> = {};
    years.forEach((y) => {
      totalsByYear[y] = 0;
    });

    const rowMap = new Map<string, RetirementYearMatrixRow>();

    records.forEach((rec) => {
      if (!years.includes(rec.retirementYear as (typeof PAST_RETIREMENT_YEARS)[number])) return;

      const familyKey = rec.jobFamilyCode || 'UNKNOWN';
      const familyName =
        rec.jobFamilyName ||
        OIL_JOB_FAMILIES.find((f) => f.familyCode === rec.jobFamilyCode)?.familyName ||
        MISSING_DATA_LABEL;

      let row = rowMap.get(familyKey);
      if (!row) {
        const countsByYear: Record<number, number> = {};
        years.forEach((y) => {
          countsByYear[y] = 0;
        });
        row = { familyKey, familyName, countsByYear, total: 0 };
        rowMap.set(familyKey, row);
      }

      row.countsByYear[rec.retirementYear] = (row.countsByYear[rec.retirementYear] || 0) + rec.count;
      row.total += rec.count;
      totalsByYear[rec.retirementYear] = (totalsByYear[rec.retirementYear] || 0) + rec.count;
    });

    const rows = Array.from(rowMap.values()).sort(
      (a, b) => b.total - a.total || a.familyName.localeCompare(b.familyName, 'fa')
    );

    const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);

    return { years, rows, totalsByYear, grandTotal };
  };

  const past10YearsRetirementMatrix = useMemo(
    () => buildPastRetirementYearMatrix(scopedPastRetirements),
    [scopedPastRetirements]
  );

  const retirement10YearsList = useMemo(() => {
    return dashboardPositions.filter(p => isWithinRetirementHorizon(p, 10));
  }, [dashboardPositions, retirementBaseYear]);

  const retirement10YearsMatrix = useMemo(
    () => buildRetirementYearMatrix(retirement10YearsList, 10),
    [retirement10YearsList, retirementBaseYear]
  );

  const buildRetirementDeferralRows = (list: typeof dashboardPositions) => {
    const parseDateSortValue = (dateStr?: string) => {
      if (!dateStr) return 99999999;
      const { year, month, day } = parsePersianDateParts(dateStr);
      return parseInt(`${year}${month}${day}`, 10) || 99999999;
    };

    return list
      .filter(p => p.occupancyStatus === 'دارای شاغل' && p.hasRetirementDeferral)
      .map(pos => {
        const familyName =
          pos.jobFamilyName ||
          OIL_JOB_FAMILIES.find(f => f.familyCode === pos.jobFamilyCode)?.familyName ||
          MISSING_DATA_LABEL;
        const gradeLabel = formatPositionGrade(pos.grade);
        const deferralCount = pos.retirementDeferralCount ?? 1;

        return {
          id: pos.id,
          familyName,
          grade: pos.grade,
          gradeLabel,
          deferralDuration: pos.retirementDeferralDuration
            ? toPersianDigits(pos.retirementDeferralDuration)
            : MISSING_DATA_LABEL,
          normalRetirementDate: pos.occupantRetirementDate
            ? toPersianDigits(pos.occupantRetirementDate)
            : MISSING_DATA_LABEL,
          deferredRetirementDate: pos.deferredRetirementDate
            ? toPersianDigits(pos.deferredRetirementDate)
            : MISSING_DATA_LABEL,
          deferralCount,
          deferralCountText: `${toPersianDigits(deferralCount)} بار`,
          sortDate: parseDateSortValue(pos.deferredRetirementDate || pos.occupantRetirementDate)
        };
      })
      .sort(
        (a, b) =>
          a.sortDate - b.sortDate ||
          a.familyName.localeCompare(b.familyName, 'fa') ||
          comparePositionGrades(a.grade, b.grade)
      );
  };

  const retirementDeferralRows = useMemo(
    () => buildRetirementDeferralRows(dashboardPositions),
    [dashboardPositions]
  );

  // Education Level Cross-Tabulation Matrix (Organizational Positions base degree rows vs Occupants degree columns)
  const buildEducationMatrix = (list: typeof dashboardPositions) => {
    const emptyRow = (): Record<DegreeLevel, number> => ({
      'دیپلم': 0,
      'کاردانی': 0,
      'کارشناسی': 0,
      'کارشناسی ارشد': 0,
      'دکتری': 0
    });

    const matrixMap = new Map<DegreeLevel, Record<DegreeLevel, number>>();
    ORDERED_DEGREES.forEach(deg => matrixMap.set(deg, emptyRow()));

    const unrecordedOccByPosDeg = emptyRow();
    const vacantByPosDeg = emptyRow();
    const occColTotals = emptyRow();
    let occupiedGrandTotal = 0;
    let vacantGrandTotal = 0;
    let exactMatchCount = 0;
    let higherDegreeCount = 0;
    let lowerDegreeCount = 0;
    let unrecordedPosDegreeCount = 0;
    let unrecordedOccDegreeCount = 0;

    list.forEach(pos => {
      // ملاک عمل در ماتریس: سطح تحصیلی مبنای سمت (degreeLevel)
      if (!isValidDegreeLevel(pos.degreeLevel)) {
        unrecordedPosDegreeCount += 1;
        return;
      }
      const posDeg: DegreeLevel = pos.degreeLevel;

      if (pos.occupancyStatus === 'دارای شاغل') {
        const rawOccDeg = isUsingRealData
          ? pos.occupantDegreeLevel
          : pos.occupantDegreeLevel || pos.degreeLevel;
        if (!isValidDegreeLevel(rawOccDeg)) {
          unrecordedOccDegreeCount += 1;
          unrecordedOccByPosDeg[posDeg] += 1;
          occupiedGrandTotal += 1;
          return;
        }
        const occDeg: DegreeLevel = rawOccDeg;
        const rowCells = matrixMap.get(posDeg)!;
        rowCells[occDeg] += 1;
        occColTotals[occDeg] += 1;
        occupiedGrandTotal += 1;

        const occIdx = ORDERED_DEGREES.indexOf(occDeg);
        const posIdx = ORDERED_DEGREES.indexOf(posDeg);
        if (occIdx === posIdx) exactMatchCount += 1;
        else if (occIdx > posIdx) higherDegreeCount += 1;
        else lowerDegreeCount += 1;
      } else {
        vacantByPosDeg[posDeg] += 1;
        vacantGrandTotal += 1;
      }
    });

    const rows = ORDERED_DEGREES.map(posDeg => {
      const cells = matrixMap.get(posDeg)!;
      const knownOccTotal = ORDERED_DEGREES.reduce((sum, occDeg) => sum + cells[occDeg], 0);
      const unrecordedOccCount = unrecordedOccByPosDeg[posDeg];
      const occupiedTotal = knownOccTotal + unrecordedOccCount;
      const vacantTotal = vacantByPosDeg[posDeg];
      return {
        positionDegree: posDeg,
        cells,
        unrecordedOccCount,
        occupiedTotal,
        vacantTotal,
        rowTotal: occupiedTotal + vacantTotal
      };
    });

    return {
      degrees: ORDERED_DEGREES,
      rows,
      occColTotals,
      occupiedGrandTotal,
      vacantGrandTotal,
      grandTotal: occupiedGrandTotal + vacantGrandTotal,
      exactMatchCount,
      higherDegreeCount,
      lowerDegreeCount,
      unrecordedPosDegreeCount,
      unrecordedOccDegreeCount
    };
  };

  type EducationMatrixData = ReturnType<typeof buildEducationMatrix>;

  const educationMatrix = useMemo(
    () => buildEducationMatrix(dashboardPositions),
    [dashboardPositions]
  );

  const renderEducationMatrixTable = (matrix: EducationMatrixData, compact = false) => {
    const cellPad = compact ? 'py-1.5 px-2' : 'py-2.5 px-3';
    const headerPad = compact ? 'py-2 px-2' : 'py-2.5 px-3';
    const hasUnrecordedOcc = matrix.unrecordedOccDegreeCount > 0;
    const occColSpan = matrix.degrees.length + (hasUnrecordedOcc ? 1 : 0);
    return (
      <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white">
        <table className="w-full text-right border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100/95 text-[11px] font-bold text-slate-700 border-b border-slate-200">
              <th
                colSpan={2}
                rowSpan={2}
                className={`${headerPad} bg-slate-100 border-l border-slate-200 min-w-[180px] align-middle`}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] font-bold text-emerald-800">سطح تحصیلی شاغلین (ستون) ←</span>
                  <span className="text-[10px] font-semibold text-indigo-900">↓ سطح تحصیلی مبنای سمت (سطر)</span>
                </div>
              </th>
              <th
                colSpan={occColSpan}
                className="py-1.5 px-2 text-center font-bold bg-emerald-50/90 text-emerald-950 border-b border-l border-slate-200"
              >
                سطح تحصیلی شاغلین
              </th>
              <th
                rowSpan={2}
                className={`${headerPad} text-center font-bold bg-emerald-50/70 text-emerald-950 border-l border-slate-200 whitespace-nowrap align-middle`}
              >
                جمع شاغلین
              </th>
              <th
                rowSpan={2}
                className={`${headerPad} text-center font-bold bg-rose-50/70 text-rose-900 border-l border-slate-200 whitespace-nowrap align-middle`}
              >
                بلاتصدی
              </th>
              <th
                rowSpan={2}
                className={`${headerPad} text-center font-bold bg-slate-200/70 text-slate-900 whitespace-nowrap align-middle`}
              >
                جمع کل سمت‌ها
              </th>
            </tr>
            <tr className="bg-slate-50 text-[11px] font-bold text-slate-700 border-b border-slate-200">
              {matrix.degrees.map(occDeg => (
                <th
                  key={occDeg}
                  className="py-2 px-2 text-center font-bold border-l border-slate-200/80 whitespace-nowrap"
                >
                  {occDeg}
                </th>
              ))}
              {hasUnrecordedOcc && (
                <th className="py-2 px-2 text-center font-bold border-l border-slate-200/80 text-slate-500 whitespace-nowrap">
                  ثبت‌نشده
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {matrix.rows.map((row, rowIdx) => (
              <tr key={row.positionDegree} className="hover:bg-slate-50/90 transition-colors">
                {rowIdx === 0 && (
                  <th
                    scope="rowgroup"
                    rowSpan={matrix.rows.length}
                    className={`${cellPad} text-center font-bold text-[11px] text-indigo-950 bg-indigo-50/70 border-l border-slate-200 align-middle w-24`}
                  >
                    سطح تحصیلی مبنای سمت‌ها
                  </th>
                )}
                <td className={`${cellPad} font-bold text-slate-800 border-l border-slate-200 bg-indigo-50/35 whitespace-nowrap`}>
                  {row.positionDegree}
                </td>
                {matrix.degrees.map(occDeg => {
                  const val = row.cells[occDeg];
                  const isExact = row.positionDegree === occDeg;
                  return (
                    <td
                      key={occDeg}
                      className={`${cellPad} text-center font-vazir-fd border-l border-slate-100 whitespace-nowrap ${
                        isExact
                          ? val > 0
                            ? 'bg-emerald-50/80 text-emerald-800 font-extrabold'
                            : 'bg-emerald-50/30 text-slate-300 font-normal'
                          : val > 0
                          ? 'text-slate-800 font-semibold'
                          : 'text-slate-300 font-normal'
                      }`}
                      title={
                        isExact
                          ? `انطباق کامل: شاغل با مدرک ${occDeg} در سمت با سطح مبنای ${row.positionDegree}`
                          : `شاغل با مدرک ${occDeg} در سمت با سطح مبنای ${row.positionDegree}`
                      }
                    >
                      {toPersianDigits(val)}
                    </td>
                  );
                })}
                {hasUnrecordedOcc && (
                  <td
                    className={`${cellPad} text-center font-vazir-fd border-l border-slate-100 whitespace-nowrap ${
                      row.unrecordedOccCount > 0 ? 'text-slate-600 font-semibold' : 'text-slate-300 font-normal'
                    }`}
                    title={`شاغل با مدرک ثبت‌نشده در سمت با سطح مبنای ${row.positionDegree}`}
                  >
                    {toPersianDigits(row.unrecordedOccCount)}
                  </td>
                )}
                <td className={`${cellPad} text-center font-vazir-fd font-bold text-emerald-900 bg-emerald-50/45 border-l border-emerald-100 whitespace-nowrap`}>
                  {toPersianDigits(row.occupiedTotal)}
                </td>
                <td
                  className={`${cellPad} text-center font-vazir-fd border-l border-rose-100 bg-rose-50/35 whitespace-nowrap ${
                    row.vacantTotal > 0 ? 'text-rose-700 font-bold' : 'text-slate-300 font-normal'
                  }`}
                >
                  {toPersianDigits(row.vacantTotal)}
                </td>
                <td className={`${cellPad} text-center font-vazir-fd font-bold text-slate-900 bg-slate-50/80 whitespace-nowrap`}>
                  {toPersianDigits(row.rowTotal)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 border-t-2 border-slate-300 font-extrabold text-slate-900">
              <td colSpan={2} className={`${cellPad} border-l border-slate-200 whitespace-nowrap`}>
                جمع کل
              </td>
              {matrix.degrees.map(occDeg => (
                <td
                  key={occDeg}
                  className={`${cellPad} text-center font-vazir-fd border-l border-slate-200 whitespace-nowrap`}
                >
                  {toPersianDigits(matrix.occColTotals[occDeg])}
                </td>
              ))}
              {hasUnrecordedOcc && (
                <td className={`${cellPad} text-center font-vazir-fd border-l border-slate-200 text-slate-600 whitespace-nowrap`}>
                  {toPersianDigits(matrix.unrecordedOccDegreeCount)}
                </td>
              )}
              <td className={`${cellPad} text-center font-vazir-fd text-emerald-900 bg-emerald-100/70 border-l border-emerald-200 whitespace-nowrap`}>
                {toPersianDigits(matrix.occupiedGrandTotal)}
              </td>
              <td className={`${cellPad} text-center font-vazir-fd text-rose-800 bg-rose-100/60 border-l border-rose-200 whitespace-nowrap`}>
                {toPersianDigits(matrix.vacantGrandTotal)}
              </td>
              <td className={`${cellPad} text-center font-vazir-fd text-indigo-900 bg-indigo-50 whitespace-nowrap`}>
                {toPersianDigits(matrix.grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  };

  const getOccupantGenderResolved = (p: (typeof dashboardPositions)[number]): 'مرد' | 'زن' | typeof MISSING_DATA_LABEL => {
    if (p.occupantGender === 'مرد' || p.occupantGender === 'زن') return p.occupantGender;
    return getOccupantGender(p);
  };

  const getOccupantAgeYears = (p: (typeof dashboardPositions)[number]): number | null => {
    if (!p.occupantBirthDate) return null;
    const eng = toEnglishDigits(p.occupantBirthDate);
    const match = eng.match(/\b(13\d{2}|14\d{2})\b/);
    if (!match) return null;
    const birthYear = parseInt(match[1], 10);
    const age = retirementBaseYear - birthYear;
    return age >= 18 && age <= 85 ? age : null;
  };

  const getOccupantServiceYearsCount = (p: (typeof dashboardPositions)[number]): number | null => {
    if (
      typeof p.occupantServiceYears === 'number' &&
      Number.isFinite(p.occupantServiceYears) &&
      p.occupantServiceYears >= 0 &&
      p.occupantServiceYears <= 60
    ) {
      return Math.round(p.occupantServiceYears);
    }
    if (p.occupantHireDate) {
      const eng = toEnglishDigits(p.occupantHireDate);
      const match = eng.match(/\b(13\d{2}|14\d{2})\b/);
      if (match) {
        const hireYear = parseInt(match[1], 10);
        if (hireYear >= 1340 && hireYear <= retirementBaseYear) {
          return retirementBaseYear - hireYear;
        }
      }
    }
    return null;
  };

  const buildOccupantDemographics = (items: typeof dashboardPositions) => {
    const total = items.length;
    const maleCount = items.filter(p => getOccupantGenderResolved(p) === 'مرد').length;
    const femaleCount = items.filter(p => getOccupantGenderResolved(p) === 'زن').length;
    const missingGenderCount = total - maleCount - femaleCount;
    const malePct = total > 0 ? Math.round((maleCount / total) * 100) : 0;
    const femalePct = total > 0 ? Math.round((femaleCount / total) * 100) : 0;

    const validAges = items.map(getOccupantAgeYears).filter((a): a is number => a !== null);
    const missingAgeCount = total - validAges.length;
    const avgAge =
      validAges.length > 0 ? Math.round(validAges.reduce((sum, a) => sum + a, 0) / validAges.length) : null;
    const ageBucketRows = [
      ...ELITE_AGE_BUCKETS.map(b => {
        const count = validAges.filter(b.match).length;
        return {
          key: b.key as string,
          label: b.label as string,
          count,
          percent: total > 0 ? Math.round((count / total) * 100) : 0
        };
      }),
      ...(missingAgeCount > 0
        ? [
            {
              key: '__missing_age__',
              label: MISSING_DATA_LABEL,
              count: missingAgeCount,
              percent: total > 0 ? Math.round((missingAgeCount / total) * 100) : 0
            }
          ]
        : [])
    ];

    const validServices = items.map(getOccupantServiceYearsCount).filter((y): y is number => y !== null);
    const missingServiceCount = total - validServices.length;
    const avgServiceYears =
      validServices.length > 0
        ? Math.round(validServices.reduce((sum, y) => sum + y, 0) / validServices.length)
        : null;
    const serviceBucketRows = [
      ...ELITE_SERVICE_BUCKETS.map(b => {
        const count = validServices.filter(b.match).length;
        return {
          key: b.key as string,
          label: b.label as string,
          count,
          percent: total > 0 ? Math.round((count / total) * 100) : 0
        };
      }),
      ...(missingServiceCount > 0
        ? [
            {
              key: '__missing_service__',
              label: MISSING_DATA_LABEL,
              count: missingServiceCount,
              percent: total > 0 ? Math.round((missingServiceCount / total) * 100) : 0
            }
          ]
        : [])
    ];

    return {
      genderStats: {
        maleCount,
        femaleCount,
        missingGenderCount,
        malePct,
        femalePct
      },
      ageBucketRows,
      knownAgeCount: validAges.length,
      avgAge,
      serviceBucketRows,
      knownServiceCount: validServices.length,
      avgServiceYears
    };
  };

  // Overall Occupied Positions Demographics (توزیع جنسیت، سن و سنوات خدمت شاغلین)
  const buildOccupantsDemographicsSummary = (list: typeof dashboardPositions) => {
    const occupiedList = list.filter(p => p.occupancyStatus === 'دارای شاغل');
    return {
      totalCount: occupiedList.length,
      ...buildOccupantDemographics(occupiedList)
    };
  };

  type OccupantsDemographicsSummaryData = ReturnType<typeof buildOccupantsDemographicsSummary>;

  const occupantsDemographicsSummary = useMemo(
    () => buildOccupantsDemographicsSummary(dashboardPositions),
    [dashboardPositions, isUsingRealData, retirementBaseYear]
  );

  // Veteran Conversion Occupants Summary (تبدیل وضعیت یافته با شرایط ایثارگری)
  const buildVeteranConversionSummary = (list: typeof dashboardPositions) => {
    const convertedList = list.filter(
      p => p.occupancyStatus === 'دارای شاغل' && Boolean(p.veteranConversionLicense)
    );

    const licenses = VETERAN_CONVERSION_LICENSES.map(license => {
      const licenseItems = convertedList.filter(p => p.veteranConversionLicense === license);
      const getEffectiveVetDegree = (p: (typeof dashboardPositions)[number]): DegreeLevel | typeof MISSING_DATA_LABEL => {
        if (isValidDegreeLevel(p.occupantDegreeLevel)) return p.occupantDegreeLevel;
        if (!isUsingRealData && isValidDegreeLevel(p.degreeLevel)) return p.degreeLevel;
        return MISSING_DATA_LABEL;
      };
      const degreeRows = [...ORDERED_DEGREES, MISSING_DATA_LABEL].map(deg => {
        const matched = licenseItems.filter(p => getEffectiveVetDegree(p) === deg);
        const code31 = matched.filter(p => p.postType === '31').length;
        const otherPositions = matched.filter(p => p.postType !== '31').length;
        return {
          degree: deg,
          code31,
          otherPositions
        };
      }).filter(r => r.code31 > 0 || r.otherPositions > 0);

      const licenseCode31 = degreeRows.reduce((s, r) => s + r.code31, 0);
      const licenseOther = degreeRows.reduce((s, r) => s + r.otherPositions, 0);

      return {
        license,
        degreeRows,
        licenseCode31,
        licenseOther
      };
    });

    const totalCode31 = licenses.reduce((s, l) => s + l.licenseCode31, 0);
    const totalOther = licenses.reduce((s, l) => s + l.licenseOther, 0);
    const demographics = buildOccupantDemographics(convertedList);

    return {
      licenses,
      totalCode31,
      totalOther,
      totalCount: totalCode31 + totalOther,
      ...demographics
    };
  };

  type VeteranConversionSummaryData = ReturnType<typeof buildVeteranConversionSummary>;

  const veteranConversionSummary = useMemo(
    () => buildVeteranConversionSummary(dashboardPositions),
    [dashboardPositions, isUsingRealData, retirementBaseYear]
  );

  const renderVeteranConversionTable = (summary: VeteranConversionSummaryData, compact = false) => {
    const cellPad = compact ? 'py-2 px-2.5' : 'py-2.5 px-3';
    return (
      <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white">
        <table className="w-full text-right border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100/95 text-[11px] font-bold text-slate-700 border-b border-slate-200">
              <th className={`${cellPad} border-l border-slate-200 min-w-[260px]`}>نوع مجوز استخدام</th>
              <th className={`${cellPad} text-center border-l border-slate-200 whitespace-nowrap`}>سطح تحصیلات</th>
              <th className={`${cellPad} text-center border-l border-slate-200 text-emerald-900 whitespace-nowrap`}>
                انتصاب در برابر سمت‌های کد ۳۱
              </th>
              <th className={`${cellPad} text-center text-indigo-900 whitespace-nowrap`}>
                انتصاب در برابر سایر سمت‌های سازمانی
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summary.licenses.map((item, licIdx) => {
              const rowBg = licIdx % 2 === 1 ? 'bg-slate-50/40' : 'bg-white';
              if (item.degreeRows.length === 0) {
                return (
                  <tr key={item.license} className={`${rowBg} hover:bg-emerald-50/30 transition-colors`}>
                    <td className={`${cellPad} font-bold text-slate-800 border-l border-slate-200`}>
                      {item.license}
                    </td>
                    <td className={`${cellPad} text-center text-slate-400 border-l border-slate-100`}>
                      —
                    </td>
                    <td className={`${cellPad} text-center font-vazir-fd text-slate-300 border-l border-slate-100`}>
                      {toPersianDigits(0)}
                    </td>
                    <td className={`${cellPad} text-center font-vazir-fd text-slate-300`}>
                      {toPersianDigits(0)}
                    </td>
                  </tr>
                );
              }

              return item.degreeRows.map((degRow, degIdx) => (
                <tr
                  key={`${item.license}-${degRow.degree}`}
                  className={`${rowBg} hover:bg-emerald-50/40 transition-colors`}
                >
                  {degIdx === 0 && (
                    <td
                      rowSpan={item.degreeRows.length}
                      className={`${cellPad} font-bold text-slate-800 border-l border-slate-200 align-middle bg-white`}
                    >
                      {item.license}
                    </td>
                  )}
                  <td className={`${cellPad} text-center font-semibold text-slate-700 border-l border-slate-100 whitespace-nowrap`}>
                    <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-[11px]">
                      {degRow.degree}
                    </span>
                  </td>
                  <td className={`${cellPad} text-center font-vazir-fd border-l border-slate-100 whitespace-nowrap`}>
                    <span
                      className={
                        degRow.code31 > 0
                          ? 'inline-block px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold'
                          : 'text-slate-300'
                      }
                    >
                      {toPersianDigits(degRow.code31)}
                    </span>
                  </td>
                  <td className={`${cellPad} text-center font-vazir-fd whitespace-nowrap`}>
                    <span
                      className={
                        degRow.otherPositions > 0
                          ? 'inline-block px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold'
                          : 'text-slate-300'
                      }
                    >
                      {toPersianDigits(degRow.otherPositions)}
                    </span>
                  </td>
                </tr>
              ));
            })}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 border-t-2 border-slate-300 text-xs font-extrabold text-slate-900">
              <td colSpan={2} className={`${cellPad} border-l border-slate-200`}>
                جمع کل شاغلین تبدیل وضعیت یافته با شرایط ایثارگری ({toPersianDigits(summary.totalCount)} نفر)
              </td>
              <td className={`${cellPad} text-center font-vazir-fd text-emerald-800 bg-emerald-50/70 border-l border-slate-200`}>
                {toPersianDigits(summary.totalCode31)}
              </td>
              <td className={`${cellPad} text-center font-vazir-fd text-indigo-800 bg-indigo-50/70`}>
                {toPersianDigits(summary.totalOther)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  };

  // Elites & Top Talents Summary (شاغلین نخبه و استعدادهای درخشان)
  const isElitePosition = (p: (typeof dashboardPositions)[number]): boolean =>
    p.occupancyStatus === 'دارای شاغل' &&
    Boolean(
      p.isElite ||
        p.generalRecruitmentType === 'جذب نخبگان و استعدادهای درخشان' ||
        p.recruitmentPlan === 'جذب نخبگان' ||
        p.recruitmentPlans?.includes('جذب نخبگان')
    );

  const getEliteCategory = (p: (typeof dashboardPositions)[number]): string => {
    if (p.eliteCategory && (ELITE_CATEGORIES as readonly string[]).includes(p.eliteCategory)) {
      return p.eliteCategory;
    }
    if (!isUsingRealData) {
      return 'برگزیدگان بنیاد ملی نخبگان';
    }
    if (p.eliteCategory) {
      return 'برگزیدگان بنیاد ملی نخبگان';
    }
    return MISSING_DATA_LABEL;
  };

  const OCCUPIED_ELITE_TRACK_STATUSES = ELITE_TRACK_STATUSES.filter(
    st => st !== 'سهمیه / نیاز جذب مصوب نخبگان (بلاتصدی)'
  );

  const getEliteTrackStatus = (p: (typeof dashboardPositions)[number]): string => {
    if (p.eliteStatus && p.eliteStatus !== 'سهمیه / نیاز جذب مصوب نخبگان (بلاتصدی)') {
      return p.eliteStatus;
    }
    const lvlNum = parseInt(p.jobLevelCode || '0', 10);
    if (lvlNum >= 3 || p.recruitmentPlan === 'طرح جانشینی') return 'در مسیر طرح جانشینی و ارتقاء';
    return 'شاغل در سمت تخصصی / کلیدی';
  };

  const getEliteDegree = (p: (typeof dashboardPositions)[number]): DegreeLevel | typeof MISSING_DATA_LABEL => {
    if (isValidDegreeLevel(p.occupantDegreeLevel)) return p.occupantDegreeLevel;
    if (!isUsingRealData && isValidDegreeLevel(p.degreeLevel)) return p.degreeLevel;
    return MISSING_DATA_LABEL;
  };

  const getEliteOccupantGender = (p: (typeof dashboardPositions)[number]) =>
    getOccupantGenderResolved(p);

  const getEliteAge = (p: (typeof dashboardPositions)[number]) =>
    getOccupantAgeYears(p);

  const getEliteServiceYears = (p: (typeof dashboardPositions)[number]) =>
    getOccupantServiceYearsCount(p);

  const getElitePersonalGradeKey = (p: (typeof dashboardPositions)[number]): string => {
    const empType = getPositionEmploymentType(p);
    if (empType === MISSING_DATA_LABEL) return MISSING_DATA_LABEL;
    if (!hasPersonalGrade(empType)) return 'بدون پایه شخصی';
    return (
      normalizePersonalGradeForEmployment(p.occupantPersonalGrade, empType) ||
      (isUsingRealData ? '' : normalizePersonalGradeForEmployment(p.grade, empType)) ||
      (isUsingRealData ? MISSING_DATA_LABEL : 'بدون پایه شخصی')
    );
  };

  const buildEliteSummary = (list: typeof dashboardPositions) => {
    const eliteItems = list.filter(isElitePosition);
    const postgradCount = eliteItems.filter(p => {
      const d = getEliteDegree(p);
      return d === 'کارشناسی ارشد' || d === 'دکتری';
    }).length;
    const postgradPct = eliteItems.length > 0 ? Math.round((postgradCount / eliteItems.length) * 100) : 0;
    const doctorateCount = eliteItems.filter(p => getEliteDegree(p) === 'دکتری').length;
    const mastersCount = eliteItems.filter(p => getEliteDegree(p) === 'کارشناسی ارشد').length;
    const keyOrSupervisoryCount = eliteItems.filter(
      p => Boolean(p.isKeyPosition) || parseInt(p.jobLevelCode || '0', 10) >= 3
    ).length;
    const successionCount = eliteItems.filter(
      p => getEliteTrackStatus(p) === 'در مسیر طرح جانشینی و ارتقاء'
    ).length;

    const categoryLabels = [...ELITE_CATEGORIES, ...(eliteItems.some(p => getEliteCategory(p) === MISSING_DATA_LABEL) ? [MISSING_DATA_LABEL] : [])];
    const categoryRows = categoryLabels.map(cat => {
      const catList = eliteItems.filter(p => getEliteCategory(p) === cat);
      const degCounts: Record<string, number> = {};
      ORDERED_DEGREES.forEach(d => {
        degCounts[d] = catList.filter(p => getEliteDegree(p) === d).length;
      });
      return {
        category: cat,
        total: catList.length,
        degCounts
      };
    });

    const trackStatuses = OCCUPIED_ELITE_TRACK_STATUSES.map(status => ({
      status,
      count: eliteItems.filter(p => getEliteTrackStatus(p) === status).length
    }));

    const familyRows = OIL_JOB_FAMILIES.map(fam => {
      const famList = eliteItems.filter(p => p.jobFamilyCode === fam.familyCode);
      return {
        familyCode: fam.familyCode,
        familyName: fam.familyName,
        total: famList.length
      };
    })
      .filter(f => f.total > 0)
      .sort((a, b) => b.total - a.total);

    const universityMap = new Map<string, { university: string; total: number }>();
    eliteItems.forEach(p => {
      const uni = (p.eliteUniversity || '').trim() || MISSING_DATA_LABEL;
      const entry = universityMap.get(uni) || { university: uni, total: 0 };
      entry.total += 1;
      universityMap.set(uni, entry);
    });
    const universityRows = Array.from(universityMap.values()).sort(
      (a, b) => (b.total - a.total) || a.university.localeCompare(b.university, 'fa')
    );

    const gradeComparisonMap = new Map<
      string,
      { gradeEn: string; label: string; positionCount: number; personalCount: number }
    >();
    const ensureGradeRow = (gradeEn: string) => {
      let entry = gradeComparisonMap.get(gradeEn);
      if (!entry) {
        const label =
          gradeEn === 'بدون پایه شخصی'
            ? 'بدون پایه شخصی'
            : gradeEn === MISSING_DATA_LABEL
            ? MISSING_DATA_LABEL
            : `پایه ${formatPositionGrade(gradeEn)}`;
        entry = { gradeEn, label, positionCount: 0, personalCount: 0 };
        gradeComparisonMap.set(gradeEn, entry);
      }
      return entry;
    };

    const matrixCellMap = new Map<string, Record<string, number>>();
    const matrixPersonalColTotals: Record<string, number> = {};
    const matrixPosRowTotals: Record<string, number> = {};

    let sameGradeCount = 0;
    let downGradeCount = 0;
    let higherGradeCount = 0;
    let officialPersonalCount = 0;
    let noPersonalGradeCount = 0;

    eliteItems.forEach(p => {
      const posGradeEn = normalizePositionGrade(p.grade) || MISSING_DATA_LABEL;
      ensureGradeRow(posGradeEn).positionCount += 1;

      const personalGradeEn = getElitePersonalGradeKey(p);
      ensureGradeRow(personalGradeEn).personalCount += 1;

      let rowCells = matrixCellMap.get(posGradeEn);
      if (!rowCells) {
        rowCells = {};
        matrixCellMap.set(posGradeEn, rowCells);
      }
      rowCells[personalGradeEn] = (rowCells[personalGradeEn] || 0) + 1;
      matrixPersonalColTotals[personalGradeEn] = (matrixPersonalColTotals[personalGradeEn] || 0) + 1;
      matrixPosRowTotals[posGradeEn] = (matrixPosRowTotals[posGradeEn] || 0) + 1;

      if (personalGradeEn === 'بدون پایه شخصی' || personalGradeEn === MISSING_DATA_LABEL) {
        noPersonalGradeCount += 1;
      } else if (posGradeEn !== MISSING_DATA_LABEL) {
        officialPersonalCount += 1;
        const cmp = comparePositionGrades(posGradeEn, personalGradeEn);
        if (cmp === 0) sameGradeCount += 1;
        else if (cmp < 0) downGradeCount += 1;
        else higherGradeCount += 1;
      }
    });

    const gradeComparisonRows = Array.from(gradeComparisonMap.values()).sort((a, b) =>
      comparePositionGrades(a.gradeEn, b.gradeEn)
    );
    const gradeRows = gradeComparisonRows
      .filter(r => r.positionCount > 0)
      .map(r => ({ gradeEn: r.gradeEn, label: r.label, total: r.positionCount }));
    const personalGradeRows = gradeComparisonRows
      .filter(r => r.personalCount > 0)
      .map(r => ({ gradeEn: r.gradeEn, label: r.label, total: r.personalCount }));

    const gradeMatrixColGrades = Object.keys(matrixPersonalColTotals)
      .sort((a, b) => comparePositionGrades(a, b))
      .map(personalGradeEn => ({
        gradeEn: personalGradeEn,
        label:
          personalGradeEn === 'بدون پایه شخصی'
            ? 'بدون پایه شخصی'
            : personalGradeEn === MISSING_DATA_LABEL
            ? MISSING_DATA_LABEL
            : formatPositionGrade(personalGradeEn),
        fullLabel:
          personalGradeEn === 'بدون پایه شخصی'
            ? 'بدون پایه شخصی'
            : personalGradeEn === MISSING_DATA_LABEL
            ? MISSING_DATA_LABEL
            : `پایه شخصی ${formatPositionGrade(personalGradeEn)}`,
        total: matrixPersonalColTotals[personalGradeEn] || 0
      }));

    const gradeMatrixRows = Object.keys(matrixPosRowTotals)
      .sort((a, b) => comparePositionGrades(a, b))
      .map(posGradeEn => ({
        posGradeEn,
        label: posGradeEn === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : `پایه ${formatPositionGrade(posGradeEn)}`,
        cells: matrixCellMap.get(posGradeEn) || {},
        rowTotal: matrixPosRowTotals[posGradeEn] || 0
      }));

    const gradeMatrix = {
      colGrades: gradeMatrixColGrades,
      rows: gradeMatrixRows,
      colTotals: matrixPersonalColTotals,
      grandTotal: eliteItems.length
    };

    const maleCount = eliteItems.filter(p => getEliteOccupantGender(p) === 'مرد').length;
    const femaleCount = eliteItems.filter(p => getEliteOccupantGender(p) === 'زن').length;
    const missingGenderCount = eliteItems.length - maleCount - femaleCount;
    const malePct = eliteItems.length > 0 ? Math.round((maleCount / eliteItems.length) * 100) : 0;
    const femalePct = eliteItems.length > 0 ? Math.round((femaleCount / eliteItems.length) * 100) : 0;

    const eliteAges = eliteItems.map(getEliteAge);
    const validAges = eliteAges.filter((a): a is number => a !== null);
    const missingAgeCount = eliteItems.length - validAges.length;
    const avgAge =
      validAges.length > 0 ? Math.round(validAges.reduce((sum, a) => sum + a, 0) / validAges.length) : null;
    const ageBucketRows = [
      ...ELITE_AGE_BUCKETS.map(b => {
        const count = validAges.filter(b.match).length;
        return {
          key: b.key as string,
          label: b.label as string,
          count,
          percent: eliteItems.length > 0 ? Math.round((count / eliteItems.length) * 100) : 0
        };
      }),
      ...(missingAgeCount > 0
        ? [
            {
              key: '__missing_age__',
              label: MISSING_DATA_LABEL,
              count: missingAgeCount,
              percent: eliteItems.length > 0 ? Math.round((missingAgeCount / eliteItems.length) * 100) : 0
            }
          ]
        : [])
    ];

    const eliteServices = eliteItems.map(getEliteServiceYears);
    const validServices = eliteServices.filter((y): y is number => y !== null);
    const missingServiceCount = eliteItems.length - validServices.length;
    const avgServiceYears =
      validServices.length > 0
        ? Math.round(validServices.reduce((sum, y) => sum + y, 0) / validServices.length)
        : null;
    const serviceBucketRows = [
      ...ELITE_SERVICE_BUCKETS.map(b => {
        const count = validServices.filter(b.match).length;
        return {
          key: b.key as string,
          label: b.label as string,
          count,
          percent: eliteItems.length > 0 ? Math.round((count / eliteItems.length) * 100) : 0
        };
      }),
      ...(missingServiceCount > 0
        ? [
            {
              key: '__missing_service__',
              label: MISSING_DATA_LABEL,
              count: missingServiceCount,
              percent: eliteItems.length > 0 ? Math.round((missingServiceCount / eliteItems.length) * 100) : 0
            }
          ]
        : [])
    ];

    const rosterPositions = [...eliteItems].sort((a, b) => {
      if (a.company !== b.company) {
        return COMPANY_ORDER.indexOf(a.company) - COMPANY_ORDER.indexOf(b.company);
      }
      return a.title.localeCompare(b.title, 'fa');
    });

    return {
      totalElitesScope: eliteItems.length,
      postgradCount,
      postgradPct,
      doctorateCount,
      mastersCount,
      keyOrSupervisoryCount,
      successionCount,
      categoryRows,
      trackStatuses,
      familyRows,
      universityRows,
      gradeRows,
      personalGradeRows,
      gradeComparisonRows,
      gradeMatrix,
      sameGradeCount,
      downGradeCount,
      higherGradeCount,
      officialPersonalCount,
      noPersonalGradeCount,
      genderStats: {
        maleCount,
        femaleCount,
        missingGenderCount,
        malePct,
        femalePct
      },
      ageBucketRows,
      knownAgeCount: validAges.length,
      avgAge,
      serviceBucketRows,
      knownServiceCount: validServices.length,
      avgServiceYears,
      rosterPositions
    };
  };

  type EliteSummaryData = ReturnType<typeof buildEliteSummary>;

  const eliteSummary = useMemo(
    () => buildEliteSummary(dashboardPositions),
    [dashboardPositions, isUsingRealData, retirementBaseYear]
  );

  const renderEliteCategoryMatrixTable = (summary: EliteSummaryData, compact = false) => {
    const cellPad = compact ? 'py-2 px-2.5' : 'py-2.5 px-3';
    const shownDegrees: DegreeLevel[] = ['کارشناسی', 'کارشناسی ارشد', 'دکتری'];
    return (
      <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white">
        <table className="w-full text-right border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100/95 text-[11px] font-bold text-slate-700 border-b border-slate-200">
              <th className={`${cellPad} border-l border-slate-200 min-w-[210px]`}>گروه / رده نخبگی</th>
              {shownDegrees.map(deg => (
                <th key={deg} className={`${cellPad} text-center border-l border-slate-100 whitespace-nowrap`}>
                  {deg}
                </th>
              ))}
              <th className={`${cellPad} text-center bg-amber-50/80 text-amber-950 whitespace-nowrap`}>جمع کل شاغلین</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summary.categoryRows.map((row, idx) => (
              <tr key={row.category} className={`${idx % 2 === 1 ? 'bg-slate-50/40' : 'bg-white'} hover:bg-amber-50/30 transition-colors`}>
                <td className={`${cellPad} font-bold text-slate-800 border-l border-slate-200`}>
                  {row.category}
                </td>
                {shownDegrees.map(deg => (
                  <td key={deg} className={`${cellPad} text-center font-vazir-fd tabular-nums ${row.degCounts[deg] > 0 ? 'text-slate-800 font-semibold' : 'text-slate-300'} border-l border-slate-100`}>
                    {toPersianDigits(row.degCounts[deg] || 0)}
                  </td>
                ))}
                <td className={`${cellPad} text-center font-vazir-fd tabular-nums font-extrabold text-amber-900 bg-amber-50/50`}>
                  {toPersianDigits(row.total)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 border-t-2 border-slate-300 text-xs font-extrabold text-slate-900">
              <td className={`${cellPad} border-l border-slate-200`}>
                جمع کل شاغلین نخبه ({toPersianDigits(summary.totalElitesScope)} نفر)
              </td>
              {shownDegrees.map(deg => {
                const colTotal = summary.categoryRows.reduce((s, r) => s + (r.degCounts[deg] || 0), 0);
                return (
                  <td key={deg} className={`${cellPad} text-center font-vazir-fd tabular-nums text-slate-800 border-l border-slate-200`}>
                    {toPersianDigits(colTotal)}
                  </td>
                );
              })}
              <td className={`${cellPad} text-center font-vazir-fd tabular-nums text-amber-950 bg-amber-100/80`}>
                {toPersianDigits(summary.totalElitesScope)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  };

  const renderEliteGradeMatrixTable = (summary: EliteSummaryData, compact = false) => {
    const cellPad = compact ? 'py-1.5 px-2' : 'py-2 px-2.5';
    const headerPad = compact ? 'py-2 px-2' : 'py-2.5 px-3';
    const { gradeMatrix } = summary;
    if (gradeMatrix.rows.length === 0 || gradeMatrix.colGrades.length === 0) {
      return (
        <div className="py-5 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
          اطلاعات پایه سمت و پایه شخصی برای شاغلین نخبه این محدوده ثبت نشده است.
        </div>
      );
    }
    return (
      <div className="space-y-2">
        <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/95 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                <th
                  rowSpan={2}
                  className={`${headerPad} sticky right-0 z-20 bg-slate-100 border-l border-slate-200 min-w-[145px] align-middle`}
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] font-bold text-indigo-900">پایه شخصی ←</span>
                    <span className="text-[10px] font-semibold text-emerald-800">↓ پایه سمت</span>
                  </div>
                </th>
                <th
                  colSpan={gradeMatrix.colGrades.length}
                  className="py-1.5 px-2 text-center font-bold bg-indigo-50/90 text-indigo-950 border-b border-l border-slate-200"
                >
                  پایه شخصی شاغلین نخبه
                </th>
                <th
                  rowSpan={2}
                  className={`${headerPad} text-center font-bold bg-slate-200/70 text-slate-900 whitespace-nowrap align-middle`}
                >
                  جمع کل
                </th>
              </tr>
              <tr className="bg-slate-50 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                {gradeMatrix.colGrades.map(col => (
                  <th
                    key={col.gradeEn}
                    className={`py-2 px-2 text-center font-bold font-vazir-fd border-l border-slate-200/80 whitespace-nowrap ${
                      col.gradeEn === 'بدون پایه شخصی' ? 'bg-amber-50/80 text-amber-900' : ''
                    }`}
                    title={col.fullLabel}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gradeMatrix.rows.map(row => {
                const isMissingPosRow = row.posGradeEn === MISSING_DATA_LABEL;
                return (
                  <tr
                    key={row.posGradeEn}
                    className="hover:bg-slate-50/90 transition-colors"
                  >
                    <td
                      className={`${cellPad} sticky right-0 z-10 font-bold text-slate-800 border-l border-slate-200 whitespace-nowrap font-vazir-fd ${
                        isMissingPosRow ? 'bg-slate-50 text-slate-500' : 'bg-emerald-50/60'
                      }`}
                    >
                      {row.label}
                    </td>
                    {gradeMatrix.colGrades.map(col => {
                      const val = row.cells[col.gradeEn] || 0;
                      const isNoPersonalCol = col.gradeEn === 'بدون پایه شخصی';
                      const isMissingPersonalCol = col.gradeEn === MISSING_DATA_LABEL;
                      const isSpecialCol = isNoPersonalCol || isMissingPersonalCol;
                      const cmp =
                        !isMissingPosRow && !isSpecialCol
                          ? comparePositionGrades(row.posGradeEn, col.gradeEn)
                          : null;
                      const isExact = cmp === 0;
                      const isDownGrade = cmp !== null && cmp < 0;
                      const isHigherPosGrade = cmp !== null && cmp > 0;

                      let cellClass = 'text-slate-300 font-normal';
                      if (isExact) {
                        cellClass =
                          val > 0
                            ? 'bg-emerald-50/85 text-emerald-800 font-extrabold'
                            : 'bg-emerald-50/30 text-slate-300 font-normal';
                      } else if (isNoPersonalCol) {
                        cellClass =
                          val > 0
                            ? 'bg-amber-50/45 text-amber-800 font-bold'
                            : 'bg-amber-50/20 text-slate-300 font-normal';
                      } else if (val > 0) {
                        if (isDownGrade) cellClass = 'bg-rose-50/70 text-rose-800 font-bold';
                        else if (isHigherPosGrade) cellClass = 'bg-sky-50/60 text-sky-900 font-semibold';
                        else cellClass = 'text-slate-800 font-semibold';
                      }

                      const statusHint = isExact
                        ? 'تطابق کامل پایه (Same Grade)'
                        : isDownGrade
                        ? 'پایه سمت پایین‌تر از پایه شخصی (Down Grade)'
                        : isHigherPosGrade
                        ? 'پایه سمت بالاتر از پایه شخصی'
                        : '';

                      return (
                        <td
                          key={col.gradeEn}
                          className={`${cellPad} text-center font-vazir-fd tabular-nums border-l border-slate-100 whitespace-nowrap ${cellClass}`}
                          title={`سمت ${row.label} — ${col.fullLabel}: ${toPersianDigits(val)} نفر${statusHint ? ` (${statusHint})` : ''}`}
                        >
                          {toPersianDigits(val)}
                        </td>
                      );
                    })}
                    <td className={`${cellPad} text-center font-vazir-fd tabular-nums font-bold text-slate-900 bg-slate-50/80 whitespace-nowrap`}>
                      {toPersianDigits(row.rowTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 border-t-2 border-slate-300 font-extrabold text-slate-900">
                <td className={`${cellPad} sticky right-0 z-10 bg-slate-100 border-l border-slate-200 whitespace-nowrap`}>
                  جمع کل پایه شخصی
                </td>
                {gradeMatrix.colGrades.map(col => (
                  <td
                    key={col.gradeEn}
                    className={`${cellPad} text-center font-vazir-fd tabular-nums border-l border-slate-200 whitespace-nowrap`}
                  >
                    {toPersianDigits(col.total)}
                  </td>
                ))}
                <td className={`${cellPad} text-center font-vazir-fd tabular-nums text-indigo-900 bg-indigo-50 whitespace-nowrap`}>
                  {toPersianDigits(gradeMatrix.grandTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-500 px-1">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-100 border border-emerald-300 inline-block" />
            <span>قطر ماتریس: تطابق کامل پایه (Same Grade)</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-rose-100 border border-rose-300 inline-block" />
            <span>پایه سمت پایین‌تر از پایه شخصی (Down Grade)</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-sky-100 border border-sky-300 inline-block" />
            <span>پایه سمت بالاتر از پایه شخصی</span>
          </span>
        </div>
      </div>
    );
  };

  const renderDemographicsBlock = (
    totalScope: number,
    demographics: ReturnType<typeof buildOccupantDemographics>,
    compact = false,
    serviceHeading = 'توزیع سابقه خدمت',
    showGenderHeading = true
  ) => {
    const gapClass = compact ? 'space-y-3' : 'space-y-4';
    return (
      <div className={gapClass}>
        {/* ۱. جنسیت */}
        <div className="space-y-2">
          <div className={`flex items-center text-[11px] font-bold text-slate-700 ${showGenderHeading ? 'justify-between' : 'justify-end'}`}>
            {showGenderHeading && (
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-600" />
                <span>توزیع بر اساس جنسیت</span>
              </span>
            )}
            <span className="font-vazir-fd tabular-nums text-slate-500 font-semibold">
              مجموع: {toPersianDigits(totalScope)} نفر
            </span>
          </div>
          <div className={`grid gap-2.5 ${demographics.genderStats.missingGenderCount > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <div className="p-2.5 rounded-xl bg-sky-50/75 border border-sky-200/80 text-center">
              <div className="text-[11px] font-semibold text-sky-900">مرد</div>
              <div className="text-base font-extrabold font-vazir-fd tabular-nums text-sky-900 mt-0.5">
                {toPersianDigits(demographics.genderStats.maleCount)} نفر
              </div>
              <div className="text-[10px] font-vazir-fd tabular-nums text-sky-700">
                {toPersianDigits(demographics.genderStats.malePct)}٪
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-50/75 border border-rose-200/80 text-center">
              <div className="text-[11px] font-semibold text-rose-900">زن</div>
              <div className="text-base font-extrabold font-vazir-fd tabular-nums text-rose-900 mt-0.5">
                {toPersianDigits(demographics.genderStats.femaleCount)} نفر
              </div>
              <div className="text-[10px] font-vazir-fd tabular-nums text-rose-700">
                {toPersianDigits(demographics.genderStats.femalePct)}٪
              </div>
            </div>
            {demographics.genderStats.missingGenderCount > 0 && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div className="text-[11px] font-semibold text-slate-600">{MISSING_DATA_LABEL}</div>
                <div className="text-base font-extrabold font-vazir-fd tabular-nums text-slate-700 mt-0.5">
                  {toPersianDigits(demographics.genderStats.missingGenderCount)} نفر
                </div>
                <div className="text-[10px] font-vazir-fd tabular-nums text-slate-500">
                  {toPersianDigits(
                    totalScope > 0
                      ? Math.round((demographics.genderStats.missingGenderCount / totalScope) * 100)
                      : 0
                  )}٪
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ۲. سن و ۳. سابقه / سنوات خدمت */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
          {/* گروه‌های سنی */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                <span>توزیع سنی</span>
              </span>
              {demographics.avgAge !== null && (
                <span className="font-vazir-fd tabular-nums text-[10px] font-bold text-indigo-700">
                  میانگین: {toPersianDigits(demographics.avgAge)} سال
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              {demographics.ageBucketRows.map(bucket => (
                <div key={bucket.key} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px] gap-2">
                    <span className="font-medium text-slate-700 truncate">{bucket.label}</span>
                    <span className="font-vazir-fd tabular-nums text-slate-800 font-bold shrink-0">
                      {toPersianDigits(bucket.count)} نفر ({toPersianDigits(bucket.percent)}٪)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        bucket.key === '__missing_age__' ? 'bg-slate-400' : 'bg-indigo-600'
                      }`}
                      style={{ width: `${bucket.count > 0 ? Math.max(4, bucket.percent) : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* گروه‌های سابقه / سنوات خدمت */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-teal-600" />
                <span>{serviceHeading}</span>
              </span>
              {demographics.avgServiceYears !== null && (
                <span className="font-vazir-fd tabular-nums text-[10px] font-bold text-teal-700">
                  میانگین: {toPersianDigits(demographics.avgServiceYears)} سال
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              {demographics.serviceBucketRows.map(bucket => (
                <div key={bucket.key} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px] gap-2">
                    <span className="font-medium text-slate-700 truncate">{bucket.label}</span>
                    <span className="font-vazir-fd tabular-nums text-slate-800 font-bold shrink-0">
                      {toPersianDigits(bucket.count)} نفر ({toPersianDigits(bucket.percent)}٪)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        bucket.key === '__missing_service__' ? 'bg-slate-400' : 'bg-teal-600'
                      }`}
                      style={{ width: `${bucket.count > 0 ? Math.max(4, bucket.percent) : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderEliteDemographicsBlock = (summary: EliteSummaryData, compact = false) =>
    renderDemographicsBlock(summary.totalElitesScope, summary, compact);

  const renderVeteranDemographicsBlock = (summary: VeteranConversionSummaryData, compact = false) =>
    renderDemographicsBlock(summary.totalCount, summary, compact);

  const renderOccupantsDemographicsBlock = (
    summary: OccupantsDemographicsSummaryData,
    compact = false,
    showGenderHeading = true
  ) => renderDemographicsBlock(summary.totalCount, summary, compact, 'توزیع سنوات خدمت', showGenderHeading);

  const renderEliteRosterTable = (
    items: (typeof dashboardPositions),
    compact = false,
    allowClickRow = true
  ) => {
    const cellPad = compact ? 'py-2 px-2.5' : 'py-2.5 px-3';
    if (items.length === 0) {
      return (
        <div className="py-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
          شاغل نخبه‌ای منطبق با فیلتر انتخاب‌شده در این محدوده یافت نشد.
        </div>
      );
    }
    return (
      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-right border-collapse text-xs">
            <thead className="sticky top-0 z-10">
              <tr className="bg-slate-100/95 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                <th className={`${cellPad} border-l border-slate-200`}>عنوان سمت / جایگاه</th>
                <th className={`${cellPad} border-l border-slate-200 whitespace-nowrap`}>شاغل، سن، سابقه و جنسیت</th>
                <th className={`${cellPad} border-l border-slate-200 whitespace-nowrap`}>شرکت و واحد</th>
                <th className={`${cellPad} border-l border-slate-200 whitespace-nowrap`}>گروه نخبگی</th>
                <th className={`${cellPad} border-l border-slate-200 whitespace-nowrap`}>دانشگاه / مقطع</th>
                <th className={`${cellPad} border-l border-slate-200 text-center whitespace-nowrap`}>پایه سمت / شخصی</th>
                <th className={`${cellPad} whitespace-nowrap`}>مسیر و وضعیت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map(pos => {
                const deg = getEliteDegree(pos);
                const trackStatus = getEliteTrackStatus(pos);
                const occGender = getEliteOccupantGender(pos);
                const occAge = getEliteAge(pos);
                const occService = getEliteServiceYears(pos);
                const personalGradeEn = getElitePersonalGradeKey(pos);
                const personalGradeLabel =
                  personalGradeEn === 'بدون پایه شخصی'
                    ? 'بدون پایه شخصی'
                    : personalGradeEn === MISSING_DATA_LABEL
                    ? MISSING_DATA_LABEL
                    : formatPositionGrade(personalGradeEn);
                const metaParts = [
                  pos.employmentType || 'رسمی',
                  occGender !== MISSING_DATA_LABEL ? occGender : null,
                  occAge !== null ? `${toPersianDigits(occAge)} ساله` : null,
                  occService !== null ? `${toPersianDigits(occService)} سال سابقه` : null
                ].filter(Boolean);
                return (
                  <tr
                    key={pos.id}
                    onClick={allowClickRow ? (e) => {
                      e.stopPropagation();
                      setDetailModalPosition(pos);
                    } : undefined}
                    className={`transition-colors ${
                      allowClickRow ? 'cursor-pointer hover:bg-amber-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className={`${cellPad} border-l border-slate-100`}>
                      <div className="font-bold text-slate-900">{pos.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-vazir-fd tabular-nums">
                        {pos.jobFamilyName} · {toPersianDigits(pos.positionNumber)}
                      </div>
                    </td>
                    <td className={`${cellPad} border-l border-slate-100 whitespace-nowrap`}>
                      <div>
                        <div className="font-semibold text-emerald-800">{pos.occupantName || 'شاغل نخبه'}</div>
                        <div className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                          {metaParts.join(' · ')}
                        </div>
                      </div>
                    </td>
                    <td className={`${cellPad} border-l border-slate-100`}>
                      <div className="font-semibold text-slate-800">{COMPANIES[pos.company].shortName}</div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[180px]" title={pos.management || pos.department}>
                        {pos.management || pos.department}
                      </div>
                    </td>
                    <td className={`${cellPad} border-l border-slate-100 text-slate-700 font-medium`}>
                      {getEliteCategory(pos)}
                    </td>
                    <td className={`${cellPad} border-l border-slate-100`}>
                      <div className="font-semibold text-slate-800">{deg}</div>
                      <div className="text-[11px] text-slate-500">
                        {pos.eliteUniversity || MISSING_DATA_LABEL}
                        {pos.eliteAwardYear ? ` · ${pos.eliteAwardYear}` : ''}
                      </div>
                    </td>
                    <td className={`${cellPad} border-l border-slate-100 text-center font-vazir-fd tabular-nums whitespace-nowrap`}>
                      <div className="font-bold text-slate-900">سمت: {formatPositionGrade(pos.grade)}</div>
                      <div className="text-[10px] text-indigo-700 font-medium mt-0.5">
                        شخصی: {personalGradeLabel}
                      </div>
                    </td>
                    <td className={`${cellPad} text-slate-700`}>
                      <span className="inline-block text-[11px] font-semibold text-amber-800">
                        {trackStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Post Type breakdown
  const POST_TYPE_COLORS = [
    '#7c3aed', // violet
    '#2563eb', // blue
    '#059669', // emerald
    '#d97706', // amber
    '#dc2626', // red
    '#0891b2', // cyan
    '#db2777', // pink
    '#4f46e5', // indigo
    '#0d9488', // teal
    '#ea580c', // orange
    '#65a30d', // lime
    '#9333ea', // purple
    '#0284c7', // sky
    '#be123c', // rose
    '#b45309'  // brown-amber
  ];

  const postTypeStats = [
    {
      code: 'NONE',
      name: 'فاقد کد',
      count: dashboardPositions.filter(p => !p.postType || p.postType.trim() === '').length
    },
    ...POST_TYPES.map(pt => ({
      code: pt.code,
      name: pt.name,
      count: dashboardPositions.filter(p => p.postType === pt.code).length
    }))
  ]
    .filter(p => p.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((item, idx) => ({
      ...item,
      label: item.code === 'NONE'
        ? 'فاقد کد'
        : item.name
          ? `کد ${toPersianDigits(item.code)} - ${item.name}`
          : `کد ${toPersianDigits(item.code)}`,
      color: item.code === 'NONE' ? '#64748b' : POST_TYPE_COLORS[idx % POST_TYPE_COLORS.length]
    }));

  const totalPostTypePositions = postTypeStats.reduce((sum, item) => sum + item.count, 0);

  const blockedCount = dashboardPositions.filter(p => p.isOrgStructureBlocked).length;

  const totalCount = dashboardPositions.length;
  const occupiedCount = dashboardPositions.filter(p => p.occupancyStatus === 'دارای شاغل').length;
  const vacantCount = dashboardPositions.filter(p => p.occupancyStatus === 'بلاتصدی').length;
  const activeRequestsCount = dashboardPositions.filter(p => p.requestStatus !== 'بدون درخواست').length;
  const occupiedPercent = totalCount > 0 ? Math.round((occupiedCount / totalCount) * 100) : 0;
  const vacantPercent = totalCount > 0 ? Math.round((vacantCount / totalCount) * 100) : 0;
  const activeRequestsPercent = totalCount > 0 ? Math.round((activeRequestsCount / totalCount) * 100) : 0;
  const blockedPercent = totalCount > 0 ? Math.round((blockedCount / totalCount) * 100) : 0;

  const companyKpiBreakdown = useMemo(() => {
    return scopedCompanyOrder.map(code => {
      const list = dashboardPositions.filter(p => p.company === code);
      const total = list.length;
      const occupied = list.filter(p => p.occupancyStatus === 'دارای شاغل').length;
      const vacant = list.filter(p => p.occupancyStatus === 'بلاتصدی').length;
      const activeRequests = list.filter(p => p.requestStatus !== 'بدون درخواست').length;
      const blocked = list.filter(p => p.isOrgStructureBlocked).length;
      return {
        code,
        info: COMPANIES[code],
        total,
        occupied,
        vacant,
        activeRequests,
        blocked
      };
    });
  }, [dashboardPositions, scopedCompanyOrder]);

  const getSubsidiaryName = (p: (typeof dashboardPositions)[number]) =>
    (p.management || '').trim() || 'واحدهای ستادی / سایر';

  const effectiveKpiCompany: CompanyCode | null =
    isCompanyScoped && currentUser.company
      ? currentUser.company
      : modalCompanyCode !== 'ALL'
      ? modalCompanyCode
      : null;

  const kpiCompanyPositions = useMemo(() => {
    if (!effectiveKpiCompany) return dashboardPositions;
    return dashboardPositions.filter(p => p.company === effectiveKpiCompany);
  }, [dashboardPositions, effectiveKpiCompany]);

  const subsidiaryKpiBreakdown = useMemo(() => {
    if (!effectiveKpiCompany) return [];
    const grouped = new Map<string, typeof dashboardPositions>();
    kpiCompanyPositions.forEach(pos => {
      const subName = getSubsidiaryName(pos);
      const arr = grouped.get(subName) || [];
      arr.push(pos);
      grouped.set(subName, arr);
    });
    return Array.from(grouped.entries())
      .map(([name, list]) => {
        const total = list.length;
        const occupied = list.filter(p => p.occupancyStatus === 'دارای شاغل').length;
        const vacant = list.filter(p => p.occupancyStatus === 'بلاتصدی').length;
        const activeRequests = list.filter(p => p.requestStatus !== 'بدون درخواست').length;
        const blocked = list.filter(p => p.isOrgStructureBlocked).length;
        return {
          name,
          total,
          occupied,
          vacant,
          activeRequests,
          blocked
        };
      })
      .sort((a, b) => (b.total - a.total) || a.name.localeCompare(b.name, 'fa'));
  }, [effectiveKpiCompany, kpiCompanyPositions]);

  const kpiScopedPositions = useMemo(() => {
    let base = kpiCompanyPositions;
    if (effectiveKpiCompany && modalManagement !== 'ALL') {
      base = base.filter(p => getSubsidiaryName(p) === modalManagement);
    }
    return base;
  }, [kpiCompanyPositions, effectiveKpiCompany, modalManagement]);

  const scopedActiveRequestsCount = useMemo(() => {
    return kpiScopedPositions.filter(pos => {
      if (modalFamilyCode !== 'ALL' && pos.jobFamilyCode !== modalFamilyCode) return false;
      return pos.requestStatus !== 'بدون درخواست';
    }).length;
  }, [kpiScopedPositions, modalFamilyCode]);

  const scopedBlockedCount = useMemo(() => {
    return kpiScopedPositions.filter(pos => {
      if (modalFamilyCode !== 'ALL' && pos.jobFamilyCode !== modalFamilyCode) return false;
      return Boolean(pos.isOrgStructureBlocked);
    }).length;
  }, [kpiScopedPositions, modalFamilyCode]);

  const modalJobFamilyBreakdown = useMemo(() => {
    return OIL_JOB_FAMILIES.map(fam => {
      const list = kpiScopedPositions.filter(p => p.jobFamilyCode === fam.familyCode);
      const total = list.length;
      const occupied = list.filter(p => p.occupancyStatus === 'دارای شاغل').length;
      const vacant = list.filter(p => p.occupancyStatus === 'بلاتصدی').length;
      const activeRequests = list.filter(p => p.requestStatus !== 'بدون درخواست').length;
      const blocked = list.filter(p => p.isOrgStructureBlocked).length;
      return { fam, count: total, total, occupied, vacant, activeRequests, blocked };
    }).filter(f => f.total > 0).sort((a, b) => b.total - a.total);
  }, [kpiScopedPositions]);

  const modalPositions = useMemo(() => {
    if (!activeKpiModal) return [];
    return kpiScopedPositions.filter(pos => {
      if (modalFamilyCode !== 'ALL' && pos.jobFamilyCode !== modalFamilyCode) return false;
      if (activeKpiModal === 'occupied') return pos.occupancyStatus === 'دارای شاغل';
      if (activeKpiModal === 'vacant') return pos.occupancyStatus === 'بلاتصدی';
      if (activeKpiModal === 'requests_blocked') {
        if (box4Filter === 'ACTIVE_REQUESTS') return pos.requestStatus !== 'بدون درخواست';
        if (box4Filter === 'BLOCKED') return Boolean(pos.isOrgStructureBlocked);
        return pos.requestStatus !== 'بدون درخواست' || Boolean(pos.isOrgStructureBlocked);
      }
      return true;
    });
  }, [activeKpiModal, kpiScopedPositions, modalFamilyCode, box4Filter]);

  const computeUnitAnalytics = (list: typeof dashboardPositions, pastRecords: PastRetirementRecord[] = []) => {
    const total = list.length;
    const occupiedList = list.filter(p => p.occupancyStatus === 'دارای شاغل');
    const vacant = list.filter(p => p.occupancyStatus === 'بلاتصدی').length;

    // 1. Recruitment plans
    const plans = activeRecruitmentPlans.map((plan, index) => {
      const count = list.filter(p => getPrimaryPlan(p) === plan).length;
      return {
        plan,
        count,
        color: PLAN_COLORS[index % PLAN_COLORS.length]
      };
    });
    const plannedTotal = plans.reduce((s, item) => s + item.count, 0);
    const unplannedCount = Math.max(0, total - plannedTotal);

    // 2. Degrees
    const baseDegrees = degreeLevels.map(deg => ({
      degree: deg,
      count: list.filter(p => p.degreeLevel === deg).length
    }));
    const altDegreesList = altDegrees.map(alt => ({
      degree: alt,
      count: list.filter(p =>
        isUsingRealData
          ? p.alternativeDegreeLevel === alt
          : (p.alternativeDegreeLevel || 'فاقد جایگزین') === alt
      ).length
    }));

    // 3. Work conditions
    const rotational = list.filter(p => p.isRotational === true).length;
    const resident = list.filter(p => p.isRotational === false).length;
    const shiftWork = list.filter(p => p.isShiftWork === true).length;
    const dayWork = list.filter(p => p.isShiftWork === false).length;

    // 4. Gender
    const posMale = list.filter(p => p.genderRequirement === 'مرد').length;
    const posFemale = list.filter(p => p.genderRequirement === 'زن').length;
    const posAny = list.filter(p =>
      isUsingRealData ? p.genderRequirement === 'زن یا مرد' : !p.genderRequirement || p.genderRequirement === 'زن یا مرد'
    ).length;
    const occMale = occupiedList.filter(p => getOccupantGender(p) === 'مرد').length;
    const occFemale = occupiedList.filter(p => getOccupantGender(p) === 'زن').length;
    const occUnspecified = occupiedList.length - occMale - occFemale;

    // 5. Provinces (hide 0/0/0)
    const provinces = IRAN_PROVINCES.map(prov => {
      const normTarget = normalizeProvinceName(prov);
      const provList = list.filter(p => normalizeProvinceName(p.province) === normTarget);
      const provVacant = provList.filter(p => p.occupancyStatus === 'بلاتصدی').length;
      const provOccupied = provList.filter(p => p.occupancyStatus === 'دارای شاغل').length;
      return {
        province: prov === 'کهگیلویه بویر احمد' ? 'کهگیلویه و بویراحمد' : prov,
        total: provList.length,
        occupied: provOccupied,
        vacant: provVacant
      };
    })
      .filter(p => !(p.total === 0 && p.occupied === 0 && p.vacant === 0))
      .sort((a, b) => (b.total - a.total) || a.province.localeCompare(b.province, 'fa'));

    // 6. Employment types (for occupied positions)
    const employmentTypes = EMPLOYMENT_TYPES.map(type => ({
      type,
      count: occupiedList.filter(p => getPositionEmploymentType(p) === type).length
    }));

    // 6B. Hiring types (نوع استخدام for occupied positions)
    const hiringTypes = allHiringTypeCategories.map(type => ({
      type,
      count: occupiedList.filter(p => getPositionHiringType(p) === type).length
    }));
    const missingHiringTypeUnitCount = occupiedList.filter(
      p => getPositionHiringType(p) === MISSING_DATA_LABEL
    ).length;

    // 7. Grades breakdown
    const grades = buildGradeStats(list);
    const gradeAlignment = getGradeAlignmentCounts(occupiedList);

    // 8. Post types breakdown
    const postTypes = [
      {
        code: 'NONE',
        name: 'فاقد کد',
        count: list.filter(p => !p.postType || p.postType.trim() === '').length
      },
      ...POST_TYPES.map(pt => ({
        code: pt.code,
        name: pt.name,
        count: list.filter(p => p.postType === pt.code).length
      }))
    ]
      .filter(p => p.count > 0)
      .sort((a, b) => b.count - a.count)
      .map((item, idx) => ({
        ...item,
        label: item.code === 'NONE'
          ? 'فاقد کد'
          : item.name
            ? `کد ${toPersianDigits(item.code)} - ${item.name}`
            : `کد ${toPersianDigits(item.code)}`,
        color: item.code === 'NONE' ? '#64748b' : POST_TYPE_COLORS[idx % POST_TYPE_COLORS.length]
      }));

    // 9. Retirement matrices (Past 10 years 1394-1404 & Future 10 years)
    const past10YearsRetirementMatrixUnit = buildPastRetirementYearMatrix(pastRecords);
    const retirement10YearsMatrixUnit = buildRetirementYearMatrix(list, 10);
    // 10. Retirement deferral rows
    const retirementDeferralRowsUnit = buildRetirementDeferralRows(list);
    // 11. Education level cross-tabulation matrix
    const educationMatrixUnit = buildEducationMatrix(list);
    // 11B. Overall occupants demographics
    const occupantsDemographicsUnit = buildOccupantsDemographicsSummary(list);
    // 12. Veteran conversion summary
    const veteranConversionSummaryUnit = buildVeteranConversionSummary(list);
    // 13. Elites & top talents summary
    const eliteSummaryUnit = buildEliteSummary(list);

    return {
      total,
      occupied: occupiedList.length,
      vacant,
      plans,
      plannedTotal,
      unplannedCount,
      baseDegrees,
      altDegreesList,
      rotational,
      resident,
      shiftWork,
      dayWork,
      posMale,
      posFemale,
      posAny,
      occMale,
      occFemale,
      occUnspecified,
      provinces,
      employmentTypes,
      hiringTypes,
      missingHiringTypeCount: missingHiringTypeUnitCount,
      grades,
      gradeAlignment,
      postTypes,
      past10YearsRetirementMatrix: past10YearsRetirementMatrixUnit,
      retirement10YearsMatrix: retirement10YearsMatrixUnit,
      retirementDeferralRows: retirementDeferralRowsUnit,
      educationMatrix: educationMatrixUnit,
      occupantsDemographics: occupantsDemographicsUnit,
      veteranConversionSummary: veteranConversionSummaryUnit,
      eliteSummary: eliteSummaryUnit
    };
  };

  const companySectionBreakdowns = useMemo(() => {
    return scopedCompanyOrder.map(code => {
      const list = dashboardPositions.filter(p => p.company === code);
      const compPast = scopedPastRetirements.filter(r => r.company === code);
      return {
        code,
        info: COMPANIES[code],
        ...computeUnitAnalytics(list, compPast)
      };
    });
  }, [dashboardPositions, scopedCompanyOrder, scopedPastRetirements, isUsingRealData, retirementBaseYear]);

  const effectiveSectionCompany: CompanyCode | null =
    isCompanyScoped && currentUser.company
      ? currentUser.company
      : modalCompanyCode !== 'ALL'
      ? modalCompanyCode
      : null;

  const subsidiarySectionBreakdowns = useMemo(() => {
    if (!effectiveSectionCompany) return [];
    const compPositions = dashboardPositions.filter(p => p.company === effectiveSectionCompany);
    const grouped = new Map<string, typeof dashboardPositions>();
    compPositions.forEach(pos => {
      const subName = getSubsidiaryName(pos);
      const arr = grouped.get(subName) || [];
      arr.push(pos);
      grouped.set(subName, arr);
    });
    return Array.from(grouped.entries())
      .map(([name, list]) => {
        const subPast = scopedPastRetirements.filter(
          r => r.company === effectiveSectionCompany && r.management === name
        );
        return {
          name,
          ...computeUnitAnalytics(list, subPast)
        };
      })
      .sort((a, b) => (b.total - a.total) || a.name.localeCompare(b.name, 'fa'));
  }, [dashboardPositions, effectiveSectionCompany, scopedPastRetirements, isUsingRealData, retirementBaseYear]);

  const sectionEducationScopePositions = useMemo(() => {
    let base = dashboardPositions;
    if (effectiveSectionCompany) {
      base = base.filter(p => p.company === effectiveSectionCompany);
      if (modalSectionManagement !== 'ALL') {
        base = base.filter(p => getSubsidiaryName(p) === modalSectionManagement);
      }
    }
    return base;
  }, [dashboardPositions, effectiveSectionCompany, modalSectionManagement]);

  const jobFamilyEducationMatrices = useMemo(() => {
    return OIL_JOB_FAMILIES.map(fam => {
      const famPositions = sectionEducationScopePositions.filter(p => p.jobFamilyCode === fam.familyCode);
      return {
        fam,
        total: famPositions.length,
        occupied: famPositions.filter(p => p.occupancyStatus === 'دارای شاغل').length,
        vacant: famPositions.filter(p => p.occupancyStatus === 'بلاتصدی').length,
        matrix: buildEducationMatrix(famPositions)
      };
    })
      .filter(item => item.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [sectionEducationScopePositions]);

  return (
    <div className="space-y-6">
      {/* Quick KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        {/* Box 1: کل سمت‌های سازمانی به تفکیک خانواده‌های شغلی */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openKpiModal('total')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openKpiModal('total');
            }
          }}
          className="bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden cursor-pointer hover:shadow-md hover:border-blue-300 transition-all duration-200 group text-right"
        >
          <div className="h-1 w-full bg-blue-600/85" />
          <div className="p-4 pb-3.5 border-b border-slate-100">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Briefcase className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-800 leading-snug">کل سمت‌های سازمانی</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 group-hover:text-blue-600 transition-colors font-medium shrink-0 pt-0.5">
                <Maximize2 className="w-3 h-3" />
                <span>مشاهده کامل</span>
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-3">
              <span className="text-2xl font-vazir-fd tabular-nums font-extrabold text-slate-900 tracking-tight">
                {toPersianDigits(totalCount)}
              </span>
              <span className="text-xs font-medium text-slate-500">سمت سازمانی</span>
            </div>
          </div>

          <div className="px-4 py-3 bg-slate-50/40 space-y-2 flex-1 flex flex-col">
            <div className="text-[11px] font-semibold text-slate-500">
              تفکیک خانواده‌های شغلی (تعداد و درصد):
            </div>
            <div className="max-h-44 overflow-y-auto pl-1 divide-y divide-slate-100">
              {jobFamilyBreakdown.map(({ fam, total }) => {
                const familySharePct = totalCount > 0 ? Math.round((total / totalCount) * 100) : 0;
                return (
                  <div key={fam.familyCode} className="flex items-center justify-between gap-2 text-[11px] py-1.5 px-1.5 rounded-md hover:bg-white transition-colors">
                    <span className="text-slate-700 font-medium truncate" title={fam.familyName}>
                      {fam.familyName}
                    </span>
                    <span className="font-vazir-fd tabular-nums font-bold text-slate-800 shrink-0 flex items-center gap-1">
                      <span>{toPersianDigits(total)}</span>
                      <span className="text-[10px] font-medium text-blue-600">({toPersianDigits(familySharePct)}٪)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Box 2: سمت‌های دارای شاغل + درصد فقط برای کل + تعداد شاغلین در هر خانواده شغلی */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openKpiModal('occupied')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openKpiModal('occupied');
            }
          }}
          className="bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden cursor-pointer hover:shadow-md hover:border-emerald-300 transition-all duration-200 group text-right"
        >
          <div className="h-1 w-full bg-emerald-600/85" />
          <div className="p-4 pb-3.5 border-b border-slate-100">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-800 leading-snug">سمت‌های دارای شاغل</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 group-hover:text-emerald-600 transition-colors font-medium shrink-0 pt-0.5">
                <Maximize2 className="w-3 h-3" />
                <span>مشاهده کامل</span>
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2 mt-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-vazir-fd tabular-nums font-extrabold text-emerald-700 tracking-tight">
                  {toPersianDigits(occupiedCount)}
                </span>
                <span className="text-xs font-medium text-slate-500">سمت</span>
              </div>
              <span className="text-[11px] font-vazir-fd tabular-nums font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                {toPersianDigits(occupiedPercent)}٪ از کل
              </span>
            </div>
          </div>

          <div className="px-4 py-3 bg-slate-50/40 space-y-2 flex-1 flex flex-col">
            <div className="text-[11px] font-semibold text-slate-500">
              تفکیک خانواده شغلی (تعداد و درصد)
            </div>
            <div className="max-h-44 overflow-y-auto pl-1 divide-y divide-slate-100">
              {[...jobFamilyBreakdown]
                .sort((a, b) => b.occupied - a.occupied)
                .map(({ fam, total, occupied }) => {
                  const famOccupiedPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
                  return (
                    <div key={fam.familyCode} className="flex items-center justify-between gap-2 text-[11px] py-1.5 px-1.5 rounded-md hover:bg-white transition-colors">
                      <span className="text-slate-700 font-medium truncate" title={fam.familyName}>
                        {fam.familyName}
                      </span>
                      <span className={`font-vazir-fd tabular-nums font-bold shrink-0 flex items-center gap-1 ${occupied > 0 ? 'text-slate-800' : 'text-slate-400'}`}>
                        <span>{toPersianDigits(occupied)}</span>
                        <span className={`text-[10px] font-medium ${occupied > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                          ({toPersianDigits(famOccupiedPct)}٪)
                        </span>
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Box 3: سمت‌های بلاتصدی + درصد فقط برای کل + تعداد بلاتصدی در هر خانواده شغلی */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openKpiModal('vacant')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openKpiModal('vacant');
            }
          }}
          className="bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden cursor-pointer hover:shadow-md hover:border-rose-300 transition-all duration-200 group text-right"
        >
          <div className="h-1 w-full bg-rose-600/85" />
          <div className="p-4 pb-3.5 border-b border-slate-100">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-800 leading-snug">سمت‌های بلاتصدی</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 group-hover:text-rose-600 transition-colors font-medium shrink-0 pt-0.5">
                <Maximize2 className="w-3 h-3" />
                <span>مشاهده کامل</span>
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2 mt-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-vazir-fd tabular-nums font-extrabold text-rose-700 tracking-tight">
                  {toPersianDigits(vacantCount)}
                </span>
                <span className="text-xs font-medium text-slate-500">سمت</span>
              </div>
              <span className="text-[11px] font-vazir-fd tabular-nums font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700">
                {toPersianDigits(vacantPercent)}٪ از کل
              </span>
            </div>
          </div>

          <div className="px-4 py-3 bg-slate-50/40 space-y-2 flex-1 flex flex-col">
            <div className="text-[11px] font-semibold text-slate-500">
              تفکیک خانواده شغلی (تعداد و درصد)
            </div>
            <div className="max-h-44 overflow-y-auto pl-1 divide-y divide-slate-100">
              {[...jobFamilyBreakdown]
                .sort((a, b) => b.vacant - a.vacant)
                .map(({ fam, total, vacant }) => {
                  const famVacantPct = total > 0 ? Math.round((vacant / total) * 100) : 0;
                  return (
                    <div key={fam.familyCode} className="flex items-center justify-between gap-2 text-[11px] py-1.5 px-1.5 rounded-md hover:bg-white transition-colors">
                      <span className="text-slate-700 font-medium truncate" title={fam.familyName}>
                        {fam.familyName}
                      </span>
                      <span className={`font-vazir-fd tabular-nums font-bold shrink-0 flex items-center gap-1 ${vacant > 0 ? 'text-slate-800' : 'text-slate-400'}`}>
                        <span>{toPersianDigits(vacant)}</span>
                        <span className={`text-[10px] font-medium ${vacant > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                          ({toPersianDigits(famVacantPct)}٪)
                        </span>
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Box 4: درخواست‌های فعال جذب و بلوکه ساختار سازمانی */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openKpiModal('requests_blocked')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openKpiModal('requests_blocked');
            }
          }}
          className="bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden cursor-pointer hover:shadow-md hover:border-amber-300 transition-all duration-200 group text-right"
        >
          <div className="h-1 w-full bg-amber-500/90" />
          <div className="p-4 pb-3.5 border-b border-slate-100">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-800 leading-snug">جذب و بلوکه ساختار</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 group-hover:text-amber-700 transition-colors font-medium shrink-0 pt-0.5">
                <Maximize2 className="w-3 h-3" />
                <span>مشاهده کامل</span>
              </span>
            </div>

            <div className="grid grid-cols-2 divide-x divide-x-reverse divide-slate-100 mt-3">
              <div className="pl-2 min-w-0">
                <span className="text-[11px] font-medium text-slate-500 block leading-tight">درخواست فعال جذب</span>
                <div className="flex items-baseline gap-1 mt-1 flex-wrap">
                  <span className="text-xl font-vazir-fd tabular-nums font-extrabold text-amber-700 tracking-tight">
                    {toPersianDigits(activeRequestsCount)}
                  </span>
                  <span className="text-[10px] font-vazir-fd tabular-nums font-semibold text-amber-600">
                    ({toPersianDigits(activeRequestsPercent)}٪)
                  </span>
                </div>
              </div>

              <div className="pr-3 min-w-0">
                <div className="flex items-center gap-1">
                  <Lock className="w-3 h-3 text-rose-500 shrink-0" />
                  <span className="text-[11px] font-medium text-slate-500 block leading-tight">بلوکه ساختار</span>
                </div>
                <div className="flex items-baseline gap-1 mt-1 flex-wrap">
                  <span className="text-xl font-vazir-fd tabular-nums font-extrabold text-rose-700 tracking-tight">
                    {toPersianDigits(blockedCount)}
                  </span>
                  <span className="text-[10px] font-vazir-fd tabular-nums font-semibold text-rose-600">
                    ({toPersianDigits(blockedPercent)}٪)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="px-4 py-3 bg-slate-50/40 space-y-2 flex-1 flex flex-col">
            <div className="text-[11px] font-semibold text-slate-500">
              درخواست فعال / بلوکه در خانواده‌های شغلی (با درصد):
            </div>
            <div className="max-h-44 overflow-y-auto pl-1 divide-y divide-slate-100">
              {[...jobFamilyBreakdown]
                .sort((a, b) => (b.activeRequests + b.blocked) - (a.activeRequests + a.blocked))
                .map(({ fam, total, activeRequests, blocked }) => {
                  const famReqPct = total > 0 ? Math.round((activeRequests / total) * 100) : 0;
                  const famBlockedPct = total > 0 ? Math.round((blocked / total) * 100) : 0;
                  return (
                    <div key={fam.familyCode} className="flex items-center justify-between gap-2 text-[11px] py-1.5 px-1.5 rounded-md hover:bg-white transition-colors">
                      <span className="text-slate-700 font-medium truncate" title={fam.familyName}>
                        {fam.familyName}
                      </span>
                      <div className="flex items-center gap-1 shrink-0 font-vazir-fd tabular-nums font-bold text-[10px]">
                        <span className={activeRequests > 0 ? 'text-amber-700' : 'text-slate-400'} title="درخواست فعال جذب">
                          {toPersianDigits(activeRequests)} ({toPersianDigits(famReqPct)}٪)
                        </span>
                        <span className="text-slate-300">/</span>
                        <span className={blocked > 0 ? 'text-rose-700' : 'text-slate-400'} title="بلوکه ساختار">
                          {toPersianDigits(blocked)} ({toPersianDigits(famBlockedPct)}٪)
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Organized Analytical Sections Switcher */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
        <button
          type="button"
          onClick={() =>
            setActiveDashboardTab(prev => (prev === 'positions_occupants' ? null : 'positions_occupants'))
          }
          className={`px-4 py-3.5 rounded-2xl border text-right transition-all duration-150 cursor-pointer flex items-center justify-between gap-3 group ${
            activeDashboardTab === 'positions_occupants'
              ? 'bg-slate-900 text-white border-slate-900 shadow-md'
              : 'bg-white text-slate-800 border-slate-200/90 shadow-xs hover:border-indigo-300 hover:shadow-md'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              activeDashboardTab === 'positions_occupants'
                ? 'bg-indigo-500/20 text-indigo-300'
                : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100/80'
            }`}>
              <Briefcase className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-[13px] font-bold leading-snug truncate" title="وضعیت سمت‌های سازمانی و شاغلین">
                وضعیت سمت‌های سازمانی و شاغلین
              </div>
              <div className={`text-[11px] mt-0.5 leading-snug truncate ${
                activeDashboardTab === 'positions_occupants' ? 'text-slate-300' : 'text-slate-500'
              }`}>
                تحصیلات، جنسیت، سن، سنوات خدمت، رابطه و نوع استخدام، پایه و استان
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-[11px] font-vazir-fd tabular-nums font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${
              activeDashboardTab === 'positions_occupants'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}>
              {toPersianDigits(totalCount)} سمت
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${
              activeDashboardTab === 'positions_occupants'
                ? 'rotate-180 text-indigo-300'
                : 'text-slate-400 group-hover:text-indigo-600'
            }`} />
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setActiveDashboardTab(prev => (prev === 'retirement' ? null : 'retirement'))
          }
          className={`px-4 py-3.5 rounded-2xl border text-right transition-all duration-150 cursor-pointer flex items-center justify-between gap-3 group ${
            activeDashboardTab === 'retirement'
              ? 'bg-slate-900 text-white border-slate-900 shadow-md'
              : 'bg-white text-slate-800 border-slate-200/90 shadow-xs hover:border-rose-300 hover:shadow-md'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              activeDashboardTab === 'retirement'
                ? 'bg-rose-500/20 text-rose-300'
                : 'bg-rose-50 text-rose-600 group-hover:bg-rose-100/80'
            }`}>
              <Clock className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-[13px] font-bold leading-snug truncate" title="بازنشستگی">
                بازنشستگی
              </div>
              <div className={`text-[11px] mt-0.5 leading-snug truncate ${
                activeDashboardTab === 'retirement' ? 'text-slate-300' : 'text-slate-500'
              }`}>
                در آستانه بازنشستگی و مجوزهای تعویق بازنشستگی
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-[11px] font-vazir-fd tabular-nums font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${
              activeDashboardTab === 'retirement'
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-700'
            }`}>
              {toPersianDigits(retirement10YearsList.length + retirementDeferralRows.length)} نفر
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${
              activeDashboardTab === 'retirement'
                ? 'rotate-180 text-rose-300'
                : 'text-slate-400 group-hover:text-rose-600'
            }`} />
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setActiveDashboardTab(prev => (prev === 'veterans' ? null : 'veterans'))
          }
          className={`px-4 py-3.5 rounded-2xl border text-right transition-all duration-150 cursor-pointer flex items-center justify-between gap-3 group ${
            activeDashboardTab === 'veterans'
              ? 'bg-slate-900 text-white border-slate-900 shadow-md'
              : 'bg-white text-slate-800 border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              activeDashboardTab === 'veterans'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100/80'
            }`}>
              <ShieldCheck className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-[13px] font-bold leading-snug truncate" title="شاغلین تبدیل وضعیت یافته با شرایط ایثارگری">
                شاغلین تبدیل وضعیت یافته با شرایط ایثارگری
              </div>
              <div className={`text-[11px] mt-0.5 leading-snug truncate ${
                activeDashboardTab === 'veterans' ? 'text-slate-300' : 'text-slate-500'
              }`}>
                بر اساس مجوز، تحصیلات، کد ۳۱، سن، سابقه و جنسیت
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-[11px] font-vazir-fd tabular-nums font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${
              activeDashboardTab === 'veterans'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-50 text-emerald-700'
            }`}>
              {toPersianDigits(veteranConversionSummary.totalCount)} نفر
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${
              activeDashboardTab === 'veterans'
                ? 'rotate-180 text-emerald-300'
                : 'text-slate-400 group-hover:text-emerald-600'
            }`} />
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setActiveDashboardTab(prev => (prev === 'elites' ? null : 'elites'))
          }
          className={`px-4 py-3.5 rounded-2xl border text-right transition-all duration-150 cursor-pointer flex items-center justify-between gap-3 group ${
            activeDashboardTab === 'elites'
              ? 'bg-slate-900 text-white border-slate-900 shadow-md'
              : 'bg-white text-slate-800 border-slate-200/90 shadow-xs hover:border-amber-300 hover:shadow-md'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              activeDashboardTab === 'elites'
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-amber-50 text-amber-600 group-hover:bg-amber-100/80'
            }`}>
              <Award className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-[13px] font-bold leading-snug truncate" title="نخبگان و استعدادهای درخشان">
                نخبگان و استعدادهای درخشان
              </div>
              <div className={`text-[11px] mt-0.5 leading-snug truncate ${
                activeDashboardTab === 'elites' ? 'text-slate-300' : 'text-slate-500'
              }`}>
                رده نخبگی، پایه سمت و شخصی، سن، سابقه و جنسیت
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-[11px] font-vazir-fd tabular-nums font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${
              activeDashboardTab === 'elites'
                ? 'bg-amber-600 text-white'
                : 'bg-amber-50 text-amber-800'
            }`}>
              {toPersianDigits(eliteSummary.totalElitesScope)} نفر
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${
              activeDashboardTab === 'elites'
                ? 'rotate-180 text-amber-300'
                : 'text-slate-400 group-hover:text-amber-600'
            }`} />
          </div>
        </button>
      </div>

      {/* Grid: 2 columns (visible only when a section is selected) */}
      {activeDashboardTab && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {activeDashboardTab === 'positions_occupants' && (
          <>
        {/* 7A. Occupied Positions by Employment Type */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('employment_type')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('employment_type');
            }
          }}
          className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-teal-400 transition-all group text-right flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-teal-600 shrink-0" />
              <span>توزیع شاغلین به تفکیک رابطه استخدامی:</span>
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-teal-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
              <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-semibold">
                {toPersianDigits(occupiedCount)} شاغل
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white flex-1">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-100/90 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                  <th className="py-2.5 px-3">ردیف</th>
                  <th className="py-2.5 px-3">رابطه استخدامی</th>
                  <th className="py-2.5 px-3 text-center">تعداد شاغلین</th>
                  <th className="py-2.5 px-3 text-center">درصد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {employmentTypeStats.map(({ type, count, percent }, idx) => (
                  <tr key={type} className="hover:bg-slate-50/90 transition-colors">
                    <td className="py-2.5 px-3 font-vazir-fd text-slate-400 w-10">
                      {toPersianDigits(idx + 1)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {type}
                    </td>
                    <td className={`py-2.5 px-3 text-center font-vazir-fd font-bold ${count > 0 ? 'text-teal-700' : 'text-slate-400'}`}>
                      {toPersianDigits(count)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-vazir-fd">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                        count > 0 ? 'bg-teal-50 text-teal-800 border border-teal-200/70' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {toPersianDigits(percent)}٪
                      </span>
                    </td>
                  </tr>
                ))}
                {missingEmploymentTypeCount > 0 && (
                  <tr className="bg-slate-50/70 hover:bg-slate-100/70 transition-colors">
                    <td className="py-2.5 px-3 font-vazir-fd text-slate-400 w-10">
                      {toPersianDigits(employmentTypeStats.length + 1)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-500">
                      {MISSING_DATA_LABEL}
                    </td>
                    <td className="py-2.5 px-3 text-center font-vazir-fd font-bold text-slate-600">
                      {toPersianDigits(missingEmploymentTypeCount)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-vazir-fd">
                      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-600">
                        {toPersianDigits(occupiedCount > 0 ? Math.round((missingEmploymentTypeCount / occupiedCount) * 100) : 0)}٪
                      </span>
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 text-xs font-bold text-slate-800">
                  <td colSpan={2} className="py-2.5 px-3">جمع کل شاغلین</td>
                  <td className="py-2.5 px-3 text-center font-vazir-fd text-slate-900">
                    {toPersianDigits(occupiedCount)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-vazir-fd text-slate-700">
                    {occupiedCount > 0 ? '۱۰۰٪' : '۰٪'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* 7A-2. Occupied Positions by Hiring Type (نوع استخدام) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('hiring_type')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('hiring_type');
            }
          }}
          className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-sky-400 transition-all group text-right flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-sky-600 shrink-0" />
              <span>توزیع شاغلین به تفکیک نوع استخدام:</span>
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-sky-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
              <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 font-semibold">
                {toPersianDigits(occupiedCount)} شاغل
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white flex-1">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-100/90 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                  <th className="py-2.5 px-3">ردیف</th>
                  <th className="py-2.5 px-3">نوع استخدام</th>
                  <th className="py-2.5 px-3 text-center">تعداد شاغلین</th>
                  <th className="py-2.5 px-3 text-center">درصد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {hiringTypeStats.map(({ type, count, percent }, idx) => (
                  <tr key={type} className="hover:bg-slate-50/90 transition-colors">
                    <td className="py-2.5 px-3 font-vazir-fd text-slate-400 w-10">
                      {toPersianDigits(idx + 1)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {type}
                    </td>
                    <td className={`py-2.5 px-3 text-center font-vazir-fd font-bold ${count > 0 ? 'text-sky-700' : 'text-slate-400'}`}>
                      {toPersianDigits(count)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-vazir-fd">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                        count > 0 ? 'bg-sky-50 text-sky-800 border border-sky-200/70' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {toPersianDigits(percent)}٪
                      </span>
                    </td>
                  </tr>
                ))}
                {missingHiringTypeCount > 0 && (
                  <tr className="bg-slate-50/70 hover:bg-slate-100/70 transition-colors">
                    <td className="py-2.5 px-3 font-vazir-fd text-slate-400 w-10">
                      {toPersianDigits(hiringTypeStats.length + 1)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-500">
                      {MISSING_DATA_LABEL}
                    </td>
                    <td className="py-2.5 px-3 text-center font-vazir-fd font-bold text-slate-600">
                      {toPersianDigits(missingHiringTypeCount)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-vazir-fd">
                      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-600">
                        {toPersianDigits(occupiedCount > 0 ? Math.round((missingHiringTypeCount / occupiedCount) * 100) : 0)}٪
                      </span>
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 text-xs font-bold text-slate-800">
                  <td colSpan={2} className="py-2.5 px-3">جمع کل شاغلین</td>
                  <td className="py-2.5 px-3 text-center font-vazir-fd text-slate-900">
                    {toPersianDigits(occupiedCount)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-vazir-fd text-slate-700">
                    {occupiedCount > 0 ? '۱۰۰٪' : '۰٪'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* 3. Education levels required: Base & Alternative */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('degrees')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('degrees');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-purple-400 transition-all group text-right"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-purple-600" />
              <span>توزیع سمتهای سازمانی به تفکیک مقطع تحصیلی مبنا و جایگزین شرایط احراز تحصیلی:</span>
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-purple-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
            </div>
          </div>

          {/* ۱. مقطع تحصیلی مبنا */}
          <div>
            <div className="text-[11px] font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-600" />
              <span>تفکیک بر اساس «مقطع تحصیلی مبنا»:</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {degreeCounts.map(({ degree, count }) => (
                <div key={degree} className="p-2.5 rounded-xl bg-purple-50/60 border border-purple-100 text-center">
                  <div className="text-xs text-purple-950 font-bold">{degree}</div>
                  <div className="text-lg font-bold font-mono text-purple-800 mt-0.5">
                    {toPersianDigits(count)}
                  </div>
                  <div className="text-[10px] text-purple-600">سمت سازمانی</div>
                </div>
              ))}
            </div>
          </div>

          {/* ۲. مقطع تحصیلی جایگزین */}
          <div className="pt-3 border-t border-slate-100">
            <div className="text-[11px] font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-indigo-600" />
              <span>تفکیک بر اساس «مقطع تحصیلی جایگزین»:</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {altDegreeCounts.map(({ degree, count }) => (
                <div key={degree} className={`p-2 rounded-xl text-center border ${
                  degree === 'فاقد جایگزین' ? 'bg-slate-50 border-slate-200' : 'bg-indigo-50/70 border-indigo-100'
                }`}>
                  <div className={`text-[11px] font-semibold ${degree === 'فاقد جایگزین' ? 'text-slate-600' : 'text-indigo-950'}`}>{degree}</div>
                  <div className={`text-base font-bold font-mono mt-0.5 ${degree === 'فاقد جایگزین' ? 'text-slate-700' : 'text-indigo-800'}`}>
                    {toPersianDigits(count)}
                  </div>
                  <div className="text-[9px] text-slate-400">سمت</div>
                </div>
              ))}
            </div>
          </div>

          {!isUsingRealData ? (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 leading-relaxed">
              بیشترین تمرکز نیازهای تخصصی در مقاطع تحصیلی مبنای کارشناسی و کارشناسی ارشد مهندسی نفت، شیمی، مکانیک، متالورژی و ایمنی فرآیند (HSE) در مناطق عملیاتی جنوب و سکوهای خلیج فارس می‌باشد و مدارک جایگزین با اعمال سوابق شغلی معتبر ارزیابی می‌گردد.
            </div>
          ) : (missingBaseDegreeCount > 0 || missingAltDegreeCount > 0) ? (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 leading-relaxed flex flex-wrap items-center gap-3">
              {missingBaseDegreeCount > 0 && (
                <span>مقطع مبنا {MISSING_DATA_LABEL}: <strong className="font-vazir-fd">{toPersianDigits(missingBaseDegreeCount)}</strong> سمت</span>
              )}
              {missingAltDegreeCount > 0 && (
                <span>مقطع جایگزین {MISSING_DATA_LABEL}: <strong className="font-vazir-fd">{toPersianDigits(missingAltDegreeCount)}</strong> سمت</span>
              )}
            </div>
          ) : null}
        </div>
          </>
        )}

        {activeDashboardTab === 'retirement' && (
          <>
        {/* CARD: Past 10 Years Retirements (1394 to 1404) by Job Family */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('retirement_past_10_years')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('retirement_past_10_years');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-indigo-400 transition-all group text-right flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>آمار بازنشستگان ۱۰ سال گذشته به تفکیک خانواده شغلی:</span>
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-indigo-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
              <span className="text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold">
                {isUsingRealData && past10YearsRetirementMatrix.grandTotal === 0
                  ? MISSING_DATA_LABEL
                  : `${toPersianDigits(past10YearsRetirementMatrix.grandTotal)} نفر (۱۳۹۴ تا ۱۴۰۴)`}
              </span>
            </div>
          </div>

          {renderRetirementYearMatrix(
            past10YearsRetirementMatrix,
            'indigo',
            'جمع کل بازنشستگان ۱۰ سال گذشته',
            isUsingRealData
              ? MISSING_DATA_LABEL
              : 'بازنشسته‌ای در بازه سال‌های ۱۳۹۴ تا ۱۴۰۴ در این محدوده ثبت نشده است.'
          )}

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>
              {isCompanyScoped
                ? 'برای مشاهده تفکیک همین اطلاعات در شرکت‌های فرعی و تابعه کلیک کنید.'
                : 'برای مشاهده تفکیک همین اطلاعات به تفکیک هر شرکت اصلی و شرکت‌های فرعی کلیک کنید.'}
            </span>
            <span className="font-bold text-indigo-700 underline">مشاهده گزارش تفکیکی</span>
          </div>
        </div>

        {/* NEW CARD: Retirement within 10 Years (Long-term plans) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('retirement_10_years')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('retirement_10_years');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-blue-400 transition-all group text-right flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600 shrink-0" />
              <span>آمار بازنشستگان ۱۰ سال آینده به تفکیک خانواده شغلی و پایه سمت (تا ۳ سال آینده نیازمند برنامه های کوتاه مدت، تا ۵ سال آینده نیازمند برنامه های میان مدت، تا ۱۰ سال آینده نیازمند برنامه های بلند مدت):</span>
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-blue-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
              <span className="text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-200 font-bold">
                {toPersianDigits(retirement10YearsMatrix.grandTotal)} نفر تا ۱۰ سال آینده
              </span>
            </div>
          </div>

          {renderRetirementYearMatrix(
            retirement10YearsMatrix,
            'blue',
            'جمع کل بازنشستگان ۱۰ سال آینده',
            'شاغلی با موعد بازنشستگی تا ۱۰ سال آینده در این محدوده ثبت نشده است.'
          )}

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>
              {isCompanyScoped
                ? 'برای مشاهده تفکیک همین اطلاعات در شرکت‌های فرعی و تابعه کلیک کنید.'
                : 'برای مشاهده تفکیک همین اطلاعات به تفکیک هر شرکت اصلی و شرکت‌های فرعی کلیک کنید.'}
            </span>
            <span className="font-bold text-blue-700 underline">مشاهده گزارش تفکیکی</span>
          </div>
        </div>
          </>
        )}

        {activeDashboardTab === 'positions_occupants' && (
          <>
        {/* 4 & 5 stacked vertically in one column paired with 7B (Grades) */}
        <div className="flex flex-col gap-5 h-full">
          {/* 4. Operational condition (Offshore & Rotational) */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => openSectionModal('work_conditions')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openSectionModal('work_conditions');
              }
            }}
            className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-amber-400 transition-all group text-right flex-1 flex flex-col"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <Compass className="w-4 h-4 text-amber-600" />
                <span>توزیع سمت های سازمانی بر اساس شرایط کاری:</span>
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 opacity-75 group-hover:opacity-100 font-medium">
                  <Maximize2 className="w-3 h-3" />
                  <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 flex-1">
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-center flex flex-col justify-center">
                <div className="text-xs font-semibold text-blue-900">اقماری / عملیاتی</div>
                <div className="text-2xl font-bold font-mono text-blue-800 mt-1">
                  {toPersianDigits(rotationalCount)}
                </div>
                <div className="text-[10px] text-blue-600 mt-0.5">
                  {toPersianDigits(Math.round((rotationalCount / (dashboardPositions.length || 1)) * 100))}٪ از کل سمت‌ها
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center flex flex-col justify-center">
                <div className="text-xs font-semibold text-slate-700">ساکن</div>
                <div className="text-2xl font-bold font-mono text-slate-800 mt-1">
                  {toPersianDigits(residentCount)}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {toPersianDigits(Math.round((residentCount / (dashboardPositions.length || 1)) * 100))}٪ از کل سمت‌ها
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center flex flex-col justify-center">
                <div className="text-xs font-semibold text-amber-900">نوبتکار (شیفتی)</div>
                <div className="text-2xl font-bold font-mono text-amber-800 mt-1">
                  {toPersianDigits(shiftWorkCount)}
                </div>
                <div className="text-[10px] text-amber-700 mt-0.5">
                  {toPersianDigits(Math.round((shiftWorkCount / (dashboardPositions.length || 1)) * 100))}٪ از کل سمت‌ها
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center flex flex-col justify-center">
                <div className="text-xs font-semibold text-emerald-900">روزکار (اداری / عادی)</div>
                <div className="text-2xl font-bold font-mono text-emerald-800 mt-1">
                  {toPersianDigits(dayWorkCount)}
                </div>
                <div className="text-[10px] text-emerald-700 mt-0.5">
                  {toPersianDigits(Math.round((dayWorkCount / (dashboardPositions.length || 1)) * 100))}٪ از کل سمت‌ها
                </div>
              </div>
            </div>
            {(unknownRotationalCount > 0 || unknownShiftWorkCount > 0) && (
              <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 flex flex-wrap items-center gap-3">
                {unknownRotationalCount > 0 && (
                  <span>اقماری/ساکن ({MISSING_DATA_LABEL}): <strong className="font-vazir-fd">{toPersianDigits(unknownRotationalCount)}</strong> سمت</span>
                )}
                {unknownShiftWorkCount > 0 && (
                  <span>نوبتکار/روزکار ({MISSING_DATA_LABEL}): <strong className="font-vazir-fd">{toPersianDigits(unknownShiftWorkCount)}</strong> سمت</span>
                )}
              </div>
            )}
          </div>

          {/* 5. Gender Distribution (All Positions & All Occupants) */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => openSectionModal('gender')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openSectionModal('gender');
              }
            }}
            className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-purple-400 transition-all group text-right flex-1 flex flex-col"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-600" />
                <span>توزیع سمت ها به تفکیک جنسیت:</span>
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="inline-flex items-center gap-1 text-[10px] text-purple-700 opacity-75 group-hover:opacity-100 font-medium">
                  <Maximize2 className="w-3 h-3" />
                  <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
                </span>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-evenly gap-4">
              {/* ۱. کلیه سمت‌های سازمان */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-purple-600" />
                    <span>تعداد سمت های سازمانی</span>
                  </span>
                  <span className="font-vazir-fd text-slate-500 font-semibold">
                    مجموع: {toPersianDigits(dashboardPositions.length)} سمت
                  </span>
                </div>

                <div className={`grid gap-2.5 ${unspecifiedPosGenderCount > 0 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
                  <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-center space-y-1">
                    <div className="text-xs font-semibold text-blue-900">مرد</div>
                    <div className="text-xl font-bold font-mono text-blue-800">
                      {toPersianDigits(maleCount)}
                    </div>
                    <div className="text-[10px] text-blue-600">
                      {toPersianDigits(Math.round((maleCount / (dashboardPositions.length || 1)) * 100))}٪ از کل سمت‌ها
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-center space-y-1">
                    <div className="text-xs font-semibold text-rose-900">زن</div>
                    <div className="text-xl font-bold font-mono text-rose-800">
                      {toPersianDigits(femaleCount)}
                    </div>
                    <div className="text-[10px] text-rose-600">
                      {toPersianDigits(Math.round((femaleCount / (dashboardPositions.length || 1)) * 100))}٪ از کل سمت‌ها
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
                    <div className="text-xs font-semibold text-emerald-900">زن یا مرد</div>
                    <div className="text-xl font-bold font-mono text-emerald-800">
                      {toPersianDigits(anyGenderCount)}
                    </div>
                    <div className="text-[10px] text-emerald-600">
                      {toPersianDigits(Math.round((anyGenderCount / (dashboardPositions.length || 1)) * 100))}٪ از کل سمت‌ها
                    </div>
                  </div>

                  {unspecifiedPosGenderCount > 0 && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1">
                      <div className="text-[11px] font-semibold text-slate-600">{MISSING_DATA_LABEL}</div>
                      <div className="text-xl font-bold font-mono text-slate-700">
                        {toPersianDigits(unspecifiedPosGenderCount)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {toPersianDigits(Math.round((unspecifiedPosGenderCount / (dashboardPositions.length || 1)) * 100))}٪ از کل سمت‌ها
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ۲. کلیه شاغلین سمت‌های سازمانی */}
              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-indigo-600" />
                    <span>تعداد شاغلین</span>
                  </span>
                  <span className="font-vazir-fd text-slate-500 font-semibold">
                    مجموع: {toPersianDigits(occupiedPositionsList.length)} شاغل
                  </span>
                </div>

                <div className={`grid gap-2.5 ${occupiedUnspecifiedCount > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-center space-y-1">
                    <div className="text-xs font-semibold text-sky-900">شاغلین مرد</div>
                    <div className="text-xl font-bold font-mono text-sky-800">
                      {toPersianDigits(occupiedMaleCount)}
                    </div>
                    <div className="text-[10px] text-sky-700">
                      {toPersianDigits(occupiedPositionsList.length > 0 ? Math.round((occupiedMaleCount / occupiedPositionsList.length) * 100) : 0)}٪ از کل شاغلین
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-pink-50 border border-pink-200 text-center space-y-1">
                    <div className="text-xs font-semibold text-pink-900">شاغلین زن</div>
                    <div className="text-xl font-bold font-mono text-pink-800">
                      {toPersianDigits(occupiedFemaleCount)}
                    </div>
                    <div className="text-[10px] text-pink-700">
                      {toPersianDigits(occupiedPositionsList.length > 0 ? Math.round((occupiedFemaleCount / occupiedPositionsList.length) * 100) : 0)}٪ از کل شاغلین
                    </div>
                  </div>

                  {occupiedUnspecifiedCount > 0 && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1">
                      <div className="text-xs font-semibold text-slate-700">{MISSING_DATA_LABEL}</div>
                      <div className="text-xl font-bold font-mono text-slate-800">
                        {toPersianDigits(occupiedUnspecifiedCount)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {toPersianDigits(occupiedPositionsList.length > 0 ? Math.round((occupiedUnspecifiedCount / occupiedPositionsList.length) * 100) : 0)}٪ از کل شاغلین
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 7B. Positions Breakdown by Grade */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('grades')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('grades');
            }
          }}
          className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-indigo-400 transition-all group text-right flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>توزیع سمتهای سازمانی به تفکیک پایه سمت و پایه شخصی شاغل:</span>
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-indigo-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
              <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold">
                {toPersianDigits(gradeStats.filter(g => g.gradeEn !== 'بدون پایه شخصی' && g.gradeEn !== MISSING_DATA_LABEL).length)} پایه
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white flex-1">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-100/90 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                  <th className="py-2.5 px-3">پایه سمت</th>
                  <th className="py-2.5 px-3 text-center">تعداد کل سمت‌ها</th>
                  <th className="py-2.5 px-3 text-center text-emerald-800">سمت‌های دارای شاغل</th>
                  <th className="py-2.5 px-3 text-center text-indigo-800">
                    <span>پایه شخصی شاغل</span>
                    <span className="block text-[9px] font-normal text-indigo-600">(با احتساب بدون پایه شخصی)</span>
                  </th>
                  <th className="py-2.5 px-3 text-center text-rose-800">سمت‌های بلاتصدی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {gradeStats.map(({ gradeEn, total, occupied, personalOccupied, vacant }) => {
                  const isNoPersonalRow = gradeEn === 'بدون پایه شخصی';
                  return (
                    <tr
                      key={gradeEn}
                      className={`hover:bg-slate-50/90 transition-colors ${isNoPersonalRow ? 'bg-amber-50/45 border-t border-amber-200/80' : ''}`}
                    >
                      <td className="py-1.5 px-3 font-bold text-slate-800 font-vazir-fd">
                        {isNoPersonalRow ? (
                          <span className="inline-flex items-center gap-1.5 text-amber-900">
                            <span>بدون پایه شخصی</span>
                            <span className="text-[10px] font-normal text-slate-500">(پیمانی / مدت معین و ...)</span>
                          </span>
                        ) : gradeEn === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : `پایه ${formatPositionGrade(gradeEn)}`}
                      </td>
                      <td className={`py-1.5 px-3 text-center font-vazir-fd font-bold ${!isNoPersonalRow && total > 0 ? 'text-slate-900' : 'text-slate-400 font-normal'}`}>
                        {isNoPersonalRow && total === 0 ? '—' : toPersianDigits(total)}
                      </td>
                      <td className={`py-1.5 px-3 text-center font-vazir-fd font-semibold ${!isNoPersonalRow && occupied > 0 ? 'text-emerald-700' : 'text-slate-400 font-normal'}`}>
                        {isNoPersonalRow && occupied === 0 ? '—' : toPersianDigits(occupied)}
                      </td>
                      <td className={`py-1.5 px-3 text-center font-vazir-fd font-semibold ${personalOccupied > 0 ? (isNoPersonalRow ? 'text-amber-700 font-bold' : 'text-indigo-700') : 'text-slate-400 font-normal'}`}>
                        {toPersianDigits(personalOccupied)}
                      </td>
                      <td className={`py-1.5 px-3 text-center font-vazir-fd font-semibold ${!isNoPersonalRow && vacant > 0 ? 'text-rose-600' : 'text-slate-400 font-normal'}`}>
                        {isNoPersonalRow && vacant === 0 ? '—' : toPersianDigits(vacant)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 text-xs font-bold text-slate-800">
                  <td className="py-2.5 px-3">جمع کل</td>
                  <td className="py-2.5 px-3 text-center font-vazir-fd text-slate-900">
                    {toPersianDigits(totalCount)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-vazir-fd text-emerald-700">
                    {toPersianDigits(occupiedCount)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-vazir-fd text-indigo-700">
                    {toPersianDigits(totalPersonalOccupiedCount)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-vazir-fd text-rose-700">
                    {toPersianDigits(vacantCount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div
            role="alert"
            className="rounded-xl border border-amber-300/90 bg-amber-50/85 p-3.5 text-right space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>هشدار وضعیت تطابق پایه شخصی شاغلین با پایه سمت</span>
              </div>
              <span className="text-[10px] font-vazir-fd text-amber-800 bg-amber-100/90 border border-amber-200 px-2 py-0.5 rounded-md font-semibold">
                از مجموع {toPersianDigits(occupiedCount)} شاغل ({toPersianDigits(officialPersonalCount)} دارای پایه شخصی)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-white/90 border border-amber-200/80 px-3 py-2">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-slate-800">
                    تعداد افراد <span dir="ltr" className="font-sans text-emerald-700">Same Grade</span>
                  </span>
                  <span className="text-[10px] text-slate-500">پایه شخصی برابر با پایه سمت</span>
                </div>
                <div className="text-left shrink-0">
                  <span className="font-vazir-fd text-sm font-extrabold text-emerald-700">
                    {toPersianDigits(sameGradeCount)}
                  </span>
                  <span className="text-[10px] text-slate-500 mr-1">نفر</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-white/90 border border-rose-200/90 px-3 py-2">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-slate-800">
                    تعداد افراد <span dir="ltr" className="font-sans text-rose-700">Down Grade</span>
                  </span>
                  <span className="text-[10px] text-slate-500">پایه سمت پایین‌تر از پایه شخصی</span>
                </div>
                <div className="text-left shrink-0">
                  <span className="font-vazir-fd text-sm font-extrabold text-rose-700">
                    {toPersianDigits(downGradeCount)}
                  </span>
                  <span className="text-[10px] text-slate-500 mr-1">نفر</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-white/90 border border-slate-200 px-3 py-2">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-amber-900">
                    بدون پایه شخصی
                  </span>
                  <span className="text-[10px] text-slate-500">پیمانی، مدت معین و غیررسمی</span>
                </div>
                <div className="text-left shrink-0">
                  <span className="font-vazir-fd text-sm font-extrabold text-amber-700">
                    {toPersianDigits(noPersonalGradeCount)}
                  </span>
                  <span className="text-[10px] text-slate-500 mr-1">نفر</span>
                </div>
              </div>
            </div>
          </div>
        </div>
          </>
        )}

        {activeDashboardTab === 'retirement' && (
          <>
        {/* NEW CARD: Occupants with Retirement Deferral Authorization */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('retirement_deferrals')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('retirement_deferrals');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-amber-400 transition-all group text-right flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>شاغلین دارای مجوز تعویق بازنشستگی</span>
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
              <span className="text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 font-bold">
                {toPersianDigits(retirementDeferralRows.length)} نفر دارای مجوز تعویق
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white flex-1 flex flex-col">
            <div className="overflow-x-auto max-h-72 overflow-y-auto flex-1">
              <table className="w-full text-right border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-slate-100/95 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                    <th className="py-2.5 px-3">خانواده شغلی</th>
                    <th className="py-2.5 px-3 text-center">پایه سمت</th>
                    <th className="py-2.5 px-3 text-center">مدت زمان تعویق بازنشستگی</th>
                    <th className="py-2.5 px-3 text-center">موعد بازنشستگی عادی شاغل</th>
                    <th className="py-2.5 px-3 text-center">موعد بازنشستگی شاغل با احتساب مجوز تعویق بازنشستگی</th>
                    <th className="py-2.5 px-3 text-center">تعداد دفعات تعویق بازنشستگی</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {retirementDeferralRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 px-3 text-center text-slate-500">
                        شاغلی با مجوز تعویق بازنشستگی در این محدوده ثبت نشده است.
                      </td>
                    </tr>
                  ) : (
                    retirementDeferralRows.map((row) => (
                      <tr key={row.id} className="hover:bg-amber-50/40 transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {row.familyName}
                        </td>
                        <td className="py-2.5 px-3 text-center font-vazir-fd font-bold text-slate-800 whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px]">
                            {row.gradeLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-vazir-fd whitespace-nowrap">
                          <span className="inline-block px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200/80 font-bold text-[11px]">
                            {row.deferralDuration}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-vazir-fd text-slate-600 font-medium whitespace-nowrap">
                          {row.normalRetirementDate}
                        </td>
                        <td className="py-2.5 px-3 text-center font-vazir-fd whitespace-nowrap">
                          <span className="inline-block px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold text-[11px]">
                            {row.deferredRetirementDate}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-vazir-fd whitespace-nowrap">
                          <span className="inline-block px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200/80 font-bold text-[11px]">
                            {row.deferralCountText}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {retirementDeferralRows.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-50 border-t border-slate-200 text-xs font-bold text-slate-800">
                      <td colSpan={5} className="py-2.5 px-3">جمع کل شاغلین دارای مجوز تعویق بازنشستگی</td>
                      <td className="py-2.5 px-3 text-center font-vazir-fd text-amber-800">
                        {toPersianDigits(retirementDeferralRows.length)} نفر
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>
              {isCompanyScoped
                ? 'برای مشاهده تفکیک همین اطلاعات در شرکت‌های فرعی و تابعه کلیک کنید.'
                : 'برای مشاهده تفکیک همین اطلاعات به تفکیک هر شرکت اصلی و شرکت‌های فرعی کلیک کنید.'}
            </span>
            <span className="font-bold text-amber-700 underline">مشاهده گزارش تفکیکی</span>
          </div>
        </div>
          </>
        )}

        {activeDashboardTab === 'positions_occupants' && (
          <>
        {/* NEW CARD: Education Level Distribution Matrix (Positions vs Occupants) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('education_matrix')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('education_matrix');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-indigo-400 transition-all group text-right flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>توزیع سمت‌های سازمانی و شاغلین بر اساس سطح تحصیلات (ملاک: سطح تحصیلی مبنا):</span>
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[10px] text-indigo-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>تفکیک شرکت‌ها و خانواده‌های شغلی</span>
              </span>
              <span className="text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold">
                {toPersianDigits(educationMatrix.grandTotal)} سمت | {toPersianDigits(educationMatrix.occupiedGrandTotal)} شاغل
              </span>
            </div>
          </div>

          {renderEducationMatrixTable(educationMatrix)}

          {(educationMatrix.unrecordedPosDegreeCount > 0 || educationMatrix.unrecordedOccDegreeCount > 0) && (
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center gap-4">
              {educationMatrix.unrecordedPosDegreeCount > 0 && (
                <span>سمت با مدرک مبنا ({MISSING_DATA_LABEL}): <strong className="font-vazir-fd">{toPersianDigits(educationMatrix.unrecordedPosDegreeCount)}</strong> مورد</span>
              )}
              {educationMatrix.unrecordedOccDegreeCount > 0 && (
                <span>شاغل با مدرک تحصیلی ({MISSING_DATA_LABEL}): <strong className="font-vazir-fd">{toPersianDigits(educationMatrix.unrecordedOccDegreeCount)}</strong> نفر</span>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-emerald-50/70 border border-emerald-200 px-3 py-2">
              <span className="font-semibold text-emerald-950">تطابق کامل تحصیلات شاغل با سطح مبنای سمت</span>
              <span className="font-vazir-fd font-extrabold text-emerald-700">
                {toPersianDigits(educationMatrix.exactMatchCount)} نفر
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-sky-50/70 border border-sky-200 px-3 py-2">
              <span className="font-semibold text-sky-950">شاغل دارای مدرک بالاتر از سطح مبنای سمت</span>
              <span className="font-vazir-fd font-extrabold text-sky-700">
                {toPersianDigits(educationMatrix.higherDegreeCount)} نفر
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-amber-50/70 border border-amber-200 px-3 py-2">
              <span className="font-semibold text-amber-950">شاغل دارای مدرک پایین‌تر از سطح مبنای سمت</span>
              <span className="font-vazir-fd font-extrabold text-amber-700">
                {toPersianDigits(educationMatrix.lowerDegreeCount)} نفر
              </span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>
              برای مشاهده همین جدول به تفکیک شرکت‌ها (اصلی و فرعی) و خانواده‌های شغلی کلیک کنید.
            </span>
            <span className="font-bold text-indigo-700 underline">مشاهده گزارش تفکیکی</span>
          </div>
        </div>

        {/* NEW CARD: Overall Occupants Demographics (Gender, Age & Service Years) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('occupants_demographics')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('occupants_demographics');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-teal-400 transition-all group text-right flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-600 shrink-0" />
                <span>توزیع شاغلین به تفکیک جنسیت، سن و سنوات خدمت:</span>
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[10px] text-teal-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک تابعه و نمودار' : 'تفکیک شرکت‌ها و نمودار'}</span>
              </span>
              <span className="text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900 border border-teal-200 font-bold">
                {toPersianDigits(occupantsDemographicsSummary.totalCount)} شاغل
              </span>
            </div>
          </div>

          <div className="flex-1">
            {renderOccupantsDemographicsBlock(occupantsDemographicsSummary, false, false)}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              شاغلین دارای اطلاعات سنی و سنوات خدمت: {toPersianDigits(occupantsDemographicsSummary.knownAgeCount)} / {toPersianDigits(occupantsDemographicsSummary.knownServiceCount)} نفر
            </span>
            <span className="font-bold text-teal-700 underline">مشاهده نمودار S-Curve و تفکیک شرکت‌ها</span>
          </div>
        </div>
          </>
        )}

        {activeDashboardTab === 'veterans' && (
          <>
        {/* NEW CARD: Veteran Conversion Occupants */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('veteran_conversions')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('veteran_conversions');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-emerald-400 transition-all group text-right flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>شاغلین تبدیل وضعیت یافته با شرایط ایثارگری</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                تفکیک بر اساس نوع مجوز استخدام، سطح تحصیلات و وضعیت انتصاب در سمت‌های کد ۳۱ یا سایر سمت‌های سازمانی
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
              <span className="text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold">
                {toPersianDigits(veteranConversionSummary.totalCount)} نفر
              </span>
            </div>
          </div>

          {renderVeteranConversionTable(veteranConversionSummary)}

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>
              {isCompanyScoped
                ? 'برای مشاهده همین اطلاعات به تفکیک شرکت‌های فرعی و تابعه کلیک کنید.'
                : 'برای مشاهده اطلاعات شرکت‌های اصلی و در لایه بعد شرکت‌های فرعی کلیک کنید.'}
            </span>
            <span className="font-bold text-emerald-700 underline">مشاهده گزارش تفکیکی</span>
          </div>
        </div>

        {/* Veteran Conversion Demographics: Age, Service Years & Gender */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('veteran_demographics')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('veteran_demographics');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-teal-400 transition-all group text-right flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-600 shrink-0" />
                <span>توزیع شاغلین تبدیل وضعیت یافته ایثارگری به تفکیک سن، سابقه و جنسیت</span>
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[10px] text-teal-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک تابعه و نمودار' : 'تفکیک شرکت‌ها و نمودار'}</span>
              </span>
              <span className="text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900 border border-teal-200 font-bold">
                {toPersianDigits(veteranConversionSummary.totalCount)} نفر
              </span>
            </div>
          </div>

          <div className="flex-1">
            {renderVeteranDemographicsBlock(veteranConversionSummary)}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              شاغلین دارای اطلاعات سنی و سابقه: {toPersianDigits(veteranConversionSummary.knownAgeCount)} / {toPersianDigits(veteranConversionSummary.knownServiceCount)} نفر
            </span>
            <span className="font-bold text-teal-700 underline">مشاهده نمودار S-Curve و شرکت‌ها</span>
          </div>
        </div>
          </>
        )}

        {activeDashboardTab === 'elites' && (
          <>
        {/* ELITES REPORT 1: Overview & Category x Degree Matrix */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('elites_overview')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('elites_overview');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-amber-400 transition-all group text-right flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-600 shrink-0" />
                <span>گزارش جامع شاغلین نخبه و استعدادهای درخشان</span>
              </h3>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و نمودار S-Curve'}</span>
              </span>
              <span className="text-xs font-vazir-fd tabular-nums font-bold text-amber-900">
                {toPersianDigits(eliteSummary.totalElitesScope)} نفر
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-right">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[11px] text-slate-500 font-medium">کل شاغلین نخبه</div>
              <div className="text-lg font-extrabold text-slate-900 font-vazir-fd tabular-nums mt-0.5">
                {toPersianDigits(eliteSummary.totalElitesScope)} نفر
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">شاغل در سطح صنعت نفت</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
              <div className="text-[11px] text-emerald-800 font-medium">در مسیر طرح جانشینی و ارتقاء</div>
              <div className="text-lg font-extrabold text-emerald-900 font-vazir-fd tabular-nums mt-0.5">
                {toPersianDigits(eliteSummary.successionCount)} نفر
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">آماده انتصاب در سطوح بالاتر</div>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200/80">
              <div className="text-[11px] text-indigo-800 font-medium">سمت‌های کلیدی و سرپرستی</div>
              <div className="text-lg font-extrabold text-indigo-900 font-vazir-fd tabular-nums mt-0.5">
                {toPersianDigits(eliteSummary.keyOrSupervisoryCount)} نفر
              </div>
              <div className="text-[11px] text-indigo-700 mt-0.5">سطح ۳ و بالاتر / جایگاه کلیدی</div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80">
              <div className="text-[11px] text-amber-900 font-medium">تحصیلات تکمیلی (ارشد و دکتری)</div>
              <div className="text-lg font-extrabold text-amber-950 font-vazir-fd tabular-nums mt-0.5">
                {toPersianDigits(eliteSummary.postgradPct)}٪
              </div>
              <div className="text-[11px] text-amber-800 mt-0.5 font-vazir-fd tabular-nums">
                دکتری: {toPersianDigits(eliteSummary.doctorateCount)} · ارشد: {toPersianDigits(eliteSummary.mastersCount)}
              </div>
            </div>
          </div>

          {renderEliteCategoryMatrixTable(eliteSummary)}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            {eliteSummary.trackStatuses.map(item => (
              <div key={item.status} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-700 leading-snug">{item.status}</span>
                <span className="text-xs font-extrabold font-vazir-fd tabular-nums text-slate-900 shrink-0">
                  {toPersianDigits(item.count)} نفر
                </span>
              </div>
            ))}
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>
              {isCompanyScoped
                ? 'برای مشاهده نمودار S-Curve و تفکیک شاغلین نخبه در شرکت‌های فرعی و تابعه کلیک کنید.'
                : 'برای مشاهده نمودار S-Curve و مقایسه تفکیکی چهار شرکت اصلی، ستاد و شرکت‌های فرعی کلیک کنید.'}
            </span>
            <span className="font-bold text-amber-700 underline">مشاهده گزارش تفکیکی</span>
          </div>
        </div>

        {/* ELITES REPORT 2: Job Families & Grades */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('elites_families')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('elites_families');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-indigo-400 transition-all group text-right flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>توزیع شاغلین نخبه به تفکیک خانواده شغلی</span>
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] text-indigo-700 opacity-75 group-hover:opacity-100 font-medium shrink-0">
              <Maximize2 className="w-3 h-3" />
              <span>جزئیات</span>
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white flex-1">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100/95 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                  <th className="py-2 px-3">خانواده شغلی</th>
                  <th className="py-2 px-2.5 text-center whitespace-nowrap text-emerald-800">تعداد شاغلین نخبه</th>
                  <th className="py-2 px-2.5 text-center whitespace-nowrap">سهم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {eliteSummary.familyRows.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-6 text-center text-slate-400">
                      موردی ثبت نشده است.
                    </td>
                  </tr>
                ) : (
                  eliteSummary.familyRows.map(fam => {
                    const famPct = eliteSummary.totalElitesScope > 0
                      ? Math.round((fam.total / eliteSummary.totalElitesScope) * 100)
                      : 0;
                    return (
                      <tr key={fam.familyCode} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-semibold text-slate-800">
                          {fam.familyName}
                        </td>
                        <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums font-extrabold text-emerald-700">
                          {toPersianDigits(fam.total)} نفر
                        </td>
                        <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-slate-600">
                          {toPersianDigits(famPct)}٪
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1">
            <span>سمت‌های کلیدی و سطوح سرپرستی نخبگان: {toPersianDigits(eliteSummary.keyOrSupervisoryCount)} نفر</span>
            <span className="font-bold text-indigo-700 underline">مشاهده گزارش و پایه‌ها</span>
          </div>
        </div>

        {/* ELITES REPORT 3A: Position Grade & Personal Grade */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('elites_grades')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('elites_grades');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-indigo-400 transition-all group text-right flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>توزیع شاغلین نخبه به تفکیک پایه سمت و پایه شخصی</span>
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] text-indigo-700 opacity-75 group-hover:opacity-100 font-medium shrink-0">
              <Maximize2 className="w-3 h-3" />
              <span>{isCompanyScoped ? 'تفکیک تابعه و نمودار' : 'تفکیک شرکت‌ها و نمودار'}</span>
            </span>
          </div>

          <div className="flex-1">
            {renderEliteGradeMatrixTable(eliteSummary)}
          </div>

          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            <div className="px-2.5 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
              <div className="text-[10px] font-semibold text-emerald-800">تطابق کامل پایه</div>
              <div className="text-xs font-extrabold font-vazir-fd tabular-nums text-emerald-900 mt-0.5">
                {toPersianDigits(eliteSummary.sameGradeCount)} نفر
              </div>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-rose-50/70 border border-rose-200/70">
              <div className="text-[10px] font-semibold text-rose-800">پایه سمت پایین‌تر (Down Grade)</div>
              <div className="text-xs font-extrabold font-vazir-fd tabular-nums text-rose-900 mt-0.5">
                {toPersianDigits(eliteSummary.downGradeCount)} نفر
              </div>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-amber-50/70 border border-amber-200/70">
              <div className="text-[10px] font-semibold text-amber-800">بدون پایه شخصی</div>
              <div className="text-xs font-extrabold font-vazir-fd tabular-nums text-amber-900 mt-0.5">
                {toPersianDigits(eliteSummary.noPersonalGradeCount)} نفر
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>دارای پایه شخصی رسمی: {toPersianDigits(eliteSummary.officialPersonalCount)} نفر</span>
            <span className="font-bold text-indigo-700 underline">مشاهده نمودار S-Curve و شرکت‌ها</span>
          </div>
        </div>

        {/* ELITES REPORT 3B: Age, Service Years & Gender */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('elites_demographics')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('elites_demographics');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-teal-400 transition-all group text-right flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-600 shrink-0" />
                <span>توزیع شاغلین نخبه به تفکیک سن، سابقه و جنسیت</span>
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] text-teal-700 opacity-75 group-hover:opacity-100 font-medium shrink-0">
              <Maximize2 className="w-3 h-3" />
              <span>{isCompanyScoped ? 'تفکیک تابعه و نمودار' : 'تفکیک شرکت‌ها و نمودار'}</span>
            </span>
          </div>

          <div className="flex-1">
            {renderEliteDemographicsBlock(eliteSummary)}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              شاغلین دارای اطلاعات سنی و سابقه: {toPersianDigits(eliteSummary.knownAgeCount)} / {toPersianDigits(eliteSummary.knownServiceCount)} نفر
            </span>
            <span className="font-bold text-teal-700 underline">مشاهده نمودار S-Curve و شرکت‌ها</span>
          </div>
        </div>

        {/* ELITES REPORT 4: Interactive Detailed Elite Roster */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 text-right flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-600 shrink-0" />
                <span>فهرست تفصیلی شاغلین نخبه</span>
              </h3>
            </div>
            <button
              type="button"
              onClick={() => openSectionModal('elites_roster')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-600 text-amber-900 hover:text-white border border-amber-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{isCompanyScoped ? 'گزارش تفکیکی تابعه' : 'گزارش تفکیکی شرکت‌ها و تابعه'}</span>
            </button>
          </div>

          {(() => {
            const filteredRoster = eliteSummary.rosterPositions.filter(pos => {
              if (eliteCategoryFilter !== 'ALL' && getEliteCategory(pos) !== eliteCategoryFilter) return false;
              if (eliteRosterSearch.trim()) {
                const haystack = `${pos.title} ${pos.occupantName || ''} ${pos.positionNumber} ${pos.jobFamilyName} ${COMPANIES[pos.company].shortName} ${pos.management || ''} ${pos.eliteUniversity || ''} ${getEliteCategory(pos)}`;
                if (!matchesNormalizedSearch(haystack, eliteRosterSearch)) return false;
              }
              return true;
            });

            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-slate-700 font-vazir-fd tabular-nums">
                    تعداد کل شاغلین نخبه: {toPersianDigits(eliteSummary.totalElitesScope)} نفر
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                    <select
                      value={eliteCategoryFilter}
                      onChange={(e) => setEliteCategoryFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-medium focus:outline-none focus:border-amber-500"
                    >
                      <option value="ALL">همه گروه‌های نخبگی</option>
                      {ELITE_CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>

                    <div className="relative min-w-[220px]">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={eliteRosterSearch}
                        onChange={(e) => setEliteRosterSearch(e.target.value)}
                        placeholder="جستجوی نام، سمت، دانشگاه..."
                        className="w-full pr-8 pl-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {renderEliteRosterTable(filteredRoster, false, true)}

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>نمایش {toPersianDigits(filteredRoster.length)} نفر از {toPersianDigits(eliteSummary.totalElitesScope)} شاغل نخبه</span>
                  <span>برای مشاهده جزئیات کامل سمت، روی ردیف مورد نظر کلیک کنید.</span>
                </div>
              </>
            );
          })()}
        </div>
          </>
        )}

        {activeDashboardTab === 'positions_occupants' && (
          <>
        {/* 6. Provincial Distribution of Positions (31 Provinces in 3 Columns) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('provinces')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('provinces');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-emerald-400 transition-all group text-right"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>توزیع جغرافیایی سمت‌های سازمانی در ۳۱ استان کشور:</span>
              </h3>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
              <span className="text-xs font-vazir-fd bg-emerald-50 text-emerald-800 px-3 py-1 rounded-lg border border-emerald-200 font-semibold">
                {toPersianDigits(provinceStats.length)} استان دارای سمت فعال
              </span>
            </div>
          </div>

          {provinceColumns.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
              هیچ استانی با سمت سازمانی فعال در این محدوده یافت نشد.
            </div>
          ) : (
            <div className={`grid grid-cols-1 gap-4 ${
              provinceColumns.length === 1
                ? 'lg:grid-cols-1'
                : provinceColumns.length === 2
                  ? 'lg:grid-cols-2'
                  : 'lg:grid-cols-3'
            }`}>
              {provinceColumns.map(({ items, startIndex }, colIdx) => (
                <div key={colIdx} className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-100/90 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                        <th className="py-2 px-2.5">استان</th>
                        <th className="py-2 px-2 text-center whitespace-nowrap">کل سمت‌ها</th>
                        <th className="py-2 px-2 text-center whitespace-nowrap text-emerald-800">شاغلین</th>
                        <th className="py-2 px-2 text-center whitespace-nowrap text-rose-800">بلاتصدی</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {items.map(({ province, total, occupied, vacant }, rowIdx) => (
                        <tr
                          key={province}
                          className="hover:bg-slate-50/90 transition-colors"
                        >
                          <td className="py-2 px-2.5 font-medium text-slate-800">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-vazir-fd text-slate-400 w-4 shrink-0">
                                {toPersianDigits(startIndex + rowIdx + 1)}.
                              </span>
                              <span className="text-slate-800 font-semibold">
                                {province}
                              </span>
                            </div>
                          </td>
                          <td className="py-2 px-2 text-center font-vazir-fd font-bold text-slate-900">
                            {toPersianDigits(total)}
                          </td>
                          <td className={`py-2 px-2 text-center font-vazir-fd font-semibold ${occupied > 0 ? 'text-emerald-700' : 'text-slate-400 font-normal'}`}>
                            {toPersianDigits(occupied)}
                          </td>
                          <td className={`py-2 px-2 text-center font-vazir-fd font-semibold ${vacant > 0 ? 'text-rose-600' : 'text-slate-400 font-normal'}`}>
                            {toPersianDigits(vacant)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 1. Pie chart of Recruitment Plans */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('plans')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('plans');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 flex flex-col cursor-pointer hover:shadow-md hover:border-emerald-400 transition-all group text-right"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>توزیع سمت‌ها بر اساس شیوه‌ها و برنامه‌های نه‌گانه جذب:</span>
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                ۹ شیوه مصوب
              </span>
            </div>
          </div>

          {totalPlannedPositions === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-xs text-slate-500">
              هیچ سمتی با برنامه جذب در این محدوده ثبت نشده است.
            </div>
          ) : (
            <div className="flex-1 flex flex-col sm:flex-row items-center gap-5">
              {/* Interactive SVG Pie Chart */}
              <div className="flex flex-col items-center justify-center shrink-0 space-y-2.5">
                {(() => {
                  const cx = 120;
                  const cy = 120;
                  const radius = 86;
                  let cumulativePct = 0;

                  const activeItem = activePlanSlice
                    ? planCounts.find(item => item.plan === activePlanSlice) || null
                    : null;
                  const activeItemPct = activeItem && totalPlannedPositions > 0
                    ? Math.round((activeItem.count / totalPlannedPositions) * 100)
                    : 0;

                  const slices = planCounts
                    .filter(item => item.count > 0)
                    .map((item) => {
                      const exactPct = (item.count / totalPlannedPositions) * 100;
                      const startAngle = (cumulativePct / 100) * 2 * Math.PI - Math.PI / 2;
                      const endAngle = ((cumulativePct + exactPct) / 100) * 2 * Math.PI - Math.PI / 2;
                      const midAngle = (startAngle + endAngle) / 2;
                      cumulativePct += exactPct;
                      return {
                        ...item,
                        exactPct,
                        displayPct: Math.round(exactPct),
                        startAngle,
                        endAngle,
                        midAngle
                      };
                    });

                  return (
                    <>
                      <svg
                        viewBox="0 0 240 240"
                        className="w-52 h-52 sm:w-56 sm:h-56 drop-shadow-xs overflow-visible"
                        aria-label="نمودار دایره‌ای شیوه‌ها و برنامه‌های نه‌گانه جذب"
                      >
                        {slices.map((slice) => {
                          const isHighlighted = activePlanSlice === slice.plan;
                          const isDimmed = activePlanSlice !== null && !isHighlighted;
                          const isFullCircle = slice.exactPct >= 99.99;

                          if (isFullCircle) {
                            return (
                              <g
                                key={slice.plan}
                                className="cursor-pointer transition-opacity duration-200"
                                style={{ opacity: isDimmed ? 0.35 : 1 }}
                                onMouseEnter={() => setActivePlanSlice(slice.plan)}
                                onMouseLeave={() => setActivePlanSlice(null)}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActivePlanSlice(prev => (prev === slice.plan ? null : slice.plan));
                                }}
                              >
                                <circle cx={cx} cy={cy} r={radius} fill={slice.color} stroke="#ffffff" strokeWidth="1.5">
                                  <title>{`${slice.plan}: ${toPersianDigits(slice.count)} سمت (۱۰۰٪)`}</title>
                                </circle>
                                <text
                                  x={cx}
                                  y={cy}
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  fill="#ffffff"
                                  fontSize="14"
                                  fontWeight="800"
                                  className="pointer-events-none select-none font-vazir-fd"
                                >
                                  ۱۰۰٪
                                </text>
                              </g>
                            );
                          }

                          const x1 = cx + radius * Math.cos(slice.startAngle);
                          const y1 = cy + radius * Math.sin(slice.startAngle);
                          const x2 = cx + radius * Math.cos(slice.endAngle);
                          const y2 = cy + radius * Math.sin(slice.endAngle);
                          const largeArc = slice.exactPct > 50 ? 1 : 0;
                          const d = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

                          const isSmallSlice = slice.exactPct < 6;
                          const insideRadius = slice.exactPct >= 14 ? radius * 0.58 : radius * 0.68;
                          const lx = cx + insideRadius * Math.cos(slice.midAngle);
                          const ly = cy + insideRadius * Math.sin(slice.midAngle);

                          const lineStartX = cx + (radius - 2) * Math.cos(slice.midAngle);
                          const lineStartY = cy + (radius - 2) * Math.sin(slice.midAngle);
                          const lineEndX = cx + (radius + 8) * Math.cos(slice.midAngle);
                          const lineEndY = cy + (radius + 8) * Math.sin(slice.midAngle);
                          const outerLabelX = cx + (radius + 19) * Math.cos(slice.midAngle);
                          const outerLabelY = cy + (radius + 19) * Math.sin(slice.midAngle);

                          return (
                            <g
                              key={slice.plan}
                              className="cursor-pointer transition-all duration-200"
                              style={{
                                opacity: isDimmed ? 0.35 : 1,
                                transform: isHighlighted ? `translate(${Math.cos(slice.midAngle) * 4}px, ${Math.sin(slice.midAngle) * 4}px)` : undefined
                              }}
                              onMouseEnter={() => setActivePlanSlice(slice.plan)}
                              onMouseLeave={() => setActivePlanSlice(null)}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActivePlanSlice(prev => (prev === slice.plan ? null : slice.plan));
                              }}
                            >
                              <path d={d} fill={slice.color} stroke="#ffffff" strokeWidth="1.5" strokeLinejoin="round">
                                <title>{`${slice.plan}: ${toPersianDigits(slice.count)} سمت (${toPersianDigits(slice.displayPct)}٪)`}</title>
                              </path>

                              {!isSmallSlice ? (
                                <text
                                  x={lx}
                                  y={ly}
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  fill="#ffffff"
                                  fontSize={slice.exactPct >= 12 ? '11.5' : '9.5'}
                                  fontWeight="800"
                                  stroke="rgba(15,23,42,0.45)"
                                  strokeWidth="2.5"
                                  paintOrder="stroke"
                                  className="pointer-events-none select-none font-vazir-fd"
                                >
                                  {toPersianDigits(slice.displayPct)}٪
                                </text>
                              ) : (
                                <>
                                  <line
                                    x1={lineStartX}
                                    y1={lineStartY}
                                    x2={lineEndX}
                                    y2={lineEndY}
                                    stroke={slice.color}
                                    strokeWidth="1.2"
                                    className="pointer-events-none"
                                  />
                                  <text
                                    x={outerLabelX}
                                    y={outerLabelY}
                                    textAnchor="middle"
                                    dominantBaseline="central"
                                    fill={slice.color}
                                    fontSize="9.5"
                                    fontWeight="800"
                                    className="pointer-events-none select-none font-vazir-fd"
                                  >
                                    {toPersianDigits(slice.displayPct)}٪
                                  </text>
                                </>
                              )}
                            </g>
                          );
                        })}
                      </svg>

                      <div className="w-48 text-center px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 min-h-[44px] flex flex-col justify-center">
                        {activeItem ? (
                          <>
                            <span className="text-[11px] font-bold text-slate-800 truncate" title={activeItem.plan}>
                              {activeItem.plan}
                            </span>
                            <span className="text-[11px] font-vazir-fd font-bold text-emerald-700">
                              {toPersianDigits(activeItem.count)} سمت ({toPersianDigits(activeItemPct)}٪)
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-[10px] text-slate-500">مجموع سمت‌های دارای برنامه جذب</span>
                            <span className="text-xs font-vazir-fd font-bold text-slate-800">
                              {toPersianDigits(totalPlannedPositions)} سمت (۱۰۰٪)
                            </span>
                          </>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* 9 Recruitment Plans Color-Coded Legend */}
              <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                {planCounts.map(({ plan, count, priorityMatchCount, color }) => {
                  const percent = totalPlannedPositions > 0 ? Math.round((count / totalPlannedPositions) * 100) : 0;
                  const isHighlighted = activePlanSlice === plan;
                  return (
                    <div
                      key={plan}
                      onMouseEnter={() => setActivePlanSlice(plan)}
                      onMouseLeave={() => setActivePlanSlice(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePlanSlice(prev => (prev === plan ? null : plan));
                      }}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-all ${
                        isHighlighted
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50/70 hover:bg-slate-100/80 border-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span className="truncate font-medium" title={plan}>
                          {plan}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 font-vazir-fd font-bold">
                        <span className={isHighlighted ? 'text-amber-300' : 'text-slate-900'}>
                          {toPersianDigits(count)}
                        </span>
                        <span className={`text-[10px] font-medium ${isHighlighted ? 'text-slate-300' : 'text-slate-500'}`}>
                          ({toPersianDigits(percent)}٪)
                        </span>
                        {priorityMatchCount > count && (
                          <span
                            className={`text-[9px] px-1 py-0.2 rounded ${
                              isHighlighted ? 'bg-slate-800 text-slate-300' : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                            }`}
                            title={`در مجموع ${toPersianDigits(priorityMatchCount)} سمت به عنوان یکی از اولویت‌های ۱ تا ۳ انتخاب شده است`}
                          >
                            +{toPersianDigits(priorityMatchCount - count)} اولویت
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>



        {/* 8. Post Types Breakdown (Interactive Pie Chart) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openSectionModal('post_types')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openSectionModal('post_types');
            }
          }}
          className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 cursor-pointer hover:shadow-md hover:border-purple-400 transition-all group text-right"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                <Tag className="w-4 h-4 text-purple-600" />
                <span>توزیع سمتهای سازمانی براساس نوع سمت (کد سمت):</span>
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-purple-700 opacity-75 group-hover:opacity-100 font-medium">
                <Maximize2 className="w-3 h-3" />
                <span>{isCompanyScoped ? 'تفکیک شرکت‌های فرعی و تابعه' : 'تفکیک شرکت‌ها و تابعه'}</span>
              </span>
              <span className="text-xs font-vazir-fd bg-purple-50 text-purple-800 px-3 py-1 rounded-lg border border-purple-200 font-semibold">
                {toPersianDigits(postTypeStats.length)} گروه کد دارای سمت
              </span>
            </div>
          </div>

          {totalPostTypePositions === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              هیچ سمتی برای نمایش توزیع کد سمت در این محدوده ثبت نشده است.
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row items-center gap-6">
              {/* Interactive SVG Pie Chart */}
              <div className="flex flex-col items-center justify-center shrink-0 space-y-2.5">
                {(() => {
                  const cx = 130;
                  const cy = 130;
                  const radius = 92;
                  let cumulativePct = 0;

                  const activeItem = activePostTypeSlice
                    ? postTypeStats.find(item => item.code === activePostTypeSlice) || null
                    : null;
                  const activeItemPct = activeItem && totalPostTypePositions > 0
                    ? Math.round((activeItem.count / totalPostTypePositions) * 100)
                    : 0;

                  const slices = postTypeStats.map((item) => {
                    const exactPct = (item.count / totalPostTypePositions) * 100;
                    const startAngle = (cumulativePct / 100) * 2 * Math.PI - Math.PI / 2;
                    const endAngle = ((cumulativePct + exactPct) / 100) * 2 * Math.PI - Math.PI / 2;
                    const midAngle = (startAngle + endAngle) / 2;
                    cumulativePct += exactPct;
                    return {
                      ...item,
                      exactPct,
                      displayPct: Math.round(exactPct),
                      startAngle,
                      endAngle,
                      midAngle
                    };
                  });

                  return (
                    <>
                      <svg
                        viewBox="0 0 260 260"
                        className="w-56 h-56 sm:w-64 sm:h-64 drop-shadow-xs overflow-visible"
                        aria-label="نمودار دایره‌ای توزیع سمت‌های سازمانی بر اساس کد سمت"
                      >
                        {slices.map((slice) => {
                          const isHighlighted = activePostTypeSlice === slice.code;
                          const isDimmed = activePostTypeSlice !== null && !isHighlighted;
                          const isFullCircle = slice.exactPct >= 99.99;

                          if (isFullCircle) {
                            return (
                              <g
                                key={slice.code}
                                className="cursor-pointer transition-opacity duration-200"
                                style={{ opacity: isDimmed ? 0.35 : 1 }}
                                onMouseEnter={() => setActivePostTypeSlice(slice.code)}
                                onMouseLeave={() => setActivePostTypeSlice(null)}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActivePostTypeSlice(prev => (prev === slice.code ? null : slice.code));
                                }}
                              >
                                <circle cx={cx} cy={cy} r={radius} fill={slice.color} stroke="#ffffff" strokeWidth="1.5">
                                  <title>{`${slice.label}: ${toPersianDigits(slice.count)} سمت (۱۰۰٪)`}</title>
                                </circle>
                                <text
                                  x={cx}
                                  y={cy}
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  fill="#ffffff"
                                  fontSize="14"
                                  fontWeight="800"
                                  className="pointer-events-none select-none font-vazir-fd"
                                >
                                  ۱۰۰٪
                                </text>
                              </g>
                            );
                          }

                          const x1 = cx + radius * Math.cos(slice.startAngle);
                          const y1 = cy + radius * Math.sin(slice.startAngle);
                          const x2 = cx + radius * Math.cos(slice.endAngle);
                          const y2 = cy + radius * Math.sin(slice.endAngle);
                          const largeArc = slice.exactPct > 50 ? 1 : 0;
                          const d = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

                          const isSmallSlice = slice.exactPct < 5.5;
                          const insideRadius = slice.exactPct >= 14 ? radius * 0.58 : radius * 0.68;
                          const lx = cx + insideRadius * Math.cos(slice.midAngle);
                          const ly = cy + insideRadius * Math.sin(slice.midAngle);

                          const lineStartX = cx + (radius - 2) * Math.cos(slice.midAngle);
                          const lineStartY = cy + (radius - 2) * Math.sin(slice.midAngle);
                          const lineEndX = cx + (radius + 8) * Math.cos(slice.midAngle);
                          const lineEndY = cy + (radius + 8) * Math.sin(slice.midAngle);
                          const outerLabelX = cx + (radius + 19) * Math.cos(slice.midAngle);
                          const outerLabelY = cy + (radius + 19) * Math.sin(slice.midAngle);

                          return (
                            <g
                              key={slice.code}
                              className="cursor-pointer transition-all duration-200"
                              style={{
                                opacity: isDimmed ? 0.35 : 1,
                                transform: isHighlighted ? `translate(${Math.cos(slice.midAngle) * 4}px, ${Math.sin(slice.midAngle) * 4}px)` : undefined
                              }}
                              onMouseEnter={() => setActivePostTypeSlice(slice.code)}
                              onMouseLeave={() => setActivePostTypeSlice(null)}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActivePostTypeSlice(prev => (prev === slice.code ? null : slice.code));
                              }}
                            >
                              <path d={d} fill={slice.color} stroke="#ffffff" strokeWidth="1.5" strokeLinejoin="round">
                                <title>{`${slice.label}: ${toPersianDigits(slice.count)} سمت (${toPersianDigits(slice.displayPct)}٪)`}</title>
                              </path>

                              {!isSmallSlice ? (
                                <text
                                  x={lx}
                                  y={ly}
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  fill="#ffffff"
                                  fontSize={slice.exactPct >= 12 ? '11.5' : '9.5'}
                                  fontWeight="800"
                                  stroke="rgba(15,23,42,0.45)"
                                  strokeWidth="2.5"
                                  paintOrder="stroke"
                                  className="pointer-events-none select-none font-vazir-fd"
                                >
                                  {toPersianDigits(slice.displayPct)}٪
                                </text>
                              ) : slice.exactPct >= 2 ? (
                                <>
                                  <line
                                    x1={lineStartX}
                                    y1={lineStartY}
                                    x2={lineEndX}
                                    y2={lineEndY}
                                    stroke={slice.color}
                                    strokeWidth="1.2"
                                    className="pointer-events-none"
                                  />
                                  <text
                                    x={outerLabelX}
                                    y={outerLabelY}
                                    textAnchor="middle"
                                    dominantBaseline="central"
                                    fill={slice.color}
                                    fontSize="9"
                                    fontWeight="800"
                                    className="pointer-events-none select-none font-vazir-fd"
                                  >
                                    {toPersianDigits(slice.displayPct)}٪
                                  </text>
                                </>
                              ) : null}
                            </g>
                          );
                        })}
                      </svg>

                      <div className="w-56 text-center px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 min-h-[46px] flex flex-col justify-center">
                        {activeItem ? (
                          <>
                            <span className="text-[11px] font-bold text-slate-800 truncate" title={activeItem.label}>
                              {activeItem.label}
                            </span>
                            <span className="text-[11px] font-vazir-fd font-bold text-purple-700">
                              {toPersianDigits(activeItem.count)} سمت ({toPersianDigits(activeItemPct)}٪)
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-[10px] text-slate-500">مجموع سمت‌های دسته‌بندی شده</span>
                            <span className="text-xs font-vazir-fd font-bold text-slate-800">
                              {toPersianDigits(totalPostTypePositions)} سمت (۱۰۰٪)
                            </span>
                          </>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Color-Coded Legend */}
              <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                {postTypeStats.map(({ code, name, count, label, color }) => {
                  const percent = totalPostTypePositions > 0 ? Math.round((count / totalPostTypePositions) * 100) : 0;
                  const isHighlighted = activePostTypeSlice === code;
                  return (
                    <div
                      key={code}
                      onMouseEnter={() => setActivePostTypeSlice(code)}
                      onMouseLeave={() => setActivePostTypeSlice(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePostTypeSlice(prev => (prev === code ? null : code));
                      }}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-all ${
                        isHighlighted
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50/70 hover:bg-slate-100/80 border-slate-200/70 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        {code !== 'NONE' ? (
                          <span
                            className={`font-vazir-fd text-[11px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              isHighlighted
                                ? 'bg-slate-800 text-purple-300'
                                : 'bg-purple-100 text-purple-900'
                            }`}
                          >
                            کد {toPersianDigits(code)}
                          </span>
                        ) : (
                          <span
                            className={`text-[11px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              isHighlighted
                                ? 'bg-slate-800 text-slate-200'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            فاقد کد
                          </span>
                        )}
                        {name && code !== 'NONE' ? (
                          <span className="truncate font-semibold text-[11px]" title={label}>
                            {name}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1 shrink-0 font-vazir-fd font-bold">
                        <span className={isHighlighted ? 'text-amber-300' : 'text-purple-700'}>
                          {toPersianDigits(count)}
                        </span>
                        <span className={`text-[10px] font-medium ${isHighlighted ? 'text-slate-300' : 'text-slate-500'}`}>
                          ({toPersianDigits(percent)}٪)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
          </>
        )}

      </div>
      )}

      {/* Full-page Expanded KPI Detail Overlay */}
      {activeKpiModal && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 animate-in fade-in duration-150"
          onClick={() => setActiveKpiModal(null)}
        >
          <div
            className="max-w-7xl mx-auto bg-slate-50 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-right my-2"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  activeKpiModal === 'total'
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                    : activeKpiModal === 'occupied'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : activeKpiModal === 'vacant'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                }`}>
                  {activeKpiModal === 'total' && <Briefcase className="w-5 h-5" />}
                  {activeKpiModal === 'occupied' && <UserCheck className="w-5 h-5" />}
                  {activeKpiModal === 'vacant' && <Users className="w-5 h-5" />}
                  {activeKpiModal === 'requests_blocked' && <TrendingUp className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2 flex-wrap">
                    {activeKpiModal === 'total' && 'گزارش کامل کل سمت‌های سازمانی به تفکیک خانواده‌های شغلی'}
                    {activeKpiModal === 'occupied' && 'گزارش کامل سمت‌های دارای شاغل به تفکیک خانواده‌های شغلی'}
                    {activeKpiModal === 'vacant' && 'گزارش کامل سمت‌های بلاتصدی به تفکیک خانواده‌های شغلی'}
                    {activeKpiModal === 'requests_blocked' && 'گزارش کامل درخواست‌های فعال جذب و سمت‌های بلوکه ساختار'}
                    <span className="text-xs px-2.5 py-0.5 rounded-lg bg-slate-800 text-amber-300 border border-slate-700 font-vazir-fd">
                      {activeKpiModal === 'total' && `${toPersianDigits(totalCount)} سمت (۱۰۰٪)`}
                      {activeKpiModal === 'occupied' && `${toPersianDigits(occupiedCount)} سمت (${toPersianDigits(occupiedPercent)}٪ از کل)`}
                      {activeKpiModal === 'vacant' && `${toPersianDigits(vacantCount)} سمت (${toPersianDigits(vacantPercent)}٪ از کل)`}
                      {activeKpiModal === 'requests_blocked' && `${toPersianDigits(activeRequestsCount)} درخواست فعال (${toPersianDigits(activeRequestsPercent)}٪) | ${toPersianDigits(blockedCount)} بلوکه (${toPersianDigits(blockedPercent)}٪)`}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    روی هر خانواده شغلی کلیک کنید تا فهرست سمت‌های همان خانواده در پایین صفحه فیلتر شود
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveKpiModal(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white text-xs font-bold border border-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>بستن</span>
              </button>
            </div>

            <div className="p-5 space-y-6">
              {/* Company & HQ Breakdown inside KPI Modal (Admin only) */}
              {!isCompanyScoped && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-700" />
                    <h4 className="text-sm font-bold text-slate-800">
                      تفکیک آمار در سطح چهار شرکت اصلی و ستاد وزارت نفت
                    </h4>
                  </div>

                  {modalCompanyCode !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalCompanyCode('ALL');
                        setModalManagement('ALL');
                        setModalFamilyCode('ALL');
                      }}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 font-medium cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>نمایش همه شرکت‌ها و ستاد</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {companyKpiBreakdown.map(({ code, info, total, occupied, vacant, activeRequests, blocked }) => {
                    const isCompSelected = modalCompanyCode === code;
                    const compShareOfTotal = totalCount > 0 ? Math.round((total / totalCount) * 100) : 0;
                    const compOccupiedPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
                    const compVacantPct = total > 0 ? Math.round((vacant / total) * 100) : 0;
                    const compReqPct = total > 0 ? Math.round((activeRequests / total) * 100) : 0;
                    const compBlockedPct = total > 0 ? Math.round((blocked / total) * 100) : 0;

                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setModalCompanyCode(isCompSelected ? 'ALL' : code);
                          setModalManagement('ALL');
                          setModalFamilyCode('ALL');
                        }}
                        className={`p-3 rounded-xl border text-right transition-all cursor-pointer space-y-2 ${
                          isCompSelected
                            ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-emerald-400/70'
                            : 'bg-slate-50/70 hover:bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className={`text-xs font-bold leading-snug ${isCompSelected ? 'text-white' : 'text-slate-900'}`}>
                            {info.shortName}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono shrink-0 ${
                            isCompSelected ? 'bg-slate-800 text-amber-300' : 'bg-white border border-slate-200 text-slate-600'
                          }`}>
                            {code === 'HQ' ? 'ستاد' : code}
                          </span>
                        </div>

                        {activeKpiModal === 'total' && (
                          <div className="flex items-baseline justify-between font-vazir-fd">
                            <span className={`text-lg font-bold ${isCompSelected ? 'text-amber-300' : 'text-blue-800'}`}>
                              {toPersianDigits(total)} <span className="text-[10px] font-normal">سمت</span>
                            </span>
                            <span className={`text-[11px] font-semibold ${isCompSelected ? 'text-slate-300' : 'text-blue-600'}`}>
                              {toPersianDigits(compShareOfTotal)}٪ از کل
                            </span>
                          </div>
                        )}

                        {activeKpiModal === 'occupied' && (
                          <div className="flex items-baseline justify-between font-vazir-fd">
                            <span className={`text-lg font-bold ${isCompSelected ? 'text-emerald-300' : 'text-emerald-700'}`}>
                              {toPersianDigits(occupied)} <span className="text-[10px] font-normal">شاغل</span>
                            </span>
                            <span className={`text-[11px] font-semibold ${isCompSelected ? 'text-slate-300' : 'text-emerald-600'}`}>
                              {toPersianDigits(compOccupiedPct)}٪ واحد
                            </span>
                          </div>
                        )}

                        {activeKpiModal === 'vacant' && (
                          <div className="flex items-baseline justify-between font-vazir-fd">
                            <span className={`text-lg font-bold ${isCompSelected ? 'text-rose-300' : 'text-rose-700'}`}>
                              {toPersianDigits(vacant)} <span className="text-[10px] font-normal">بلاتصدی</span>
                            </span>
                            <span className={`text-[11px] font-semibold ${isCompSelected ? 'text-slate-300' : 'text-rose-600'}`}>
                              {toPersianDigits(compVacantPct)}٪ واحد
                            </span>
                          </div>
                        )}

                        {activeKpiModal === 'requests_blocked' && (
                          <div className="space-y-0.5 text-[11px] font-vazir-fd font-bold">
                            <div className={isCompSelected ? 'text-amber-300' : 'text-amber-700'}>
                              درخواست فعال: {toPersianDigits(activeRequests)} ({toPersianDigits(compReqPct)}٪)
                            </div>
                            <div className={isCompSelected ? 'text-rose-300' : 'text-rose-700'}>
                              بلوکه ساختار: {toPersianDigits(blocked)} ({toPersianDigits(compBlockedPct)}٪)
                            </div>
                          </div>
                        )}

                        <div className={`text-[10px] pt-1.5 border-t flex items-center justify-between font-vazir-fd ${
                          isCompSelected ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-500'
                        }`}>
                          <span>کل: {toPersianDigits(total)}</span>
                          <span>شاغل: {toPersianDigits(occupied)}</span>
                          <span>بلاتصدی: {toPersianDigits(vacant)}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              )}

              {/* Subsidiary & Affiliate Companies Breakdown inside KPI Modal */}
              {effectiveKpiCompany && subsidiaryKpiBreakdown.length > 0 && (
                <div className="bg-white rounded-2xl border border-emerald-200/90 p-4 sm:p-5 shadow-xs space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Building2 className="w-4 h-4 text-emerald-700" />
                      <h4 className="text-sm font-bold text-slate-800">
                        تفکیک شرکت‌های فرعی و تابعه ({COMPANIES[effectiveKpiCompany].shortName})
                      </h4>
                      <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                        {toPersianDigits(subsidiaryKpiBreakdown.length)} شرکت فرعی / واحد تابعه
                      </span>
                    </div>

                    {modalManagement !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => {
                          setModalManagement('ALL');
                          setModalFamilyCode('ALL');
                        }}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 font-medium cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>نمایش همه شرکت‌های فرعی و تابعه</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {subsidiaryKpiBreakdown.map(({ name, total, occupied, vacant, activeRequests, blocked }) => {
                      const isSubSelected = modalManagement === name;
                      const companyTotal = kpiCompanyPositions.length;
                      const subSharePct = companyTotal > 0 ? Math.round((total / companyTotal) * 100) : 0;
                      const subOccupiedPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
                      const subVacantPct = total > 0 ? Math.round((vacant / total) * 100) : 0;
                      const subReqPct = total > 0 ? Math.round((activeRequests / total) * 100) : 0;
                      const subBlockedPct = total > 0 ? Math.round((blocked / total) * 100) : 0;

                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => {
                            setModalManagement(isSubSelected ? 'ALL' : name);
                            setModalFamilyCode('ALL');
                          }}
                          className={`p-3 rounded-xl border text-right transition-all cursor-pointer space-y-2 ${
                            isSubSelected
                              ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-emerald-400/70'
                              : 'bg-slate-50/70 hover:bg-white border-slate-200 hover:border-emerald-300 text-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={`text-xs font-bold leading-snug ${isSubSelected ? 'text-white' : 'text-slate-900'}`}>
                              {name}
                            </span>
                          </div>

                          {activeKpiModal === 'total' && (
                            <div className="flex items-baseline justify-between font-vazir-fd">
                              <span className={`text-lg font-bold ${isSubSelected ? 'text-amber-300' : 'text-blue-800'}`}>
                                {toPersianDigits(total)} <span className="text-[10px] font-normal">سمت</span>
                              </span>
                              <span className={`text-[11px] font-semibold ${isSubSelected ? 'text-slate-300' : 'text-blue-600'}`}>
                                {toPersianDigits(subSharePct)}٪ از شرکت اصلی
                              </span>
                            </div>
                          )}

                          {activeKpiModal === 'occupied' && (
                            <div className="flex items-baseline justify-between font-vazir-fd">
                              <span className={`text-lg font-bold ${isSubSelected ? 'text-emerald-300' : 'text-emerald-700'}`}>
                                {toPersianDigits(occupied)} <span className="text-[10px] font-normal">شاغل</span>
                              </span>
                              <span className={`text-[11px] font-semibold ${isSubSelected ? 'text-slate-300' : 'text-emerald-600'}`}>
                                {toPersianDigits(subOccupiedPct)}٪ واحد
                              </span>
                            </div>
                          )}

                          {activeKpiModal === 'vacant' && (
                            <div className="flex items-baseline justify-between font-vazir-fd">
                              <span className={`text-lg font-bold ${isSubSelected ? 'text-rose-300' : 'text-rose-700'}`}>
                                {toPersianDigits(vacant)} <span className="text-[10px] font-normal">بلاتصدی</span>
                              </span>
                              <span className={`text-[11px] font-semibold ${isSubSelected ? 'text-slate-300' : 'text-rose-600'}`}>
                                {toPersianDigits(subVacantPct)}٪ واحد
                              </span>
                            </div>
                          )}

                          {activeKpiModal === 'requests_blocked' && (
                            <div className="space-y-0.5 text-[11px] font-vazir-fd font-bold">
                              <div className={isSubSelected ? 'text-amber-300' : 'text-amber-700'}>
                                درخواست فعال: {toPersianDigits(activeRequests)} ({toPersianDigits(subReqPct)}٪)
                              </div>
                              <div className={isSubSelected ? 'text-rose-300' : 'text-rose-700'}>
                                بلوکه ساختار: {toPersianDigits(blocked)} ({toPersianDigits(subBlockedPct)}٪)
                              </div>
                            </div>
                          )}

                          <div className={`text-[10px] pt-1.5 border-t flex items-center justify-between font-vazir-fd ${
                            isSubSelected ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-500'
                          }`}>
                            <span>کل: {toPersianDigits(total)}</span>
                            <span>شاغل: {toPersianDigits(occupied)}</span>
                            <span>بلاتصدی: {toPersianDigits(vacant)}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tailored S-Curve Chart matching the selected KPI section */}
              {(() => {
                const kpiChartScopePositions =
                  modalFamilyCode === 'ALL'
                    ? kpiScopedPositions
                    : kpiScopedPositions.filter(p => p.jobFamilyCode === modalFamilyCode);

                const baseScopeLabel = effectiveKpiCompany
                  ? modalManagement !== 'ALL'
                    ? `${COMPANIES[effectiveKpiCompany].shortName} — ${modalManagement}`
                    : COMPANIES[effectiveKpiCompany].name
                  : isCompanyScoped && scopedCompanyInfo
                  ? scopedCompanyInfo.name
                  : 'کل صنعت نفت (چهار شرکت اصلی و ستاد)';

                const selectedFamObj =
                  modalFamilyCode !== 'ALL'
                    ? OIL_JOB_FAMILIES.find(f => f.familyCode === modalFamilyCode) || null
                    : null;

                const kpiScopeTitle = selectedFamObj
                  ? `${selectedFamObj.familyName} (${baseScopeLabel})`
                  : baseScopeLabel;

                const buildKpiCompSeries = (
                  extractor: (list: typeof dashboardPositions) => { total: number; items: SCurveCategoryItem[] }
                ): SCurveCompanySeries[] => {
                  return scopedCompanyOrder.map(code => {
                    const compList = dashboardPositions.filter(
                      p =>
                        p.company === code &&
                        (modalFamilyCode === 'ALL' || p.jobFamilyCode === modalFamilyCode)
                    );
                    const res = extractor(compList);
                    return {
                      code,
                      name: COMPANIES[code].name,
                      shortName: COMPANIES[code].shortName,
                      total: res.total,
                      items: res.items
                    };
                  });
                };

                const KPI_PALETTE = [
                  '#2563eb',
                  '#059669',
                  '#d97706',
                  '#7c3aed',
                  '#e11d48',
                  '#0891b2',
                  '#0f766e',
                  '#4f46e5',
                  '#ea580c',
                  '#65a30d',
                  '#db2777',
                  '#64748b'
                ];

                // Helper to build top-7 job-family (or sub-family if one job family is selected) buckets
                const buildFamilyOrSubFamilyBuckets = (
                  rankFilter: (p: (typeof dashboardPositions)[number]) => boolean
                ) => {
                  if (selectedFamObj) {
                    const subCounts = selectedFamObj.subFamilies
                      .map(sf => ({
                        code: sf.subFamilyCode,
                        name: sf.subFamilyName,
                        count: kpiChartScopePositions.filter(
                          p => p.jobSubFamilyCode === sf.subFamilyCode && rankFilter(p)
                        ).length
                      }))
                      .filter(s => s.count > 0)
                      .sort((a, b) => b.count - a.count);

                    const topSubs = subCounts.slice(0, 7);
                    const hasOtherSub = subCounts.length > 7;
                    const topSubSet = new Set(topSubs.map(s => s.code));

                    const extract = (
                      list: typeof dashboardPositions,
                      metricFilter: (p: (typeof dashboardPositions)[number]) => boolean,
                      overrideColor?: string
                    ) => {
                      const matched = list.filter(metricFilter);
                      const items: SCurveCategoryItem[] = topSubs.map((sf, idx) => ({
                        key: sf.code,
                        label: sf.name,
                        shortLabel: sf.name,
                        count: matched.filter(p => p.jobSubFamilyCode === sf.code).length,
                        color: overrideColor || KPI_PALETTE[idx % KPI_PALETTE.length]
                      }));
                      if (hasOtherSub) {
                        items.push({
                          key: '__other_subfams__',
                          label: 'سایر زیرخانواده‌ها',
                          shortLabel: 'سایر زیرخانواده‌ها',
                          count: matched.filter(p => !topSubSet.has(p.jobSubFamilyCode)).length,
                          color: overrideColor || '#64748b'
                        });
                      }
                      return { total: matched.length, items };
                    };

                    return {
                      isSubFamily: true,
                      bucketCount: subCounts.length,
                      unitNoun: 'زیرخانواده شغلی',
                      extract
                    };
                  }

                  const famCounts = OIL_JOB_FAMILIES.map(f => ({
                    code: f.familyCode,
                    name: f.familyName,
                    count: kpiChartScopePositions.filter(
                      p => p.jobFamilyCode === f.familyCode && rankFilter(p)
                    ).length
                  }))
                    .filter(f => f.count > 0)
                    .sort((a, b) => b.count - a.count);

                  const topFams = famCounts.slice(0, 7);
                  const hasOtherFam = famCounts.length > 7;
                  const topFamSet = new Set(topFams.map(f => f.code));

                  const extract = (
                    list: typeof dashboardPositions,
                    metricFilter: (p: (typeof dashboardPositions)[number]) => boolean,
                    overrideColor?: string
                  ) => {
                    const matched = list.filter(metricFilter);
                    const items: SCurveCategoryItem[] = topFams.map((f, idx) => ({
                      key: f.code,
                      label: f.name,
                      shortLabel: f.name,
                      count: matched.filter(p => p.jobFamilyCode === f.code).length,
                      color: overrideColor || KPI_PALETTE[idx % KPI_PALETTE.length]
                    }));
                    if (hasOtherFam) {
                      items.push({
                        key: '__other_fams__',
                        label: 'سایر خانواده‌های شغلی',
                        shortLabel: 'سایر خانواده‌ها',
                        count: matched.filter(p => !topFamSet.has(p.jobFamilyCode)).length,
                        color: overrideColor || '#64748b'
                      });
                    }
                    return { total: matched.length, items };
                  };

                  return {
                    isSubFamily: false,
                    bucketCount: famCounts.length,
                    unitNoun: 'خانواده شغلی',
                    extract
                  };
                };

                const activeGradesInScope = buildGradeStats(kpiChartScopePositions, true).filter(
                  g => g.total > 0 || g.personalOccupied > 0
                );
                const activeGradeSet = new Set(activeGradesInScope.map(g => g.gradeEn));

                let kpiAccentColor: 'teal' | 'indigo' | 'purple' | 'emerald' | 'amber' | 'rose' | 'blue' = 'blue';
                let kpiSubViews: SCurveSubView[] = [];

                if (activeKpiModal === 'total') {
                  kpiAccentColor = 'blue';
                  const buckets = buildFamilyOrSubFamilyBuckets(() => true);
                  const totFamData = buckets.extract(kpiChartScopePositions, () => true);
                  const occFamOverlay = buckets.extract(
                    kpiChartScopePositions,
                    p => p.occupancyStatus === 'دارای شاغل',
                    '#059669'
                  );
                  const occTotalCount = occFamOverlay.total;
                  const occTotalPct =
                    kpiChartScopePositions.length > 0
                      ? Math.round((occTotalCount / kpiChartScopePositions.length) * 100)
                      : 0;

                  const extractTotalStructure = (list: typeof dashboardPositions) => ({
                    total: list.length,
                    items: [
                      {
                        key: 'occupied_active',
                        label: 'دارای شاغل (ساختار فعال)',
                        shortLabel: 'دارای شاغل',
                        count: list.filter(p => p.occupancyStatus === 'دارای شاغل' && !p.isOrgStructureBlocked).length,
                        color: '#059669'
                      },
                      {
                        key: 'vacant_requested',
                        label: 'بلاتصدی با درخواست فعال',
                        shortLabel: 'بلاتصدی (درخواست فعال)',
                        count: list.filter(
                          p =>
                            p.occupancyStatus === 'بلاتصدی' &&
                            !p.isOrgStructureBlocked &&
                            p.requestStatus !== 'بدون درخواست'
                        ).length,
                        color: '#d97706'
                      },
                      {
                        key: 'vacant_idle',
                        label: 'بلاتصدی بدون درخواست',
                        shortLabel: 'بلاتصدی (بدون درخواست)',
                        count: list.filter(
                          p =>
                            p.occupancyStatus === 'بلاتصدی' &&
                            !p.isOrgStructureBlocked &&
                            p.requestStatus === 'بدون درخواست'
                        ).length,
                        color: '#e11d48'
                      },
                      {
                        key: 'blocked_structure',
                        label: 'سمت‌های بلوکه ساختار',
                        shortLabel: 'بلوکه ساختار',
                        count: list.filter(p => Boolean(p.isOrgStructureBlocked)).length,
                        color: '#475569'
                      }
                    ]
                  });
                  const structData = extractTotalStructure(kpiChartScopePositions);
                  const unblockedCount = kpiChartScopePositions.filter(p => !p.isOrgStructureBlocked).length;
                  const unblockedPct =
                    kpiChartScopePositions.length > 0
                      ? Math.round((unblockedCount / kpiChartScopePositions.length) * 100)
                      : 0;

                  const extractTotalGrades = (
                    list: typeof dashboardPositions,
                    metric: 'total' | 'occupied'
                  ) => {
                    const stats = buildGradeStats(list, true).filter(g => activeGradeSet.has(g.gradeEn));
                    return {
                      total: stats.reduce((s, g) => s + (metric === 'total' ? g.total : g.occupied), 0),
                      items: stats.map((g, idx) => ({
                        key: g.gradeEn,
                        label: formatPositionGrade(g.gradeEn),
                        shortLabel: g.gradeEn === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : `پایه ${toPersianDigits(g.gradeEn)}`,
                        count: metric === 'total' ? g.total : g.occupied,
                        color: metric === 'occupied' ? '#059669' : KPI_PALETTE[idx % KPI_PALETTE.length]
                      }))
                    };
                  };
                  const totGradeData = extractTotalGrades(kpiChartScopePositions, 'total');
                  const occGradeOverlay = extractTotalGrades(kpiChartScopePositions, 'occupied');

                  kpiSubViews = [
                    {
                      id: 'total_by_family',
                      label: buckets.isSubFamily ? 'به تفکیک زیرخانواده شغلی' : 'به تفکیک خانواده شغلی',
                      chartTitle: buckets.isSubFamily
                        ? 'نمودار S-Curve توزیع کل سمت‌های سازمانی به تفکیک زیرخانواده‌های شغلی'
                        : 'نمودار S-Curve توزیع کل سمت‌های سازمانی به تفکیک خانواده‌های شغلی',
                      unitLabel: 'سمت',
                      standardOrderLabel: `ترتیب فراوانی ${buckets.unitNoun}`,
                      insightLabel: 'نرخ تصدی کل در محدوده انتخابی',
                      insightValue: `${toPersianDigits(occTotalCount)} از ${toPersianDigits(kpiChartScopePositions.length)} سمت (${toPersianDigits(occTotalPct)}٪)`,
                      total: totFamData.total,
                      items: totFamData.items,
                      companySeries: buildKpiCompSeries(l => buckets.extract(l, () => true)),
                      overlaySeries: {
                        label: 'سمت‌های دارای شاغل',
                        color: '#059669',
                        total: occFamOverlay.total,
                        items: occFamOverlay.items
                      }
                    },
                    {
                      id: 'total_by_structure',
                      label: 'وضعیت تصدی و ساختار',
                      chartTitle: 'نمودار S-Curve ترکیب کل سمت‌های سازمانی بر اساس وضعیت تصدی و ساختار',
                      unitLabel: 'سمت',
                      standardOrderLabel: 'ترتیب وضعیت سمت',
                      insightLabel: 'سمت‌های دارای ساختار فعال (غیربلوکه)',
                      insightValue: `${toPersianDigits(unblockedCount)} سمت (${toPersianDigits(unblockedPct)}٪)`,
                      total: structData.total,
                      items: structData.items,
                      companySeries: buildKpiCompSeries(extractTotalStructure)
                    },
                    {
                      id: 'total_by_grade',
                      label: 'به تفکیک پایه سمت',
                      chartTitle: 'نمودار S-Curve توزیع کل سمت‌های سازمانی بر اساس پایه سمت',
                      unitLabel: 'سمت',
                      standardOrderLabel: 'ترتیب پایه‌های سمت',
                      insightLabel: 'نرخ تصدی کل سمت‌ها',
                      insightValue: `${toPersianDigits(occTotalPct)}٪ دارای شاغل`,
                      total: totGradeData.total,
                      items: totGradeData.items,
                      companySeries: buildKpiCompSeries(l => extractTotalGrades(l, 'total')),
                      overlaySeries: {
                        label: 'سمت‌های دارای شاغل',
                        color: '#059669',
                        total: occGradeOverlay.total,
                        items: occGradeOverlay.items
                      }
                    }
                  ];
                } else if (activeKpiModal === 'occupied') {
                  kpiAccentColor = 'emerald';
                  const isOcc = (p: (typeof dashboardPositions)[number]) => p.occupancyStatus === 'دارای شاغل';
                  const buckets = buildFamilyOrSubFamilyBuckets(isOcc);
                  const occFamData = buckets.extract(kpiChartScopePositions, isOcc);
                  const totFamOverlay = buckets.extract(kpiChartScopePositions, () => true, '#2563eb');
                  const occPctScope =
                    kpiChartScopePositions.length > 0
                      ? Math.round((occFamData.total / kpiChartScopePositions.length) * 100)
                      : 0;

                  const empColors: Record<EmploymentType, string> = {
                    'رسمی': '#059669',
                    'پیمانی': '#2563eb',
                    'کارگر (رسمی)': '#0891b2',
                    'قرارداد مدت معین': '#d97706',
                    'قرارداد مدت موقت': '#7c3aed',
                    'پیمانکاری': '#64748b'
                  };
                  const extractOccEmployment = (list: typeof dashboardPositions) => {
                    const occList = list.filter(isOcc);
                    const items: SCurveCategoryItem[] = EMPLOYMENT_TYPES.map(type => ({
                      key: type,
                      label: type,
                      shortLabel: type.replace('قرارداد مدت ', 'مدت '),
                      count: occList.filter(p => getPositionEmploymentType(p) === type).length,
                      color: empColors[type]
                    }));
                    const missingEmpCount = occList.filter(p => getPositionEmploymentType(p) === MISSING_DATA_LABEL).length;
                    if (missingEmpCount > 0) {
                      items.push({
                        key: '__missing_emp__',
                        label: MISSING_DATA_LABEL,
                        shortLabel: MISSING_DATA_LABEL,
                        count: missingEmpCount,
                        color: '#94a3b8'
                      });
                    }
                    return {
                      total: occList.length,
                      items
                    };
                  };
                  const empData = extractOccEmployment(kpiChartScopePositions);
                  const occScopeList = kpiChartScopePositions.filter(isOcc);
                  const permanentCount = occScopeList.filter(p => {
                    const t = getPositionEmploymentType(p);
                    return t === 'رسمی' || t === 'پیمانی' || t === 'کارگر (رسمی)';
                  }).length;
                  const permanentPct =
                    occScopeList.length > 0 ? Math.round((permanentCount / occScopeList.length) * 100) : 0;

                  const extractOccGrades = (
                    list: typeof dashboardPositions,
                    mode: 'pos' | 'personal'
                  ) => {
                    const stats = buildGradeStats(list, true).filter(
                      g => activeGradeSet.has(g.gradeEn) && (g.occupied > 0 || g.personalOccupied > 0 || g.total > 0)
                    );
                    return {
                      total: stats.reduce((s, g) => s + (mode === 'pos' ? g.occupied : g.personalOccupied), 0),
                      items: stats.map((g, idx) => ({
                        key: g.gradeEn,
                        label: g.gradeEn === 'بدون پایه شخصی'
                          ? 'بدون پایه شخصی'
                          : g.gradeEn === MISSING_DATA_LABEL
                          ? MISSING_DATA_LABEL
                          : formatPositionGrade(g.gradeEn),
                        shortLabel: g.gradeEn === 'بدون پایه شخصی'
                          ? 'بدون پایه'
                          : g.gradeEn === MISSING_DATA_LABEL
                          ? MISSING_DATA_LABEL
                          : `پایه ${toPersianDigits(g.gradeEn)}`,
                        count: mode === 'pos' ? g.occupied : g.personalOccupied,
                        color: g.gradeEn === 'بدون پایه شخصی' ? '#94a3b8' : mode === 'personal' ? '#d97706' : KPI_PALETTE[idx % KPI_PALETTE.length]
                      }))
                    };
                  };
                  const occPosGradeData = extractOccGrades(kpiChartScopePositions, 'pos');
                  const occPerGradeOverlay = extractOccGrades(kpiChartScopePositions, 'personal');
                  const alignCounts = getGradeAlignmentCounts(occScopeList);
                  const sameGradePct =
                    alignCounts.officialPersonalCount > 0
                      ? Math.round((alignCounts.sameGradeCount / alignCounts.officialPersonalCount) * 100)
                      : 0;

                  kpiSubViews = [
                    {
                      id: 'occ_by_family',
                      label: buckets.isSubFamily ? 'به تفکیک زیرخانواده شغلی' : 'به تفکیک خانواده شغلی',
                      chartTitle: buckets.isSubFamily
                        ? 'نمودار S-Curve توزیع سمت‌های دارای شاغل به تفکیک زیرخانواده‌های شغلی'
                        : 'نمودار S-Curve توزیع سمت‌های دارای شاغل به تفکیک خانواده‌های شغلی',
                      unitLabel: 'شاغل',
                      standardOrderLabel: `ترتیب فراوانی ${buckets.unitNoun}`,
                      insightLabel: 'نسبت تصدی در برابر کل سمت‌های سازمانی',
                      insightValue: `${toPersianDigits(occFamData.total)} از ${toPersianDigits(kpiChartScopePositions.length)} سمت (${toPersianDigits(occPctScope)}٪)`,
                      emptyMessage: 'در این محدوده سمت دارای شاغل ثبت نشده است.',
                      total: occFamData.total,
                      items: occFamData.items,
                      companySeries: buildKpiCompSeries(l => buckets.extract(l, isOcc)),
                      overlaySeries: {
                        label: 'کل سمت‌های سازمانی',
                        color: '#2563eb',
                        total: totFamOverlay.total,
                        items: totFamOverlay.items
                      }
                    },
                    {
                      id: 'occ_by_employment',
                      label: 'به تفکیک رابطه استخدامی',
                      chartTitle: 'نمودار S-Curve توزیع شاغلین به تفکیک نوع رابطه استخدامی',
                      unitLabel: 'نفر',
                      standardOrderLabel: 'ترتیب روابط استخدامی',
                      insightLabel: 'سهم نیروهای رسمی، پیمانی و کارگر رسمی',
                      insightValue: `${toPersianDigits(permanentCount)} نفر (${toPersianDigits(permanentPct)}٪)`,
                      emptyMessage: 'در این محدوده شاغلی ثبت نشده است.',
                      total: empData.total,
                      items: empData.items,
                      companySeries: buildKpiCompSeries(extractOccEmployment)
                    },
                    {
                      id: 'occ_by_grade',
                      label: 'پایه سمت و پایه شخصی',
                      chartTitle: 'نمودار S-Curve مقایسه پایه سمت‌های دارای شاغل با پایه شخصی شاغلین',
                      unitLabel: 'نفر',
                      standardOrderLabel: 'ترتیب پایه‌های سمت',
                      insightLabel: 'تطابق پایه شخصی با پایه سمت (Same Grade)',
                      insightValue: `${toPersianDigits(alignCounts.sameGradeCount)} نفر (${toPersianDigits(sameGradePct)}٪)`,
                      emptyMessage: 'در این محدوده شاغلی ثبت نشده است.',
                      total: occPosGradeData.total,
                      items: occPosGradeData.items,
                      companySeries: buildKpiCompSeries(l => extractOccGrades(l, 'pos')),
                      overlaySeries: {
                        label: 'پایه شخصی شاغلین',
                        color: '#d97706',
                        total: occPerGradeOverlay.total,
                        items: occPerGradeOverlay.items
                      }
                    }
                  ];
                } else if (activeKpiModal === 'vacant') {
                  kpiAccentColor = 'rose';
                  const isVac = (p: (typeof dashboardPositions)[number]) => p.occupancyStatus === 'بلاتصدی';
                  const isVacWithReq = (p: (typeof dashboardPositions)[number]) =>
                    p.occupancyStatus === 'بلاتصدی' && p.requestStatus !== 'بدون درخواست';
                  const buckets = buildFamilyOrSubFamilyBuckets(isVac);
                  const vacFamData = buckets.extract(kpiChartScopePositions, isVac);
                  const vacReqOverlay = buckets.extract(kpiChartScopePositions, isVacWithReq, '#d97706');
                  const vacPctScope =
                    kpiChartScopePositions.length > 0
                      ? Math.round((vacFamData.total / kpiChartScopePositions.length) * 100)
                      : 0;

                  const extractVacActionState = (list: typeof dashboardPositions) => {
                    const vacList = list.filter(isVac);
                    return {
                      total: vacList.length,
                      items: [
                        {
                          key: 'vac_active_req',
                          label: 'بلاتصدی با درخواست فعال جذب',
                          shortLabel: 'دارای درخواست فعال',
                          count: vacList.filter(
                            p =>
                              !p.isOrgStructureBlocked &&
                              p.requestStatus !== 'بدون درخواست' &&
                              p.requestStatus !== 'عدم تائید'
                          ).length,
                          color: '#d97706'
                        },
                        {
                          key: 'vac_no_req',
                          label: 'بلاتصدی آماده ثبت درخواست (بدون درخواست)',
                          shortLabel: 'بدون درخواست',
                          count: vacList.filter(
                            p => !p.isOrgStructureBlocked && p.requestStatus === 'بدون درخواست'
                          ).length,
                          color: '#e11d48'
                        },
                        {
                          key: 'vac_rejected',
                          label: 'دارای درخواست عدم تائید شده',
                          shortLabel: 'عدم تائید شده',
                          count: vacList.filter(
                            p => !p.isOrgStructureBlocked && p.requestStatus === 'عدم تائید'
                          ).length,
                          color: '#9333ea'
                        },
                        {
                          key: 'vac_blocked',
                          label: 'سمت‌های بلاتصدی بلوکه ساختار',
                          shortLabel: 'بلوکه ساختار',
                          count: vacList.filter(p => Boolean(p.isOrgStructureBlocked)).length,
                          color: '#475569'
                        }
                      ]
                    };
                  };
                  const vacStateData = extractVacActionState(kpiChartScopePositions);
                  const vacActiveReqCount = vacStateData.items[0].count;
                  const vacActiveReqPct =
                    vacStateData.total > 0 ? Math.round((vacActiveReqCount / vacStateData.total) * 100) : 0;

                  const extractVacGrades = (list: typeof dashboardPositions) => {
                    const stats = buildGradeStats(list, true).filter(g => activeGradeSet.has(g.gradeEn));
                    return {
                      total: stats.reduce((s, g) => s + g.vacant, 0),
                      items: stats.map((g, idx) => ({
                        key: g.gradeEn,
                        label: formatPositionGrade(g.gradeEn),
                        shortLabel: g.gradeEn === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : `پایه ${toPersianDigits(g.gradeEn)}`,
                        count: g.vacant,
                        color: KPI_PALETTE[idx % KPI_PALETTE.length]
                      }))
                    };
                  };
                  const vacGradeData = extractVacGrades(kpiChartScopePositions);

                  kpiSubViews = [
                    {
                      id: 'vac_by_family',
                      label: buckets.isSubFamily ? 'به تفکیک زیرخانواده شغلی' : 'به تفکیک خانواده شغلی',
                      chartTitle: buckets.isSubFamily
                        ? 'نمودار S-Curve توزیع سمت‌های بلاتصدی به تفکیک زیرخانواده‌های شغلی'
                        : 'نمودار S-Curve توزیع سمت‌های بلاتصدی به تفکیک خانواده‌های شغلی',
                      unitLabel: 'سمت بلاتصدی',
                      standardOrderLabel: `ترتیب فراوانی ${buckets.unitNoun}`,
                      insightLabel: 'نرخ کل سمت‌های بلاتصدی در محدوده',
                      insightValue: `${toPersianDigits(vacFamData.total)} از ${toPersianDigits(kpiChartScopePositions.length)} سمت (${toPersianDigits(vacPctScope)}٪)`,
                      emptyMessage: 'در این محدوده سمت بلاتصدی وجود ندارد.',
                      total: vacFamData.total,
                      items: vacFamData.items,
                      companySeries: buildKpiCompSeries(l => buckets.extract(l, isVac)),
                      overlaySeries: {
                        label: 'بلاتصدی دارای درخواست جذب',
                        color: '#d97706',
                        total: vacReqOverlay.total,
                        items: vacReqOverlay.items
                      }
                    },
                    {
                      id: 'vac_by_state',
                      label: 'وضعیت درخواست و بلوکه',
                      chartTitle: 'نمودار S-Curve وضعیت اقدام و فرایند جذب در سمت‌های بلاتصدی',
                      unitLabel: 'سمت',
                      standardOrderLabel: 'ترتیب وضعیت اقدام',
                      insightLabel: 'پوشش درخواست فعال جذب در سمت‌های بلاتصدی',
                      insightValue: `${toPersianDigits(vacActiveReqCount)} از ${toPersianDigits(vacStateData.total)} بلاتصدی (${toPersianDigits(vacActiveReqPct)}٪)`,
                      emptyMessage: 'در این محدوده سمت بلاتصدی وجود ندارد.',
                      total: vacStateData.total,
                      items: vacStateData.items,
                      companySeries: buildKpiCompSeries(extractVacActionState)
                    },
                    {
                      id: 'vac_by_grade',
                      label: 'به تفکیک پایه سمت',
                      chartTitle: 'نمودار S-Curve توزیع سمت‌های بلاتصدی بر اساس پایه سمت',
                      unitLabel: 'سمت',
                      standardOrderLabel: 'ترتیب پایه‌های سمت',
                      insightLabel: 'سهم سمت‌های بلاتصدی از کل محدوده',
                      insightValue: `${toPersianDigits(vacGradeData.total)} سمت (${toPersianDigits(vacPctScope)}٪)`,
                      emptyMessage: 'در این محدوده سمت بلاتصدی وجود ندارد.',
                      total: vacGradeData.total,
                      items: vacGradeData.items,
                      companySeries: buildKpiCompSeries(extractVacGrades)
                    }
                  ];
                } else if (activeKpiModal === 'requests_blocked') {
                  kpiAccentColor = 'amber';
                  const matchesBox4 = (p: (typeof dashboardPositions)[number]) => {
                    if (box4Filter === 'ACTIVE_REQUESTS') return p.requestStatus !== 'بدون درخواست';
                    if (box4Filter === 'BLOCKED') return Boolean(p.isOrgStructureBlocked);
                    return p.requestStatus !== 'بدون درخواست' || Boolean(p.isOrgStructureBlocked);
                  };
                  const isBlocked = (p: (typeof dashboardPositions)[number]) => Boolean(p.isOrgStructureBlocked);
                  const isActiveReq = (p: (typeof dashboardPositions)[number]) => p.requestStatus !== 'بدون درخواست';

                  const buckets = buildFamilyOrSubFamilyBuckets(matchesBox4);
                  const rbFamData = buckets.extract(kpiChartScopePositions, matchesBox4);
                  const rbBlockedOverlay =
                    box4Filter === 'ALL'
                      ? buckets.extract(kpiChartScopePositions, isBlocked, '#e11d48')
                      : null;

                  const scopeMatchedList = kpiChartScopePositions.filter(matchesBox4);
                  const scopeActiveReqCount = kpiChartScopePositions.filter(isActiveReq).length;
                  const scopeBlockedCount = kpiChartScopePositions.filter(isBlocked).length;

                  const activeStatusesList = REQUEST_STATUSES.filter(st => st !== 'بدون درخواست').filter(st =>
                    kpiChartScopePositions.some(p => p.requestStatus === st)
                  );
                  const statusShortLabel = (st: string) => {
                    if (st === 'در انتظار تایید رئیس برنامه‌ریزی') return 'انتظار رئیس برنامه‌ریزی';
                    if (st === 'تایید رئیس برنامه‌ریزی') return 'تایید رئیس برنامه‌ریزی';
                    if (st === 'تایید مدیر منابع انسانی') return 'تایید مدیر منابع انسانی';
                    if (st === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی') return 'تایید نهایی معاون';
                    if (st === 'در حال اجرای فرایند جذب') return 'در حال اجرای جذب';
                    if (st === 'درخواست حذف از نیاز جذب') return 'درخواست حذف نیاز';
                    return st;
                  };
                  const statusColorMap: Record<string, string> = {
                    'در انتظار تایید رئیس برنامه‌ریزی': '#f59e0b',
                    'تایید رئیس برنامه‌ریزی': '#0ea5e9',
                    'تایید مدیر منابع انسانی': '#2563eb',
                    'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی': '#059669',
                    'در حال اجرای فرایند جذب': '#7c3aed',
                    'تکمیل جذب': '#0d9488',
                    'درخواست حذف از نیاز جذب': '#ea580c',
                    'عدم تائید': '#e11d48'
                  };

                  const extractRbWorkflow = (list: typeof dashboardPositions) => {
                    const matched = list.filter(matchesBox4);
                    if (box4Filter === 'BLOCKED') {
                      return {
                        total: matched.length,
                        items: [
                          {
                            key: 'blk_vac_no_req',
                            label: 'بلوکه بلاتصدی (بدون درخواست)',
                            shortLabel: 'بلوکه بلاتصدی',
                            count: matched.filter(
                              p => p.occupancyStatus === 'بلاتصدی' && p.requestStatus === 'بدون درخواست'
                            ).length,
                            color: '#e11d48'
                          },
                          {
                            key: 'blk_vac_with_req',
                            label: 'بلوکه بلاتصدی (دارای درخواست)',
                            shortLabel: 'بلوکه با درخواست',
                            count: matched.filter(
                              p => p.occupancyStatus === 'بلاتصدی' && p.requestStatus !== 'بدون درخواست'
                            ).length,
                            color: '#d97706'
                          },
                          {
                            key: 'blk_occupied',
                            label: 'بلوکه دارای شاغل فعلی',
                            shortLabel: 'بلوکه دارای شاغل',
                            count: matched.filter(p => p.occupancyStatus === 'دارای شاغل').length,
                            color: '#475569'
                          }
                        ]
                      };
                    }

                    const items: SCurveCategoryItem[] = activeStatusesList.map(st => ({
                      key: st,
                      label: st,
                      shortLabel: statusShortLabel(st),
                      count: matched.filter(p => p.requestStatus === st).length,
                      color: statusColorMap[st] || '#2563eb'
                    }));

                    if (box4Filter === 'ALL') {
                      items.push({
                        key: 'blocked_no_req',
                        label: 'بلوکه ساختار (بدون درخواست)',
                        shortLabel: 'بلوکه ساختار',
                        count: matched.filter(p => p.isOrgStructureBlocked && p.requestStatus === 'بدون درخواست').length,
                        color: '#475569'
                      });
                    }

                    return { total: matched.length, items };
                  };
                  const rbWorkflowData = extractRbWorkflow(kpiChartScopePositions);

                  const shortPlanLabelKpi = (plan: string): string => {
                    if (plan.includes('بند (ج)')) return 'بند (ج) ماده ۸۷';
                    if (plan === 'در دست اقدام برنامه ریزی انتصابات') return 'برنامه‌ریزی انتصابات';
                    if (plan === 'جذب نیروی قرارداد مدت معین') return 'قرارداد مدت معین';
                    if (plan === 'انتقال/کاریابی در سطح صنعت نفت') return 'انتقال سطح صنعت';
                    if (plan === 'انتقال/کاریابی در سطح شرکت') return 'انتقال درون‌شرکتی';
                    if (plan === 'مامور از سایر سازمان های دولتی') return 'مامور سایر دستگاه‌ها';
                    if (plan === 'فراخوان آزمون استخدامی') return 'آزمون استخدامی';
                    return plan;
                  };

                  const activePlansPresent = activeRecruitmentPlans.filter(plan =>
                    kpiChartScopePositions.some(p => matchesBox4(p) && getPrimaryPlan(p) === plan)
                  );
                  const extractRbPlans = (list: typeof dashboardPositions) => {
                    const matched = list.filter(matchesBox4);
                    const items: SCurveCategoryItem[] = activePlansPresent.map((plan, idx) => ({
                      key: plan,
                      label: plan,
                      shortLabel: shortPlanLabelKpi(plan),
                      count: matched.filter(p => getPrimaryPlan(p) === plan).length,
                      color: PLAN_COLORS[idx % PLAN_COLORS.length]
                    }));
                    const unplannedInMatch = matched.filter(
                      p => !getPrimaryPlan(p) || !activeRecruitmentPlans.includes(getPrimaryPlan(p) as (typeof activeRecruitmentPlans)[number])
                    ).length;
                    if (unplannedInMatch > 0 || items.length === 0) {
                      items.push({
                        key: '__unplanned__',
                        label: 'فاقد شیوه جذب مصوب / در حال بررسی',
                        shortLabel: 'فاقد شیوه مصوب',
                        count: unplannedInMatch,
                        color: '#64748b'
                      });
                    }
                    return { total: matched.length, items };
                  };
                  const rbPlansData = extractRbPlans(kpiChartScopePositions);
                  const plannedRbCount = scopeMatchedList.filter(
                    p => getPrimaryPlan(p) && activeRecruitmentPlans.includes(getPrimaryPlan(p) as (typeof activeRecruitmentPlans)[number])
                  ).length;
                  const plannedRbPct =
                    scopeMatchedList.length > 0 ? Math.round((plannedRbCount / scopeMatchedList.length) * 100) : 0;

                  const filterHeadingSuffix =
                    box4Filter === 'ACTIVE_REQUESTS'
                      ? ' (فقط درخواست‌های فعال جذب)'
                      : box4Filter === 'BLOCKED'
                      ? ' (فقط سمت‌های بلوکه ساختار)'
                      : ' (درخواست‌های فعال و بلوکه ساختار)';

                  kpiSubViews = [
                    {
                      id: 'rb_by_family',
                      label: buckets.isSubFamily ? 'به تفکیک زیرخانواده شغلی' : 'به تفکیک خانواده شغلی',
                      chartTitle: `نمودار S-Curve توزیع ${buckets.isSubFamily ? 'زیرخانواده‌های شغلی' : 'خانواده‌های شغلی'}${filterHeadingSuffix}`,
                      unitLabel: 'سمت',
                      standardOrderLabel: `ترتیب فراوانی ${buckets.unitNoun}`,
                      insightLabel:
                        box4Filter === 'BLOCKED'
                          ? 'تعداد سمت‌های بلوکه ساختار'
                          : box4Filter === 'ACTIVE_REQUESTS'
                          ? 'تعداد درخواست‌های فعال جذب'
                          : 'ترکیب درخواست فعال و بلوکه ساختار',
                      insightValue:
                        box4Filter === 'BLOCKED'
                          ? `${toPersianDigits(scopeBlockedCount)} سمت بلوکه`
                          : box4Filter === 'ACTIVE_REQUESTS'
                          ? `${toPersianDigits(scopeActiveReqCount)} درخواست فعال`
                          : `${toPersianDigits(scopeActiveReqCount)} درخواست فعال | ${toPersianDigits(scopeBlockedCount)} بلوکه`,
                      emptyMessage: 'در این محدوده سمتی با شرایط انتخابی وجود ندارد.',
                      total: rbFamData.total,
                      items: rbFamData.items,
                      companySeries: buildKpiCompSeries(l => buckets.extract(l, matchesBox4)),
                      overlaySeries: rbBlockedOverlay
                        ? {
                            label: 'سمت‌های بلوکه ساختار',
                            color: '#e11d48',
                            total: rbBlockedOverlay.total,
                            items: rbBlockedOverlay.items
                          }
                        : null
                    },
                    {
                      id: 'rb_by_workflow',
                      label: box4Filter === 'BLOCKED' ? 'وضعیت تصدی بلوکه‌ها' : 'مراحل فرایند تایید و بلوکه',
                      chartTitle:
                        box4Filter === 'BLOCKED'
                          ? 'نمودار S-Curve وضعیت تصدی و درخواست در سمت‌های بلوکه ساختار'
                          : 'نمودار S-Curve توزیع سمت‌ها بر اساس مراحل تایید درخواست و بلوکه ساختار',
                      unitLabel: 'سمت',
                      standardOrderLabel: 'ترتیب مراحل فرایند',
                      insightLabel:
                        box4Filter === 'BLOCKED' ? 'بلوکه ساختار بلاتصدی' : 'سمت‌های دارای درخواست فعال در جریان',
                      insightValue:
                        box4Filter === 'BLOCKED'
                          ? `${toPersianDigits(scopeMatchedList.filter(p => p.occupancyStatus === 'بلاتصدی').length)} سمت`
                          : `${toPersianDigits(scopeActiveReqCount)} درخواست`,
                      emptyMessage: 'در این محدوده موردی برای نمایش وجود ندارد.',
                      total: rbWorkflowData.total,
                      items: rbWorkflowData.items,
                      companySeries: buildKpiCompSeries(extractRbWorkflow)
                    },
                    {
                      id: 'rb_by_plan',
                      label: 'بر اساس شیوه و برنامه جذب',
                      chartTitle: `نمودار S-Curve توزیع شیوه‌های جذب${filterHeadingSuffix}`,
                      unitLabel: 'سمت',
                      standardOrderLabel: 'ترتیب شیوه‌های جذب',
                      insightLabel: 'پوشش برنامه جذب مصوب در این سمت‌ها',
                      insightValue: `${toPersianDigits(plannedRbCount)} از ${toPersianDigits(scopeMatchedList.length)} سمت (${toPersianDigits(plannedRbPct)}٪)`,
                      emptyMessage: 'در این محدوده موردی برای نمایش وجود ندارد.',
                      total: rbPlansData.total,
                      items: rbPlansData.items,
                      companySeries: buildKpiCompSeries(extractRbPlans)
                    }
                  ];
                }

                return (
                  <DomainSCurveChart
                    key={`${activeKpiModal}-${modalFamilyCode}-${box4Filter}`}
                    scopeTitle={kpiScopeTitle}
                    subViews={kpiSubViews}
                    selectedCompanyCode={effectiveKpiCompany || 'ALL'}
                    hasSubsidiaryFilter={Boolean(effectiveKpiCompany && modalManagement !== 'ALL')}
                    isCompanyScoped={isCompanyScoped}
                    hasCustomScopeFilter={modalFamilyCode !== 'ALL'}
                    accentColor={kpiAccentColor}
                  />
                );
              })()}

              {/* Complete Job Family Grid (No max-height truncation) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    <BarChart3 className="w-4 h-4 text-slate-700" />
                    <h4 className="text-sm font-bold text-slate-800">
                      آمار کامل تمامی خانواده‌های شغلی ({toPersianDigits(modalJobFamilyBreakdown.length)} خانواده فعال)
                    </h4>
                    {modalCompanyCode !== 'ALL' && (
                      <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 border border-emerald-300 font-medium">
                        {COMPANIES[modalCompanyCode].name}
                      </span>
                    )}
                  </div>

                  {modalFamilyCode !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setModalFamilyCode('ALL')}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 font-medium cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>نمایش همه خانواده‌های شغلی</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {[...modalJobFamilyBreakdown]
                    .sort((a, b) => {
                      if (activeKpiModal === 'occupied') return b.occupied - a.occupied;
                      if (activeKpiModal === 'vacant') return b.vacant - a.vacant;
                      if (activeKpiModal === 'requests_blocked') return (b.activeRequests + b.blocked) - (a.activeRequests + a.blocked);
                      return b.total - a.total;
                    })
                    .map(({ fam, total, occupied, vacant, activeRequests, blocked }) => {
                      const isSelected = modalFamilyCode === fam.familyCode;
                      const scopedTotalCount = kpiScopedPositions.length;
                      const sharePct = scopedTotalCount > 0 ? Math.round((total / scopedTotalCount) * 100) : 0;
                      const occupiedPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
                      const vacantPct = total > 0 ? Math.round((vacant / total) * 100) : 0;
                      const reqPct = total > 0 ? Math.round((activeRequests / total) * 100) : 0;
                      const blockedPct = total > 0 ? Math.round((blocked / total) * 100) : 0;

                      const primaryBarPct =
                        activeKpiModal === 'total'
                          ? sharePct
                          : activeKpiModal === 'occupied'
                          ? occupiedPct
                          : activeKpiModal === 'vacant'
                          ? vacantPct
                          : reqPct;

                      return (
                        <button
                          key={fam.familyCode}
                          type="button"
                          onClick={() => setModalFamilyCode(isSelected ? 'ALL' : fam.familyCode)}
                          className={`p-3.5 rounded-xl border text-right transition-all space-y-2.5 cursor-pointer ${
                            isSelected
                              ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-amber-400/60'
                              : 'bg-slate-50/70 hover:bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className={`text-xs font-bold leading-snug ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                                {fam.familyName}
                              </div>
                            </div>

                            <div className="text-left font-vazir-fd shrink-0">
                              {activeKpiModal === 'total' && (
                                <div>
                                  <span className={`text-base font-bold ${isSelected ? 'text-amber-300' : 'text-blue-800'}`}>
                                    {toPersianDigits(total)}
                                  </span>
                                  <span className={`block text-[10px] ${isSelected ? 'text-slate-300' : 'text-blue-600'}`}>
                                    {toPersianDigits(sharePct)}٪ از کل
                                  </span>
                                </div>
                              )}
                              {activeKpiModal === 'occupied' && (
                                <div>
                                  <span className={`text-base font-bold ${isSelected ? 'text-emerald-300' : 'text-emerald-700'}`}>
                                    {toPersianDigits(occupied)}
                                  </span>
                                  <span className={`block text-[10px] ${isSelected ? 'text-slate-300' : 'text-emerald-600'}`}>
                                    {toPersianDigits(occupiedPct)}٪ شاغل
                                  </span>
                                </div>
                              )}
                              {activeKpiModal === 'vacant' && (
                                <div>
                                  <span className={`text-base font-bold ${isSelected ? 'text-rose-300' : 'text-rose-700'}`}>
                                    {toPersianDigits(vacant)}
                                  </span>
                                  <span className={`block text-[10px] ${isSelected ? 'text-slate-300' : 'text-rose-600'}`}>
                                    {toPersianDigits(vacantPct)}٪ بلاتصدی
                                  </span>
                                </div>
                              )}
                              {activeKpiModal === 'requests_blocked' && (
                                <div className="space-y-0.5 text-[10px]">
                                  <div className={isSelected ? 'text-amber-300 font-bold' : 'text-amber-700 font-bold'}>
                                    {toPersianDigits(activeRequests)} درخواست ({toPersianDigits(reqPct)}٪)
                                  </div>
                                  <div className={isSelected ? 'text-rose-300 font-bold' : 'text-rose-700 font-bold'}>
                                    {toPersianDigits(blocked)} بلوکه ({toPersianDigits(blockedPct)}٪)
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className={`flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-lg border ${
                            isSelected ? 'bg-slate-800/70 border-slate-700' : 'bg-white/80 border-slate-200/70'
                          }`}>
                            <div className="shrink-0">
                              {(() => {
                                const radius = 16;
                                const circumference = 2 * Math.PI * radius;
                                const trackColor = isSelected ? '#334155' : '#e2e8f0';

                                if (activeKpiModal === 'requests_blocked') {
                                  const reqLen = (reqPct / 100) * circumference;
                                  const clampedBlockedPct = Math.min(blockedPct, Math.max(0, 100 - reqPct));
                                  const blockedLen = (clampedBlockedPct / 100) * circumference;
                                  const blockedOffset = -(reqPct / 100) * circumference;
                                  return (
                                    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-label="نمودار دایره‌ای درخواست و بلوکه">
                                      <circle cx="32" cy="32" r={radius} fill="none" stroke={trackColor} strokeWidth="32" />
                                      {reqPct > 0 && (
                                        <circle
                                          cx="32"
                                          cy="32"
                                          r={radius}
                                          fill="none"
                                          stroke="#f59e0b"
                                          strokeWidth="32"
                                          strokeDasharray={`${reqLen} ${circumference}`}
                                          transform="rotate(-90 32 32)"
                                        />
                                      )}
                                      {clampedBlockedPct > 0 && (
                                        <circle
                                          cx="32"
                                          cy="32"
                                          r={radius}
                                          fill="none"
                                          stroke="#f43f5e"
                                          strokeWidth="32"
                                          strokeDasharray={`${blockedLen} ${circumference}`}
                                          strokeDashoffset={blockedOffset}
                                          transform="rotate(-90 32 32)"
                                        />
                                      )}
                                    </svg>
                                  );
                                }

                                const sliceColor =
                                  activeKpiModal === 'total'
                                    ? '#3b82f6'
                                    : activeKpiModal === 'occupied'
                                    ? '#10b981'
                                    : '#f43f5e';
                                const secondaryColor =
                                  activeKpiModal === 'occupied'
                                    ? (isSelected ? '#475569' : '#fecdd3')
                                    : activeKpiModal === 'vacant'
                                    ? (isSelected ? '#475569' : '#a7f3d0')
                                    : trackColor;
                                const sliceLen = (primaryBarPct / 100) * circumference;

                                return (
                                  <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-label="نمودار دایره‌ای آمار خانواده شغلی">
                                    <circle cx="32" cy="32" r={radius} fill="none" stroke={secondaryColor} strokeWidth="32" />
                                    {primaryBarPct > 0 && (
                                      <circle
                                        cx="32"
                                        cy="32"
                                        r={radius}
                                        fill="none"
                                        stroke={sliceColor}
                                        strokeWidth="32"
                                        strokeDasharray={`${sliceLen} ${circumference}`}
                                        transform="rotate(-90 32 32)"
                                      />
                                    )}
                                  </svg>
                                );
                              })()}
                            </div>

                            <div className="flex-1 min-w-0 space-y-1 text-[10px]">
                              {activeKpiModal === 'total' && (
                                <>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="inline-flex items-center gap-1">
                                      <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                                      <span className={isSelected ? 'text-slate-200' : 'text-slate-600'}>سهم این خانواده</span>
                                    </span>
                                    <span className={`font-vazir-fd font-bold ${isSelected ? 'text-blue-300' : 'text-blue-700'}`}>
                                      {toPersianDigits(sharePct)}٪
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="inline-flex items-center gap-1">
                                      <span className={`w-2 h-2 rounded-full shrink-0 ${isSelected ? 'bg-slate-600' : 'bg-slate-300'}`} />
                                      <span className={isSelected ? 'text-slate-400' : 'text-slate-500'}>سایر خانواده‌ها</span>
                                    </span>
                                    <span className={`font-vazir-fd ${isSelected ? 'text-slate-400' : 'text-slate-500'}`}>
                                      {toPersianDigits(Math.max(0, 100 - sharePct))}٪
                                    </span>
                                  </div>
                                </>
                              )}

                              {activeKpiModal === 'occupied' && (
                                <>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="inline-flex items-center gap-1">
                                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                      <span className={isSelected ? 'text-slate-200' : 'text-slate-600'}>دارای شاغل</span>
                                    </span>
                                    <span className={`font-vazir-fd font-bold ${isSelected ? 'text-emerald-300' : 'text-emerald-700'}`}>
                                      {toPersianDigits(occupiedPct)}٪
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="inline-flex items-center gap-1">
                                      <span className={`w-2 h-2 rounded-full shrink-0 ${isSelected ? 'bg-slate-500' : 'bg-rose-200'}`} />
                                      <span className={isSelected ? 'text-slate-400' : 'text-slate-500'}>بلاتصدی</span>
                                    </span>
                                    <span className={`font-vazir-fd ${isSelected ? 'text-slate-400' : 'text-slate-500'}`}>
                                      {toPersianDigits(vacantPct)}٪
                                    </span>
                                  </div>
                                </>
                              )}

                              {activeKpiModal === 'vacant' && (
                                <>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="inline-flex items-center gap-1">
                                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                      <span className={isSelected ? 'text-slate-200' : 'text-slate-600'}>بلاتصدی</span>
                                    </span>
                                    <span className={`font-vazir-fd font-bold ${isSelected ? 'text-rose-300' : 'text-rose-700'}`}>
                                      {toPersianDigits(vacantPct)}٪
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="inline-flex items-center gap-1">
                                      <span className={`w-2 h-2 rounded-full shrink-0 ${isSelected ? 'bg-slate-500' : 'bg-emerald-200'}`} />
                                      <span className={isSelected ? 'text-slate-400' : 'text-slate-500'}>دارای شاغل</span>
                                    </span>
                                    <span className={`font-vazir-fd ${isSelected ? 'text-slate-400' : 'text-slate-500'}`}>
                                      {toPersianDigits(occupiedPct)}٪
                                    </span>
                                  </div>
                                </>
                              )}

                              {activeKpiModal === 'requests_blocked' && (
                                <>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="inline-flex items-center gap-1">
                                      <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                                      <span className={isSelected ? 'text-slate-200' : 'text-slate-600'}>درخواست فعال</span>
                                    </span>
                                    <span className={`font-vazir-fd font-bold ${isSelected ? 'text-amber-300' : 'text-amber-700'}`}>
                                      {toPersianDigits(reqPct)}٪
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="inline-flex items-center gap-1">
                                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                      <span className={isSelected ? 'text-slate-200' : 'text-slate-600'}>بلوکه ساختار</span>
                                    </span>
                                    <span className={`font-vazir-fd font-bold ${isSelected ? 'text-rose-300' : 'text-rose-700'}`}>
                                      {toPersianDigits(blockedPct)}٪
                                    </span>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          <div className={`flex items-center justify-between text-[10px] pt-1 border-t ${
                            isSelected ? 'border-slate-700 text-slate-300' : 'border-slate-200/80 text-slate-500'
                          }`}>
                            <span>کل: <strong className="font-vazir-fd">{toPersianDigits(total)}</strong></span>
                            <span>شاغل: <strong className="font-vazir-fd">{toPersianDigits(occupied)}</strong></span>
                            <span>بلاتصدی: <strong className="font-vazir-fd">{toPersianDigits(vacant)}</strong></span>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Complete Matching Positions Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-slate-800">
                      فهرست کامل سمت‌های مرتبط ({toPersianDigits(modalPositions.length)} سمت)
                    </h4>
                    {modalManagement !== 'ALL' && (
                      <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 border border-emerald-300 font-medium">
                        واحد تابعه: {modalManagement}
                      </span>
                    )}
                    {modalFamilyCode !== 'ALL' && (
                      <span className="text-xs px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 font-medium">
                        خانواده: {OIL_JOB_FAMILIES.find(f => f.familyCode === modalFamilyCode)?.familyName}
                      </span>
                    )}
                  </div>

                  {activeKpiModal === 'requests_blocked' && (
                    <div className="flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setBox4Filter('ALL')}
                        className={`px-2.5 py-1 rounded-lg border font-medium cursor-pointer transition-colors ${
                          box4Filter === 'ALL'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        همه موارد
                      </button>
                      <button
                        type="button"
                        onClick={() => setBox4Filter('ACTIVE_REQUESTS')}
                        className={`px-2.5 py-1 rounded-lg border font-medium cursor-pointer transition-colors ${
                          box4Filter === 'ACTIVE_REQUESTS'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50'
                        }`}
                      >
                        فقط درخواست‌های فعال ({toPersianDigits(scopedActiveRequestsCount)})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBox4Filter('BLOCKED')}
                        className={`px-2.5 py-1 rounded-lg border font-medium cursor-pointer transition-colors ${
                          box4Filter === 'BLOCKED'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-white text-rose-800 border-rose-200 hover:bg-rose-50'
                        }`}
                      >
                        فقط بلوکه ساختار ({toPersianDigits(scopedBlockedCount)})
                      </button>
                    </div>
                  )}
                </div>

                {modalPositions.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500">
                    موردی با فیلتر انتخاب‌شده یافت نشد.
                  </div>
                ) : (
                  <div className="overflow-x-auto max-h-[55vh] overflow-y-auto">
                    <table className="w-full text-right border-collapse text-xs">
                      <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3 font-bold">ردیف</th>
                          <th className="py-2.5 px-3 font-bold">شماره سمت</th>
                          <th className="py-2.5 px-3 font-bold">عنوان سمت</th>
                          <th className="py-2.5 px-3 font-bold">شرکت / واحد سازمانی</th>
                          <th className="py-2.5 px-3 font-bold">خانواده شغلی</th>
                          <th className="py-2.5 px-3 font-bold">وضعیت تصدی</th>
                          <th className="py-2.5 px-3 font-bold">وضعیت درخواست / ساختار</th>
                          <th className="py-2.5 px-3 font-bold text-center">شناسنامه</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {modalPositions.map((pos, idx) => {
                          const occBadge = getOccupancyBadgeClass(pos.occupancyStatus);
                          const reqBadge = getRequestStatusBadgeClass(pos.requestStatus);
                          const compName = COMPANIES[pos.company]?.shortName || pos.company;
                          return (
                            <tr key={pos.id} className="hover:bg-slate-50/90 transition-colors">
                              <td className="py-2.5 px-3 font-vazir-fd text-slate-500">{toPersianDigits(idx + 1)}</td>
                              <td className="py-2.5 px-3 font-vazir-fd font-bold text-slate-900 whitespace-nowrap">
                                {toPersianDigits(pos.positionNumber)}
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900 min-w-[200px]">
                                {pos.title}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 min-w-[180px]">
                                <div className="font-semibold text-slate-800">{compName}</div>
                                <div className="text-[11px] text-slate-500 truncate max-w-[240px]" title={pos.department}>
                                  {pos.management || pos.department}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-medium">
                                  {pos.jobFamilyName}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${occBadge.bg}`}>
                                  {pos.occupancyStatus}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${reqBadge}`}>
                                    {pos.requestStatus}
                                  </span>
                                  {pos.isOrgStructureBlocked && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                      <Lock className="w-3 h-3" />
                                      بلوکه
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setDetailModalPosition(pos)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-800 text-slate-700 hover:text-white text-[11px] font-medium transition-colors cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>مشاهده</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-page Company & HQ Breakdown Overlay for Analytics Cards 5-9 */}
      {activeSectionModal && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 animate-in fade-in duration-150"
          onClick={() => setActiveSectionModal(null)}
        >
          <div
            className="max-w-7xl mx-auto bg-slate-50 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-right my-2"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center shrink-0">
                  {activeSectionModal === 'plans' && <PieChart className="w-5 h-5" />}
                  {activeSectionModal === 'degrees' && <GraduationCap className="w-5 h-5" />}
                  {activeSectionModal === 'work_conditions' && <Compass className="w-5 h-5" />}
                  {activeSectionModal === 'gender' && <Users className="w-5 h-5" />}
                  {activeSectionModal === 'provinces' && <MapPin className="w-5 h-5" />}
                  {activeSectionModal === 'employment_type' && <UserCheck className="w-5 h-5" />}
                  {activeSectionModal === 'hiring_type' && <Briefcase className="w-5 h-5" />}
                  {activeSectionModal === 'grades' && <Layers className="w-5 h-5" />}
                  {activeSectionModal === 'post_types' && <Tag className="w-5 h-5" />}
                  {(activeSectionModal === 'retirement_past_10_years' || activeSectionModal === 'retirement_10_years') && <Users className="w-5 h-5" />}
                  {activeSectionModal === 'retirement_deferrals' && <Clock className="w-5 h-5" />}
                  {activeSectionModal === 'education_matrix' && <GraduationCap className="w-5 h-5" />}
                  {activeSectionModal === 'occupants_demographics' && <Users className="w-5 h-5" />}
                  {(activeSectionModal === 'veteran_conversions' || activeSectionModal === 'veteran_demographics') && <ShieldCheck className="w-5 h-5" />}
                  {(activeSectionModal === 'elites_overview' || activeSectionModal === 'elites_families' || activeSectionModal === 'elites_grades' || activeSectionModal === 'elites_demographics' || activeSectionModal === 'elites_roster') && <Award className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2 flex-wrap">
                    {activeSectionModal === 'plans' && `توزیع شیوه‌ها و برنامه‌های نه‌گانه جذب (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'degrees' && `پایش مقاطع تحصیلی مبنا و جایگزین (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'work_conditions' && `توزیع سمت‌های سازمانی بر اساس شرایط کاری (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'gender' && `توزیع سمت‌ها و شاغلین بر اساس جنسیت (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'provinces' && `توزیع جغرافیایی استان‌ها (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'employment_type' && `توزیع شاغلین به تفکیک رابطه استخدامی (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'hiring_type' && `توزیع شاغلین به تفکیک نوع استخدام (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'grades' && `سمت‌های سازمانی به تفکیک پایه سمت (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'post_types' && `توزیع سمت‌های سازمانی بر اساس کد سمت (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'retirement_past_10_years' && `آمار بازنشستگان ۱۰ سال گذشته به تفکیک خانواده شغلی (۱۳۹۴ تا ۱۴۰۴) (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'retirement_10_years' && `آمار بازنشستگان ۱۰ سال آینده به تفکیک خانواده شغلی و پایه سمت (نیازمند ارائه طرح‌های بلندمدت) (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'retirement_deferrals' && `شاغلین دارای مجوز تعویق بازنشستگی (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'education_matrix' && `توزیع سمت‌های سازمانی و شاغلین بر اساس سطح تحصیلات (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'occupants_demographics' && `توزیع شاغلین به تفکیک جنسیت، سن و سنوات خدمت (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'veteran_conversions' && `شاغلین تبدیل وضعیت یافته با شرایط ایثارگری (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'veteran_demographics' && `توزیع شاغلین تبدیل وضعیت یافته ایثارگری به تفکیک سن، سابقه و جنسیت (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'elites_overview' && `گزارش جامع شاغلین نخبه و استعدادهای درخشان (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'elites_families' && `توزیع شاغلین نخبه بر اساس خانواده شغلی و پایه سمت (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'elites_grades' && `توزیع شاغلین نخبه به تفکیک پایه سمت و پایه شخصی (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'elites_demographics' && `توزیع شاغلین نخبه به تفکیک سن، سابقه و جنسیت (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    {activeSectionModal === 'elites_roster' && `فهرست تفصیلی شاغلین نخبه (${effectiveSectionCompany ? COMPANIES[effectiveSectionCompany].shortName : 'چهار شرکت اصلی و ستاد'})`}
                    <span className="text-xs px-2.5 py-0.5 rounded-lg bg-slate-800 text-amber-300 border border-slate-700 font-vazir-fd">
                      {activeSectionModal === 'retirement_past_10_years'
                        ? `۱۳۹۴ تا ۱۴۰۴: ${toPersianDigits(
                            buildPastRetirementYearMatrix(
                              effectiveSectionCompany
                                ? scopedPastRetirements.filter(r => r.company === effectiveSectionCompany)
                                : scopedPastRetirements
                            ).grandTotal
                          )} نفر`
                        : activeSectionModal === 'retirement_10_years'
                        ? `تا ۱۰ سال آینده: ${toPersianDigits(
                            effectiveSectionCompany
                              ? retirement10YearsList.filter(p => p.company === effectiveSectionCompany).length
                              : retirement10YearsList.length
                          )} نفر`
                        : activeSectionModal === 'retirement_deferrals'
                        ? `دارای مجوز تعویق: ${toPersianDigits(
                            effectiveSectionCompany
                              ? retirementDeferralRows.filter(r =>
                                  dashboardPositions.some(p => p.id === r.id && p.company === effectiveSectionCompany)
                                ).length
                              : retirementDeferralRows.length
                          )} نفر`
                        : activeSectionModal === 'occupants_demographics'
                        ? `کل شاغلین: ${toPersianDigits(
                            effectiveSectionCompany
                              ? buildOccupantsDemographicsSummary(
                                  dashboardPositions.filter(p => p.company === effectiveSectionCompany)
                                ).totalCount
                              : occupantsDemographicsSummary.totalCount
                          )} نفر`
                        : (activeSectionModal === 'veteran_conversions' || activeSectionModal === 'veteran_demographics')
                        ? `تبدیل وضعیت ایثارگری: ${toPersianDigits(
                            effectiveSectionCompany
                              ? buildVeteranConversionSummary(
                                  dashboardPositions.filter(p => p.company === effectiveSectionCompany)
                                ).totalCount
                              : veteranConversionSummary.totalCount
                          )} نفر`
                        : (activeSectionModal === 'elites_overview' || activeSectionModal === 'elites_families' || activeSectionModal === 'elites_grades' || activeSectionModal === 'elites_demographics' || activeSectionModal === 'elites_roster')
                        ? `شاغلین نخبه: ${toPersianDigits(
                            effectiveSectionCompany
                              ? buildEliteSummary(
                                  dashboardPositions.filter(p => p.company === effectiveSectionCompany)
                                ).totalElitesScope
                              : eliteSummary.totalElitesScope
                          )} نفر`
                        : `کل سمت‌ها: ${toPersianDigits(effectiveSectionCompany ? dashboardPositions.filter(p => p.company === effectiveSectionCompany).length : totalCount)}`}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {effectiveSectionCompany
                      ? `گزارش تفکیکی شرکت اصلی و اطلاعات شرکت‌های فرعی و تابعه ${COMPANIES[effectiveSectionCompany].name}`
                      : 'نمایش مقایسه تفکیکی در سطح چهار شرکت اصلی تابعه و ستاد وزارت نفت (برای مشاهده شرکت‌های فرعی، روی هر شرکت اصلی کلیک کنید)'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveSectionModal(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white text-xs font-bold border border-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>بستن</span>
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Filter bar across 4 main companies + HQ (Admin only) */}
              {!isCompanyScoped && (
              <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-bold text-slate-600 ml-1 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-emerald-700" />
                  <span>نمایش واحد سازمانی:</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setModalCompanyCode('ALL');
                    setModalSectionManagement('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    modalCompanyCode === 'ALL'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  همه شرکت‌های اصلی و ستاد
                </button>
                {companySectionBreakdowns.map(({ code, info, total, occupied, past10YearsRetirementMatrix: companyPastMatrix, retirement10YearsMatrix: company10Matrix, retirementDeferralRows: companyDeferralRows, veteranConversionSummary: companyVetSummary, eliteSummary: companyEliteSummary }) => {
                  const badgeCount =
                    activeSectionModal === 'retirement_past_10_years'
                      ? companyPastMatrix.grandTotal
                      : activeSectionModal === 'retirement_10_years'
                      ? company10Matrix.grandTotal
                      : activeSectionModal === 'retirement_deferrals'
                      ? companyDeferralRows.length
                      : activeSectionModal === 'occupants_demographics'
                      ? occupied
                      : (activeSectionModal === 'veteran_conversions' || activeSectionModal === 'veteran_demographics')
                      ? companyVetSummary.totalCount
                      : (activeSectionModal === 'elites_overview' || activeSectionModal === 'elites_families' || activeSectionModal === 'elites_grades' || activeSectionModal === 'elites_demographics' || activeSectionModal === 'elites_roster')
                      ? companyEliteSummary.totalElitesScope
                      : total;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setModalCompanyCode(modalCompanyCode === code ? 'ALL' : code);
                        setModalSectionManagement('ALL');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                        modalCompanyCode === code
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>{info.shortName}</span>
                      <span className={`text-[10px] font-vazir-fd px-1.5 py-0.2 rounded ${
                        modalCompanyCode === code ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {toPersianDigits(badgeCount)}
                      </span>
                    </button>
                  );
                })}
              </div>
              )}

              {(() => {
                const visibleCompanies = modalCompanyCode === 'ALL'
                  ? companySectionBreakdowns
                  : companySectionBreakdowns.filter(c => c.code === modalCompanyCode);
                const modalSubsidiaries =
                  activeSectionModal === 'retirement_past_10_years'
                    ? subsidiarySectionBreakdowns.filter(s => s.past10YearsRetirementMatrix.grandTotal > 0)
                    : activeSectionModal === 'retirement_10_years'
                    ? subsidiarySectionBreakdowns.filter(s => s.retirement10YearsMatrix.grandTotal > 0)
                    : activeSectionModal === 'retirement_deferrals'
                    ? subsidiarySectionBreakdowns.filter(s => s.retirementDeferralRows.length > 0)
                    : activeSectionModal === 'occupants_demographics'
                    ? subsidiarySectionBreakdowns.filter(s => s.occupied > 0)
                    : (activeSectionModal === 'veteran_conversions' || activeSectionModal === 'veteran_demographics')
                    ? subsidiarySectionBreakdowns.filter(s => s.veteranConversionSummary.totalCount > 0)
                    : (activeSectionModal === 'elites_overview' || activeSectionModal === 'elites_families' || activeSectionModal === 'elites_grades' || activeSectionModal === 'elites_demographics' || activeSectionModal === 'elites_roster')
                    ? subsidiarySectionBreakdowns.filter(s => s.eliteSummary.totalElitesScope > 0)
                    : subsidiarySectionBreakdowns;
                const visibleSubsidiaries = modalSectionManagement === 'ALL'
                  ? modalSubsidiaries
                  : modalSubsidiaries.filter(s => s.name === modalSectionManagement);

                return (
                  <div className="space-y-5">
                    {activeSectionModal === 'employment_type' && (
                      <EmploymentTypeSCurveChart
                        companyBreakdowns={companySectionBreakdowns.map(c => ({
                          code: c.code,
                          name: c.info.name,
                          shortName: c.info.shortName,
                          occupied: c.occupied,
                          employmentTypes: c.employmentTypes
                        }))}
                        selectedCompanyCode={effectiveSectionCompany || 'ALL'}
                        selectedSubsidiary={
                          effectiveSectionCompany && modalSectionManagement !== 'ALL' && visibleSubsidiaries[0]
                            ? {
                                name: visibleSubsidiaries[0].name,
                                occupied: visibleSubsidiaries[0].occupied,
                                employmentTypes: visibleSubsidiaries[0].employmentTypes
                              }
                            : null
                        }
                        isCompanyScoped={isCompanyScoped}
                      />
                    )}

                    {activeSectionModal && activeSectionModal !== 'employment_type' && (() => {
                      const scopePositions =
                        activeSectionModal === 'education_matrix'
                          ? sectionEducationScopePositions
                          : effectiveSectionCompany
                          ? dashboardPositions.filter(
                              p =>
                                p.company === effectiveSectionCompany &&
                                (modalSectionManagement === 'ALL' || getSubsidiaryName(p) === modalSectionManagement)
                            )
                          : dashboardPositions;

                      const scopeTitle = (() => {
                        const base = effectiveSectionCompany
                          ? modalSectionManagement !== 'ALL'
                            ? `${COMPANIES[effectiveSectionCompany].shortName} — ${modalSectionManagement}`
                            : COMPANIES[effectiveSectionCompany].name
                          : isCompanyScoped && scopedCompanyInfo
                          ? scopedCompanyInfo.name
                          : 'کل صنعت نفت (چهار شرکت اصلی و ستاد)';

                        if (activeSectionModal === 'education_matrix' && modalFamilyCode !== 'ALL') {
                          const famName = OIL_JOB_FAMILIES.find(f => f.familyCode === modalFamilyCode)?.familyName || 'خانواده شغلی';
                          return `${famName} (${base})`;
                        }
                        return base;
                      })();

                      const buildCompSeries = (
                        extractor: (list: typeof dashboardPositions) => { total: number; items: SCurveCategoryItem[] }
                      ): SCurveCompanySeries[] => {
                        return scopedCompanyOrder.map(code => {
                          const compList = dashboardPositions.filter(
                            p =>
                              p.company === code &&
                              (activeSectionModal !== 'education_matrix' || modalFamilyCode === 'ALL' || p.jobFamilyCode === modalFamilyCode)
                          );
                          const res = extractor(compList);
                          return {
                            code,
                            name: COMPANIES[code].name,
                            shortName: COMPANIES[code].shortName,
                            total: res.total,
                            items: res.items
                          };
                        });
                      };

                      const PALETTE = ['#0f766e', '#2563eb', '#7c3aed', '#d97706', '#e11d48', '#0891b2', '#059669', '#4f46e5', '#ea580c', '#65a30d', '#db2777', '#64748b'];

                      let accentColor: 'teal' | 'indigo' | 'purple' | 'emerald' | 'amber' | 'rose' | 'blue' = 'teal';
                      let subViews: SCurveSubView[] = [];

                      if (activeSectionModal === 'degrees') {
                        accentColor = 'purple';
                        const hasDiploma = dashboardPositions.some(p => p.degreeLevel === 'دیپلم');
                        const baseOrder: DegreeLevel[] = hasDiploma
                          ? ['دیپلم', 'کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکتری']
                          : ['کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکتری'];
                        const baseColors: Record<string, string> = {
                          'دیپلم': '#64748b',
                          'کاردانی': '#0891b2',
                          'کارشناسی': '#7c3aed',
                          'کارشناسی ارشد': '#4f46e5',
                          'دکتری': '#db2777'
                        };

                        const extractBaseDegrees = (list: typeof dashboardPositions) => ({
                          total: list.length,
                          items: baseOrder.map(deg => ({
                            key: deg,
                            label: deg,
                            count: list.filter(p => p.degreeLevel === deg).length,
                            color: baseColors[deg] || '#7c3aed'
                          }))
                        });

                        const extractAltDegrees = (list: typeof dashboardPositions) => ({
                          total: list.length,
                          items: altDegrees.map((deg, idx) => ({
                            key: deg,
                            label: deg,
                            shortLabel: deg === 'فاقد جایگزین' ? 'فاقد جایگزین' : deg,
                            count: list.filter(p =>
                              isUsingRealData
                                ? p.alternativeDegreeLevel === deg
                                : (p.alternativeDegreeLevel || 'فاقد جایگزین') === deg
                            ).length,
                            color: deg === 'فاقد جایگزین' ? '#64748b' : PALETTE[idx % PALETTE.length]
                          }))
                        });

                        const baseData = extractBaseDegrees(scopePositions);
                        const postgradCount = scopePositions.filter(p => p.degreeLevel === 'کارشناسی ارشد' || p.degreeLevel === 'دکتری').length;
                        const postgradPct = scopePositions.length > 0 ? Math.round((postgradCount / scopePositions.length) * 100) : 0;

                        const altData = extractAltDegrees(scopePositions);
                        const hasAltCount = scopePositions.filter(p =>
                          isUsingRealData
                            ? Boolean(p.alternativeDegreeLevel && p.alternativeDegreeLevel !== 'فاقد جایگزین')
                            : (p.alternativeDegreeLevel || 'فاقد جایگزین') !== 'فاقد جایگزین'
                        ).length;
                        const hasAltPct = scopePositions.length > 0 ? Math.round((hasAltCount / scopePositions.length) * 100) : 0;

                        subViews = [
                          {
                            id: 'base_degrees',
                            label: 'مقطع تحصیلی مبنا',
                            chartTitle: 'نمودار S-Curve توزیع سمت‌ها بر اساس مقطع تحصیلی مبنا',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب مقاطع تحصیلی',
                            insightLabel: 'سهم تحصیلات تکمیلی مبنا (ارشد و دکتری)',
                            insightValue: `${toPersianDigits(postgradCount)} سمت (${toPersianDigits(postgradPct)}٪)`,
                            total: baseData.total,
                            items: baseData.items,
                            companySeries: buildCompSeries(extractBaseDegrees)
                          },
                          {
                            id: 'alt_degrees',
                            label: 'مقطع تحصیلی جایگزین',
                            chartTitle: 'نمودار S-Curve توزیع سمت‌ها بر اساس مقطع تحصیلی جایگزین',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب مقاطع جایگزین',
                            insightLabel: 'سمت‌های دارای مدرک جایگزین مجاز',
                            insightValue: `${toPersianDigits(hasAltCount)} سمت (${toPersianDigits(hasAltPct)}٪)`,
                            total: altData.total,
                            items: altData.items,
                            companySeries: buildCompSeries(extractAltDegrees)
                          }
                        ];
                      } else if (activeSectionModal === 'work_conditions') {
                        accentColor = 'amber';
                        const extractCombined = (list: typeof dashboardPositions) => ({
                          total: list.length,
                          items: [
                            { key: 'rot_shift', label: 'اقماری و نوبتکار', shortLabel: 'اقماری / نوبتکار', count: list.filter(p => p.isRotational === true && p.isShiftWork === true).length, color: '#2563eb' },
                            { key: 'rot_day', label: 'اقماری و روزکار', shortLabel: 'اقماری / روزکار', count: list.filter(p => p.isRotational === true && p.isShiftWork === false).length, color: '#0891b2' },
                            { key: 'res_shift', label: 'ساکن و نوبتکار', shortLabel: 'ساکن / نوبتکار', count: list.filter(p => p.isRotational === false && p.isShiftWork === true).length, color: '#d97706' },
                            { key: 'res_day', label: 'ساکن و روزکار', shortLabel: 'ساکن / روزکار', count: list.filter(p => p.isRotational === false && p.isShiftWork === false).length, color: '#059669' }
                          ]
                        });
                        const extractRot = (list: typeof dashboardPositions) => ({
                          total: list.length,
                          items: [
                            { key: 'rot', label: 'اقماری / عملیاتی', count: list.filter(p => p.isRotational === true).length, color: '#2563eb' },
                            { key: 'res', label: 'ساکن', count: list.filter(p => p.isRotational === false).length, color: '#64748b' }
                          ]
                        });
                        const extractShift = (list: typeof dashboardPositions) => ({
                          total: list.length,
                          items: [
                            { key: 'shift', label: 'نوبتکار (شیفتی)', count: list.filter(p => p.isShiftWork === true).length, color: '#d97706' },
                            { key: 'day', label: 'روزکار (اداری / عادی)', count: list.filter(p => p.isShiftWork === false).length, color: '#059669' }
                          ]
                        });

                        const combData = extractCombined(scopePositions);
                        const opCount = scopePositions.filter(p => p.isRotational === true || p.isShiftWork === true).length;
                        const opPct = scopePositions.length > 0 ? Math.round((opCount / scopePositions.length) * 100) : 0;

                        const rotData = extractRot(scopePositions);
                        const rotCount = rotData.items[0].count;
                        const rotPct = scopePositions.length > 0 ? Math.round((rotCount / scopePositions.length) * 100) : 0;

                        const shiftData = extractShift(scopePositions);
                        const shiftCount = shiftData.items[0].count;
                        const shiftPct = scopePositions.length > 0 ? Math.round((shiftCount / scopePositions.length) * 100) : 0;

                        subViews = [
                          {
                            id: 'combined',
                            label: 'ترکیب شرایط کاری',
                            chartTitle: 'نمودار S-Curve توزیع سمت‌ها بر اساس ترکیب شرایط کاری',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب شرایط کاری',
                            insightLabel: 'سهم سمت‌های عملیاتی (اقماری یا نوبتکار)',
                            insightValue: `${toPersianDigits(opCount)} سمت (${toPersianDigits(opPct)}٪)`,
                            total: combData.total,
                            items: combData.items,
                            companySeries: buildCompSeries(extractCombined)
                          },
                          {
                            id: 'rotational_vs_resident',
                            label: 'اقماری / ساکن',
                            chartTitle: 'نمودار S-Curve تفکیک سمت‌های اقماری و ساکن',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب استقرار',
                            insightLabel: 'سهم سمت‌های اقماری / عملیاتی',
                            insightValue: `${toPersianDigits(rotCount)} سمت (${toPersianDigits(rotPct)}٪)`,
                            total: rotData.total,
                            items: rotData.items,
                            companySeries: buildCompSeries(extractRot)
                          },
                          {
                            id: 'shift_vs_day',
                            label: 'نوبتکار / روزکار',
                            chartTitle: 'نمودار S-Curve تفکیک سمت‌های نوبتکار و روزکار',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب نوبت کاری',
                            insightLabel: 'سهم سمت‌های نوبتکار (شیفتی)',
                            insightValue: `${toPersianDigits(shiftCount)} سمت (${toPersianDigits(shiftPct)}٪)`,
                            total: shiftData.total,
                            items: shiftData.items,
                            companySeries: buildCompSeries(extractShift)
                          }
                        ];
                      } else if (activeSectionModal === 'gender') {
                        accentColor = 'purple';
                        const hasPosGenderUnspecified = isUsingRealData && dashboardPositions.some(p => !p.genderRequirement);
                        const extractPosGender = (list: typeof dashboardPositions) => {
                          const items: SCurveCategoryItem[] = [
                            { key: 'male', label: 'مرد', count: list.filter(p => p.genderRequirement === 'مرد').length, color: '#2563eb' },
                            { key: 'female', label: 'زن', count: list.filter(p => p.genderRequirement === 'زن').length, color: '#e11d48' },
                            { key: 'any', label: 'زن یا مرد', count: list.filter(p => (isUsingRealData ? p.genderRequirement === 'زن یا مرد' : !p.genderRequirement || p.genderRequirement === 'زن یا مرد')).length, color: '#059669' }
                          ];
                          if (hasPosGenderUnspecified) {
                            items.push({ key: 'pos_unspec', label: MISSING_DATA_LABEL, count: list.filter(p => !p.genderRequirement).length, color: '#64748b' });
                          }
                          return { total: list.length, items };
                        };
                        const hasUnspecified = dashboardPositions.some(p => p.occupancyStatus === 'دارای شاغل' && getOccupantGender(p) === MISSING_DATA_LABEL);
                        const extractOccGender = (list: typeof dashboardPositions) => {
                          const occ = list.filter(p => p.occupancyStatus === 'دارای شاغل');
                          const items: SCurveCategoryItem[] = [
                            { key: 'occ_male', label: 'شاغلین مرد', count: occ.filter(p => getOccupantGender(p) === 'مرد').length, color: '#0284c7' },
                            { key: 'occ_female', label: 'شاغلین زن', count: occ.filter(p => getOccupantGender(p) === 'زن').length, color: '#db2777' }
                          ];
                          if (hasUnspecified) {
                            items.push({ key: 'occ_unspec', label: MISSING_DATA_LABEL, count: occ.filter(p => getOccupantGender(p) === MISSING_DATA_LABEL).length, color: '#64748b' });
                          }
                          return { total: occ.length, items };
                        };

                        const posG = extractPosGender(scopePositions);
                        const anyGCount = posG.items[2].count;
                        const anyGPct = scopePositions.length > 0 ? Math.round((anyGCount / scopePositions.length) * 100) : 0;

                        const occG = extractOccGender(scopePositions);
                        const occFemale = occG.items[1].count;
                        const occFemalePct = occG.total > 0 ? Math.round((occFemale / occG.total) * 100) : 0;

                        subViews = [
                          {
                            id: 'pos_gender',
                            label: 'شرایط جنسیتی سمت‌ها',
                            chartTitle: 'نمودار S-Curve توزیع سمت‌ها بر اساس شرایط جنسیتی تصدی',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب جنسیتی',
                            insightLabel: 'سهم سمت‌های مجاز برای هر دو جنس (زن یا مرد)',
                            insightValue: `${toPersianDigits(anyGCount)} سمت (${toPersianDigits(anyGPct)}٪)`,
                            total: posG.total,
                            items: posG.items,
                            companySeries: buildCompSeries(extractPosGender)
                          },
                          {
                            id: 'occ_gender',
                            label: 'جنسیت شاغلین فعلی',
                            chartTitle: 'نمودار S-Curve توزیع جنسیتی شاغلین فعلی',
                            unitLabel: 'شاغل',
                            standardOrderLabel: 'ترتیب جنسیتی شاغلین',
                            insightLabel: 'نسبت شاغلین بانو از کل شاغلین',
                            insightValue: `${toPersianDigits(occFemale)} نفر (${toPersianDigits(occFemalePct)}٪)`,
                            total: occG.total,
                            items: occG.items,
                            companySeries: buildCompSeries(extractOccGender)
                          }
                        ];
                      } else if (activeSectionModal === 'grades') {
                        accentColor = 'indigo';
                        const activeGradesList = buildGradeStats(dashboardPositions, false).map(g => g.gradeEn);

                        const gradeDisplayLabel = (g: string) =>
                          g === 'بدون پایه شخصی' ? 'بدون پایه شخصی' : g === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : `پایه ${formatPositionGrade(g)}`;
                        const gradeShortLabel = (g: string) =>
                          g === 'بدون پایه شخصی' ? 'بدون پایه' : g === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : formatPositionGrade(g);

                        const extractPosGrades = (list: typeof dashboardPositions) => {
                          const stats = buildGradeStats(list, false);
                          const map = new Map(stats.map(s => [s.gradeEn, s]));
                          return {
                            total: list.length,
                            items: activeGradesList.map((g, idx) => ({
                              key: g,
                              label: gradeDisplayLabel(g),
                              shortLabel: gradeShortLabel(g),
                              count: map.get(g)?.total || 0,
                              color: g === 'بدون پایه شخصی' ? '#94a3b8' : PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractPersonalGrades = (list: typeof dashboardPositions) => {
                          const stats = buildGradeStats(list, false);
                          const map = new Map(stats.map(s => [s.gradeEn, s]));
                          const items = activeGradesList.map((g, idx) => ({
                            key: g,
                            label: gradeDisplayLabel(g),
                            shortLabel: gradeShortLabel(g),
                            count: map.get(g)?.personalOccupied || 0,
                            color: g === 'بدون پایه شخصی' ? '#d97706' : PALETTE[idx % PALETTE.length]
                          }));
                          return {
                            total: items.reduce((s, item) => s + item.count, 0),
                            items
                          };
                        };

                        const extractOccupiedPosGrades = (list: typeof dashboardPositions) => {
                          const occ = list.filter(p => p.occupancyStatus === 'دارای شاغل');
                          const stats = buildGradeStats(list, false);
                          const map = new Map(stats.map(s => [s.gradeEn, s]));
                          return {
                            total: occ.length,
                            items: activeGradesList.map((g) => ({
                              key: g,
                              label: gradeDisplayLabel(g),
                              shortLabel: gradeShortLabel(g),
                              count: map.get(g)?.occupied || 0,
                              color: '#059669'
                            }))
                          };
                        };

                        const extractVacantGrades = (list: typeof dashboardPositions) => {
                          const vac = list.filter(p => p.occupancyStatus === 'بلاتصدی');
                          const stats = buildGradeStats(list, false);
                          const map = new Map(stats.map(s => [s.gradeEn, s]));
                          return {
                            total: vac.length,
                            items: activeGradesList.map((g) => ({
                              key: g,
                              label: gradeDisplayLabel(g),
                              shortLabel: gradeShortLabel(g),
                              count: map.get(g)?.vacant || 0,
                              color: '#e11d48'
                            }))
                          };
                        };

                        const posGradeData = extractPosGrades(scopePositions);
                        const perGradeData = extractPersonalGrades(scopePositions);
                        const occPosGradeData = extractOccupiedPosGrades(scopePositions);
                        const vacGradeData = extractVacantGrades(scopePositions);

                        const scopedOcc = scopePositions.filter(p => p.occupancyStatus === 'دارای شاغل');
                        const align = getGradeAlignmentCounts(scopedOcc);
                        const samePct = align.officialPersonalCount > 0 ? Math.round((align.sameGradeCount / align.officialPersonalCount) * 100) : 0;
                        const downPct = align.officialPersonalCount > 0 ? Math.round((align.downGradeCount / align.officialPersonalCount) * 100) : 0;
                        const vacPct = scopePositions.length > 0 ? Math.round((vacGradeData.total / scopePositions.length) * 100) : 0;

                        subViews = [
                          {
                            id: 'position_grade',
                            label: 'پایه سمت سازمانی',
                            chartTitle: 'نمودار S-Curve سمت‌های سازمانی به تفکیک پایه سمت',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب پایه‌های سمت',
                            insightLabel: 'تطابق پایه شخصی با سمت (Same Grade)',
                            insightValue: `${toPersianDigits(align.sameGradeCount)} نفر (${toPersianDigits(samePct)}٪)`,
                            total: posGradeData.total,
                            items: posGradeData.items,
                            companySeries: buildCompSeries(extractPosGrades),
                            overlaySeries: {
                              label: 'پایه شخصی شاغلین',
                              color: '#d97706',
                              total: perGradeData.total,
                              items: perGradeData.items
                            }
                          },
                          {
                            id: 'personal_grade',
                            label: 'پایه شخصی شاغلین',
                            chartTitle: 'نمودار S-Curve توزیع پایه شخصی شاغلین',
                            unitLabel: 'شاغل',
                            standardOrderLabel: 'ترتیب پایه‌های شخصی',
                            insightLabel: 'پایه سمت پایین‌تر از پایه شخصی (Down Grade)',
                            insightValue: `${toPersianDigits(align.downGradeCount)} نفر (${toPersianDigits(downPct)}٪)`,
                            total: perGradeData.total,
                            items: perGradeData.items,
                            companySeries: buildCompSeries(extractPersonalGrades),
                            overlaySeries: {
                              label: 'پایه سمت‌های دارای شاغل',
                              color: '#059669',
                              total: occPosGradeData.total,
                              items: occPosGradeData.items
                            }
                          },
                          {
                            id: 'vacant_grade',
                            label: 'پایه سمت‌های بلاتصدی',
                            chartTitle: 'نمودار S-Curve توزیع سمت‌های بلاتصدی به تفکیک پایه سمت',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب پایه‌های سمت',
                            insightLabel: 'نرخ کل سمت‌های بلاتصدی',
                            insightValue: `${toPersianDigits(vacGradeData.total)} سمت (${toPersianDigits(vacPct)}٪)`,
                            total: vacGradeData.total,
                            items: vacGradeData.items,
                            companySeries: buildCompSeries(extractVacantGrades)
                          }
                        ];
                      } else if (activeSectionModal === 'education_matrix') {
                        accentColor = 'indigo';
                        const degColors: Record<DegreeLevel, string> = {
                          'دیپلم': '#64748b',
                          'کاردانی': '#0891b2',
                          'کارشناسی': '#4f46e5',
                          'کارشناسی ارشد': '#7c3aed',
                          'دکتری': '#db2777'
                        };

                        const extractOccEdu = (list: typeof dashboardPositions) => {
                          const mat = buildEducationMatrix(list);
                          return {
                            total: mat.occupiedGrandTotal,
                            items: mat.degrees.map(deg => ({
                              key: deg,
                              label: deg,
                              count: mat.occColTotals[deg],
                              color: degColors[deg]
                            }))
                          };
                        };

                        const extractPosOccEduCols = (list: typeof dashboardPositions) => {
                          const mat = buildEducationMatrix(list);
                          return {
                            total: mat.occupiedGrandTotal,
                            items: mat.rows.map(r => ({
                              key: r.positionDegree,
                              label: r.positionDegree,
                              count: r.occupiedTotal,
                              color: '#059669'
                            }))
                          };
                        };

                        const extractAllPosEdu = (list: typeof dashboardPositions) => {
                          const mat = buildEducationMatrix(list);
                          return {
                            total: mat.grandTotal,
                            items: mat.rows.map(r => ({
                              key: r.positionDegree,
                              label: r.positionDegree,
                              count: r.rowTotal,
                              color: degColors[r.positionDegree]
                            }))
                          };
                        };

                        const scopeMat = buildEducationMatrix(scopePositions);
                        const occEdu = extractOccEdu(scopePositions);
                        const posOccEdu = extractPosOccEduCols(scopePositions);
                        const allPosEdu = extractAllPosEdu(scopePositions);
                        const matchPct = scopeMat.occupiedGrandTotal > 0 ? Math.round((scopeMat.exactMatchCount / scopeMat.occupiedGrandTotal) * 100) : 0;
                        const higherPct = scopeMat.occupiedGrandTotal > 0 ? Math.round((scopeMat.higherDegreeCount / scopeMat.occupiedGrandTotal) * 100) : 0;

                        subViews = [
                          {
                            id: 'occ_edu',
                            label: 'سطح تحصیلات شاغلین',
                            chartTitle: 'نمودار S-Curve توزیع سطح تحصیلات شاغلین در برابر سطح سمت',
                            unitLabel: 'شاغل',
                            standardOrderLabel: 'ترتیب مقاطع تحصیلی',
                            insightLabel: 'انطباق کامل مدرک شاغل و سمت',
                            insightValue: `${toPersianDigits(scopeMat.exactMatchCount)} نفر (${toPersianDigits(matchPct)}٪)`,
                            total: occEdu.total,
                            items: occEdu.items,
                            companySeries: buildCompSeries(extractOccEdu),
                            overlaySeries: {
                              label: 'سطح تحصیلات سمت‌های شاغل‌دار',
                              color: '#059669',
                              total: posOccEdu.total,
                              items: posOccEdu.items
                            }
                          },
                          {
                            id: 'pos_edu',
                            label: 'سطح تحصیلات کل سمت‌ها',
                            chartTitle: 'نمودار S-Curve توزیع سطح تحصیلات کل سمت‌های سازمانی',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب مقاطع تحصیلی',
                            insightLabel: 'شاغل دارای مدرک بالاتر از سطح سمت',
                            insightValue: `${toPersianDigits(scopeMat.higherDegreeCount)} نفر (${toPersianDigits(higherPct)}٪)`,
                            total: allPosEdu.total,
                            items: allPosEdu.items,
                            companySeries: buildCompSeries(extractAllPosEdu),
                            overlaySeries: {
                              label: 'شاغلین به تفکیک مدرک',
                              color: '#d97706',
                              total: occEdu.total,
                              items: occEdu.items
                            }
                          }
                        ];
                      } else if (activeSectionModal === 'provinces') {
                        accentColor = 'emerald';
                        const allScopeProvs = IRAN_PROVINCES.map(prov => {
                          const norm = normalizeProvinceName(prov);
                          const matched = scopePositions.filter(p => normalizeProvinceName(p.province) === norm);
                          return {
                            norm,
                            label: prov === 'کهگیلویه بویر احمد' ? 'کهگیلویه و بویراحمد' : prov,
                            total: matched.length,
                            occupied: matched.filter(p => p.occupancyStatus === 'دارای شاغل').length,
                            vacant: matched.filter(p => p.occupancyStatus === 'بلاتصدی').length
                          };
                        })
                          .filter(p => p.total > 0)
                          .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label, 'fa'));

                        const topProvs = allScopeProvs.slice(0, 7);
                        const hasOtherProv = allScopeProvs.length > 7;
                        const topNormSet = new Set(topProvs.map(p => p.norm));

                        const extractProvMetric = (list: typeof dashboardPositions, metric: 'total' | 'occupied' | 'vacant') => {
                          const filterByMetric = (arr: typeof dashboardPositions) =>
                            metric === 'total'
                              ? arr
                              : metric === 'occupied'
                              ? arr.filter(p => p.occupancyStatus === 'دارای شاغل')
                              : arr.filter(p => p.occupancyStatus === 'بلاتصدی');

                          const metricList = filterByMetric(list);
                          const items: SCurveCategoryItem[] = topProvs.map((tp, idx) => ({
                            key: tp.norm,
                            label: tp.label,
                            shortLabel: tp.label.replace('کهگیلویه و بویراحمد', 'کهگیلویه').replace('چهارمحال بختیاری', 'چهارمحال').replace('سیستان و بلوچستان', 'سیستان'),
                            count: metricList.filter(p => normalizeProvinceName(p.province) === tp.norm).length,
                            color: PALETTE[idx % PALETTE.length]
                          }));

                          if (hasOtherProv) {
                            items.push({
                              key: '__other_provs__',
                              label: 'سایر استان‌ها',
                              count: metricList.filter(p => !topNormSet.has(normalizeProvinceName(p.province))).length,
                              color: '#64748b'
                            });
                          }

                          return { total: metricList.length, items };
                        };

                        const totProv = extractProvMetric(scopePositions, 'total');
                        const occProv = extractProvMetric(scopePositions, 'occupied');
                        const vacProv = extractProvMetric(scopePositions, 'vacant');

                        subViews = [
                          {
                            id: 'prov_total',
                            label: 'کل سمت‌های سازمانی',
                            chartTitle: 'نمودار S-Curve توزیع جغرافیایی کل سمت‌های سازمانی در استان‌ها',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب فراوانی استان‌ها',
                            insightLabel: 'تعداد استان‌های دارای سمت فعال',
                            insightValue: `${toPersianDigits(allScopeProvs.length)} استان`,
                            total: totProv.total,
                            items: totProv.items,
                            companySeries: buildCompSeries(l => extractProvMetric(l, 'total')),
                            overlaySeries: {
                              label: 'شاغلین استان‌ها',
                              color: '#059669',
                              total: occProv.total,
                              items: occProv.items
                            }
                          },
                          {
                            id: 'prov_occupied',
                            label: 'سمت‌های دارای شاغل',
                            chartTitle: 'نمودار S-Curve توزیع جغرافیایی شاغلین در استان‌ها',
                            unitLabel: 'شاغل',
                            standardOrderLabel: 'ترتیب فراوانی استان‌ها',
                            insightLabel: 'نسبت تصدی در استان‌های فعال',
                            insightValue: `${toPersianDigits(totProv.total > 0 ? Math.round((occProv.total / totProv.total) * 100) : 0)}٪ دارای شاغل`,
                            total: occProv.total,
                            items: occProv.items,
                            companySeries: buildCompSeries(l => extractProvMetric(l, 'occupied'))
                          },
                          {
                            id: 'prov_vacant',
                            label: 'سمت‌های بلاتصدی',
                            chartTitle: 'نمودار S-Curve توزیع جغرافیایی سمت‌های بلاتصدی در استان‌ها',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب فراوانی استان‌ها',
                            insightLabel: 'نرخ کل سمت‌های بلاتصدی',
                            insightValue: `${toPersianDigits(vacProv.total)} سمت (${toPersianDigits(totProv.total > 0 ? Math.round((vacProv.total / totProv.total) * 100) : 0)}٪)`,
                            total: vacProv.total,
                            items: vacProv.items,
                            companySeries: buildCompSeries(l => extractProvMetric(l, 'vacant'))
                          }
                        ];
                      } else if (activeSectionModal === 'plans') {
                        accentColor = 'emerald';
                        const shortPlanLabel = (plan: string): string => {
                          if (plan.includes('بند (ج)')) return 'بند (ج) ماده ۸۷';
                          if (plan === 'در دست اقدام برنامه ریزی انتصابات') return 'برنامه‌ریزی انتصابات';
                          if (plan === 'جذب نیروی قرارداد مدت معین') return 'قرارداد مدت معین';
                          if (plan === 'انتقال/کاریابی در سطح صنعت نفت') return 'انتقال سطح صنعت';
                          if (plan === 'انتقال/کاریابی در سطح شرکت') return 'انتقال درون‌شرکتی';
                          if (plan === 'مامور از سایر سازمان های دولتی') return 'مامور سایر دستگاه‌ها';
                          if (plan === 'فراخوان آزمون استخدامی') return 'آزمون استخدامی';
                          return plan;
                        };

                        const extractPrimaryPlans = (list: typeof dashboardPositions) => {
                          const items: SCurveCategoryItem[] = activeRecruitmentPlans.map((plan, idx) => ({
                            key: plan,
                            label: plan,
                            shortLabel: shortPlanLabel(plan),
                            count: list.filter(p => getPrimaryPlan(p) === plan).length,
                            color: PLAN_COLORS[idx % PLAN_COLORS.length]
                          }));
                          return {
                            total: items.reduce((s, i) => s + i.count, 0),
                            items
                          };
                        };

                        const extractAllPriorityPlans = (list: typeof dashboardPositions) => {
                          const items: SCurveCategoryItem[] = activeRecruitmentPlans.map((plan, idx) => ({
                            key: plan,
                            label: plan,
                            shortLabel: shortPlanLabel(plan),
                            count: list.filter(p => (p.recruitmentPlans && p.recruitmentPlans.includes(plan)) || p.recruitmentPlan === plan).length,
                            color: PLAN_COLORS[idx % PLAN_COLORS.length]
                          }));
                          return {
                            total: items.reduce((s, i) => s + i.count, 0),
                            items
                          };
                        };

                        const primaryData = extractPrimaryPlans(scopePositions);
                        const allPrioData = extractAllPriorityPlans(scopePositions);
                        const coveragePct = scopePositions.length > 0 ? Math.round((primaryData.total / scopePositions.length) * 100) : 0;

                        subViews = [
                          {
                            id: 'primary_plans',
                            label: 'برنامه جذب اولویت اول',
                            chartTitle: 'نمودار S-Curve توزیع سمت‌ها بر اساس شیوه‌های نه‌گانه جذب',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب شیوه‌های نه‌گانه',
                            insightLabel: 'پوشش برنامه‌ریزی جذب مصوب',
                            insightValue: `${toPersianDigits(primaryData.total)} از ${toPersianDigits(scopePositions.length)} سمت (${toPersianDigits(coveragePct)}٪)`,
                            total: primaryData.total,
                            items: primaryData.items,
                            companySeries: buildCompSeries(extractPrimaryPlans)
                          },
                          {
                            id: 'all_priority_plans',
                            label: 'مجموع اولویت‌های ۱ تا ۳',
                            chartTitle: 'نمودار S-Curve مجموع فراوانی شیوه‌های جذب (اولویت‌های ۱ تا ۳)',
                            unitLabel: 'مورد',
                            standardOrderLabel: 'ترتیب شیوه‌های نه‌گانه',
                            insightLabel: 'مجموع انتخاب‌های اولویت‌بندی شده',
                            insightValue: `${toPersianDigits(allPrioData.total)} مورد انتخاب`,
                            total: allPrioData.total,
                            items: allPrioData.items,
                            companySeries: buildCompSeries(extractAllPriorityPlans)
                          }
                        ];
                      } else if (activeSectionModal === 'post_types') {
                        accentColor = 'purple';
                        const scopeComputed = computeUnitAnalytics(scopePositions).postTypes;
                        const topPosts = scopeComputed.slice(0, 7);
                        const hasOtherPosts = scopeComputed.length > 7;
                        const topCodeSet = new Set(topPosts.map(pt => pt.code));

                        const extractPostTypes = (list: typeof dashboardPositions) => {
                          const items: SCurveCategoryItem[] = topPosts.map(pt => ({
                            key: pt.code,
                            label: pt.label,
                            shortLabel: pt.code === 'NONE' ? 'فاقد کد' : `کد ${toPersianDigits(pt.code)}`,
                            count: list.filter(p => (pt.code === 'NONE' ? !p.postType || p.postType.trim() === '' : p.postType === pt.code)).length,
                            color: pt.color
                          }));
                          if (hasOtherPosts) {
                            items.push({
                              key: '__other_posts__',
                              label: 'سایر کدهای سمت',
                              count: list.filter(p => {
                                const c = !p.postType || p.postType.trim() === '' ? 'NONE' : p.postType;
                                return !topCodeSet.has(c);
                              }).length,
                              color: '#64748b'
                            });
                          }
                          return { total: list.length, items };
                        };

                        const postData = extractPostTypes(scopePositions);
                        const codedCount = scopePositions.filter(p => p.postType && p.postType.trim() !== '').length;
                        const codedPct = scopePositions.length > 0 ? Math.round((codedCount / scopePositions.length) * 100) : 0;

                        subViews = [
                          {
                            id: 'post_types_dist',
                            label: 'کدهای سمت سازمانی',
                            chartTitle: 'نمودار S-Curve توزیع سمت‌های سازمانی بر اساس کد سمت',
                            unitLabel: 'سمت',
                            standardOrderLabel: 'ترتیب فراوانی کد سمت',
                            insightLabel: 'سمت‌های دارای کد اختصاصی (ستاره‌دار / ایثارگری)',
                            insightValue: `${toPersianDigits(codedCount)} سمت (${toPersianDigits(codedPct)}٪)`,
                            total: postData.total,
                            items: postData.items,
                            companySeries: buildCompSeries(extractPostTypes)
                          }
                        ];
                      } else if (activeSectionModal === 'retirement_past_10_years') {
                        accentColor = 'indigo';
                        const scopePastRecords = effectiveSectionCompany
                          ? scopedPastRetirements.filter(
                              r =>
                                r.company === effectiveSectionCompany &&
                                (modalSectionManagement === 'ALL' || r.management === modalSectionManagement)
                            )
                          : scopedPastRetirements;

                        const buildPastYearSeries = (records: PastRetirementRecord[]) => {
                          const counts = new Map<number, number>();
                          PAST_RETIREMENT_YEARS.forEach(y => counts.set(y, 0));
                          let total = 0;
                          records.forEach(r => {
                            counts.set(r.retirementYear, (counts.get(r.retirementYear) || 0) + r.count);
                            total += r.count;
                          });
                          return {
                            total,
                            items: PAST_RETIREMENT_YEARS.map((y, idx) => ({
                              key: String(y),
                              label: `سال ${toPersianDigits(y)}`,
                              shortLabel: toPersianDigits(y),
                              count: counts.get(y) || 0,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const pastFamCounts = OIL_JOB_FAMILIES.map(f => ({
                          code: f.familyCode,
                          name: f.familyName,
                          count: scopePastRecords
                            .filter(r => r.jobFamilyCode === f.familyCode)
                            .reduce((s, r) => s + r.count, 0)
                        }))
                          .filter(f => f.count > 0)
                          .sort((a, b) => b.count - a.count);
                        const topPastFams = pastFamCounts.slice(0, 7);
                        const hasOtherPastFam = pastFamCounts.length > 7;
                        const topPastFamSet = new Set(topPastFams.map(f => f.code));

                        const buildPastFamilySeries = (records: PastRetirementRecord[]) => {
                          const total = records.reduce((s, r) => s + r.count, 0);
                          const items: SCurveCategoryItem[] = topPastFams.map((f, idx) => ({
                            key: f.code,
                            label: f.name,
                            shortLabel: f.name,
                            count: records
                              .filter(r => r.jobFamilyCode === f.code)
                              .reduce((s, r) => s + r.count, 0),
                            color: PALETTE[idx % PALETTE.length]
                          }));
                          if (hasOtherPastFam) {
                            items.push({
                              key: '__other_past_fams__',
                              label: 'سایر خانواده‌های شغلی',
                              shortLabel: 'سایر خانواده‌ها',
                              count: records
                                .filter(r => !topPastFamSet.has(r.jobFamilyCode))
                                .reduce((s, r) => s + r.count, 0),
                              color: '#64748b'
                            });
                          }
                          return { total, items };
                        };

                        const pastYearData = buildPastYearSeries(scopePastRecords);
                        const pastFamData = buildPastFamilySeries(scopePastRecords);
                        const buildPastCompSeries = (
                          extractor: (records: PastRetirementRecord[]) => { total: number; items: SCurveCategoryItem[] }
                        ): SCurveCompanySeries[] => {
                          return scopedCompanyOrder.map(code => {
                            const compRecs = scopedPastRetirements.filter(r => r.company === code);
                            const res = extractor(compRecs);
                            return {
                              code,
                              name: COMPANIES[code].name,
                              shortName: COMPANIES[code].shortName,
                              total: res.total,
                              items: res.items
                            };
                          });
                        };

                        subViews = [
                          {
                            id: 'past_ret_year_10',
                            label: 'به تفکیک سال بازنشستگی',
                            chartTitle: 'نمودار S-Curve آمار بازنشستگان ۱۰ سال گذشته به تفکیک سال بازنشستگی (۱۳۹۴ تا ۱۴۰۴)',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب سنوات بازنشستگی (۱۳۹۴ تا ۱۴۰۴)',
                            insightLabel: 'مجموع بازنشستگان ۱۰ سال گذشته',
                            insightValue: `${toPersianDigits(pastYearData.total)} نفر`,
                            emptyMessage: isUsingRealData ? MISSING_DATA_LABEL : 'در این محدوده موردی برای بازنشستگان ۱۰ سال گذشته ثبت نشده است.',
                            total: pastYearData.total,
                            items: pastYearData.items,
                            companySeries: buildPastCompSeries(buildPastYearSeries)
                          },
                          {
                            id: 'past_ret_family_10',
                            label: 'به تفکیک خانواده شغلی',
                            chartTitle: 'نمودار S-Curve آمار بازنشستگان ۱۰ سال گذشته به تفکیک خانواده شغلی',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب فراوانی خانواده‌ها',
                            insightLabel: 'تعداد خانواده‌های شغلی دارای بازنشسته (۱۳۹۴ تا ۱۴۰۴)',
                            insightValue: `${toPersianDigits(pastFamCounts.length)} خانواده شغلی`,
                            emptyMessage: isUsingRealData ? MISSING_DATA_LABEL : 'در این محدوده موردی برای بازنشستگان ۱۰ سال گذشته ثبت نشده است.',
                            total: pastFamData.total,
                            items: pastFamData.items,
                            companySeries: buildPastCompSeries(buildPastFamilySeries)
                          }
                        ];
                      } else if (activeSectionModal === 'retirement_10_years') {
                        const horizonYears: 10 = 10;
                        const horizonText = 'بازنشستگان ۱۰ سال آینده';
                        accentColor = 'blue';
                        const scopeNearList = scopePositions.filter(p => isWithinRetirementHorizon(p, horizonYears));
                        const allNearList = dashboardPositions.filter(p => isWithinRetirementHorizon(p, horizonYears));
                        const nearGradeKeys = buildGradeStats(allNearList, false).map(g => g.gradeEn);

                        const extractNearByGrade = (list: typeof dashboardPositions) => {
                          const near = list.filter(p => isWithinRetirementHorizon(p, horizonYears));
                          const stats = buildGradeStats(near, false);
                          const map = new Map(stats.map(s => [s.gradeEn, s.occupied]));
                          return {
                            total: near.length,
                            items: nearGradeKeys.map((g, idx) => ({
                              key: g,
                              label: g === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : `پایه ${formatPositionGrade(g)}`,
                              shortLabel: g === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : formatPositionGrade(g),
                              count: map.get(g) || 0,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const famCounts = OIL_JOB_FAMILIES.map(f => ({
                          code: f.familyCode,
                          name: f.familyName,
                          count: scopeNearList.filter(p => p.jobFamilyCode === f.familyCode).length
                        }))
                          .filter(f => f.count > 0)
                          .sort((a, b) => b.count - a.count);
                        const topNearFams = famCounts.slice(0, 7);
                        const hasOtherNearFam = famCounts.length > 7;
                        const topNearFamSet = new Set(topNearFams.map(f => f.code));

                        const extractNearByFamily = (list: typeof dashboardPositions) => {
                          const near = list.filter(p => isWithinRetirementHorizon(p, horizonYears));
                          const items: SCurveCategoryItem[] = topNearFams.map((f, idx) => ({
                            key: f.code,
                            label: f.name,
                            shortLabel: f.name,
                            count: near.filter(p => p.jobFamilyCode === f.code).length,
                            color: PALETTE[idx % PALETTE.length]
                          }));
                          if (hasOtherNearFam) {
                            items.push({
                              key: '__other_fams__',
                              label: 'سایر خانواده‌های شغلی',
                              shortLabel: 'سایر خانواده‌ها',
                              count: near.filter(p => !topNearFamSet.has(p.jobFamilyCode)).length,
                              color: '#64748b'
                            });
                          }
                          return { total: near.length, items };
                        };

                        const horizonYearsList = Array.from(
                          { length: horizonYears },
                          (_, i) => retirementBaseYear + i
                        );

                        const extractNearByYear = (list: typeof dashboardPositions) => {
                          const counts = new Map<number, number>();
                          horizonYearsList.forEach(y => counts.set(y, 0));
                          let total = 0;
                          list.forEach(p => {
                            const y = getRetirementMatrixYear(p, horizonYears);
                            if (y !== null) {
                              counts.set(y, (counts.get(y) || 0) + 1);
                              total += 1;
                            }
                          });
                          return {
                            total,
                            items: horizonYearsList.map((y, idx) => ({
                              key: String(y),
                              label: `سال ${toPersianDigits(y)}`,
                              shortLabel: toPersianDigits(y),
                              count: counts.get(y) || 0,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const nearYearData = extractNearByYear(scopePositions);
                        const nearGradeData = extractNearByGrade(scopePositions);
                        const nearFamData = extractNearByFamily(scopePositions);
                        const scopeOccupiedCount = scopePositions.filter(p => p.occupancyStatus === 'دارای شاغل').length;
                        const nearRatioPct = scopeOccupiedCount > 0 ? Math.round((scopeNearList.length / scopeOccupiedCount) * 100) : 0;

                        subViews = [
                          {
                            id: `near_ret_year_${horizonYears}`,
                            label: 'به تفکیک سال بازنشستگی',
                            chartTitle: `نمودار S-Curve ${horizonText} به تفکیک سال بازنشستگی`,
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب سنوات بازنشستگی',
                            insightLabel: `نسبت ${horizonText} به کل شاغلین`,
                            insightValue: `${toPersianDigits(scopeNearList.length)} از ${toPersianDigits(scopeOccupiedCount)} شاغل (${toPersianDigits(nearRatioPct)}٪)`,
                            emptyMessage: `در این محدوده موردی برای ${horizonText} ثبت نشده است.`,
                            total: nearYearData.total,
                            items: nearYearData.items,
                            companySeries: buildCompSeries(extractNearByYear)
                          },
                          {
                            id: `near_ret_family_${horizonYears}`,
                            label: 'به تفکیک خانواده شغلی',
                            chartTitle: `نمودار S-Curve ${horizonText} به تفکیک خانواده شغلی`,
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب فراوانی خانواده‌ها',
                            insightLabel: 'تعداد خانواده‌های شغلی متأثر از بازنشستگی',
                            insightValue: `${toPersianDigits(famCounts.length)} خانواده شغلی`,
                            emptyMessage: `در این محدوده موردی برای ${horizonText} ثبت نشده است.`,
                            total: nearFamData.total,
                            items: nearFamData.items,
                            companySeries: buildCompSeries(extractNearByFamily)
                          },
                          {
                            id: `near_ret_grade_${horizonYears}`,
                            label: 'به تفکیک پایه سمت',
                            chartTitle: `نمودار S-Curve ${horizonText} به تفکیک پایه سمت`,
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب پایه‌های سمت',
                            insightLabel: `نسبت ${horizonText} به کل شاغلین`,
                            insightValue: `${toPersianDigits(scopeNearList.length)} از ${toPersianDigits(scopeOccupiedCount)} شاغل (${toPersianDigits(nearRatioPct)}٪)`,
                            emptyMessage: `در این محدوده موردی برای ${horizonText} ثبت نشده است.`,
                            total: nearGradeData.total,
                            items: nearGradeData.items,
                            companySeries: buildCompSeries(extractNearByGrade)
                          }
                        ];
                      } else if (activeSectionModal === 'retirement_deferrals') {
                        accentColor = 'amber';
                        const scopeDefList = scopePositions.filter(p => p.occupancyStatus === 'دارای شاغل' && p.hasRetirementDeferral);
                        const allDefList = dashboardPositions.filter(p => p.occupancyStatus === 'دارای شاغل' && p.hasRetirementDeferral);

                        const durationSet = Array.from(
                          new Set(allDefList.map(p => (p.retirementDeferralDuration || MISSING_DATA_LABEL).trim()))
                        ).sort((a, b) => a.localeCompare(b, 'fa'));

                        const extractDefByDuration = (list: typeof dashboardPositions) => {
                          const def = list.filter(p => p.occupancyStatus === 'دارای شاغل' && p.hasRetirementDeferral);
                          return {
                            total: def.length,
                            items: durationSet.map((dur, idx) => ({
                              key: dur,
                              label: `مدت تعویق: ${toPersianDigits(dur)}`,
                              shortLabel: toPersianDigits(dur),
                              count: def.filter(p => (p.retirementDeferralDuration || MISSING_DATA_LABEL).trim() === dur).length,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const defGradeKeys = buildGradeStats(allDefList, false).map(g => g.gradeEn);
                        const extractDefByGrade = (list: typeof dashboardPositions) => {
                          const def = list.filter(p => p.occupancyStatus === 'دارای شاغل' && p.hasRetirementDeferral);
                          const stats = buildGradeStats(def, false);
                          const map = new Map(stats.map(s => [s.gradeEn, s.occupied]));
                          return {
                            total: def.length,
                            items: defGradeKeys.map((g, idx) => ({
                              key: g,
                              label: g === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : `پایه ${formatPositionGrade(g)}`,
                              shortLabel: g === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : formatPositionGrade(g),
                              count: map.get(g) || 0,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const defFamCounts = OIL_JOB_FAMILIES.map(f => ({
                          code: f.familyCode,
                          name: f.familyName,
                          count: scopeDefList.filter(p => p.jobFamilyCode === f.familyCode).length
                        }))
                          .filter(f => f.count > 0)
                          .sort((a, b) => b.count - a.count);
                        const topDefFams = defFamCounts.slice(0, 7);
                        const hasOtherDefFam = defFamCounts.length > 7;
                        const topDefFamSet = new Set(topDefFams.map(f => f.code));

                        const extractDefByFamily = (list: typeof dashboardPositions) => {
                          const def = list.filter(p => p.occupancyStatus === 'دارای شاغل' && p.hasRetirementDeferral);
                          const items: SCurveCategoryItem[] = topDefFams.map((f, idx) => ({
                            key: f.code,
                            label: f.name,
                            shortLabel: f.name,
                            count: def.filter(p => p.jobFamilyCode === f.code).length,
                            color: PALETTE[idx % PALETTE.length]
                          }));
                          if (hasOtherDefFam) {
                            items.push({
                              key: '__other_def_fams__',
                              label: 'سایر خانواده‌های شغلی',
                              shortLabel: 'سایر خانواده‌ها',
                              count: def.filter(p => !topDefFamSet.has(p.jobFamilyCode)).length,
                              color: '#64748b'
                            });
                          }
                          return { total: def.length, items };
                        };

                        const durData = extractDefByDuration(scopePositions);
                        const gradeData = extractDefByGrade(scopePositions);
                        const famData = extractDefByFamily(scopePositions);
                        const multiDeferralCount = scopeDefList.filter(p => (p.retirementDeferralCount ?? 1) > 1).length;
                        const multiDeferralPct = scopeDefList.length > 0 ? Math.round((multiDeferralCount / scopeDefList.length) * 100) : 0;

                        subViews = [
                          {
                            id: 'def_duration',
                            label: 'بر اساس مدت تعویق',
                            chartTitle: 'نمودار S-Curve شاغلین دارای مجوز تعویق بر اساس مدت زمان تعویق',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب مدت تعویق',
                            insightLabel: 'شاغلین با بیش از ۱ بار تعویق بازنشستگی',
                            insightValue: `${toPersianDigits(multiDeferralCount)} نفر (${toPersianDigits(multiDeferralPct)}٪)`,
                            emptyMessage: 'در این محدوده شاغلی با مجوز تعویق بازنشستگی ثبت نشده است.',
                            total: durData.total,
                            items: durData.items,
                            companySeries: buildCompSeries(extractDefByDuration)
                          },
                          {
                            id: 'def_grade',
                            label: 'بر اساس پایه سمت',
                            chartTitle: 'نمودار S-Curve شاغلین دارای مجوز تعویق به تفکیک پایه سمت',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب پایه‌های سمت',
                            insightLabel: 'شاغلین با بیش از ۱ بار تعویق بازنشستگی',
                            insightValue: `${toPersianDigits(multiDeferralCount)} نفر (${toPersianDigits(multiDeferralPct)}٪)`,
                            emptyMessage: 'در این محدوده شاغلی با مجوز تعویق بازنشستگی ثبت نشده است.',
                            total: gradeData.total,
                            items: gradeData.items,
                            companySeries: buildCompSeries(extractDefByGrade)
                          },
                          {
                            id: 'def_family',
                            label: 'بر اساس خانواده شغلی',
                            chartTitle: 'نمودار S-Curve شاغلین دارای مجوز تعویق به تفکیک خانواده شغلی',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب فراوانی خانواده‌ها',
                            insightLabel: 'خانواده‌های شغلی دارای مجوز تعویق',
                            insightValue: `${toPersianDigits(defFamCounts.length)} خانواده شغلی`,
                            emptyMessage: 'در این محدوده شاغلی با مجوز تعویق بازنشستگی ثبت نشده است.',
                            total: famData.total,
                            items: famData.items,
                            companySeries: buildCompSeries(extractDefByFamily)
                          }
                        ];
                      } else if (activeSectionModal === 'veteran_conversions') {
                        accentColor = 'emerald';
                        const shortLicenseLabel = (lic: string): string => {
                          if (lic.startsWith('رای دیوان')) {
                            if (lic.includes('ماده ۴۴')) return 'رای دیوان (ماده ۴۴)';
                            if (lic.includes('۱۴۰۰')) return 'رای دیوان (۱۴۰۰)';
                            if (lic.includes('۱۴۰۱')) return 'رای دیوان (۱۴۰۱)';
                          }
                          if (lic.includes('ماده ۴۴')) return 'بند (و) ماده ۴۴';
                          if (lic.includes('۱۴۰۰')) return 'بند (د) تبصره ۲۰ (۱۴۰۰)';
                          if (lic.includes('۱۴۰۱')) return 'بند (و) تبصره ۲۰ (۱۴۰۱)';
                          return lic;
                        };

                        const extractVetByLicense = (list: typeof dashboardPositions) => {
                          const vet = list.filter(p => p.occupancyStatus === 'دارای شاغل' && Boolean(p.veteranConversionLicense));
                          return {
                            total: vet.length,
                            items: VETERAN_CONVERSION_LICENSES.map((lic, idx) => ({
                              key: lic,
                              label: lic,
                              shortLabel: shortLicenseLabel(lic),
                              count: vet.filter(p => p.veteranConversionLicense === lic).length,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractVetByDegree = (list: typeof dashboardPositions, onlyCode31 = false) => {
                          const vet = list.filter(
                            p =>
                              p.occupancyStatus === 'دارای شاغل' &&
                              Boolean(p.veteranConversionLicense) &&
                              (!onlyCode31 || p.postType === '31')
                          );
                          const getVetDeg = (p: (typeof dashboardPositions)[number]): DegreeLevel | typeof MISSING_DATA_LABEL => {
                            if (isValidDegreeLevel(p.occupantDegreeLevel)) return p.occupantDegreeLevel;
                            if (!isUsingRealData && isValidDegreeLevel(p.degreeLevel)) return p.degreeLevel;
                            return MISSING_DATA_LABEL;
                          };
                          const items: SCurveCategoryItem[] = ORDERED_DEGREES.map((deg, idx) => ({
                            key: deg,
                            label: deg,
                            count: vet.filter(p => getVetDeg(p) === deg).length,
                            color: onlyCode31 ? '#059669' : PALETTE[idx % PALETTE.length]
                          }));
                          const missingVetDegCount = vet.filter(p => getVetDeg(p) === MISSING_DATA_LABEL).length;
                          if (missingVetDegCount > 0) {
                            items.push({
                              key: '__missing_vet_deg__',
                              label: MISSING_DATA_LABEL,
                              count: missingVetDegCount,
                              color: '#64748b'
                            });
                          }
                          return {
                            total: vet.length,
                            items
                          };
                        };

                        const extractVetByCode31 = (list: typeof dashboardPositions) => {
                          const vet = list.filter(p => p.occupancyStatus === 'دارای شاغل' && Boolean(p.veteranConversionLicense));
                          return {
                            total: vet.length,
                            items: [
                              { key: 'code31', label: 'انتصاب در سمت‌های کد ۳۱', shortLabel: 'سمت‌های کد ۳۱', count: vet.filter(p => p.postType === '31').length, color: '#059669' },
                              { key: 'other', label: 'انتصاب در سایر سمت‌های سازمانی', shortLabel: 'سایر سمت‌ها', count: vet.filter(p => p.postType !== '31').length, color: '#4f46e5' }
                            ]
                          };
                        };

                        const licData = extractVetByLicense(scopePositions);
                        const degData = extractVetByDegree(scopePositions, false);
                        const degCode31Data = extractVetByDegree(scopePositions, true);
                        const code31Data = extractVetByCode31(scopePositions);
                        const code31Count = code31Data.items[0].count;
                        const code31Pct = code31Data.total > 0 ? Math.round((code31Count / code31Data.total) * 100) : 0;

                        subViews = [
                          {
                            id: 'vet_license',
                            label: 'نوع مجوز استخدام ایثارگری',
                            chartTitle: 'نمودار S-Curve شاغلین تبدیل وضعیت ایثارگری بر اساس نوع مجوز',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب مجوزهای قانونی',
                            insightLabel: 'سهم انتصاب در سمت‌های کد ۳۱',
                            insightValue: `${toPersianDigits(code31Count)} نفر (${toPersianDigits(code31Pct)}٪)`,
                            emptyMessage: 'در این محدوده شاغل تبدیل وضعیت یافته با شرایط ایثارگری ثبت نشده است.',
                            total: licData.total,
                            items: licData.items,
                            companySeries: buildCompSeries(extractVetByLicense)
                          },
                          {
                            id: 'vet_degree',
                            label: 'سطح تحصیلات شاغلین ایثارگری',
                            chartTitle: 'نمودار S-Curve شاغلین تبدیل وضعیت ایثارگری بر اساس سطح تحصیلات',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب مقاطع تحصیلی',
                            insightLabel: 'سهم انتصاب در سمت‌های کد ۳۱',
                            insightValue: `${toPersianDigits(code31Count)} نفر (${toPersianDigits(code31Pct)}٪)`,
                            emptyMessage: 'در این محدوده شاغل تبدیل وضعیت یافته با شرایط ایثارگری ثبت نشده است.',
                            total: degData.total,
                            items: degData.items,
                            companySeries: buildCompSeries(l => extractVetByDegree(l, false)),
                            overlaySeries: {
                              label: 'انتصاب کد ۳۱',
                              color: '#059669',
                              total: degCode31Data.total,
                              items: degCode31Data.items
                            }
                          },
                          {
                            id: 'vet_code31',
                            label: 'کد ۳۱ در برابر سایر سمت‌ها',
                            chartTitle: 'نمودار S-Curve تفکیک انتصاب کد ۳۱ و سایر سمت‌های سازمانی',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترتیب نوع انتصاب',
                            insightLabel: 'سهم انتصاب در سمت‌های کد ۳۱',
                            insightValue: `${toPersianDigits(code31Count)} از ${toPersianDigits(code31Data.total)} نفر (${toPersianDigits(code31Pct)}٪)`,
                            emptyMessage: 'در این محدوده شاغل تبدیل وضعیت یافته با شرایط ایثارگری ثبت نشده است.',
                            total: code31Data.total,
                            items: code31Data.items,
                            companySeries: buildCompSeries(extractVetByCode31)
                          }
                        ];
                      } else if (activeSectionModal === 'veteran_demographics') {
                        accentColor = 'teal';
                        const extractVetByAge = (list: typeof dashboardPositions) => {
                          const s = buildVeteranConversionSummary(list);
                          const includeMissing = veteranConversionSummary.ageBucketRows.some(b => b.key === '__missing_age__');
                          const rows = [
                            ...ELITE_AGE_BUCKETS.map(b => ({ key: b.key as string, label: b.label as string })),
                            ...(includeMissing ? [{ key: '__missing_age__', label: MISSING_DATA_LABEL }] : [])
                          ];
                          return {
                            total: s.totalCount,
                            items: rows.map((row, idx) => ({
                              key: row.key,
                              label: row.label,
                              shortLabel: row.label.replace(' سال و بالاتر', '+').replace(' سال', ''),
                              count: s.ageBucketRows.find(b => b.key === row.key)?.count || 0,
                              color: row.key === '__missing_age__' ? '#64748b' : PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractVetByService = (list: typeof dashboardPositions) => {
                          const s = buildVeteranConversionSummary(list);
                          const includeMissing = veteranConversionSummary.serviceBucketRows.some(b => b.key === '__missing_service__');
                          const rows = [
                            ...ELITE_SERVICE_BUCKETS.map(b => ({ key: b.key as string, label: b.label as string })),
                            ...(includeMissing ? [{ key: '__missing_service__', label: MISSING_DATA_LABEL }] : [])
                          ];
                          return {
                            total: s.totalCount,
                            items: rows.map((row, idx) => ({
                              key: row.key,
                              label: row.label,
                              shortLabel: row.label.replace(' سال و بالاتر', '+').replace(' سال', ''),
                              count: s.serviceBucketRows.find(b => b.key === row.key)?.count || 0,
                              color: row.key === '__missing_service__' ? '#64748b' : PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractVetByGender = (list: typeof dashboardPositions) => {
                          const s = buildVeteranConversionSummary(list);
                          const items: SCurveCategoryItem[] = [
                            { key: 'مرد', label: 'شاغلین تبدیل وضعیت مرد', shortLabel: 'مرد', count: s.genderStats.maleCount, color: '#0284c7' },
                            { key: 'زن', label: 'شاغلین تبدیل وضعیت زن', shortLabel: 'زن', count: s.genderStats.femaleCount, color: '#e11d48' }
                          ];
                          if (veteranConversionSummary.genderStats.missingGenderCount > 0) {
                            items.push({
                              key: '__missing_gender__',
                              label: MISSING_DATA_LABEL,
                              shortLabel: 'نامشخص',
                              count: s.genderStats.missingGenderCount,
                              color: '#64748b'
                            });
                          }
                          return { total: s.totalCount, items };
                        };

                        const scopedVetSum = buildVeteranConversionSummary(scopePositions);
                        const vetAgeData = extractVetByAge(scopePositions);
                        const vetServiceData = extractVetByService(scopePositions);
                        const vetGenderData = extractVetByGender(scopePositions);

                        subViews = [
                          {
                            id: 'vet_age_dist',
                            label: 'توزیع سنی شاغلین ایثارگری',
                            chartTitle: 'نمودار S-Curve توزیع سنی شاغلین تبدیل وضعیت یافته ایثارگری',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'گروه‌های سنی',
                            insightLabel: 'میانگین سن شاغلین ایثارگری',
                            insightValue:
                              scopedVetSum.avgAge !== null
                                ? `${toPersianDigits(scopedVetSum.avgAge)} سال`
                                : MISSING_DATA_LABEL,
                            emptyMessage: 'در این محدوده شاغل تبدیل وضعیت یافته با شرایط ایثارگری ثبت نشده است.',
                            total: vetAgeData.total,
                            items: vetAgeData.items,
                            companySeries: buildCompSeries(extractVetByAge)
                          },
                          {
                            id: 'vet_service_dist',
                            label: 'توزیع سابقه خدمت شاغلین ایثارگری',
                            chartTitle: 'نمودار S-Curve توزیع سابقه خدمت شاغلین تبدیل وضعیت یافته ایثارگری',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'بازه‌های سابقه خدمت',
                            insightLabel: 'میانگین سابقه خدمت شاغلین ایثارگری',
                            insightValue:
                              scopedVetSum.avgServiceYears !== null
                                ? `${toPersianDigits(scopedVetSum.avgServiceYears)} سال`
                                : MISSING_DATA_LABEL,
                            emptyMessage: 'در این محدوده شاغل تبدیل وضعیت یافته با شرایط ایثارگری ثبت نشده است.',
                            total: vetServiceData.total,
                            items: vetServiceData.items,
                            companySeries: buildCompSeries(extractVetByService)
                          },
                          {
                            id: 'vet_gender_dist',
                            label: 'توزیع جنسیت شاغلین ایثارگری',
                            chartTitle: 'نمودار S-Curve توزیع جنسیتی شاغلین تبدیل وضعیت یافته ایثارگری',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترکیب جنسیتی',
                            insightLabel: 'سهم مرد و زن',
                            insightValue: `مرد: ${toPersianDigits(scopedVetSum.genderStats.malePct)}٪ · زن: ${toPersianDigits(scopedVetSum.genderStats.femalePct)}٪`,
                            emptyMessage: 'در این محدوده شاغل تبدیل وضعیت یافته با شرایط ایثارگری ثبت نشده است.',
                            total: vetGenderData.total,
                            items: vetGenderData.items,
                            companySeries: buildCompSeries(extractVetByGender)
                          }
                        ];
                      } else if (activeSectionModal === 'occupants_demographics') {
                        accentColor = 'teal';
                        const extractOccByGender = (list: typeof dashboardPositions) => {
                          const s = buildOccupantsDemographicsSummary(list);
                          const items: SCurveCategoryItem[] = [
                            { key: 'مرد', label: 'شاغلین مرد', shortLabel: 'مرد', count: s.genderStats.maleCount, color: '#0284c7' },
                            { key: 'زن', label: 'شاغلین زن', shortLabel: 'زن', count: s.genderStats.femaleCount, color: '#e11d48' }
                          ];
                          if (occupantsDemographicsSummary.genderStats.missingGenderCount > 0) {
                            items.push({
                              key: '__missing_gender__',
                              label: MISSING_DATA_LABEL,
                              shortLabel: 'نامشخص',
                              count: s.genderStats.missingGenderCount,
                              color: '#64748b'
                            });
                          }
                          return { total: s.totalCount, items };
                        };

                        const extractOccByAge = (list: typeof dashboardPositions) => {
                          const s = buildOccupantsDemographicsSummary(list);
                          const includeMissing = occupantsDemographicsSummary.ageBucketRows.some(b => b.key === '__missing_age__');
                          const rows = [
                            ...ELITE_AGE_BUCKETS.map(b => ({ key: b.key as string, label: b.label as string })),
                            ...(includeMissing ? [{ key: '__missing_age__', label: MISSING_DATA_LABEL }] : [])
                          ];
                          return {
                            total: s.totalCount,
                            items: rows.map((row, idx) => ({
                              key: row.key,
                              label: row.label,
                              shortLabel: row.label.replace(' سال و بالاتر', '+').replace(' سال', ''),
                              count: s.ageBucketRows.find(b => b.key === row.key)?.count || 0,
                              color: row.key === '__missing_age__' ? '#64748b' : PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractOccByService = (list: typeof dashboardPositions) => {
                          const s = buildOccupantsDemographicsSummary(list);
                          const includeMissing = occupantsDemographicsSummary.serviceBucketRows.some(b => b.key === '__missing_service__');
                          const rows = [
                            ...ELITE_SERVICE_BUCKETS.map(b => ({ key: b.key as string, label: b.label as string })),
                            ...(includeMissing ? [{ key: '__missing_service__', label: MISSING_DATA_LABEL }] : [])
                          ];
                          return {
                            total: s.totalCount,
                            items: rows.map((row, idx) => ({
                              key: row.key,
                              label: row.label,
                              shortLabel: row.label.replace(' سال و بالاتر', '+').replace(' سال', ''),
                              count: s.serviceBucketRows.find(b => b.key === row.key)?.count || 0,
                              color: row.key === '__missing_service__' ? '#64748b' : PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const scopedOccSum = buildOccupantsDemographicsSummary(scopePositions);
                        const occGenderData = extractOccByGender(scopePositions);
                        const occAgeData = extractOccByAge(scopePositions);
                        const occServiceData = extractOccByService(scopePositions);

                        subViews = [
                          {
                            id: 'occ_demog_gender',
                            label: 'توزیع جنسیت شاغلین',
                            chartTitle: 'نمودار S-Curve توزیع جنسیتی شاغلین',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'ترکیب جنسیتی',
                            insightLabel: 'سهم مرد و زن',
                            insightValue: `مرد: ${toPersianDigits(scopedOccSum.genderStats.malePct)}٪ · زن: ${toPersianDigits(scopedOccSum.genderStats.femalePct)}٪`,
                            emptyMessage: 'در این محدوده شاغلی ثبت نشده است.',
                            total: occGenderData.total,
                            items: occGenderData.items,
                            companySeries: buildCompSeries(extractOccByGender)
                          },
                          {
                            id: 'occ_demog_age',
                            label: 'توزیع سنی شاغلین',
                            chartTitle: 'نمودار S-Curve توزیع سنی شاغلین',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'گروه‌های سنی',
                            insightLabel: 'میانگین سن شاغلین',
                            insightValue:
                              scopedOccSum.avgAge !== null
                                ? `${toPersianDigits(scopedOccSum.avgAge)} سال`
                                : MISSING_DATA_LABEL,
                            emptyMessage: 'در این محدوده شاغلی ثبت نشده است.',
                            total: occAgeData.total,
                            items: occAgeData.items,
                            companySeries: buildCompSeries(extractOccByAge)
                          },
                          {
                            id: 'occ_demog_service',
                            label: 'توزیع سنوات خدمت شاغلین',
                            chartTitle: 'نمودار S-Curve توزیع سنوات خدمت شاغلین',
                            unitLabel: 'نفر',
                            standardOrderLabel: 'بازه‌های سنوات خدمت',
                            insightLabel: 'میانگین سنوات خدمت شاغلین',
                            insightValue:
                              scopedOccSum.avgServiceYears !== null
                                ? `${toPersianDigits(scopedOccSum.avgServiceYears)} سال`
                                : MISSING_DATA_LABEL,
                            emptyMessage: 'در این محدوده شاغلی ثبت نشده است.',
                            total: occServiceData.total,
                            items: occServiceData.items,
                            companySeries: buildCompSeries(extractOccByService)
                          }
                        ];
                      } else if (activeSectionModal === 'hiring_type') {
                        accentColor = 'blue';
                        const hasMissingHT = dashboardPositions.some(
                          p => p.occupancyStatus === 'دارای شاغل' && getPositionHiringType(p) === MISSING_DATA_LABEL
                        );
                        const extractHiringTypes = (list: typeof dashboardPositions) => {
                          const occ = list.filter(p => p.occupancyStatus === 'دارای شاغل');
                          const items: SCurveCategoryItem[] = allHiringTypeCategories.map((ht, idx) => ({
                            key: ht,
                            label: ht,
                            shortLabel: ht
                              .replace('جذب نخبگان و استعدادهای درخشان', 'نخبگان و ممتازان')
                              .replace('انتقال / ماموریت از سایر دستگاه‌ها', 'انتقال / ماموریت')
                              .replace('قرارداد مدت معین / خرید خدمت', 'مدت معین / خرید خدمت')
                              .replace('سهمیه ایثارگران (ماده ۲۱)', 'ایثارگران ماده ۲۱'),
                            count: occ.filter(p => getPositionHiringType(p) === ht).length,
                            color: PALETTE[idx % PALETTE.length]
                          }));
                          if (hasMissingHT) {
                            items.push({
                              key: '__missing_ht__',
                              label: MISSING_DATA_LABEL,
                              count: occ.filter(p => getPositionHiringType(p) === MISSING_DATA_LABEL).length,
                              color: '#64748b'
                            });
                          }
                          return { total: occ.length, items };
                        };

                        const htData = extractHiringTypes(scopePositions);
                        const topHt = [...htData.items].sort((a, b) => b.count - a.count)[0];
                        const topHtPct = htData.total > 0 && topHt ? Math.round((topHt.count / htData.total) * 100) : 0;

                        subViews = [
                          {
                            id: 'hiring_types_dist',
                            label: 'توزیع شاغلین به تفکیک نوع استخدام',
                            chartTitle: 'نمودار S-Curve توزیع شاغلین به تفکیک نوع استخدام',
                            unitLabel: 'شاغل',
                            standardOrderLabel: 'ترتیب انواع استخدام',
                            insightLabel: topHt ? `بیشترین فراوانی: ${topHt.label}` : 'تنوع نوع استخدام',
                            insightValue: topHt
                              ? `${toPersianDigits(topHt.count)} نفر (${toPersianDigits(topHtPct)}٪)`
                              : '۰ نفر',
                            emptyMessage: 'در این محدوده شاغلی ثبت نشده است.',
                            total: htData.total,
                            items: htData.items,
                            companySeries: buildCompSeries(extractHiringTypes)
                          }
                        ];
                      } else if (
                        activeSectionModal === 'elites_overview' ||
                        activeSectionModal === 'elites_families' ||
                        activeSectionModal === 'elites_grades' ||
                        activeSectionModal === 'elites_demographics' ||
                        activeSectionModal === 'elites_roster'
                      ) {
                        accentColor = 'amber';
                        const extractEliteByCategory = (list: typeof dashboardPositions) => {
                          const s = buildEliteSummary(list);
                          return {
                            total: s.totalElitesScope,
                            items: s.categoryRows.map((row, idx) => ({
                              key: row.category,
                              label: row.category,
                              shortLabel: row.category
                                .replace('استعدادهای درخشان و رتبه‌های برتر دانشگاهی', 'استعدادهای درخشان')
                                .replace('نخبگان فناور، پژوهشی و المپیادی', 'فناور و پژوهشی'),
                              count: row.total,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractEliteByDegree = (list: typeof dashboardPositions) => {
                          const elites = list.filter(isElitePosition);
                          return {
                            total: elites.length,
                            items: ORDERED_DEGREES.map((deg, idx) => ({
                              key: deg,
                              label: deg,
                              count: elites.filter(p => getEliteDegree(p) === deg).length,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractEliteByTrack = (list: typeof dashboardPositions) => {
                          const s = buildEliteSummary(list);
                          return {
                            total: s.totalElitesScope,
                            items: s.trackStatuses.map((st, idx) => ({
                              key: st.status,
                              label: st.status,
                              shortLabel: st.status
                                .replace('در حال گذراندن دوره توانمندسازی و منتورینگ', 'دوره توانمندسازی'),
                              count: st.count,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractEliteByFamily = (list: typeof dashboardPositions) => {
                          const elites = list.filter(isElitePosition);
                          const activeFams = OIL_JOB_FAMILIES.filter(fam =>
                            dashboardPositions.some(p => isElitePosition(p) && p.jobFamilyCode === fam.familyCode)
                          );
                          return {
                            total: elites.length,
                            items: activeFams.map((fam, idx) => ({
                              key: fam.familyCode,
                              label: fam.familyName,
                              count: elites.filter(p => p.jobFamilyCode === fam.familyCode).length,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractEliteByPositionGrade = (list: typeof dashboardPositions) => {
                          const s = buildEliteSummary(list);
                          const allGrades = eliteSummary.gradeComparisonRows.filter(r => r.positionCount > 0);
                          return {
                            total: s.totalElitesScope,
                            items: allGrades.map((g, idx) => ({
                              key: g.gradeEn,
                              label: g.label,
                              shortLabel: g.gradeEn === MISSING_DATA_LABEL ? 'نامشخص' : formatPositionGrade(g.gradeEn),
                              count: s.gradeComparisonRows.find(r => r.gradeEn === g.gradeEn)?.positionCount || 0,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractEliteByPersonalGrade = (list: typeof dashboardPositions) => {
                          const s = buildEliteSummary(list);
                          const allPersonalGrades = eliteSummary.gradeComparisonRows.filter(r => r.personalCount > 0);
                          return {
                            total: s.totalElitesScope,
                            items: allPersonalGrades.map((g, idx) => ({
                              key: g.gradeEn,
                              label: g.label,
                              shortLabel:
                                g.gradeEn === 'بدون پایه شخصی'
                                  ? 'بدون پایه'
                                  : g.gradeEn === MISSING_DATA_LABEL
                                  ? 'نامشخص'
                                  : formatPositionGrade(g.gradeEn),
                              count: s.gradeComparisonRows.find(r => r.gradeEn === g.gradeEn)?.personalCount || 0,
                              color: PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractEliteByAge = (list: typeof dashboardPositions) => {
                          const s = buildEliteSummary(list);
                          const includeMissing = eliteSummary.ageBucketRows.some(b => b.key === '__missing_age__');
                          const rows = [
                            ...ELITE_AGE_BUCKETS.map(b => ({ key: b.key as string, label: b.label as string })),
                            ...(includeMissing ? [{ key: '__missing_age__', label: MISSING_DATA_LABEL }] : [])
                          ];
                          return {
                            total: s.totalElitesScope,
                            items: rows.map((row, idx) => ({
                              key: row.key,
                              label: row.label,
                              shortLabel: row.label.replace(' سال و بالاتر', '+').replace(' سال', ''),
                              count: s.ageBucketRows.find(b => b.key === row.key)?.count || 0,
                              color: row.key === '__missing_age__' ? '#64748b' : PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractEliteByService = (list: typeof dashboardPositions) => {
                          const s = buildEliteSummary(list);
                          const includeMissing = eliteSummary.serviceBucketRows.some(b => b.key === '__missing_service__');
                          const rows = [
                            ...ELITE_SERVICE_BUCKETS.map(b => ({ key: b.key as string, label: b.label as string })),
                            ...(includeMissing ? [{ key: '__missing_service__', label: MISSING_DATA_LABEL }] : [])
                          ];
                          return {
                            total: s.totalElitesScope,
                            items: rows.map((row, idx) => ({
                              key: row.key,
                              label: row.label,
                              shortLabel: row.label.replace(' سال و بالاتر', '+').replace(' سال', ''),
                              count: s.serviceBucketRows.find(b => b.key === row.key)?.count || 0,
                              color: row.key === '__missing_service__' ? '#64748b' : PALETTE[idx % PALETTE.length]
                            }))
                          };
                        };

                        const extractEliteByGender = (list: typeof dashboardPositions) => {
                          const s = buildEliteSummary(list);
                          const items: SCurveCategoryItem[] = [
                            { key: 'مرد', label: 'شاغلین نخبه مرد', shortLabel: 'مرد', count: s.genderStats.maleCount, color: '#0284c7' },
                            { key: 'زن', label: 'شاغلین نخبه زن', shortLabel: 'زن', count: s.genderStats.femaleCount, color: '#e11d48' }
                          ];
                          if (eliteSummary.genderStats.missingGenderCount > 0) {
                            items.push({
                              key: '__missing_gender__',
                              label: MISSING_DATA_LABEL,
                              shortLabel: 'نامشخص',
                              count: s.genderStats.missingGenderCount,
                              color: '#64748b'
                            });
                          }
                          return { total: s.totalElitesScope, items };
                        };

                        const scopedEliteSum = buildEliteSummary(scopePositions);
                        const catData = extractEliteByCategory(scopePositions);
                        const degData = extractEliteByDegree(scopePositions);
                        const trackData = extractEliteByTrack(scopePositions);
                        const famData = extractEliteByFamily(scopePositions);
                        const posGradeData = extractEliteByPositionGrade(scopePositions);
                        const perGradeData = extractEliteByPersonalGrade(scopePositions);
                        const ageData = extractEliteByAge(scopePositions);
                        const serviceData = extractEliteByService(scopePositions);
                        const genderData = extractEliteByGender(scopePositions);

                        if (activeSectionModal === 'elites_families') {
                          subViews = [
                            {
                              id: 'elite_family',
                              label: 'خانواده شغلی نخبگان',
                              chartTitle: 'نمودار S-Curve توزیع شاغلین نخبه بر اساس خانواده شغلی',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'ترتیب خانواده‌های شغلی',
                              insightLabel: 'سمت‌های کلیدی و سطوح سرپرستی نخبگان',
                              insightValue: `${toPersianDigits(scopedEliteSum.keyOrSupervisoryCount)} نفر`,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: famData.total,
                              items: famData.items,
                              companySeries: buildCompSeries(extractEliteByFamily)
                            },
                            {
                              id: 'elite_degree_fam',
                              label: 'مقطع تحصیلی نخبگان',
                              chartTitle: 'نمودار S-Curve توزیع شاغلین نخبه بر اساس مقطع تحصیلی',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'ترتیب مقاطع تحصیلی',
                              insightLabel: 'دارندگان مدرک دکتری و ارشد',
                              insightValue: `${toPersianDigits(scopedEliteSum.doctorateCount)} دکتری · ${toPersianDigits(scopedEliteSum.mastersCount)} ارشد`,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: degData.total,
                              items: degData.items,
                              companySeries: buildCompSeries(extractEliteByDegree)
                            }
                          ];
                        } else if (activeSectionModal === 'elites_grades') {
                          accentColor = 'indigo';
                          subViews = [
                            {
                              id: 'elite_position_grade',
                              label: 'توزیع پایه سمت نخبگان',
                              chartTitle: 'نمودار S-Curve توزیع شاغلین نخبه بر اساس پایه سمت سازمانی',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'ترتیب پایه‌های سازمانی',
                              insightLabel: 'تطابق کامل پایه شخصی و سمت',
                              insightValue: `${toPersianDigits(scopedEliteSum.sameGradeCount)} نفر از ${toPersianDigits(scopedEliteSum.officialPersonalCount)} رسمی`,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: posGradeData.total,
                              items: posGradeData.items,
                              companySeries: buildCompSeries(extractEliteByPositionGrade)
                            },
                            {
                              id: 'elite_personal_grade',
                              label: 'توزیع پایه شخصی نخبگان',
                              chartTitle: 'نمودار S-Curve توزیع شاغلین نخبه بر اساس پایه شخصی',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'ترتیب پایه‌های شخصی',
                              insightLabel: 'پایه سمت پایین‌تر از پایه شخصی (Down Grade)',
                              insightValue: `${toPersianDigits(scopedEliteSum.downGradeCount)} نفر`,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: perGradeData.total,
                              items: perGradeData.items,
                              companySeries: buildCompSeries(extractEliteByPersonalGrade)
                            }
                          ];
                        } else if (activeSectionModal === 'elites_demographics') {
                          accentColor = 'teal';
                          subViews = [
                            {
                              id: 'elite_age_dist',
                              label: 'توزیع سنی نخبگان',
                              chartTitle: 'نمودار S-Curve توزیع سنی شاغلین نخبه',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'گروه‌های سنی',
                              insightLabel: 'میانگین سن شاغلین نخبه',
                              insightValue:
                                scopedEliteSum.avgAge !== null
                                  ? `${toPersianDigits(scopedEliteSum.avgAge)} سال`
                                  : MISSING_DATA_LABEL,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: ageData.total,
                              items: ageData.items,
                              companySeries: buildCompSeries(extractEliteByAge)
                            },
                            {
                              id: 'elite_service_dist',
                              label: 'توزیع سابقه خدمت نخبگان',
                              chartTitle: 'نمودار S-Curve توزیع سابقه خدمت شاغلین نخبه',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'بازه‌های سابقه خدمت',
                              insightLabel: 'میانگین سابقه خدمت نخبگان',
                              insightValue:
                                scopedEliteSum.avgServiceYears !== null
                                  ? `${toPersianDigits(scopedEliteSum.avgServiceYears)} سال`
                                  : MISSING_DATA_LABEL,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: serviceData.total,
                              items: serviceData.items,
                              companySeries: buildCompSeries(extractEliteByService)
                            },
                            {
                              id: 'elite_gender_dist',
                              label: 'توزیع جنسیت نخبگان',
                              chartTitle: 'نمودار S-Curve توزیع جنسیتی شاغلین نخبه',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'ترکیب جنسیتی',
                              insightLabel: 'سهم مرد و زن',
                              insightValue: `مرد: ${toPersianDigits(scopedEliteSum.genderStats.malePct)}٪ · زن: ${toPersianDigits(scopedEliteSum.genderStats.femalePct)}٪`,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: genderData.total,
                              items: genderData.items,
                              companySeries: buildCompSeries(extractEliteByGender)
                            }
                          ];
                        } else if (activeSectionModal === 'elites_roster') {
                          subViews = [
                            {
                              id: 'elite_category_roster',
                              label: 'گروه و رده نخبگی',
                              chartTitle: 'نمودار S-Curve توزیع شاغلین نخبه بر اساس گروه نخبگی',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'گروه‌های سه‌گانه نخبگی',
                              insightLabel: 'در مسیر طرح جانشینی و ارتقاء',
                              insightValue: `${toPersianDigits(scopedEliteSum.successionCount)} نفر`,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: catData.total,
                              items: catData.items,
                              companySeries: buildCompSeries(extractEliteByCategory)
                            },
                            {
                              id: 'elite_track_roster',
                              label: 'وضعیت مسیر و نگهداشت',
                              chartTitle: 'نمودار S-Curve وضعیت مسیر شغلی و نگهداشت شاغلین نخبه',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'مراحل مسیر نخبگان',
                              insightLabel: 'کل شاغلین نخبه',
                              insightValue: `${toPersianDigits(scopedEliteSum.totalElitesScope)} نفر`,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: trackData.total,
                              items: trackData.items,
                              companySeries: buildCompSeries(extractEliteByTrack)
                            }
                          ];
                        } else {
                          subViews = [
                            {
                              id: 'elite_category',
                              label: 'گروه و رده نخبگی',
                              chartTitle: 'نمودار S-Curve توزیع شاغلین نخبه بر اساس گروه نخبگی',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'گروه‌های سه‌گانه نخبگی',
                              insightLabel: 'سهم تحصیلات تکمیلی (ارشد و دکتری)',
                              insightValue: `${toPersianDigits(scopedEliteSum.postgradPct)}٪ (${toPersianDigits(scopedEliteSum.postgradCount)} نفر)`,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: catData.total,
                              items: catData.items,
                              companySeries: buildCompSeries(extractEliteByCategory)
                            },
                            {
                              id: 'elite_degree',
                              label: 'مقطع تحصیلی نخبگان',
                              chartTitle: 'نمودار S-Curve توزیع شاغلین نخبه بر اساس مقطع تحصیلی',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'ترتیب مقاطع تحصیلی',
                              insightLabel: 'دارندگان مدرک دکتری و ارشد',
                              insightValue: `${toPersianDigits(scopedEliteSum.doctorateCount)} دکتری · ${toPersianDigits(scopedEliteSum.mastersCount)} ارشد`,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: degData.total,
                              items: degData.items,
                              companySeries: buildCompSeries(extractEliteByDegree)
                            },
                            {
                              id: 'elite_track',
                              label: 'وضعیت مسیر و نگهداشت',
                              chartTitle: 'نمودار S-Curve وضعیت مسیر شغلی و نگهداشت شاغلین نخبه',
                              unitLabel: 'نفر',
                              standardOrderLabel: 'مراحل مسیر نخبگان',
                              insightLabel: 'در مسیر طرح جانشینی و ارتقاء',
                              insightValue: `${toPersianDigits(scopedEliteSum.successionCount)} نفر`,
                              emptyMessage: 'در این محدوده شاغل نخبه‌ای ثبت نشده است.',
                              total: trackData.total,
                              items: trackData.items,
                              companySeries: buildCompSeries(extractEliteByTrack)
                            }
                          ];
                        }
                      }

                      if (subViews.length === 0) return null;

                      return (
                        <DomainSCurveChart
                          key={activeSectionModal}
                          scopeTitle={scopeTitle}
                          subViews={subViews}
                          selectedCompanyCode={effectiveSectionCompany || 'ALL'}
                          hasSubsidiaryFilter={Boolean(effectiveSectionCompany && modalSectionManagement !== 'ALL')}
                          isCompanyScoped={isCompanyScoped}
                          hasCustomScopeFilter={activeSectionModal === 'education_matrix' && modalFamilyCode !== 'ALL'}
                          accentColor={accentColor}
                        />
                      );
                    })()}

                    {/* 1. Recruitment Plans breakdown */}
                    {activeSectionModal === 'plans' && (
                      <>
                        {!isCompanyScoped && modalCompanyCode === 'ALL' && (
                          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                              جدول تطبیقی شیوه‌های نه‌گانه جذب در چهار شرکت اصلی و ستاد
                            </h4>
                            <table className="w-full text-right border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                  <th className="py-2.5 px-3 font-bold">شیوه و برنامه جذب</th>
                                  {companySectionBreakdowns.map(c => (
                                    <th key={c.code} className="py-2.5 px-2.5 text-center font-bold whitespace-nowrap">
                                      {c.info.shortName}
                                    </th>
                                  ))}
                                  <th className="py-2.5 px-3 text-center font-bold bg-slate-200/60 whitespace-nowrap">جمع کل</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {activeRecruitmentPlans.map((plan, idx) => {
                                  const rowTotal = companySectionBreakdowns.reduce((sum, c) => sum + c.plans[idx].count, 0);
                                  return (
                                    <tr key={plan} className="hover:bg-slate-50">
                                      <td className="py-2 px-3 font-medium text-slate-800 flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PLAN_COLORS[idx % PLAN_COLORS.length] }} />
                                        <span>{plan}</span>
                                      </td>
                                      {companySectionBreakdowns.map(c => {
                                        const cnt = c.plans[idx].count;
                                        const pct = c.plannedTotal > 0 ? Math.round((cnt / c.plannedTotal) * 100) : 0;
                                        return (
                                          <td key={c.code} className="py-2 px-2.5 text-center font-vazir-fd whitespace-nowrap">
                                            <span className={cnt > 0 ? 'font-bold text-slate-900' : 'text-slate-400'}>
                                              {toPersianDigits(cnt)}
                                            </span>
                                            {cnt > 0 && (
                                              <span className="text-[10px] text-slate-500 mr-1">({toPersianDigits(pct)}٪)</span>
                                            )}
                                          </td>
                                        );
                                      })}
                                      <td className="py-2 px-3 text-center font-vazir-fd font-bold text-emerald-800 bg-slate-50/70">
                                        {toPersianDigits(rowTotal)}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {visibleCompanies.map(c => (
                            <div key={c.code} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                  <span className="text-[11px] text-slate-500">
                                    دارای برنامه جذب مصوب: {toPersianDigits(c.plannedTotal)} از {toPersianDigits(c.total)} سمت
                                  </span>
                                </div>
                                <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                  {c.code === 'HQ' ? 'ستاد' : c.code}
                                </span>
                              </div>
                              <div className="space-y-1.5">
                                {[...c.plans].sort((a, b) => b.count - a.count).map(({ plan, count, color }) => {
                                  const pct = c.plannedTotal > 0 ? Math.round((count / c.plannedTotal) * 100) : 0;
                                  return (
                                    <div key={plan} className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-slate-50 border border-slate-100">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                                        <span className="truncate font-medium text-slate-700">{plan}</span>
                                      </div>
                                      <div className="font-vazir-fd font-bold shrink-0">
                                        <span className={count > 0 ? 'text-slate-900' : 'text-slate-400'}>{toPersianDigits(count)}</span>
                                        <span className="text-[10px] text-slate-500 font-medium mr-1">({toPersianDigits(pct)}٪)</span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 flex justify-between">
                                <span>بدون برنامه جذب / سایر: <strong className="font-vazir-fd text-slate-700">{toPersianDigits(c.unplannedCount)}</strong></span>
                                <span>جمع کل واحد: <strong className="font-vazir-fd text-slate-900">{toPersianDigits(c.total)}</strong> سمت</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* 2. Education Degrees breakdown */}
                    {activeSectionModal === 'degrees' && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {visibleCompanies.map(c => (
                          <div key={c.code} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
                            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                              <div>
                                <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                <span className="text-[11px] text-slate-500">مجموع: {toPersianDigits(c.total)} سمت سازمانی</span>
                              </div>
                              <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                {c.code === 'HQ' ? 'ستاد' : c.code}
                              </span>
                            </div>

                            <div className="space-y-2">
                              <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-purple-600" />
                                <span>تفکیک بر اساس «مقطع تحصیلی مبنا»:</span>
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {c.baseDegrees.map(({ degree, count }) => {
                                  const pct = c.total > 0 ? Math.round((count / c.total) * 100) : 0;
                                  return (
                                    <div key={degree} className="p-2 rounded-xl bg-purple-50/60 border border-purple-100 text-center">
                                      <div className="text-[11px] font-bold text-purple-950">{degree}</div>
                                      <div className="text-base font-bold font-vazir-fd text-purple-800 mt-0.5">
                                        {toPersianDigits(count)}
                                      </div>
                                      <div className="text-[10px] font-vazir-fd text-purple-600">
                                        ({toPersianDigits(pct)}٪)
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="pt-2.5 border-t border-slate-100 space-y-2">
                              <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                                <span>تفکیک بر اساس «مقطع تحصیلی جایگزین»:</span>
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                {c.altDegreesList.map(({ degree, count }) => {
                                  const pct = c.total > 0 ? Math.round((count / c.total) * 100) : 0;
                                  return (
                                    <div key={degree} className={`p-2 rounded-xl text-center border ${
                                      degree === 'فاقد جایگزین' ? 'bg-slate-50 border-slate-200' : 'bg-indigo-50/70 border-indigo-100'
                                    }`}>
                                      <div className="text-[10px] font-semibold text-slate-700">{degree}</div>
                                      <div className="text-sm font-bold font-vazir-fd text-indigo-800 mt-0.5">
                                        {toPersianDigits(count)}
                                      </div>
                                      <div className="text-[10px] font-vazir-fd text-slate-500">
                                        ({toPersianDigits(pct)}٪)
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 3. Work Conditions breakdown */}
                    {activeSectionModal === 'work_conditions' && (
                      <>
                        {!isCompanyScoped && modalCompanyCode === 'ALL' && (
                          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                              مقایسه شرایط کاری در سطح چهار شرکت اصلی و ستاد
                            </h4>
                            <table className="w-full text-right border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                  <th className="py-2.5 px-3 font-bold">شرکت اصلی / ستاد</th>
                                  <th className="py-2.5 px-3 text-center font-bold">کل سمت‌ها</th>
                                  <th className="py-2.5 px-3 text-center font-bold text-blue-800">اقماری / عملیاتی</th>
                                  <th className="py-2.5 px-3 text-center font-bold text-slate-700">ساکن</th>
                                  <th className="py-2.5 px-3 text-center font-bold text-amber-800">نوبتکار (شیفتی)</th>
                                  <th className="py-2.5 px-3 text-center font-bold text-emerald-800">روزکار (اداری / عادی)</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 font-vazir-fd">
                                {companySectionBreakdowns.map(c => (
                                  <tr key={c.code} className="hover:bg-slate-50">
                                    <td className="py-2.5 px-3 font-bold text-slate-900 font-sans">{c.info.name}</td>
                                    <td className="py-2.5 px-3 text-center font-bold text-slate-900">{toPersianDigits(c.total)}</td>
                                    <td className="py-2.5 px-3 text-center font-semibold text-blue-800">
                                      {toPersianDigits(c.rotational)} ({toPersianDigits(c.total > 0 ? Math.round((c.rotational / c.total) * 100) : 0)}٪)
                                    </td>
                                    <td className="py-2.5 px-3 text-center font-semibold text-slate-700">
                                      {toPersianDigits(c.resident)} ({toPersianDigits(c.total > 0 ? Math.round((c.resident / c.total) * 100) : 0)}٪)
                                    </td>
                                    <td className="py-2.5 px-3 text-center font-semibold text-amber-700">
                                      {toPersianDigits(c.shiftWork)} ({toPersianDigits(c.total > 0 ? Math.round((c.shiftWork / c.total) * 100) : 0)}٪)
                                    </td>
                                    <td className="py-2.5 px-3 text-center font-semibold text-emerald-700">
                                      {toPersianDigits(c.dayWork)} ({toPersianDigits(c.total > 0 ? Math.round((c.dayWork / c.total) * 100) : 0)}٪)
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {visibleCompanies.map(c => (
                            <div key={c.code} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-900">{c.info.shortName}</h4>
                                  <span className="text-[11px] text-slate-500">مجموع: {toPersianDigits(c.total)} سمت</span>
                                </div>
                                <span className={`text-xs px-2 py-0.5 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                  {c.code === 'HQ' ? 'ستاد' : c.code}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-2.5 text-center">
                                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                                  <div className="text-[11px] font-semibold text-blue-900">اقماری / عملیاتی</div>
                                  <div className="text-lg font-bold font-vazir-fd text-blue-800 mt-0.5">{toPersianDigits(c.rotational)}</div>
                                  <div className="text-[10px] font-vazir-fd text-blue-600">{toPersianDigits(c.total > 0 ? Math.round((c.rotational / c.total) * 100) : 0)}٪</div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                  <div className="text-[11px] font-semibold text-slate-700">ساکن</div>
                                  <div className="text-lg font-bold font-vazir-fd text-slate-800 mt-0.5">{toPersianDigits(c.resident)}</div>
                                  <div className="text-[10px] font-vazir-fd text-slate-500">{toPersianDigits(c.total > 0 ? Math.round((c.resident / c.total) * 100) : 0)}٪</div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                                  <div className="text-[11px] font-semibold text-amber-900">نوبتکار (شیفتی)</div>
                                  <div className="text-lg font-bold font-vazir-fd text-amber-800 mt-0.5">{toPersianDigits(c.shiftWork)}</div>
                                  <div className="text-[10px] font-vazir-fd text-amber-700">{toPersianDigits(c.total > 0 ? Math.round((c.shiftWork / c.total) * 100) : 0)}٪</div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                                  <div className="text-[11px] font-semibold text-emerald-900">روزکار (اداری / عادی)</div>
                                  <div className="text-lg font-bold font-vazir-fd text-emerald-800 mt-0.5">{toPersianDigits(c.dayWork)}</div>
                                  <div className="text-[10px] font-vazir-fd text-emerald-700">{toPersianDigits(c.total > 0 ? Math.round((c.dayWork / c.total) * 100) : 0)}٪</div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* 4. Gender breakdown */}
                    {activeSectionModal === 'gender' && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {visibleCompanies.map(c => (
                          <div key={c.code} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
                            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                              <div>
                                <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                <span className="text-[11px] text-slate-500">
                                  کل سمت‌ها: {toPersianDigits(c.total)} | شاغلین: {toPersianDigits(c.occupied)}
                                </span>
                              </div>
                              <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                {c.code === 'HQ' ? 'ستاد' : c.code}
                              </span>
                            </div>

                            <div className="space-y-2">
                              <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-purple-600" />
                                <span>کلیه سمت‌های سازمان ({toPersianDigits(c.total)} سمت):</span>
                              </div>
                              <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                                  <div className="text-[11px] font-semibold text-blue-900">مرد</div>
                                  <div className="text-lg font-bold font-vazir-fd text-blue-800">{toPersianDigits(c.posMale)}</div>
                                  <div className="text-[10px] font-vazir-fd text-blue-600">
                                    {toPersianDigits(c.total > 0 ? Math.round((c.posMale / c.total) * 100) : 0)}٪
                                  </div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                                  <div className="text-[11px] font-semibold text-rose-900">زن</div>
                                  <div className="text-lg font-bold font-vazir-fd text-rose-800">{toPersianDigits(c.posFemale)}</div>
                                  <div className="text-[10px] font-vazir-fd text-rose-600">
                                    {toPersianDigits(c.total > 0 ? Math.round((c.posFemale / c.total) * 100) : 0)}٪
                                  </div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                                  <div className="text-[11px] font-semibold text-emerald-900">زن یا مرد</div>
                                  <div className="text-lg font-bold font-vazir-fd text-emerald-800">{toPersianDigits(c.posAny)}</div>
                                  <div className="text-[10px] font-vazir-fd text-emerald-600">
                                    {toPersianDigits(c.total > 0 ? Math.round((c.posAny / c.total) * 100) : 0)}٪
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="pt-2.5 border-t border-slate-100 space-y-2">
                              <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                                <span>کلیه شاغلین سمت‌های سازمانی ({toPersianDigits(c.occupied)} شاغل):</span>
                              </div>
                              <div className={`grid gap-2 text-center ${c.occUnspecified > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                                <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200">
                                  <div className="text-[11px] font-semibold text-sky-900">شاغلین مرد</div>
                                  <div className="text-lg font-bold font-vazir-fd text-sky-800">{toPersianDigits(c.occMale)}</div>
                                  <div className="text-[10px] font-vazir-fd text-sky-700">
                                    {toPersianDigits(c.occupied > 0 ? Math.round((c.occMale / c.occupied) * 100) : 0)}٪
                                  </div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-pink-50 border border-pink-200">
                                  <div className="text-[11px] font-semibold text-pink-900">شاغلین زن</div>
                                  <div className="text-lg font-bold font-vazir-fd text-pink-800">{toPersianDigits(c.occFemale)}</div>
                                  <div className="text-[10px] font-vazir-fd text-pink-700">
                                    {toPersianDigits(c.occupied > 0 ? Math.round((c.occFemale / c.occupied) * 100) : 0)}٪
                                  </div>
                                </div>
                                {c.occUnspecified > 0 && (
                                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[11px] font-semibold text-slate-700">{MISSING_DATA_LABEL}</div>
                                    <div className="text-lg font-bold font-vazir-fd text-slate-800">{toPersianDigits(c.occUnspecified)}</div>
                                    <div className="text-[10px] font-vazir-fd text-slate-500">
                                      {toPersianDigits(c.occupied > 0 ? Math.round((c.occUnspecified / c.occupied) * 100) : 0)}٪
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 5. Provinces breakdown */}
                    {activeSectionModal === 'provinces' && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {visibleCompanies.map(c => (
                          <div key={c.code} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                              <div>
                                <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                <span className="text-[11px] text-slate-500">
                                  {toPersianDigits(c.provinces.length)} استان فعال | مجموع: {toPersianDigits(c.total)} سمت (شاغل: {toPersianDigits(c.occupied)} | بلاتصدی: {toPersianDigits(c.vacant)})
                                </span>
                              </div>
                              <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                {c.code === 'HQ' ? 'ستاد' : c.code}
                              </span>
                            </div>

                            {c.provinces.length === 0 ? (
                              <div className="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                                هیچ استان دارای سمت فعالی برای این واحد ثبت نشده است.
                              </div>
                            ) : (
                              <div className="rounded-xl border border-slate-200 overflow-hidden max-h-80 overflow-y-auto">
                                <table className="w-full text-right border-collapse text-xs">
                                  <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                    <tr>
                                      <th className="py-2 px-3 font-bold">استان</th>
                                      <th className="py-2 px-2 text-center font-bold">کل سمت‌ها</th>
                                      <th className="py-2 px-2 text-center font-bold text-emerald-800">شاغلین</th>
                                      <th className="py-2 px-2 text-center font-bold text-rose-800">بلاتصدی</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {c.provinces.map((prov, idx) => (
                                      <tr key={prov.province} className="hover:bg-slate-50">
                                        <td className="py-2 px-3 font-semibold text-slate-800">
                                          <span className="text-[10px] font-vazir-fd text-slate-400 ml-1.5">
                                            {toPersianDigits(idx + 1)}.
                                          </span>
                                          {prov.province}
                                        </td>
                                        <td className="py-2 px-2 text-center font-vazir-fd font-bold text-slate-900">
                                          {toPersianDigits(prov.total)}
                                        </td>
                                        <td className={`py-2 px-2 text-center font-vazir-fd font-semibold ${prov.occupied > 0 ? 'text-emerald-700' : 'text-slate-400'}`}>
                                          {toPersianDigits(prov.occupied)}
                                        </td>
                                        <td className={`py-2 px-2 text-center font-vazir-fd font-semibold ${prov.vacant > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                                          {toPersianDigits(prov.vacant)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 6. Employment Type breakdown */}
                    {activeSectionModal === 'employment_type' && (
                      <>
                        {!isCompanyScoped && modalCompanyCode === 'ALL' && (
                          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                              جدول تطبیقی توزیع شاغلین به تفکیک رابطه استخدامی در چهار شرکت اصلی و ستاد
                            </h4>
                            <table className="w-full text-right border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                  <th className="py-2.5 px-3 font-bold">رابطه استخدامی</th>
                                  {companySectionBreakdowns.map(c => (
                                    <th key={c.code} className="py-2.5 px-2.5 text-center font-bold whitespace-nowrap">
                                      {c.info.shortName}
                                    </th>
                                  ))}
                                  <th className="py-2.5 px-3 text-center font-bold bg-slate-200/60 whitespace-nowrap">جمع کل</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {EMPLOYMENT_TYPES.map((type, idx) => {
                                  const rowTotal = companySectionBreakdowns.reduce((sum, c) => sum + c.employmentTypes[idx].count, 0);
                                  return (
                                    <tr key={type} className="hover:bg-slate-50">
                                      <td className="py-2.5 px-3 font-bold text-slate-800">{type}</td>
                                      {companySectionBreakdowns.map(c => {
                                        const cnt = c.employmentTypes[idx].count;
                                        const pct = c.occupied > 0 ? Math.round((cnt / c.occupied) * 100) : 0;
                                        return (
                                          <td key={c.code} className="py-2.5 px-2.5 text-center font-vazir-fd whitespace-nowrap">
                                            <span className={cnt > 0 ? 'font-bold text-teal-700' : 'text-slate-400'}>
                                              {toPersianDigits(cnt)}
                                            </span>
                                            {cnt > 0 && (
                                              <span className="text-[10px] text-slate-500 mr-1">({toPersianDigits(pct)}٪)</span>
                                            )}
                                          </td>
                                        );
                                      })}
                                      <td className="py-2.5 px-3 text-center font-vazir-fd font-bold text-slate-900 bg-slate-50/70">
                                        {toPersianDigits(rowTotal)}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {visibleCompanies.map(c => (
                            <div key={c.code} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                  <span className="text-[11px] text-slate-500">
                                    تعداد کل شاغلین: {toPersianDigits(c.occupied)} نفر
                                  </span>
                                </div>
                                <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                  {c.code === 'HQ' ? 'ستاد' : c.code}
                                </span>
                              </div>
                              <div className="rounded-xl border border-slate-200 overflow-hidden">
                                <table className="w-full text-right border-collapse text-xs">
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                      <th className="py-2 px-3 font-bold">رابطه استخدامی</th>
                                      <th className="py-2 px-2 text-center font-bold">تعداد</th>
                                      <th className="py-2 px-2 text-center font-bold">درصد</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {c.employmentTypes.map(({ type, count }) => {
                                      const pct = c.occupied > 0 ? Math.round((count / c.occupied) * 100) : 0;
                                      return (
                                        <tr key={type} className="hover:bg-slate-50">
                                          <td className="py-2 px-3 font-medium text-slate-800">{type}</td>
                                          <td className={`py-2 px-2 text-center font-vazir-fd font-bold ${count > 0 ? 'text-teal-700' : 'text-slate-400'}`}>
                                            {toPersianDigits(count)}
                                          </td>
                                          <td className="py-2 px-2 text-center font-vazir-fd text-[11px] text-slate-600">
                                            {toPersianDigits(pct)}٪
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* 6B. Hiring Type breakdown (نوع استخدام) */}
                    {activeSectionModal === 'hiring_type' && (
                      <>
                        {!isCompanyScoped && modalCompanyCode === 'ALL' && (
                          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                              جدول تطبیقی توزیع شاغلین به تفکیک نوع استخدام در چهار شرکت اصلی و ستاد
                            </h4>
                            <table className="w-full text-right border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                  <th className="py-2.5 px-3 font-bold">نوع استخدام</th>
                                  {companySectionBreakdowns.map(c => (
                                    <th key={c.code} className="py-2.5 px-2.5 text-center font-bold whitespace-nowrap">
                                      {c.info.shortName}
                                    </th>
                                  ))}
                                  <th className="py-2.5 px-3 text-center font-bold bg-slate-200/60 whitespace-nowrap">جمع کل</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {allHiringTypeCategories.map((type, idx) => {
                                  const rowTotal = companySectionBreakdowns.reduce((sum, c) => sum + (c.hiringTypes[idx]?.count || 0), 0);
                                  return (
                                    <tr key={type} className="hover:bg-slate-50">
                                      <td className="py-2.5 px-3 font-bold text-slate-800">{type}</td>
                                      {companySectionBreakdowns.map(c => {
                                        const cnt = c.hiringTypes[idx]?.count || 0;
                                        const pct = c.occupied > 0 ? Math.round((cnt / c.occupied) * 100) : 0;
                                        return (
                                          <td key={c.code} className="py-2.5 px-2.5 text-center font-vazir-fd whitespace-nowrap">
                                            <span className={cnt > 0 ? 'font-bold text-sky-700' : 'text-slate-400'}>
                                              {toPersianDigits(cnt)}
                                            </span>
                                            {cnt > 0 && (
                                              <span className="text-[10px] text-slate-500 mr-1">({toPersianDigits(pct)}٪)</span>
                                            )}
                                          </td>
                                        );
                                      })}
                                      <td className="py-2.5 px-3 text-center font-vazir-fd font-bold text-slate-900 bg-slate-50/70">
                                        {toPersianDigits(rowTotal)}
                                      </td>
                                    </tr>
                                  );
                                })}
                                {missingHiringTypeCount > 0 && (
                                  <tr className="bg-slate-50/70 hover:bg-slate-100/70">
                                    <td className="py-2.5 px-3 font-semibold text-slate-500">{MISSING_DATA_LABEL}</td>
                                    {companySectionBreakdowns.map(c => {
                                      const cnt = c.missingHiringTypeCount;
                                      const pct = c.occupied > 0 ? Math.round((cnt / c.occupied) * 100) : 0;
                                      return (
                                        <td key={c.code} className="py-2.5 px-2.5 text-center font-vazir-fd whitespace-nowrap">
                                          <span className={cnt > 0 ? 'font-bold text-slate-600' : 'text-slate-400'}>
                                            {toPersianDigits(cnt)}
                                          </span>
                                          {cnt > 0 && (
                                            <span className="text-[10px] text-slate-500 mr-1">({toPersianDigits(pct)}٪)</span>
                                          )}
                                        </td>
                                      );
                                    })}
                                    <td className="py-2.5 px-3 text-center font-vazir-fd font-bold text-slate-700 bg-slate-100/70">
                                      {toPersianDigits(missingHiringTypeCount)}
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {visibleCompanies.map(c => (
                            <div key={c.code} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                  <span className="text-[11px] text-slate-500">
                                    تعداد کل شاغلین: {toPersianDigits(c.occupied)} نفر
                                  </span>
                                </div>
                                <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                  {c.code === 'HQ' ? 'ستاد' : c.code}
                                </span>
                              </div>
                              <div className="rounded-xl border border-slate-200 overflow-hidden">
                                <table className="w-full text-right border-collapse text-xs">
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                      <th className="py-2 px-3 font-bold">نوع استخدام</th>
                                      <th className="py-2 px-2 text-center font-bold">تعداد</th>
                                      <th className="py-2 px-2 text-center font-bold">درصد</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {c.hiringTypes.map(({ type, count }) => {
                                      const pct = c.occupied > 0 ? Math.round((count / c.occupied) * 100) : 0;
                                      return (
                                        <tr key={type} className="hover:bg-slate-50">
                                          <td className="py-2 px-3 font-medium text-slate-800">{type}</td>
                                          <td className={`py-2 px-2 text-center font-vazir-fd font-bold ${count > 0 ? 'text-sky-700' : 'text-slate-400'}`}>
                                            {toPersianDigits(count)}
                                          </td>
                                          <td className="py-2 px-2 text-center font-vazir-fd text-[11px] text-slate-600">
                                            {toPersianDigits(pct)}٪
                                          </td>
                                        </tr>
                                      );
                                    })}
                                    {c.missingHiringTypeCount > 0 && (
                                      <tr className="bg-slate-50/70">
                                        <td className="py-2 px-3 font-medium text-slate-500">{MISSING_DATA_LABEL}</td>
                                        <td className="py-2 px-2 text-center font-vazir-fd font-bold text-slate-600">
                                          {toPersianDigits(c.missingHiringTypeCount)}
                                        </td>
                                        <td className="py-2 px-2 text-center font-vazir-fd text-[11px] text-slate-500">
                                          {toPersianDigits(c.occupied > 0 ? Math.round((c.missingHiringTypeCount / c.occupied) * 100) : 0)}٪
                                        </td>
                                      </tr>
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* 7. Grades breakdown */}
                    {activeSectionModal === 'grades' && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {visibleCompanies.map(c => (
                          <div key={c.code} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                              <div>
                                <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                <span className="text-[11px] text-slate-500">
                                  کل سمت‌ها: {toPersianDigits(c.total)} | شاغل: {toPersianDigits(c.occupied)} | بلاتصدی: {toPersianDigits(c.vacant)}
                                </span>
                              </div>
                              <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                {c.code === 'HQ' ? 'ستاد' : c.code}
                              </span>
                            </div>

                            {c.grades.length === 0 ? (
                              <div className="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                                هیچ سمتی برای این واحد ثبت نشده است.
                              </div>
                            ) : (
                              <div className="rounded-xl border border-slate-200 overflow-hidden">
                                <table className="w-full text-right border-collapse text-xs">
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                      <th className="py-2 px-3 font-bold">پایه سمت</th>
                                      <th className="py-2 px-2 text-center font-bold">تعداد کل سمت‌ها</th>
                                      <th className="py-2 px-2 text-center font-bold text-emerald-800">سمت‌های دارای شاغل</th>
                                      <th className="py-2 px-2 text-center font-bold text-indigo-800">پایه شخصی شاغل</th>
                                      <th className="py-2 px-2 text-center font-bold text-rose-800">سمت‌های بلاتصدی</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {c.grades.map(g => {
                                      const isNoPersonalRow = g.gradeEn === 'بدون پایه شخصی';
                                      return (
                                        <tr key={g.gradeEn} className={`hover:bg-slate-50 ${isNoPersonalRow ? 'bg-amber-50/45 border-t border-amber-200/80' : ''}`}>
                                          <td className="py-1.5 px-3 font-bold text-slate-800 font-vazir-fd">
                                            {isNoPersonalRow ? (
                                              <span className="text-amber-900">بدون پایه شخصی</span>
                                            ) : g.gradeEn === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : `پایه ${formatPositionGrade(g.gradeEn)}`}
                                          </td>
                                          <td className={`py-1.5 px-2 text-center font-vazir-fd font-bold ${!isNoPersonalRow && g.total > 0 ? 'text-slate-900' : 'text-slate-400 font-normal'}`}>
                                            {isNoPersonalRow && g.total === 0 ? '—' : toPersianDigits(g.total)}
                                          </td>
                                          <td className={`py-1.5 px-2 text-center font-vazir-fd font-semibold ${!isNoPersonalRow && g.occupied > 0 ? 'text-emerald-700' : 'text-slate-400 font-normal'}`}>
                                            {isNoPersonalRow && g.occupied === 0 ? '—' : toPersianDigits(g.occupied)}
                                          </td>
                                          <td className={`py-1.5 px-2 text-center font-vazir-fd font-semibold ${g.personalOccupied > 0 ? (isNoPersonalRow ? 'text-amber-700 font-bold' : 'text-indigo-700') : 'text-slate-400 font-normal'}`}>
                                            {toPersianDigits(g.personalOccupied)}
                                          </td>
                                          <td className={`py-1.5 px-2 text-center font-vazir-fd font-semibold ${!isNoPersonalRow && g.vacant > 0 ? 'text-rose-600' : 'text-slate-400 font-normal'}`}>
                                            {isNoPersonalRow && g.vacant === 0 ? '—' : toPersianDigits(g.vacant)}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            <div
                              role="alert"
                              className="rounded-xl border border-amber-300/90 bg-amber-50/85 p-3 text-right space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-amber-900 font-bold text-[11px]">
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span>هشدار وضعیت تطابق پایه شخصی شاغلین با پایه سمت</span>
                                </div>
                                <span className="text-[10px] font-vazir-fd text-amber-800 bg-amber-100/90 border border-amber-200 px-2 py-0.5 rounded-md font-semibold shrink-0">
                                  از مجموع {toPersianDigits(c.occupied)} شاغل
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div className="flex items-center justify-between gap-2 rounded-lg bg-white/90 border border-amber-200/80 px-2.5 py-1.5">
                                  <div className="flex flex-col">
                                    <span className="text-[11px] font-bold text-slate-800">
                                      تعداد افراد <span dir="ltr" className="font-sans text-emerald-700">Same Grade</span>
                                    </span>
                                    <span className="text-[10px] text-slate-500">پایه شخصی برابر با پایه سمت</span>
                                  </div>
                                  <div className="text-left shrink-0">
                                    <span className="font-vazir-fd text-sm font-extrabold text-emerald-700">
                                      {toPersianDigits(c.gradeAlignment.sameGradeCount)}
                                    </span>
                                    <span className="text-[10px] text-slate-500 mr-1">نفر</span>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-2 rounded-lg bg-white/90 border border-rose-200/90 px-2.5 py-1.5">
                                  <div className="flex flex-col">
                                    <span className="text-[11px] font-bold text-slate-800">
                                      تعداد افراد <span dir="ltr" className="font-sans text-rose-700">Down Grade</span>
                                    </span>
                                    <span className="text-[10px] text-slate-500">پایه سمت پایین‌تر از پایه شخصی</span>
                                  </div>
                                  <div className="text-left shrink-0">
                                    <span className="font-vazir-fd text-sm font-extrabold text-rose-700">
                                      {toPersianDigits(c.gradeAlignment.downGradeCount)}
                                    </span>
                                    <span className="text-[10px] text-slate-500 mr-1">نفر</span>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-2 rounded-lg bg-white/90 border border-slate-200 px-2.5 py-1.5">
                                  <div className="flex flex-col">
                                    <span className="text-[11px] font-bold text-amber-900">
                                      بدون پایه شخصی
                                    </span>
                                    <span className="text-[10px] text-slate-500">پیمانی / مدت معین و ...</span>
                                  </div>
                                  <div className="text-left shrink-0">
                                    <span className="font-vazir-fd text-sm font-extrabold text-amber-700">
                                      {toPersianDigits(c.gradeAlignment.noPersonalGradeCount)}
                                    </span>
                                    <span className="text-[10px] text-slate-500 mr-1">نفر</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 8. Post Types breakdown */}
                    {activeSectionModal === 'post_types' && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {visibleCompanies.map(c => (
                          <div key={c.code} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                              <div>
                                <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                <span className="text-[11px] text-slate-500">
                                  {toPersianDigits(c.postTypes.length)} گروه کد دارای سمت | مجموع: {toPersianDigits(c.total)} سمت
                                </span>
                              </div>
                              <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                {c.code === 'HQ' ? 'ستاد' : c.code}
                              </span>
                            </div>

                            {c.postTypes.length === 0 ? (
                              <div className="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                                هیچ سمتی برای این واحد ثبت نشده است.
                              </div>
                            ) : (
                              <div className="rounded-xl border border-slate-200 overflow-hidden max-h-80 overflow-y-auto">
                                <table className="w-full text-right border-collapse text-xs">
                                  <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                    <tr>
                                      <th className="py-2 px-3 font-bold">کد / عنوان نوع سمت</th>
                                      <th className="py-2 px-2 text-center font-bold">تعداد</th>
                                      <th className="py-2 px-2 text-center font-bold">درصد</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {c.postTypes.map(pt => {
                                      const pct = c.total > 0 ? Math.round((pt.count / c.total) * 100) : 0;
                                      return (
                                        <tr key={pt.code} className="hover:bg-slate-50">
                                          <td className="py-2 px-3 font-medium text-slate-800 flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: pt.color }} />
                                            <span>{pt.label}</span>
                                          </td>
                                          <td className="py-2 px-2 text-center font-vazir-fd font-bold text-purple-800">
                                            {toPersianDigits(pt.count)}
                                          </td>
                                          <td className="py-2 px-2 text-center font-vazir-fd text-[11px] text-slate-600">
                                            {toPersianDigits(pct)}٪
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 9. Retirement (Past 10 Years 1394-1404 & Future 10 Years) by Job Family and Retirement Year across Main Companies */}
                    {(activeSectionModal === 'retirement_past_10_years' ||
                      activeSectionModal === 'retirement_10_years') && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {visibleCompanies.map(c => {
                          const isSelectedCompany = modalCompanyCode === c.code;
                          const companyMatrix =
                            activeSectionModal === 'retirement_past_10_years'
                              ? c.past10YearsRetirementMatrix
                              : c.retirement10YearsMatrix;
                          const matrixAccent: 'indigo' | 'blue' =
                            activeSectionModal === 'retirement_past_10_years'
                              ? 'indigo'
                              : 'blue';
                          const horizonDesc =
                            activeSectionModal === 'retirement_past_10_years'
                              ? 'بازنشستگان ۱۰ سال گذشته (۱۳۹۴ تا ۱۴۰۴)'
                              : 'بازنشستگان ۱۰ سال آینده';
                          return (
                            <div
                              key={c.code}
                              role={!isCompanyScoped ? 'button' : undefined}
                              tabIndex={!isCompanyScoped ? 0 : undefined}
                              onClick={() => {
                                if (!isCompanyScoped) {
                                  setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                  setModalSectionManagement('ALL');
                                }
                              }}
                              onKeyDown={(e) => {
                                if (!isCompanyScoped && (e.key === 'Enter' || e.key === ' ')) {
                                  e.preventDefault();
                                  setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                  setModalSectionManagement('ALL');
                                }
                              }}
                              className={`lg:col-span-2 bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all text-right flex flex-col ${
                                !isCompanyScoped ? 'cursor-pointer hover:shadow-md hover:border-indigo-400' : ''
                              } ${isSelectedCompany ? 'border-indigo-500 ring-2 ring-indigo-400/25' : 'border-slate-200'}`}
                            >
                              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                  <span className="text-[11px] text-slate-500">
                                    {horizonDesc}: {toPersianDigits(companyMatrix.grandTotal)} نفر
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {!isCompanyScoped && (
                                    <span className="text-[10px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                                      {isSelectedCompany ? 'نمایش همه شرکت‌ها' : 'مشاهده شرکت‌های فرعی'}
                                    </span>
                                  )}
                                  <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                    {c.code === 'HQ' ? 'ستاد' : c.code}
                                  </span>
                                </div>
                              </div>

                              {renderRetirementYearMatrix(
                                companyMatrix,
                                matrixAccent,
                                'جمع کل',
                                `موردی برای ${horizonDesc} در این شرکت ثبت نشده است.`,
                                'max-h-72'
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 10. Retirement Deferrals across Main Companies */}
                    {activeSectionModal === 'retirement_deferrals' && (
                      <div className="grid grid-cols-1 gap-4">
                        {visibleCompanies.map(c => {
                          const isSelectedCompany = modalCompanyCode === c.code;
                          return (
                            <div
                              key={c.code}
                              role={!isCompanyScoped ? 'button' : undefined}
                              tabIndex={!isCompanyScoped ? 0 : undefined}
                              onClick={() => {
                                if (!isCompanyScoped) {
                                  setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                  setModalSectionManagement('ALL');
                                }
                              }}
                              onKeyDown={(e) => {
                                if (!isCompanyScoped && (e.key === 'Enter' || e.key === ' ')) {
                                  e.preventDefault();
                                  setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                  setModalSectionManagement('ALL');
                                }
                              }}
                              className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all text-right flex flex-col ${
                                !isCompanyScoped ? 'cursor-pointer hover:shadow-md hover:border-amber-400' : ''
                              } ${isSelectedCompany ? 'border-amber-500 ring-2 ring-amber-400/25' : 'border-slate-200'}`}
                            >
                              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                  <span className="text-[11px] text-slate-500">
                                    شاغلین دارای مجوز تعویق بازنشستگی: {toPersianDigits(c.retirementDeferralRows.length)} نفر
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {!isCompanyScoped && (
                                    <span className="text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                      {isSelectedCompany ? 'نمایش همه شرکت‌ها' : 'مشاهده شرکت‌های فرعی'}
                                    </span>
                                  )}
                                  <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                    {c.code === 'HQ' ? 'ستاد' : c.code}
                                  </span>
                                </div>
                              </div>

                              {c.retirementDeferralRows.length === 0 ? (
                                <div className="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                                  شاغلی با مجوز تعویق بازنشستگی برای این شرکت ثبت نشده است.
                                </div>
                              ) : (
                                <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white max-h-72 overflow-y-auto flex-1">
                                  <table className="w-full text-right border-collapse text-xs">
                                    <thead className="sticky top-0 z-10 bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                      <tr>
                                        <th className="py-2 px-3 font-bold">خانواده شغلی</th>
                                        <th className="py-2 px-2.5 text-center font-bold">پایه سمت</th>
                                        <th className="py-2 px-2.5 text-center font-bold">مدت زمان تعویق بازنشستگی</th>
                                        <th className="py-2 px-2.5 text-center font-bold">موعد بازنشستگی عادی شاغل</th>
                                        <th className="py-2 px-2.5 text-center font-bold">موعد بازنشستگی شاغل با احتساب مجوز تعویق بازنشستگی</th>
                                        <th className="py-2 px-2.5 text-center font-bold">تعداد دفعات تعویق بازنشستگی</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {c.retirementDeferralRows.map(row => (
                                        <tr key={row.id} className="hover:bg-amber-50/40 transition-colors">
                                          <td className="py-2 px-3 font-semibold text-slate-800">{row.familyName}</td>
                                          <td className="py-2 px-2.5 text-center font-vazir-fd font-bold text-slate-800 whitespace-nowrap">
                                            <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px]">
                                              {row.gradeLabel}
                                            </span>
                                          </td>
                                          <td className="py-2 px-2.5 text-center font-vazir-fd whitespace-nowrap">
                                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200/80 font-bold text-[11px]">
                                              {row.deferralDuration}
                                            </span>
                                          </td>
                                          <td className="py-2 px-2.5 text-center font-vazir-fd text-slate-600 font-medium whitespace-nowrap">
                                            {row.normalRetirementDate}
                                          </td>
                                          <td className="py-2 px-2.5 text-center font-vazir-fd whitespace-nowrap">
                                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold text-[11px]">
                                              {row.deferredRetirementDate}
                                            </span>
                                          </td>
                                          <td className="py-2 px-2.5 text-center font-vazir-fd whitespace-nowrap">
                                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200/80 font-bold text-[11px]">
                                              {row.deferralCountText}
                                            </span>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 11. Education Matrix across Companies and Job Families */}
                    {activeSectionModal === 'education_matrix' && (
                      <div className="space-y-5">
                        {/* View Mode + Job Family Filter Bar */}
                        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                              <Layers className="w-4 h-4 text-indigo-600" />
                              <span>نحوه نمایش گزارش ماتریس سطح تحصیلات:</span>
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEduMatrixViewMode('BOTH')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                  eduMatrixViewMode === 'BOTH'
                                    ? 'bg-indigo-700 text-white border-indigo-700'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                هر دو (شرکت‌ها و خانواده‌های شغلی)
                              </button>
                              <button
                                type="button"
                                onClick={() => setEduMatrixViewMode('COMPANIES')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                  eduMatrixViewMode === 'COMPANIES'
                                    ? 'bg-indigo-700 text-white border-indigo-700'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                تفکیک بر اساس شرکت‌ها
                              </button>
                              <button
                                type="button"
                                onClick={() => setEduMatrixViewMode('FAMILIES')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                  eduMatrixViewMode === 'FAMILIES'
                                    ? 'bg-indigo-700 text-white border-indigo-700'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                تفکیک بر اساس خانواده‌های شغلی
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-600 ml-1 flex items-center gap-1.5">
                              <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
                              <span>فیلتر خانواده شغلی:</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setModalFamilyCode('ALL')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                modalFamilyCode === 'ALL'
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              همه خانواده‌های شغلی ({toPersianDigits(jobFamilyEducationMatrices.length)})
                            </button>
                            {jobFamilyEducationMatrices.map(({ fam, total }) => (
                              <button
                                key={fam.familyCode}
                                type="button"
                                onClick={() => setModalFamilyCode(modalFamilyCode === fam.familyCode ? 'ALL' : fam.familyCode)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                                  modalFamilyCode === fam.familyCode
                                    ? 'bg-indigo-700 text-white border-indigo-700'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                <span>{fam.familyName}</span>
                                <span className={`text-[10px] font-vazir-fd px-1.5 rounded ${
                                  modalFamilyCode === fam.familyCode ? 'bg-indigo-800 text-indigo-100' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {toPersianDigits(total)}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Companies Breakdown */}
                        {(eduMatrixViewMode === 'BOTH' || eduMatrixViewMode === 'COMPANIES') && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-emerald-700" />
                                <span>
                                  تفکیک بر اساس شرکت‌ها
                                  {modalFamilyCode !== 'ALL'
                                    ? ` — خانواده شغلی ${OIL_JOB_FAMILIES.find(f => f.familyCode === modalFamilyCode)?.familyName || ''}`
                                    : ''}
                                </span>
                              </h4>
                              <span className="text-[11px] text-slate-500">
                                {!isCompanyScoped && 'برای مشاهده شرکت‌های فرعی و تابعه، روی هر شرکت اصلی کلیک کنید'}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                              {visibleCompanies.map(c => {
                                const isSelectedCompany = modalCompanyCode === c.code;
                                const companyMatrix = modalFamilyCode === 'ALL'
                                  ? c.educationMatrix
                                  : buildEducationMatrix(
                                      dashboardPositions.filter(
                                        p => p.company === c.code && p.jobFamilyCode === modalFamilyCode
                                      )
                                    );
                                return (
                                  <div
                                    key={c.code}
                                    role={!isCompanyScoped ? 'button' : undefined}
                                    tabIndex={!isCompanyScoped ? 0 : undefined}
                                    onClick={() => {
                                      if (!isCompanyScoped) {
                                        setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                        setModalSectionManagement('ALL');
                                      }
                                    }}
                                    onKeyDown={(e) => {
                                      if (!isCompanyScoped && (e.key === 'Enter' || e.key === ' ')) {
                                        e.preventDefault();
                                        setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                        setModalSectionManagement('ALL');
                                      }
                                    }}
                                    className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all text-right flex flex-col ${
                                      !isCompanyScoped ? 'cursor-pointer hover:shadow-md hover:border-indigo-400' : ''
                                    } ${isSelectedCompany ? 'border-indigo-500 ring-2 ring-indigo-400/25' : 'border-slate-200'}`}
                                  >
                                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                      <div>
                                        <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                        <span className="text-[11px] text-slate-500">
                                          کل سمت‌ها: {toPersianDigits(companyMatrix.grandTotal)} | شاغلین: {toPersianDigits(companyMatrix.occupiedGrandTotal)} | بلاتصدی: {toPersianDigits(companyMatrix.vacantGrandTotal)}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        {!isCompanyScoped && (
                                          <span className="text-[10px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                                            {isSelectedCompany ? 'نمایش همه شرکت‌ها' : 'مشاهده شرکت‌های فرعی'}
                                          </span>
                                        )}
                                        <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                          {c.code === 'HQ' ? 'ستاد' : c.code}
                                        </span>
                                      </div>
                                    </div>

                                    {companyMatrix.grandTotal === 0 ? (
                                      <div className="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                                        سمتی با فیلتر انتخاب‌شده برای این شرکت ثبت نشده است.
                                      </div>
                                    ) : (
                                      renderEducationMatrixTable(companyMatrix, true)
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Job Families Breakdown */}
                        {(eduMatrixViewMode === 'BOTH' || eduMatrixViewMode === 'FAMILIES') && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                <Briefcase className="w-4 h-4 text-indigo-700" />
                                <span>
                                  تفکیک بر اساس خانواده‌های شغلی
                                  {effectiveSectionCompany
                                    ? ` (${COMPANIES[effectiveSectionCompany].shortName}${modalSectionManagement !== 'ALL' ? ` - ${modalSectionManagement}` : ''})`
                                    : ' (کل صنعت نفت)'}
                                </span>
                              </h4>
                              <span className="text-xs font-vazir-fd px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold">
                                {toPersianDigits(
                                  modalFamilyCode === 'ALL'
                                    ? jobFamilyEducationMatrices.length
                                    : jobFamilyEducationMatrices.filter(item => item.fam.familyCode === modalFamilyCode).length
                                )} خانواده شغلی
                              </span>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                              {(modalFamilyCode === 'ALL'
                                ? jobFamilyEducationMatrices
                                : jobFamilyEducationMatrices.filter(item => item.fam.familyCode === modalFamilyCode)
                              ).map(({ fam, total, occupied, vacant, matrix }) => (
                                <div key={fam.familyCode} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                    <div>
                                      <h5 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                                        <span>{fam.familyName}</span>
                                        <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                          کد {toPersianDigits(fam.familyCode)}
                                        </span>
                                      </h5>
                                      <span className="text-[11px] text-slate-500">
                                        کل سمت‌ها: {toPersianDigits(total)} | دارای شاغل: {toPersianDigits(occupied)} | بلاتصدی: {toPersianDigits(vacant)}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[11px] font-vazir-fd">
                                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                                        تطابق کامل: {toPersianDigits(matrix.exactMatchCount)}
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold">
                                        {toPersianDigits(total)} سمت
                                      </span>
                                    </div>
                                  </div>

                                  {renderEducationMatrixTable(matrix, true)}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 12. Veteran Conversions across Main Companies */}
                    {activeSectionModal === 'veteran_conversions' && (
                      <div className="grid grid-cols-1 gap-4">
                        {visibleCompanies.map(c => {
                          const isSelectedCompany = modalCompanyCode === c.code;
                          return (
                            <div
                              key={c.code}
                              role={!isCompanyScoped ? 'button' : undefined}
                              tabIndex={!isCompanyScoped ? 0 : undefined}
                              onClick={() => {
                                if (!isCompanyScoped) {
                                  setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                  setModalSectionManagement('ALL');
                                }
                              }}
                              onKeyDown={(e) => {
                                if (!isCompanyScoped && (e.key === 'Enter' || e.key === ' ')) {
                                  e.preventDefault();
                                  setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                  setModalSectionManagement('ALL');
                                }
                              }}
                              className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all text-right flex flex-col ${
                                !isCompanyScoped ? 'cursor-pointer hover:shadow-md hover:border-emerald-400' : ''
                              } ${isSelectedCompany ? 'border-emerald-500 ring-2 ring-emerald-400/25' : 'border-slate-200'}`}
                            >
                              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                  <span className="text-[11px] text-slate-500">
                                    شاغلین تبدیل وضعیت یافته با شرایط ایثارگری: {toPersianDigits(c.veteranConversionSummary.totalCount)} نفر (کد ۳۱: {toPersianDigits(c.veteranConversionSummary.totalCode31)} | سایر سمت‌ها: {toPersianDigits(c.veteranConversionSummary.totalOther)})
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {!isCompanyScoped && (
                                    <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                      {isSelectedCompany ? 'نمایش همه شرکت‌ها' : 'مشاهده شرکت‌های فرعی'}
                                    </span>
                                  )}
                                  <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                    {c.code === 'HQ' ? 'ستاد' : c.code}
                                  </span>
                                </div>
                              </div>

                              {renderVeteranConversionTable(c.veteranConversionSummary, true)}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 12B. Veteran Conversion Demographics across Main Companies */}
                    {activeSectionModal === 'veteran_demographics' && (
                      <div className="space-y-4">
                        {!isCompanyScoped && modalCompanyCode === 'ALL' && (
                          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                              مقایسه شاخص‌های سن، سابقه و جنسیت شاغلین تبدیل وضعیت یافته ایثارگری در چهار شرکت اصلی و ستاد
                            </h4>
                            <table className="w-full text-right border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                  <th className="py-2.5 px-3 font-bold">شرکت / واحد</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold">جمع کل</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-sky-800">مرد</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-rose-800">زن</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-indigo-800">میانگین سن</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-teal-800">میانگین سابقه</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {companySectionBreakdowns.map(c => (
                                  <tr key={c.code} className="hover:bg-slate-50">
                                    <td className="py-2 px-3 font-bold text-slate-800">{c.info.shortName}</td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums font-bold text-slate-900">
                                      {toPersianDigits(c.veteranConversionSummary.totalCount)} نفر
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-sky-800 font-semibold">
                                      {toPersianDigits(c.veteranConversionSummary.genderStats.maleCount)} ({toPersianDigits(c.veteranConversionSummary.genderStats.malePct)}٪)
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-rose-800 font-semibold">
                                      {toPersianDigits(c.veteranConversionSummary.genderStats.femaleCount)} ({toPersianDigits(c.veteranConversionSummary.genderStats.femalePct)}٪)
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-indigo-800 font-semibold">
                                      {c.veteranConversionSummary.avgAge !== null ? `${toPersianDigits(c.veteranConversionSummary.avgAge)} سال` : MISSING_DATA_LABEL}
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-teal-800 font-semibold">
                                      {c.veteranConversionSummary.avgServiceYears !== null ? `${toPersianDigits(c.veteranConversionSummary.avgServiceYears)} سال` : MISSING_DATA_LABEL}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {visibleCompanies.map(c => {
                            const isSelectedCompany = modalCompanyCode === c.code;
                            return (
                              <div
                                key={c.code}
                                role={!isCompanyScoped ? 'button' : undefined}
                                tabIndex={!isCompanyScoped ? 0 : undefined}
                                onClick={() => {
                                  if (!isCompanyScoped) {
                                    setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                    setModalSectionManagement('ALL');
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (!isCompanyScoped && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                    setModalSectionManagement('ALL');
                                  }
                                }}
                                className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all text-right flex flex-col ${
                                  !isCompanyScoped ? 'cursor-pointer hover:shadow-md hover:border-teal-400' : ''
                                } ${isSelectedCompany ? 'border-teal-500 ring-2 ring-teal-400/25' : 'border-slate-200'}`}
                              >
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                  <div>
                                    <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      میانگین سن: {c.veteranConversionSummary.avgAge !== null ? `${toPersianDigits(c.veteranConversionSummary.avgAge)} سال` : MISSING_DATA_LABEL} | میانگین سابقه: {c.veteranConversionSummary.avgServiceYears !== null ? `${toPersianDigits(c.veteranConversionSummary.avgServiceYears)} سال` : MISSING_DATA_LABEL}
                                    </span>
                                  </div>
                                  <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                    {toPersianDigits(c.veteranConversionSummary.totalCount)} نفر
                                  </span>
                                </div>
                                {renderVeteranDemographicsBlock(c.veteranConversionSummary, true)}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 11B. Overall Occupants Demographics across Main Companies */}
                    {activeSectionModal === 'occupants_demographics' && (
                      <div className="space-y-4">
                        {!isCompanyScoped && modalCompanyCode === 'ALL' && (
                          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                              مقایسه شاخص‌های جنسیت، سن و سنوات خدمت شاغلین در چهار شرکت اصلی و ستاد
                            </h4>
                            <table className="w-full text-right border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                  <th className="py-2.5 px-3 font-bold">شرکت / واحد</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold">جمع شاغلین</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-sky-800">مرد</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-rose-800">زن</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-indigo-800">میانگین سن</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-teal-800">میانگین سنوات خدمت</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {companySectionBreakdowns.map(c => (
                                  <tr key={c.code} className="hover:bg-slate-50">
                                    <td className="py-2 px-3 font-bold text-slate-800">{c.info.shortName}</td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums font-bold text-slate-900">
                                      {toPersianDigits(c.occupantsDemographics.totalCount)} نفر
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-sky-800 font-semibold">
                                      {toPersianDigits(c.occupantsDemographics.genderStats.maleCount)} ({toPersianDigits(c.occupantsDemographics.genderStats.malePct)}٪)
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-rose-800 font-semibold">
                                      {toPersianDigits(c.occupantsDemographics.genderStats.femaleCount)} ({toPersianDigits(c.occupantsDemographics.genderStats.femalePct)}٪)
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-indigo-800 font-semibold">
                                      {c.occupantsDemographics.avgAge !== null ? `${toPersianDigits(c.occupantsDemographics.avgAge)} سال` : MISSING_DATA_LABEL}
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-teal-800 font-semibold">
                                      {c.occupantsDemographics.avgServiceYears !== null ? `${toPersianDigits(c.occupantsDemographics.avgServiceYears)} سال` : MISSING_DATA_LABEL}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {visibleCompanies.map(c => {
                            const isSelectedCompany = modalCompanyCode === c.code;
                            return (
                              <div
                                key={c.code}
                                role={!isCompanyScoped ? 'button' : undefined}
                                tabIndex={!isCompanyScoped ? 0 : undefined}
                                onClick={() => {
                                  if (!isCompanyScoped) {
                                    setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                    setModalSectionManagement('ALL');
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (!isCompanyScoped && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                    setModalSectionManagement('ALL');
                                  }
                                }}
                                className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all text-right flex flex-col ${
                                  !isCompanyScoped ? 'cursor-pointer hover:shadow-md hover:border-teal-400' : ''
                                } ${isSelectedCompany ? 'border-teal-500 ring-2 ring-teal-400/25' : 'border-slate-200'}`}
                              >
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                  <div>
                                    <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      میانگین سن: {c.occupantsDemographics.avgAge !== null ? `${toPersianDigits(c.occupantsDemographics.avgAge)} سال` : MISSING_DATA_LABEL} | میانگین سنوات: {c.occupantsDemographics.avgServiceYears !== null ? `${toPersianDigits(c.occupantsDemographics.avgServiceYears)} سال` : MISSING_DATA_LABEL}
                                    </span>
                                  </div>
                                  <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                    {toPersianDigits(c.occupantsDemographics.totalCount)} نفر
                                  </span>
                                </div>
                                {renderOccupantsDemographicsBlock(c.occupantsDemographics, true)}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 13. Elites Overview across Main Companies */}
                    {activeSectionModal === 'elites_overview' && (
                      <div className="space-y-4">
                        {!isCompanyScoped && modalCompanyCode === 'ALL' && (
                          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                              جدول تطبیقی نخبگان و استعدادهای درخشان در چهار شرکت اصلی و ستاد
                            </h4>
                            <table className="w-full text-right border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                  <th className="py-2.5 px-3 font-bold">گروه نخبگی</th>
                                  {companySectionBreakdowns.map(c => (
                                    <th key={c.code} className="py-2.5 px-2.5 text-center font-bold whitespace-nowrap">
                                      {c.info.shortName}
                                    </th>
                                  ))}
                                  <th className="py-2.5 px-3 text-center font-bold bg-amber-50/70 whitespace-nowrap">جمع کل</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {ELITE_CATEGORIES.map((cat, idx) => {
                                  const rowTotal = companySectionBreakdowns.reduce(
                                    (sum, c) => sum + (c.eliteSummary.categoryRows[idx]?.total || 0),
                                    0
                                  );
                                  return (
                                    <tr key={cat} className="hover:bg-slate-50">
                                      <td className="py-2 px-3 font-semibold text-slate-800">{cat}</td>
                                      {companySectionBreakdowns.map(c => (
                                        <td key={c.code} className="py-2 px-2.5 text-center font-vazir-fd tabular-nums font-semibold text-slate-700">
                                          {toPersianDigits(c.eliteSummary.categoryRows[idx]?.total || 0)}
                                        </td>
                                      ))}
                                      <td className="py-2 px-3 text-center font-vazir-fd tabular-nums font-extrabold text-amber-900 bg-amber-50/40">
                                        {toPersianDigits(rowTotal)}
                                      </td>
                                    </tr>
                                  );
                                })}
                                <tr className="bg-amber-50/70 font-extrabold text-amber-950">
                                  <td className="py-2 px-3">جمع کل شاغلین نخبه</td>
                                  {companySectionBreakdowns.map(c => (
                                    <td key={c.code} className="py-2 px-2.5 text-center font-vazir-fd tabular-nums">
                                      {toPersianDigits(c.eliteSummary.totalElitesScope)}
                                    </td>
                                  ))}
                                  <td className="py-2 px-3 text-center font-vazir-fd tabular-nums bg-amber-100/70">
                                    {toPersianDigits(eliteSummary.totalElitesScope)}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-4">
                          {visibleCompanies.map(c => {
                            const isSelectedCompany = modalCompanyCode === c.code;
                            return (
                              <div
                                key={c.code}
                                role={!isCompanyScoped ? 'button' : undefined}
                                tabIndex={!isCompanyScoped ? 0 : undefined}
                                onClick={() => {
                                  if (!isCompanyScoped) {
                                    setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                    setModalSectionManagement('ALL');
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (!isCompanyScoped && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                    setModalSectionManagement('ALL');
                                  }
                                }}
                                className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all text-right flex flex-col ${
                                  !isCompanyScoped ? 'cursor-pointer hover:shadow-md hover:border-amber-400' : ''
                                } ${isSelectedCompany ? 'border-amber-500 ring-2 ring-amber-400/25' : 'border-slate-200'}`}
                              >
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                  <div>
                                    <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      شاغلین نخبه: {toPersianDigits(c.eliteSummary.totalElitesScope)} نفر | ارشد و دکتری: {toPersianDigits(c.eliteSummary.postgradPct)}٪ | مسیر جانشینی: {toPersianDigits(c.eliteSummary.successionCount)} نفر
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {!isCompanyScoped && (
                                      <span className="text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                        {isSelectedCompany ? 'نمایش همه شرکت‌ها' : 'مشاهده شرکت‌های فرعی'}
                                      </span>
                                    )}
                                    <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                      {c.code === 'HQ' ? 'ستاد' : c.code}
                                    </span>
                                  </div>
                                </div>
                                {renderEliteCategoryMatrixTable(c.eliteSummary, true)}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 14. Elites Families, Universities & Grades across Main Companies */}
                    {activeSectionModal === 'elites_families' && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {visibleCompanies.map(c => {
                          const isSelectedCompany = modalCompanyCode === c.code;
                          return (
                            <div
                              key={c.code}
                              role={!isCompanyScoped ? 'button' : undefined}
                              tabIndex={!isCompanyScoped ? 0 : undefined}
                              onClick={() => {
                                if (!isCompanyScoped) {
                                  setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                  setModalSectionManagement('ALL');
                                }
                              }}
                              onKeyDown={(e) => {
                                if (!isCompanyScoped && (e.key === 'Enter' || e.key === ' ')) {
                                  e.preventDefault();
                                  setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                  setModalSectionManagement('ALL');
                                }
                              }}
                              className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all text-right flex flex-col ${
                                !isCompanyScoped ? 'cursor-pointer hover:shadow-md hover:border-amber-400' : ''
                              } ${isSelectedCompany ? 'border-amber-500 ring-2 ring-amber-400/25' : 'border-slate-200'}`}
                            >
                              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                  <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                    خانواده‌های شغلی: {toPersianDigits(c.eliteSummary.familyRows.length)} | دانشگاه‌ها: {toPersianDigits(c.eliteSummary.universityRows.length)}
                                  </span>
                                </div>
                                <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                  {toPersianDigits(c.eliteSummary.totalElitesScope)} نفر
                                </span>
                              </div>

                              <div className="space-y-1.5">
                                <div className="text-[11px] font-bold text-slate-700">توزیع بر اساس خانواده شغلی:</div>
                                {c.eliteSummary.familyRows.length === 0 ? (
                                  <div className="text-xs text-slate-400 py-2">شاغل نخبه‌ای ثبت نشده است.</div>
                                ) : (
                                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                                    {c.eliteSummary.familyRows.map(fam => (
                                      <div key={fam.familyCode} className="px-3 py-1.5 flex items-center justify-between text-xs bg-white">
                                        <span className="font-semibold text-slate-800">{fam.familyName}</span>
                                        <span className="font-vazir-fd tabular-nums text-slate-700">
                                          <strong>{toPersianDigits(fam.total)}</strong> نفر
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="space-y-1.5 pt-1">
                                <div className="text-[11px] font-bold text-slate-700">پایه سمت‌های شاغلین نخبه:</div>
                                <div className="flex flex-wrap gap-1.5">
                                  {c.eliteSummary.gradeRows.map(g => (
                                    <span key={g.gradeEn} className="text-[11px] font-vazir-fd tabular-nums px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800">
                                      {g.label}: <strong>{toPersianDigits(g.total)}</strong>
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 14B. Elites Grades (Position & Personal) across Main Companies */}
                    {activeSectionModal === 'elites_grades' && (
                      <div className="space-y-4">
                        {!isCompanyScoped && modalCompanyCode === 'ALL' && (
                          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                              مقایسه وضعیت پایه سمت و پایه شخصی شاغلین نخبه در چهار شرکت اصلی و ستاد
                            </h4>
                            <table className="w-full text-right border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                  <th className="py-2.5 px-3 font-bold">شرکت / واحد</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold">کل شاغلین نخبه</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-emerald-800">تطابق پایه (Same Grade)</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-rose-800">پایه سمت پایین‌تر (Down Grade)</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-amber-800">بدون پایه شخصی</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {companySectionBreakdowns.map(c => (
                                  <tr key={c.code} className="hover:bg-slate-50">
                                    <td className="py-2 px-3 font-bold text-slate-800">{c.info.shortName}</td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums font-bold text-slate-900">
                                      {toPersianDigits(c.eliteSummary.totalElitesScope)} نفر
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums font-semibold text-emerald-700">
                                      {toPersianDigits(c.eliteSummary.sameGradeCount)}
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums font-semibold text-rose-700">
                                      {toPersianDigits(c.eliteSummary.downGradeCount)}
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums font-semibold text-amber-800">
                                      {toPersianDigits(c.eliteSummary.noPersonalGradeCount)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-4">
                          {visibleCompanies.map(c => {
                            const isSelectedCompany = modalCompanyCode === c.code;
                            return (
                              <div
                                key={c.code}
                                role={!isCompanyScoped ? 'button' : undefined}
                                tabIndex={!isCompanyScoped ? 0 : undefined}
                                onClick={() => {
                                  if (!isCompanyScoped) {
                                    setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                    setModalSectionManagement('ALL');
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (!isCompanyScoped && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                    setModalSectionManagement('ALL');
                                  }
                                }}
                                className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all text-right flex flex-col ${
                                  !isCompanyScoped ? 'cursor-pointer hover:shadow-md hover:border-indigo-400' : ''
                                } ${isSelectedCompany ? 'border-indigo-500 ring-2 ring-indigo-400/25' : 'border-slate-200'}`}
                              >
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                  <div>
                                    <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      تطابق پایه: {toPersianDigits(c.eliteSummary.sameGradeCount)} | Down Grade: {toPersianDigits(c.eliteSummary.downGradeCount)} | بدون پایه شخصی: {toPersianDigits(c.eliteSummary.noPersonalGradeCount)}
                                    </span>
                                  </div>
                                  <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                    {toPersianDigits(c.eliteSummary.totalElitesScope)} نفر
                                  </span>
                                </div>
                                {renderEliteGradeMatrixTable(c.eliteSummary, true)}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 14C. Elites Demographics (Age, Service Years & Gender) across Main Companies */}
                    {activeSectionModal === 'elites_demographics' && (
                      <div className="space-y-4">
                        {!isCompanyScoped && modalCompanyCode === 'ALL' && (
                          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                              مقایسه شاخص‌های سن، سابقه و جنسیت شاغلین نخبه در چهار شرکت اصلی و ستاد
                            </h4>
                            <table className="w-full text-right border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                  <th className="py-2.5 px-3 font-bold">شرکت / واحد</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold">جمع کل</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-sky-800">مرد</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-rose-800">زن</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-indigo-800">میانگین سن</th>
                                  <th className="py-2.5 px-2.5 text-center font-bold text-teal-800">میانگین سابقه</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {companySectionBreakdowns.map(c => (
                                  <tr key={c.code} className="hover:bg-slate-50">
                                    <td className="py-2 px-3 font-bold text-slate-800">{c.info.shortName}</td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums font-bold text-slate-900">
                                      {toPersianDigits(c.eliteSummary.totalElitesScope)} نفر
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-sky-800 font-semibold">
                                      {toPersianDigits(c.eliteSummary.genderStats.maleCount)} ({toPersianDigits(c.eliteSummary.genderStats.malePct)}٪)
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-rose-800 font-semibold">
                                      {toPersianDigits(c.eliteSummary.genderStats.femaleCount)} ({toPersianDigits(c.eliteSummary.genderStats.femalePct)}٪)
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-indigo-800 font-semibold">
                                      {c.eliteSummary.avgAge !== null ? `${toPersianDigits(c.eliteSummary.avgAge)} سال` : MISSING_DATA_LABEL}
                                    </td>
                                    <td className="py-2 px-2.5 text-center font-vazir-fd tabular-nums text-teal-800 font-semibold">
                                      {c.eliteSummary.avgServiceYears !== null ? `${toPersianDigits(c.eliteSummary.avgServiceYears)} سال` : MISSING_DATA_LABEL}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {visibleCompanies.map(c => {
                            const isSelectedCompany = modalCompanyCode === c.code;
                            return (
                              <div
                                key={c.code}
                                role={!isCompanyScoped ? 'button' : undefined}
                                tabIndex={!isCompanyScoped ? 0 : undefined}
                                onClick={() => {
                                  if (!isCompanyScoped) {
                                    setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                    setModalSectionManagement('ALL');
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (!isCompanyScoped && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                    setModalSectionManagement('ALL');
                                  }
                                }}
                                className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all text-right flex flex-col ${
                                  !isCompanyScoped ? 'cursor-pointer hover:shadow-md hover:border-teal-400' : ''
                                } ${isSelectedCompany ? 'border-teal-500 ring-2 ring-teal-400/25' : 'border-slate-200'}`}
                              >
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                  <div>
                                    <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      میانگین سن: {c.eliteSummary.avgAge !== null ? `${toPersianDigits(c.eliteSummary.avgAge)} سال` : MISSING_DATA_LABEL} | میانگین سابقه: {c.eliteSummary.avgServiceYears !== null ? `${toPersianDigits(c.eliteSummary.avgServiceYears)} سال` : MISSING_DATA_LABEL}
                                    </span>
                                  </div>
                                  <span className={`text-xs px-2.5 py-1 rounded-lg border font-bold ${c.info.bgLight} ${c.info.color}`}>
                                    {toPersianDigits(c.eliteSummary.totalElitesScope)} نفر
                                  </span>
                                </div>
                                {renderEliteDemographicsBlock(c.eliteSummary, true)}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 15. Elites Roster across Main Companies */}
                    {activeSectionModal === 'elites_roster' && (
                      <div className="grid grid-cols-1 gap-4">
                        {visibleCompanies.map(c => {
                          const isSelectedCompany = modalCompanyCode === c.code;
                          return (
                            <div
                              key={c.code}
                              className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 text-right flex flex-col ${
                                isSelectedCompany ? 'border-amber-500 ring-2 ring-amber-400/25' : 'border-slate-200'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-900">{c.info.name}</h4>
                                  <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                    تعداد شاغلین نخبه: {toPersianDigits(c.eliteSummary.totalElitesScope)} نفر
                                  </span>
                                </div>
                                {!isCompanyScoped && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setModalCompanyCode(isSelectedCompany ? 'ALL' : c.code);
                                      setModalSectionManagement('ALL');
                                    }}
                                    className="text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1 rounded-lg transition-colors cursor-pointer"
                                  >
                                    {isSelectedCompany ? 'نمایش همه شرکت‌ها' : 'مشاهده شرکت‌های فرعی'}
                                  </button>
                                )}
                              </div>
                              {renderEliteRosterTable(c.eliteSummary.rosterPositions, true, true)}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Admin prompt button on multi-company view to drill down into any main company's subsidiaries */}
                    {!isCompanyScoped && modalCompanyCode === 'ALL' && (
                      <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs text-emerald-950 font-semibold">
                          <Building2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span>برای مشاهده تفکیک اطلاعات شرکت‌های فرعی و تابعه، یکی از شرکت‌های اصلی زیر را انتخاب کنید:</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {companySectionBreakdowns.map(({ code, info, total, occupied, past10YearsRetirementMatrix: companyPastMatrix, retirement10YearsMatrix: company10Matrix, retirementDeferralRows: companyDeferralRows, veteranConversionSummary: companyVetSummary, eliteSummary: companyEliteSummary }) => {
                            const btnCount =
                              activeSectionModal === 'retirement_past_10_years'
                                ? companyPastMatrix.grandTotal
                                : activeSectionModal === 'retirement_10_years'
                                ? company10Matrix.grandTotal
                                : activeSectionModal === 'retirement_deferrals'
                                ? companyDeferralRows.length
                                : activeSectionModal === 'occupants_demographics'
                                ? occupied
                                : (activeSectionModal === 'veteran_conversions' || activeSectionModal === 'veteran_demographics')
                                ? companyVetSummary.totalCount
                                : (activeSectionModal === 'elites_overview' || activeSectionModal === 'elites_families' || activeSectionModal === 'elites_grades' || activeSectionModal === 'elites_demographics' || activeSectionModal === 'elites_roster')
                                ? companyEliteSummary.totalElitesScope
                                : total;
                            return (
                              <button
                                key={code}
                                type="button"
                                onClick={() => {
                                  setModalCompanyCode(code);
                                  setModalSectionManagement('ALL');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-700 hover:text-white text-emerald-900 border border-emerald-300 text-xs font-bold transition-colors cursor-pointer"
                              >
                                {info.shortName} ({toPersianDigits(btnCount)})
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Subsidiary & Affiliate Companies Breakdown inside Section Modal */}
                    {effectiveSectionCompany && (
                      modalSubsidiaries.length === 0 ? (
                        (activeSectionModal === 'retirement_past_10_years' || activeSectionModal === 'retirement_10_years' || activeSectionModal === 'retirement_deferrals' || activeSectionModal === 'occupants_demographics' || activeSectionModal === 'veteran_conversions' || activeSectionModal === 'veteran_demographics' || activeSectionModal === 'elites_overview' || activeSectionModal === 'elites_families' || activeSectionModal === 'elites_grades' || activeSectionModal === 'elites_demographics' || activeSectionModal === 'elites_roster') && (
                          <div className="bg-white rounded-2xl border border-rose-200 p-5 text-center text-xs text-slate-600 shadow-xs">
                            {activeSectionModal === 'retirement_deferrals'
                              ? `در شرکت‌های فرعی و تابعه ${COMPANIES[effectiveSectionCompany].name}، شاغلی با مجوز تعویق بازنشستگی ثبت نشده است.`
                              : activeSectionModal === 'occupants_demographics'
                              ? `در شرکت‌های فرعی و تابعه ${COMPANIES[effectiveSectionCompany].name}، سمت دارای شاغلی ثبت نشده است.`
                              : (activeSectionModal === 'veteran_conversions' || activeSectionModal === 'veteran_demographics')
                              ? `در شرکت‌های فرعی و تابعه ${COMPANIES[effectiveSectionCompany].name}، شاغل تبدیل وضعیت یافته با شرایط ایثارگری ثبت نشده است.`
                              : (activeSectionModal === 'elites_overview' || activeSectionModal === 'elites_families' || activeSectionModal === 'elites_grades' || activeSectionModal === 'elites_demographics' || activeSectionModal === 'elites_roster')
                              ? `در شرکت‌های فرعی و تابعه ${COMPANIES[effectiveSectionCompany].name}، شاغل نخبه‌ای ثبت نشده است.`
                              : activeSectionModal === 'retirement_past_10_years'
                              ? `در شرکت‌های فرعی و تابعه ${COMPANIES[effectiveSectionCompany].name}، بازنشسته‌ای در بازه ۱۰ سال گذشته (۱۳۹۴ تا ۱۴۰۴) ثبت نشده است.`
                              : `در شرکت‌های فرعی و تابعه ${COMPANIES[effectiveSectionCompany].name}، شاغلی با موعد بازنشستگی تا ۱۰ سال آینده ثبت نشده است.`}
                          </div>
                        )
                      ) : (
                      <div className="bg-white rounded-2xl border border-emerald-200 p-4 sm:p-5 shadow-xs space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Building2 className="w-5 h-5 text-emerald-700 shrink-0" />
                            <div>
                              <h4 className="text-sm sm:text-base font-bold text-slate-900">
                                اطلاعات شرکت‌های فرعی و تابعه ({COMPANIES[effectiveSectionCompany].name})
                              </h4>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {activeSectionModal === 'retirement_past_10_years'
                                  ? `نمایش ${toPersianDigits(modalSubsidiaries.length)} شرکت فرعی / واحد تابعه دارای بازنشسته در ۱۰ سال گذشته (۱۳۹۴ تا ۱۴۰۴)`
                                  : activeSectionModal === 'retirement_10_years'
                                  ? `نمایش ${toPersianDigits(modalSubsidiaries.length)} شرکت فرعی / واحد تابعه دارای بازنشستگی تا ۱۰ سال آینده`
                                  : activeSectionModal === 'retirement_deferrals'
                                  ? `نمایش ${toPersianDigits(modalSubsidiaries.length)} شرکت فرعی / واحد تابعه دارای شاغل با مجوز تعویق بازنشستگی`
                                  : activeSectionModal === 'occupants_demographics'
                                  ? `نمایش ${toPersianDigits(modalSubsidiaries.length)} شرکت فرعی / واحد تابعه دارای شاغل`
                                  : (activeSectionModal === 'veteran_conversions' || activeSectionModal === 'veteran_demographics')
                                  ? `نمایش ${toPersianDigits(modalSubsidiaries.length)} شرکت فرعی / واحد تابعه دارای شاغل تبدیل وضعیت یافته با شرایط ایثارگری`
                                  : (activeSectionModal === 'elites_overview' || activeSectionModal === 'elites_families' || activeSectionModal === 'elites_grades' || activeSectionModal === 'elites_demographics' || activeSectionModal === 'elites_roster')
                                  ? `نمایش ${toPersianDigits(modalSubsidiaries.length)} شرکت فرعی / واحد تابعه دارای شاغل نخبه`
                                  : `نمایش تفکیکی شاخص‌های این بخش در ${toPersianDigits(modalSubsidiaries.length)} شرکت فرعی / واحد تابعه زیرمجموعه`}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-vazir-fd px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                            {toPersianDigits(modalSubsidiaries.length)} شرکت فرعی و تابعه
                          </span>
                        </div>

                        {/* Subsidiary Selector Bar */}
                        <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                          <button
                            type="button"
                            onClick={() => setModalSectionManagement('ALL')}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                              modalSectionManagement === 'ALL'
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            همه شرکت‌های فرعی و تابعه ({toPersianDigits(modalSubsidiaries.length)})
                          </button>
                          {modalSubsidiaries.map(sub => {
                            const subCount =
                              activeSectionModal === 'retirement_past_10_years'
                                ? sub.past10YearsRetirementMatrix.grandTotal
                                : activeSectionModal === 'retirement_10_years'
                                ? sub.retirement10YearsMatrix.grandTotal
                                : activeSectionModal === 'retirement_deferrals'
                                ? sub.retirementDeferralRows.length
                                : activeSectionModal === 'occupants_demographics'
                                ? sub.occupied
                                : (activeSectionModal === 'veteran_conversions' || activeSectionModal === 'veteran_demographics')
                                ? sub.veteranConversionSummary.totalCount
                                : (activeSectionModal === 'elites_overview' || activeSectionModal === 'elites_families' || activeSectionModal === 'elites_grades' || activeSectionModal === 'elites_demographics' || activeSectionModal === 'elites_roster')
                                ? sub.eliteSummary.totalElitesScope
                                : sub.total;
                            return (
                              <button
                                key={sub.name}
                                type="button"
                                onClick={() => setModalSectionManagement(modalSectionManagement === sub.name ? 'ALL' : sub.name)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                                  modalSectionManagement === sub.name
                                    ? 'bg-emerald-700 text-white border-emerald-700'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                <span>{sub.name}</span>
                                <span className={`text-[10px] font-vazir-fd px-1.5 py-0.2 rounded ${
                                  modalSectionManagement === sub.name ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {toPersianDigits(subCount)}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Section 1: Plans by Subsidiary */}
                        {activeSectionModal === 'plans' && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3">
                                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500">
                                      دارای برنامه جذب مصوب: {toPersianDigits(sub.plannedTotal)} از {toPersianDigits(sub.total)} سمت
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold shrink-0">
                                    {toPersianDigits(sub.total)} سمت
                                  </span>
                                </div>
                                <div className="space-y-1.5">
                                  {[...sub.plans].sort((a, b) => b.count - a.count).map(({ plan, count, color }) => {
                                    const pct = sub.plannedTotal > 0 ? Math.round((count / sub.plannedTotal) * 100) : 0;
                                    return (
                                      <div key={plan} className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-white border border-slate-100">
                                        <div className="flex items-center gap-2 min-w-0">
                                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                                          <span className="truncate font-medium text-slate-700">{plan}</span>
                                        </div>
                                        <div className="font-vazir-fd font-bold shrink-0">
                                          <span className={count > 0 ? 'text-slate-900' : 'text-slate-400'}>{toPersianDigits(count)}</span>
                                          <span className="text-[10px] text-slate-500 font-medium mr-1">({toPersianDigits(pct)}٪)</span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/70 flex justify-between">
                                  <span>بدون برنامه جذب / سایر: <strong className="font-vazir-fd text-slate-700">{toPersianDigits(sub.unplannedCount)}</strong></span>
                                  <span>شاغل: <strong className="font-vazir-fd text-emerald-700">{toPersianDigits(sub.occupied)}</strong> | بلاتصدی: <strong className="font-vazir-fd text-rose-700">{toPersianDigits(sub.vacant)}</strong></span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 2: Degrees by Subsidiary */}
                        {activeSectionModal === 'degrees' && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3.5">
                                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500">مجموع: {toPersianDigits(sub.total)} سمت سازمانی</span>
                                  </div>
                                  <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded-lg bg-purple-100 text-purple-900 border border-purple-200 font-bold shrink-0">
                                    {toPersianDigits(sub.total)} سمت
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-purple-600" />
                                    <span>مقطع تحصیلی مبنا:</span>
                                  </div>
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {sub.baseDegrees.map(({ degree, count }) => {
                                      const pct = sub.total > 0 ? Math.round((count / sub.total) * 100) : 0;
                                      return (
                                        <div key={degree} className="p-2 rounded-xl bg-white border border-purple-100 text-center">
                                          <div className="text-[11px] font-bold text-purple-950">{degree}</div>
                                          <div className="text-base font-bold font-vazir-fd text-purple-800 mt-0.5">{toPersianDigits(count)}</div>
                                          <div className="text-[10px] font-vazir-fd text-purple-600">({toPersianDigits(pct)}٪)</div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="pt-2 border-t border-slate-200/70 space-y-2">
                                  <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-indigo-600" />
                                    <span>مقطع تحصیلی جایگزین:</span>
                                  </div>
                                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                    {sub.altDegreesList.map(({ degree, count }) => {
                                      const pct = sub.total > 0 ? Math.round((count / sub.total) * 100) : 0;
                                      return (
                                        <div key={degree} className={`p-2 rounded-xl text-center border ${
                                          degree === 'فاقد جایگزین' ? 'bg-white border-slate-200' : 'bg-indigo-50/70 border-indigo-100'
                                        }`}>
                                          <div className="text-[10px] font-semibold text-slate-700">{degree}</div>
                                          <div className="text-sm font-bold font-vazir-fd text-indigo-800 mt-0.5">{toPersianDigits(count)}</div>
                                          <div className="text-[10px] font-vazir-fd text-slate-500">({toPersianDigits(pct)}٪)</div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 3: Work Conditions by Subsidiary */}
                        {activeSectionModal === 'work_conditions' && (
                          <div className="space-y-4">
                            {modalSectionManagement === 'ALL' && (
                              <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white">
                                <table className="w-full text-right border-collapse text-xs">
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                      <th className="py-2.5 px-3 font-bold">شرکت فرعی / واحد تابعه</th>
                                      <th className="py-2.5 px-3 text-center font-bold">کل سمت‌ها</th>
                                      <th className="py-2.5 px-3 text-center font-bold text-blue-800">اقماری / عملیاتی</th>
                                      <th className="py-2.5 px-3 text-center font-bold text-slate-700">ساکن</th>
                                      <th className="py-2.5 px-3 text-center font-bold text-amber-800">نوبتکار (شیفتی)</th>
                                      <th className="py-2.5 px-3 text-center font-bold text-emerald-800">روزکار (اداری / عادی)</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 font-vazir-fd">
                                    {visibleSubsidiaries.map(sub => (
                                      <tr key={sub.name} className="hover:bg-slate-50">
                                        <td className="py-2.5 px-3 font-bold text-slate-900 font-sans">{sub.name}</td>
                                        <td className="py-2.5 px-3 text-center font-bold text-slate-900">{toPersianDigits(sub.total)}</td>
                                        <td className="py-2.5 px-3 text-center font-semibold text-blue-800">
                                          {toPersianDigits(sub.rotational)} ({toPersianDigits(sub.total > 0 ? Math.round((sub.rotational / sub.total) * 100) : 0)}٪)
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-semibold text-slate-700">
                                          {toPersianDigits(sub.resident)} ({toPersianDigits(sub.total > 0 ? Math.round((sub.resident / sub.total) * 100) : 0)}٪)
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-semibold text-amber-700">
                                          {toPersianDigits(sub.shiftWork)} ({toPersianDigits(sub.total > 0 ? Math.round((sub.shiftWork / sub.total) * 100) : 0)}٪)
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-semibold text-emerald-700">
                                          {toPersianDigits(sub.dayWork)} ({toPersianDigits(sub.total > 0 ? Math.round((sub.dayWork / sub.total) * 100) : 0)}٪)
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {visibleSubsidiaries.map(sub => (
                                <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3">
                                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded bg-white border border-slate-200 font-bold text-slate-700 shrink-0">
                                      {toPersianDigits(sub.total)} سمت
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2.5 text-center">
                                    <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                                      <div className="text-[11px] font-semibold text-blue-900">اقماری / عملیاتی</div>
                                      <div className="text-lg font-bold font-vazir-fd text-blue-800 mt-0.5">{toPersianDigits(sub.rotational)}</div>
                                      <div className="text-[10px] font-vazir-fd text-blue-600">{toPersianDigits(sub.total > 0 ? Math.round((sub.rotational / sub.total) * 100) : 0)}٪</div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                                      <div className="text-[11px] font-semibold text-slate-700">ساکن</div>
                                      <div className="text-lg font-bold font-vazir-fd text-slate-800 mt-0.5">{toPersianDigits(sub.resident)}</div>
                                      <div className="text-[10px] font-vazir-fd text-slate-500">{toPersianDigits(sub.total > 0 ? Math.round((sub.resident / sub.total) * 100) : 0)}٪</div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                                      <div className="text-[11px] font-semibold text-amber-900">نوبتکار (شیفتی)</div>
                                      <div className="text-lg font-bold font-vazir-fd text-amber-800 mt-0.5">{toPersianDigits(sub.shiftWork)}</div>
                                      <div className="text-[10px] font-vazir-fd text-amber-700">{toPersianDigits(sub.total > 0 ? Math.round((sub.shiftWork / sub.total) * 100) : 0)}٪</div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                                      <div className="text-[11px] font-semibold text-emerald-900">روزکار (اداری / عادی)</div>
                                      <div className="text-lg font-bold font-vazir-fd text-emerald-800 mt-0.5">{toPersianDigits(sub.dayWork)}</div>
                                      <div className="text-[10px] font-vazir-fd text-emerald-700">{toPersianDigits(sub.total > 0 ? Math.round((sub.dayWork / sub.total) * 100) : 0)}٪</div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Section 4: Gender by Subsidiary */}
                        {activeSectionModal === 'gender' && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3.5">
                                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500">
                                      کل سمت‌ها: {toPersianDigits(sub.total)} | شاغلین: {toPersianDigits(sub.occupied)}
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded-lg bg-purple-100 text-purple-900 border border-purple-200 font-bold shrink-0">
                                    {toPersianDigits(sub.total)} سمت
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-purple-600" />
                                    <span>کلیه سمت‌های سازمان ({toPersianDigits(sub.total)} سمت):</span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-2 text-center">
                                    <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                                      <div className="text-[11px] font-semibold text-blue-900">مرد</div>
                                      <div className="text-lg font-bold font-vazir-fd text-blue-800">{toPersianDigits(sub.posMale)}</div>
                                      <div className="text-[10px] font-vazir-fd text-blue-600">
                                        {toPersianDigits(sub.total > 0 ? Math.round((sub.posMale / sub.total) * 100) : 0)}٪
                                      </div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                                      <div className="text-[11px] font-semibold text-rose-900">زن</div>
                                      <div className="text-lg font-bold font-vazir-fd text-rose-800">{toPersianDigits(sub.posFemale)}</div>
                                      <div className="text-[10px] font-vazir-fd text-rose-600">
                                        {toPersianDigits(sub.total > 0 ? Math.round((sub.posFemale / sub.total) * 100) : 0)}٪
                                      </div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                                      <div className="text-[11px] font-semibold text-emerald-900">زن یا مرد</div>
                                      <div className="text-lg font-bold font-vazir-fd text-emerald-800">{toPersianDigits(sub.posAny)}</div>
                                      <div className="text-[10px] font-vazir-fd text-emerald-600">
                                        {toPersianDigits(sub.total > 0 ? Math.round((sub.posAny / sub.total) * 100) : 0)}٪
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="pt-2 border-t border-slate-200/70 space-y-2">
                                  <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-indigo-600" />
                                    <span>کلیه شاغلین ({toPersianDigits(sub.occupied)} شاغل):</span>
                                  </div>
                                  <div className={`grid gap-2 text-center ${sub.occUnspecified > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                                    <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200">
                                      <div className="text-[11px] font-semibold text-sky-900">شاغلین مرد</div>
                                      <div className="text-lg font-bold font-vazir-fd text-sky-800">{toPersianDigits(sub.occMale)}</div>
                                      <div className="text-[10px] font-vazir-fd text-sky-700">
                                        {toPersianDigits(sub.occupied > 0 ? Math.round((sub.occMale / sub.occupied) * 100) : 0)}٪
                                      </div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-pink-50 border border-pink-200">
                                      <div className="text-[11px] font-semibold text-pink-900">شاغلین زن</div>
                                      <div className="text-lg font-bold font-vazir-fd text-pink-800">{toPersianDigits(sub.occFemale)}</div>
                                      <div className="text-[10px] font-vazir-fd text-pink-700">
                                        {toPersianDigits(sub.occupied > 0 ? Math.round((sub.occFemale / sub.occupied) * 100) : 0)}٪
                                      </div>
                                    </div>
                                    {sub.occUnspecified > 0 && (
                                      <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                                        <div className="text-[11px] font-semibold text-slate-700">{MISSING_DATA_LABEL}</div>
                                        <div className="text-lg font-bold font-vazir-fd text-slate-800">{toPersianDigits(sub.occUnspecified)}</div>
                                        <div className="text-[10px] font-vazir-fd text-slate-500">
                                          {toPersianDigits(sub.occupied > 0 ? Math.round((sub.occUnspecified / sub.occupied) * 100) : 0)}٪
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 5: Provinces by Subsidiary */}
                        {activeSectionModal === 'provinces' && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3">
                                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500">
                                      {toPersianDigits(sub.provinces.length)} استان فعال | مجموع: {toPersianDigits(sub.total)} سمت (شاغل: {toPersianDigits(sub.occupied)} | بلاتصدی: {toPersianDigits(sub.vacant)})
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold shrink-0">
                                    {toPersianDigits(sub.total)} سمت
                                  </span>
                                </div>

                                {sub.provinces.length === 0 ? (
                                  <div className="py-5 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-100">
                                    هیچ استان دارای سمت فعالی ثبت نشده است.
                                  </div>
                                ) : (
                                  <div className="rounded-xl border border-slate-200 overflow-hidden bg-white max-h-72 overflow-y-auto">
                                    <table className="w-full text-right border-collapse text-xs">
                                      <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                        <tr>
                                          <th className="py-2 px-3 font-bold">استان</th>
                                          <th className="py-2 px-2 text-center font-bold">کل سمت‌ها</th>
                                          <th className="py-2 px-2 text-center font-bold text-emerald-800">شاغلین</th>
                                          <th className="py-2 px-2 text-center font-bold text-rose-800">بلاتصدی</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {sub.provinces.map((prov, idx) => (
                                          <tr key={prov.province} className="hover:bg-slate-50">
                                            <td className="py-2 px-3 font-semibold text-slate-800">
                                              <span className="text-[10px] font-vazir-fd text-slate-400 ml-1.5">{toPersianDigits(idx + 1)}.</span>
                                              {prov.province}
                                            </td>
                                            <td className="py-2 px-2 text-center font-vazir-fd font-bold text-slate-900">{toPersianDigits(prov.total)}</td>
                                            <td className={`py-2 px-2 text-center font-vazir-fd font-semibold ${prov.occupied > 0 ? 'text-emerald-700' : 'text-slate-400'}`}>
                                              {toPersianDigits(prov.occupied)}
                                            </td>
                                            <td className={`py-2 px-2 text-center font-vazir-fd font-semibold ${prov.vacant > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                                              {toPersianDigits(prov.vacant)}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 6: Employment Type by Subsidiary */}
                        {activeSectionModal === 'employment_type' && (
                          <div className="space-y-4">
                            {modalSectionManagement === 'ALL' && (
                              <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white">
                                <table className="w-full text-right border-collapse text-xs">
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                      <th className="py-2.5 px-3 font-bold">شرکت فرعی / واحد تابعه</th>
                                      <th className="py-2.5 px-2.5 text-center font-bold whitespace-nowrap">کل شاغلین</th>
                                      {EMPLOYMENT_TYPES.map(type => (
                                        <th key={type} className="py-2.5 px-2 text-center font-bold whitespace-nowrap">{type}</th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 font-vazir-fd">
                                    {visibleSubsidiaries.map(sub => (
                                      <tr key={sub.name} className="hover:bg-slate-50">
                                        <td className="py-2.5 px-3 font-bold text-slate-900 font-sans">{sub.name}</td>
                                        <td className="py-2.5 px-2.5 text-center font-bold text-slate-900">{toPersianDigits(sub.occupied)}</td>
                                        {sub.employmentTypes.map(({ type, count }) => {
                                          const pct = sub.occupied > 0 ? Math.round((count / sub.occupied) * 100) : 0;
                                          return (
                                            <td key={type} className="py-2.5 px-2 text-center whitespace-nowrap">
                                              <span className={count > 0 ? 'font-bold text-teal-700' : 'text-slate-400'}>
                                                {toPersianDigits(count)}
                                              </span>
                                              {count > 0 && (
                                                <span className="text-[10px] text-slate-500 mr-1">({toPersianDigits(pct)}٪)</span>
                                              )}
                                            </td>
                                          );
                                        })}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {visibleSubsidiaries.map(sub => (
                                <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3">
                                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                                    <div>
                                      <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                      <span className="text-[11px] text-slate-500">تعداد شاغلین: {toPersianDigits(sub.occupied)} نفر</span>
                                    </div>
                                    <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded bg-teal-100 text-teal-900 border border-teal-200 font-bold shrink-0">
                                      {toPersianDigits(sub.occupied)} شاغل
                                    </span>
                                  </div>
                                  <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                                    <table className="w-full text-right border-collapse text-xs">
                                      <thead>
                                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                          <th className="py-2 px-3 font-bold">رابطه استخدامی</th>
                                          <th className="py-2 px-2 text-center font-bold">تعداد</th>
                                          <th className="py-2 px-2 text-center font-bold">درصد</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {sub.employmentTypes.map(({ type, count }) => {
                                          const pct = sub.occupied > 0 ? Math.round((count / sub.occupied) * 100) : 0;
                                          return (
                                            <tr key={type} className="hover:bg-slate-50">
                                              <td className="py-2 px-3 font-medium text-slate-800">{type}</td>
                                              <td className={`py-2 px-2 text-center font-vazir-fd font-bold ${count > 0 ? 'text-teal-700' : 'text-slate-400'}`}>
                                                {toPersianDigits(count)}
                                              </td>
                                              <td className="py-2 px-2 text-center font-vazir-fd text-[11px] text-slate-600">
                                                {toPersianDigits(pct)}٪
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Section 6B: Hiring Type by Subsidiary */}
                        {activeSectionModal === 'hiring_type' && (
                          <div className="space-y-4">
                            {modalSectionManagement === 'ALL' && (
                              <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white">
                                <table className="w-full text-right border-collapse text-xs">
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                                      <th className="py-2.5 px-3 font-bold">شرکت فرعی / واحد تابعه</th>
                                      <th className="py-2.5 px-2.5 text-center font-bold whitespace-nowrap">کل شاغلین</th>
                                      {allHiringTypeCategories.map(type => (
                                        <th key={type} className="py-2.5 px-2 text-center font-bold whitespace-nowrap">{type}</th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 font-vazir-fd">
                                    {visibleSubsidiaries.map(sub => (
                                      <tr key={sub.name} className="hover:bg-slate-50">
                                        <td className="py-2.5 px-3 font-bold text-slate-900 font-sans">{sub.name}</td>
                                        <td className="py-2.5 px-2.5 text-center font-bold text-slate-900">{toPersianDigits(sub.occupied)}</td>
                                        {sub.hiringTypes.map(({ type, count }) => {
                                          const pct = sub.occupied > 0 ? Math.round((count / sub.occupied) * 100) : 0;
                                          return (
                                            <td key={type} className="py-2.5 px-2 text-center whitespace-nowrap">
                                              <span className={count > 0 ? 'font-bold text-sky-700' : 'text-slate-400'}>
                                                {toPersianDigits(count)}
                                              </span>
                                              {count > 0 && (
                                                <span className="text-[10px] text-slate-500 mr-1">({toPersianDigits(pct)}٪)</span>
                                              )}
                                            </td>
                                          );
                                        })}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {visibleSubsidiaries.map(sub => (
                                <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3">
                                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                                    <div>
                                      <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                      <span className="text-[11px] text-slate-500">تعداد شاغلین: {toPersianDigits(sub.occupied)} نفر</span>
                                    </div>
                                    <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded bg-sky-100 text-sky-900 border border-sky-200 font-bold shrink-0">
                                      {toPersianDigits(sub.occupied)} شاغل
                                    </span>
                                  </div>
                                  <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                                    <table className="w-full text-right border-collapse text-xs">
                                      <thead>
                                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                          <th className="py-2 px-3 font-bold">نوع استخدام</th>
                                          <th className="py-2 px-2 text-center font-bold">تعداد</th>
                                          <th className="py-2 px-2 text-center font-bold">درصد</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {sub.hiringTypes.map(({ type, count }) => {
                                          const pct = sub.occupied > 0 ? Math.round((count / sub.occupied) * 100) : 0;
                                          return (
                                            <tr key={type} className="hover:bg-slate-50">
                                              <td className="py-2 px-3 font-medium text-slate-800">{type}</td>
                                              <td className={`py-2 px-2 text-center font-vazir-fd font-bold ${count > 0 ? 'text-sky-700' : 'text-slate-400'}`}>
                                                {toPersianDigits(count)}
                                              </td>
                                              <td className="py-2 px-2 text-center font-vazir-fd text-[11px] text-slate-600">
                                                {toPersianDigits(pct)}٪
                                              </td>
                                            </tr>
                                          );
                                        })}
                                        {sub.missingHiringTypeCount > 0 && (
                                          <tr className="bg-slate-50/70">
                                            <td className="py-2 px-3 font-medium text-slate-500">{MISSING_DATA_LABEL}</td>
                                            <td className="py-2 px-2 text-center font-vazir-fd font-bold text-slate-600">
                                              {toPersianDigits(sub.missingHiringTypeCount)}
                                            </td>
                                            <td className="py-2 px-2 text-center font-vazir-fd text-[11px] text-slate-500">
                                              {toPersianDigits(sub.occupied > 0 ? Math.round((sub.missingHiringTypeCount / sub.occupied) * 100) : 0)}٪
                                            </td>
                                          </tr>
                                        )}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Section 7: Grades by Subsidiary */}
                        {activeSectionModal === 'grades' && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3">
                                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500">
                                      کل سمت‌ها: {toPersianDigits(sub.total)} | شاغل: {toPersianDigits(sub.occupied)} | بلاتصدی: {toPersianDigits(sub.vacant)}
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded-lg bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold shrink-0">
                                    {toPersianDigits(sub.total)} سمت
                                  </span>
                                </div>

                                <div className="rounded-xl border border-slate-200 overflow-hidden bg-white max-h-72 overflow-y-auto">
                                  <table className="w-full text-right border-collapse text-xs">
                                    <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                      <tr>
                                        <th className="py-2 px-3 font-bold">پایه سمت</th>
                                        <th className="py-2 px-2 text-center font-bold">کل</th>
                                        <th className="py-2 px-2 text-center font-bold text-emerald-800">شاغل</th>
                                        <th className="py-2 px-2 text-center font-bold text-indigo-800">پایه شخصی</th>
                                        <th className="py-2 px-2 text-center font-bold text-rose-800">بلاتصدی</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {sub.grades.filter(g => g.total > 0 || g.personalOccupied > 0).map(g => {
                                        const isNoPersonalRow = g.gradeEn === 'بدون پایه شخصی';
                                        return (
                                          <tr key={g.gradeEn} className={`hover:bg-slate-50 ${isNoPersonalRow ? 'bg-amber-50/45 border-t border-amber-200/80' : ''}`}>
                                            <td className="py-1.5 px-3 font-bold text-slate-800 font-vazir-fd">
                                              {isNoPersonalRow ? (
                                                <span className="text-amber-900">بدون پایه شخصی</span>
                                              ) : g.gradeEn === MISSING_DATA_LABEL ? MISSING_DATA_LABEL : `پایه ${formatPositionGrade(g.gradeEn)}`}
                                            </td>
                                            <td className={`py-1.5 px-2 text-center font-vazir-fd font-bold ${!isNoPersonalRow && g.total > 0 ? 'text-slate-900' : 'text-slate-400 font-normal'}`}>
                                              {isNoPersonalRow && g.total === 0 ? '—' : toPersianDigits(g.total)}
                                            </td>
                                            <td className={`py-1.5 px-2 text-center font-vazir-fd font-semibold ${!isNoPersonalRow && g.occupied > 0 ? 'text-emerald-700' : 'text-slate-400 font-normal'}`}>
                                              {isNoPersonalRow && g.occupied === 0 ? '—' : toPersianDigits(g.occupied)}
                                            </td>
                                            <td className={`py-1.5 px-2 text-center font-vazir-fd font-semibold ${g.personalOccupied > 0 ? (isNoPersonalRow ? 'text-amber-700 font-bold' : 'text-indigo-700') : 'text-slate-400 font-normal'}`}>
                                              {toPersianDigits(g.personalOccupied)}
                                            </td>
                                            <td className={`py-1.5 px-2 text-center font-vazir-fd font-semibold ${!isNoPersonalRow && g.vacant > 0 ? 'text-rose-600' : 'text-slate-400 font-normal'}`}>
                                              {isNoPersonalRow && g.vacant === 0 ? '—' : toPersianDigits(g.vacant)}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                                  <div className="flex items-center justify-between rounded-lg bg-white border border-amber-200/80 px-2.5 py-1.5">
                                    <span dir="ltr" className="font-sans font-bold text-emerald-700 text-[11px]">Same Grade</span>
                                    <span className="font-vazir-fd font-extrabold text-emerald-700">{toPersianDigits(sub.gradeAlignment.sameGradeCount)} نفر</span>
                                  </div>
                                  <div className="flex items-center justify-between rounded-lg bg-white border border-rose-200/80 px-2.5 py-1.5">
                                    <span dir="ltr" className="font-sans font-bold text-rose-700 text-[11px]">Down Grade</span>
                                    <span className="font-vazir-fd font-extrabold text-rose-700">{toPersianDigits(sub.gradeAlignment.downGradeCount)} نفر</span>
                                  </div>
                                  <div className="flex items-center justify-between rounded-lg bg-white border border-slate-200 px-2.5 py-1.5">
                                    <span className="font-bold text-amber-900 text-[11px]">بدون پایه شخصی</span>
                                    <span className="font-vazir-fd font-extrabold text-amber-700">{toPersianDigits(sub.gradeAlignment.noPersonalGradeCount)} نفر</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 8: Post Types by Subsidiary */}
                        {activeSectionModal === 'post_types' && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3">
                                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500">
                                      {toPersianDigits(sub.postTypes.length)} گروه کد | مجموع: {toPersianDigits(sub.total)} سمت
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-vazir-fd px-2 py-0.5 rounded-lg bg-purple-100 text-purple-900 border border-purple-200 font-bold shrink-0">
                                    {toPersianDigits(sub.total)} سمت
                                  </span>
                                </div>

                                <div className="rounded-xl border border-slate-200 overflow-hidden bg-white max-h-72 overflow-y-auto">
                                  <table className="w-full text-right border-collapse text-xs">
                                    <thead className="sticky top-0 bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                      <tr>
                                        <th className="py-2 px-3 font-bold">کد / عنوان نوع سمت</th>
                                        <th className="py-2 px-2 text-center font-bold">تعداد</th>
                                        <th className="py-2 px-2 text-center font-bold">درصد</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {sub.postTypes.map(pt => {
                                        const pct = sub.total > 0 ? Math.round((pt.count / sub.total) * 100) : 0;
                                        return (
                                          <tr key={pt.code} className="hover:bg-slate-50">
                                            <td className="py-2 px-3 font-medium text-slate-800 flex items-center gap-2">
                                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: pt.color }} />
                                              <span>{pt.label}</span>
                                            </td>
                                            <td className="py-2 px-2 text-center font-vazir-fd font-bold text-purple-800">
                                              {toPersianDigits(pt.count)}
                                            </td>
                                            <td className="py-2 px-2 text-center font-vazir-fd text-[11px] text-slate-600">
                                              {toPersianDigits(pct)}٪
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}


                        {/* Section 9: Retirement (Past 10 Years 1394-1404 & Future 10 Years) by Subsidiary */}
                        {(activeSectionModal === 'retirement_past_10_years' ||
                          activeSectionModal === 'retirement_10_years') && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => {
                              const subMatrix =
                                activeSectionModal === 'retirement_past_10_years'
                                  ? sub.past10YearsRetirementMatrix
                                  : sub.retirement10YearsMatrix;
                              const subAccent: 'indigo' | 'blue' =
                                activeSectionModal === 'retirement_past_10_years'
                                  ? 'indigo'
                                  : 'blue';
                              const subHorizonLabel =
                                activeSectionModal === 'retirement_past_10_years'
                                  ? 'بازنشستگان ۱۰ سال گذشته (۱۳۹۴ تا ۱۴۰۴)'
                                  : 'بازنشستگان ۱۰ سال آینده';
                              return (
                              <div
                                key={sub.name}
                                className="lg:col-span-2 bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col"
                              >
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500">
                                      {subHorizonLabel}: {toPersianDigits(subMatrix.grandTotal)} نفر
                                    </span>
                                  </div>
                                  <span className={`text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full border font-bold shrink-0 ${
                                    subAccent === 'indigo'
                                      ? 'bg-indigo-100 text-indigo-900 border-indigo-200'
                                      : 'bg-blue-100 text-blue-900 border-blue-200'
                                  }`}>
                                    {toPersianDigits(subMatrix.grandTotal)} نفر
                                  </span>
                                </div>

                                {renderRetirementYearMatrix(
                                  subMatrix,
                                  subAccent,
                                  'جمع کل',
                                  `موردی برای ${subHorizonLabel} ثبت نشده است.`,
                                  'max-h-72'
                                )}
                              </div>
                              );
                            })}
                          </div>
                        )}


                        {/* Section 10: Retirement Deferrals by Subsidiary */}
                        {activeSectionModal === 'retirement_deferrals' && (
                          <div className="grid grid-cols-1 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col">
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500">
                                      شاغلین دارای مجوز تعویق بازنشستگی: {toPersianDigits(sub.retirementDeferralRows.length)} نفر
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 font-bold shrink-0">
                                    {toPersianDigits(sub.retirementDeferralRows.length)} نفر
                                  </span>
                                </div>

                                <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white max-h-72 overflow-y-auto flex-1">
                                  <table className="w-full text-right border-collapse text-xs">
                                    <thead className="sticky top-0 z-10 bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                                      <tr>
                                        <th className="py-2 px-3 font-bold">خانواده شغلی</th>
                                        <th className="py-2 px-2.5 text-center font-bold">پایه سمت</th>
                                        <th className="py-2 px-2.5 text-center font-bold">مدت زمان تعویق بازنشستگی</th>
                                        <th className="py-2 px-2.5 text-center font-bold">موعد بازنشستگی عادی شاغل</th>
                                        <th className="py-2 px-2.5 text-center font-bold">موعد بازنشستگی شاغل با احتساب مجوز تعویق بازنشستگی</th>
                                        <th className="py-2 px-2.5 text-center font-bold">تعداد دفعات تعویق بازنشستگی</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {sub.retirementDeferralRows.map(row => (
                                        <tr key={row.id} className="hover:bg-amber-50/40 transition-colors">
                                          <td className="py-2 px-3 font-semibold text-slate-800">{row.familyName}</td>
                                          <td className="py-2 px-2.5 text-center font-vazir-fd font-bold text-slate-800 whitespace-nowrap">
                                            <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px]">
                                              {row.gradeLabel}
                                            </span>
                                          </td>
                                          <td className="py-2 px-2.5 text-center font-vazir-fd whitespace-nowrap">
                                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200/80 font-bold text-[11px]">
                                              {row.deferralDuration}
                                            </span>
                                          </td>
                                          <td className="py-2 px-2.5 text-center font-vazir-fd text-slate-600 font-medium whitespace-nowrap">
                                            {row.normalRetirementDate}
                                          </td>
                                          <td className="py-2 px-2.5 text-center font-vazir-fd whitespace-nowrap">
                                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold text-[11px]">
                                              {row.deferredRetirementDate}
                                            </span>
                                          </td>
                                          <td className="py-2 px-2.5 text-center font-vazir-fd whitespace-nowrap">
                                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200/80 font-bold text-[11px]">
                                              {row.deferralCountText}
                                            </span>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}


                        {/* Section 11: Education Matrix by Subsidiary */}
                        {activeSectionModal === 'education_matrix' && (eduMatrixViewMode === 'BOTH' || eduMatrixViewMode === 'COMPANIES') && (
                          <div className="grid grid-cols-1 gap-4">
                            {visibleSubsidiaries.map(sub => {
                              const subMatrix = modalFamilyCode === 'ALL'
                                ? sub.educationMatrix
                                : buildEducationMatrix(
                                    dashboardPositions.filter(
                                      p =>
                                        p.company === effectiveSectionCompany &&
                                        getSubsidiaryName(p) === sub.name &&
                                        p.jobFamilyCode === modalFamilyCode
                                    )
                                  );
                              return (
                                <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col">
                                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                    <div>
                                      <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                      <span className="text-[11px] text-slate-500">
                                        کل سمت‌ها: {toPersianDigits(subMatrix.grandTotal)} | شاغلین: {toPersianDigits(subMatrix.occupiedGrandTotal)} | بلاتصدی: {toPersianDigits(subMatrix.vacantGrandTotal)}
                                      </span>
                                    </div>
                                    <span className="text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold shrink-0">
                                      {toPersianDigits(subMatrix.grandTotal)} سمت
                                    </span>
                                  </div>

                                  {subMatrix.grandTotal === 0 ? (
                                    <div className="py-5 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-100">
                                      سمتی برای خانواده شغلی انتخاب‌شده در این شرکت فرعی ثبت نشده است.
                                    </div>
                                  ) : (
                                    renderEducationMatrixTable(subMatrix, true)
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}


                        {/* Section 12: Veteran Conversions by Subsidiary */}
                        {activeSectionModal === 'veteran_conversions' && (
                          <div className="grid grid-cols-1 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col">
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500">
                                      شاغلین تبدیل وضعیت یافته با شرایط ایثارگری: {toPersianDigits(sub.veteranConversionSummary.totalCount)} نفر (کد ۳۱: {toPersianDigits(sub.veteranConversionSummary.totalCode31)} | سایر سمت‌ها: {toPersianDigits(sub.veteranConversionSummary.totalOther)})
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-vazir-fd px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold shrink-0">
                                    {toPersianDigits(sub.veteranConversionSummary.totalCount)} نفر
                                  </span>
                                </div>

                                {renderVeteranConversionTable(sub.veteranConversionSummary, true)}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 12B: Veteran Conversion Demographics by Subsidiary */}
                        {activeSectionModal === 'veteran_demographics' && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col">
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      میانگین سن: {sub.veteranConversionSummary.avgAge !== null ? `${toPersianDigits(sub.veteranConversionSummary.avgAge)} سال` : MISSING_DATA_LABEL} | میانگین سابقه: {sub.veteranConversionSummary.avgServiceYears !== null ? `${toPersianDigits(sub.veteranConversionSummary.avgServiceYears)} سال` : MISSING_DATA_LABEL}
                                    </span>
                                  </div>
                                  <span className="text-xs font-vazir-fd tabular-nums font-bold text-teal-900">
                                    {toPersianDigits(sub.veteranConversionSummary.totalCount)} نفر
                                  </span>
                                </div>
                                {renderVeteranDemographicsBlock(sub.veteranConversionSummary, true)}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 11B: Overall Occupants Demographics by Subsidiary */}
                        {activeSectionModal === 'occupants_demographics' && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col">
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      میانگین سن: {sub.occupantsDemographics.avgAge !== null ? `${toPersianDigits(sub.occupantsDemographics.avgAge)} سال` : MISSING_DATA_LABEL} | میانگین سنوات: {sub.occupantsDemographics.avgServiceYears !== null ? `${toPersianDigits(sub.occupantsDemographics.avgServiceYears)} سال` : MISSING_DATA_LABEL}
                                    </span>
                                  </div>
                                  <span className="text-xs font-vazir-fd tabular-nums font-bold text-teal-900">
                                    {toPersianDigits(sub.occupantsDemographics.totalCount)} نفر
                                  </span>
                                </div>
                                {renderOccupantsDemographicsBlock(sub.occupantsDemographics, true)}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 13: Elites Overview by Subsidiary */}
                        {activeSectionModal === 'elites_overview' && (
                          <div className="grid grid-cols-1 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col">
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      شاغلین نخبه: {toPersianDigits(sub.eliteSummary.totalElitesScope)} نفر | ارشد و دکتری: {toPersianDigits(sub.eliteSummary.postgradPct)}٪
                                    </span>
                                  </div>
                                  <span className="text-xs font-vazir-fd tabular-nums font-bold text-amber-900 shrink-0">
                                    {toPersianDigits(sub.eliteSummary.totalElitesScope)} نفر
                                  </span>
                                </div>
                                {renderEliteCategoryMatrixTable(sub.eliteSummary, true)}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 14: Elites Families & Universities by Subsidiary */}
                        {activeSectionModal === 'elites_families' && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col">
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                  <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                  <span className="text-xs font-vazir-fd tabular-nums font-bold text-amber-900">
                                    {toPersianDigits(sub.eliteSummary.totalElitesScope)} نفر
                                  </span>
                                </div>
                                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                                  {sub.eliteSummary.familyRows.map(fam => (
                                    <div key={fam.familyCode} className="px-3 py-1.5 flex items-center justify-between text-xs">
                                      <span className="font-semibold text-slate-800">{fam.familyName}</span>
                                      <span className="font-vazir-fd tabular-nums text-slate-700">
                                        <strong>{toPersianDigits(fam.total)}</strong> نفر
                                      </span>
                                    </div>
                                  ))}
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {sub.eliteSummary.universityRows.map(uni => (
                                    <span key={uni.university} className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-vazir-fd tabular-nums">
                                      {uni.university}: <strong>{toPersianDigits(uni.total)}</strong>
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 14B: Elites Grades by Subsidiary */}
                        {activeSectionModal === 'elites_grades' && (
                          <div className="grid grid-cols-1 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col">
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      تطابق پایه: {toPersianDigits(sub.eliteSummary.sameGradeCount)} | Down Grade: {toPersianDigits(sub.eliteSummary.downGradeCount)}
                                    </span>
                                  </div>
                                  <span className="text-xs font-vazir-fd tabular-nums font-bold text-indigo-900">
                                    {toPersianDigits(sub.eliteSummary.totalElitesScope)} نفر
                                  </span>
                                </div>
                                {renderEliteGradeMatrixTable(sub.eliteSummary, true)}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 14C: Elites Demographics by Subsidiary */}
                        {activeSectionModal === 'elites_demographics' && (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col">
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      میانگین سن: {sub.eliteSummary.avgAge !== null ? `${toPersianDigits(sub.eliteSummary.avgAge)} سال` : MISSING_DATA_LABEL} | میانگین سابقه: {sub.eliteSummary.avgServiceYears !== null ? `${toPersianDigits(sub.eliteSummary.avgServiceYears)} سال` : MISSING_DATA_LABEL}
                                    </span>
                                  </div>
                                  <span className="text-xs font-vazir-fd tabular-nums font-bold text-teal-900">
                                    {toPersianDigits(sub.eliteSummary.totalElitesScope)} نفر
                                  </span>
                                </div>
                                {renderEliteDemographicsBlock(sub.eliteSummary, true)}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Section 15: Elites Roster by Subsidiary */}
                        {activeSectionModal === 'elites_roster' && (
                          <div className="grid grid-cols-1 gap-4">
                            {visibleSubsidiaries.map(sub => (
                              <div key={sub.name} className="bg-slate-50/50 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col">
                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{sub.name}</h5>
                                    <span className="text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                                      تعداد شاغلین نخبه: {toPersianDigits(sub.eliteSummary.totalElitesScope)} نفر
                                    </span>
                                  </div>
                                  <span className="text-xs font-vazir-fd tabular-nums font-bold text-amber-900">
                                    {toPersianDigits(sub.eliteSummary.totalElitesScope)} نفر
                                  </span>
                                </div>
                                {renderEliteRosterTable(sub.eliteSummary.rosterPositions, true, true)}
                              </div>
                            ))}
                          </div>
                        )}


                      </div>
                      )
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
