import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { 
  Position, 
  User, 
  CompanyCode, 
  COMPANIES,
  RecruitmentPlan, 
  RequestPriority, 
  RequestStatus,
  OccupancyStatus,
  EmploymentType,
  EMPLOYMENT_TYPES,
  OIL_POSITION_GRADES,
  WORKER_PERSONAL_GRADES,
  hasPersonalGrade,
  getAllowedPersonalGrades,
  GenderRequirement,
  DegreeLevel,
  ELITE_CATEGORIES
} from '../types';
import { INITIAL_POSITIONS, INITIAL_USERS, PAST_RETIREMENT_RECORDS, PastRetirementRecord } from '../data/mockData';
import { isPositionInHierarchy } from '../data/organizationHierarchy';
import { getTodayPersianDate, computeJobFullCode, toPersianDigits, matchesNormalizedSearch, extractNumericSearchQuery, normalizePositionNumberDigits, normalizePositionGrade, normalizePersonalGradeForEmployment, formatPositionNumber14 } from '../utils/formatters';
import { getFieldCode, getFieldTitle, getFieldCodeByTitle } from '../data/fieldsOfStudy';
import { ImportedFacilityStatsMap } from '../utils/excelData';
import {
  canUserApproveOrAdvance,
  getAvailableApprovalAction,
  getUserApprovalLevel,
  normalizeLegacyRequestStatus
} from '../utils/approvalWorkflow';

interface AppContextType {
  currentUser: User;
  users: User[];
  positions: Position[];
  visiblePositions: Position[];
  selectedCompanyTab: CompanyCode | 'ALL';
  setSelectedCompanyTab: (c: CompanyCode | 'ALL') => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  filterOccupancy: OccupancyStatus | 'ALL';
  setFilterOccupancy: (s: OccupancyStatus | 'ALL') => void;
  filterRecruitmentPlan: RecruitmentPlan | 'ALL';
  setFilterRecruitmentPlan: (p: RecruitmentPlan | 'ALL') => void;
  filterDegree: string | 'ALL';
  setFilterDegree: (d: string | 'ALL') => void;
  filterAlternativeDegree: string | 'ALL';
  setFilterAlternativeDegree: (d: string | 'ALL') => void;
  filterJobFamily: string | 'ALL';
  setFilterJobFamily: (f: string | 'ALL') => void;
  filterJobSubFamily: string | 'ALL';
  setFilterJobSubFamily: (sf: string | 'ALL') => void;
  filterJobLevel: string | 'ALL';
  setFilterJobLevel: (lvl: string | 'ALL') => void;
  resetJobClassificationFilters: () => void;
  filterRotational: 'ALL' | 'YES' | 'NO';
  setFilterRotational: (v: 'ALL' | 'YES' | 'NO') => void;
  filterProvince: string | 'ALL';
  setFilterProvince: (p: string | 'ALL') => void;
  filterRegion: string | 'ALL';
  setFilterRegion: (r: string | 'ALL') => void;
  filterGender: GenderRequirement | 'ALL';
  setFilterGender: (g: GenderRequirement | 'ALL') => void;
  filterGrade: string | 'ALL';
  setFilterGrade: (g: string | 'ALL') => void;
  filterBlockedStatus: 'ALL' | 'BLOCKED' | 'UNBLOCKED';
  setFilterBlockedStatus: (s: 'ALL' | 'BLOCKED' | 'UNBLOCKED') => void;
  filterRequestStatus: RequestStatus | 'ALL';
  setFilterRequestStatus: (s: RequestStatus | 'ALL') => void;
  filterPostTypes: string[];
  setFilterPostTypes: (types: string[]) => void;
  togglePostTypeFilter: (code: string) => void;
  resetPostTypeFilters: () => void;
  
  // 5-Level Company Hierarchy Filters
  filterManagement: string | 'ALL';
  setFilterManagement: (m: string | 'ALL') => void;
  filterOrganization: string | 'ALL';
  setFilterOrganization: (o: string | 'ALL') => void;
  filterSubOrganization: string | 'ALL';
  setFilterSubOrganization: (s: string | 'ALL') => void;
  filterLayer5: string | 'ALL';
  setFilterLayer5: (l: string | 'ALL') => void;
  resetHierarchyFilters: () => void;
  
  // User Switching (No password required)
  switchUser: (personnelCode: string) => void;

  // Actions
  submitRecruitmentRequest: (
    positionId: string, 
    data: {
      recruitmentPlan: RecruitmentPlan;
      recruitmentPlans?: RecruitmentPlan[];
      priority: RequestPriority;
      notes: string;
      proposedDegreeLevel?: DegreeLevel;
      proposedMajor?: string;
      proposedFieldOfStudy1?: string;
      proposedFieldOfStudyCode1?: string;
      proposedFieldOfStudy2?: string;
      proposedFieldOfStudyCode2?: string;
      proposedFieldOfStudy3?: string;
      proposedFieldOfStudyCode3?: string;
      serviceProvince?: string;
      serviceCity?: string;
      serviceCounty?: string;
      desiredGender?: GenderRequirement;
    }
  ) => void;
  
  updatePosition: (positionId: string, updates: Partial<Position>) => void;
  addPosition: (newPos: Omit<Position, 'id' | 'history'>) => void;
  deletePosition: (positionId: string) => void;
  updateRequestStatus: (positionId: string, status: RequestStatus, note?: string) => void;
  rejectRecruitmentRequest: (positionId: string, reason?: string) => void;
  requestRemovalFromRecruitmentNeed: (positionId: string, reason?: string) => void;
  resetAllData: () => void;

  // Real Excel Data Mode
  isUsingRealData: boolean;
  pastRetirementRecords: PastRetirementRecord[];
  facilityStatsByKey: ImportedFacilityStatsMap;
  importRealData: (payload: {
    positions: Position[];
    pastRetirements?: PastRetirementRecord[];
    facilityStats?: ImportedFacilityStatsMap;
    mode: 'replace' | 'merge';
    scopedCompany?: CompanyCode;
  }) => void;
  clearToEmptyRealMode: () => void;

  // Active Modals
  requestModalPosition: Position | null;
  setRequestModalPosition: (pos: Position | null) => void;
  detailModalPosition: Position | null;
  setDetailModalPosition: (pos: Position | null) => void;
  editModalPosition: Position | null | 'NEW';
  setEditModalPosition: (pos: Position | null | 'NEW') => void;
  isExportModalOpen: boolean;
  setIsExportModalOpen: (open: boolean) => void;
  isManualRequestModalOpen: boolean;
  setIsManualRequestModalOpen: (open: boolean) => void;
  isImportModalOpen: boolean;
  setIsImportModalOpen: (open: boolean) => void;
  isAiAssistantOpen: boolean;
  setIsAiAssistantOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEY_POSITIONS = 'mop_positions_v6';
const LEGACY_STORAGE_KEY_POSITIONS = 'mop_positions_v5';
const STORAGE_KEY_USER = 'mop_active_user_v2';
const STORAGE_KEY_REAL_DATA_MODE = 'mop_real_data_mode_v1';
const STORAGE_KEY_PAST_RETIREMENTS = 'mop_past_retirements_v1';
const STORAGE_KEY_FACILITY_STATS = 'mop_facility_stats_v1';

const getInitialAlternativeDegree = (p: { degreeLevel?: string; positionNumber?: string; alternativeDegreeLevel?: string }): string => {
  if (p.alternativeDegreeLevel && p.alternativeDegreeLevel !== '') return p.alternativeDegreeLevel;
  const deg = p.degreeLevel || 'کارشناسی';
  if (deg === 'دکتری') return 'کارشناسی ارشد';
  if (deg === 'کارشناسی ارشد') {
    const num = parseInt((p.positionNumber || '0').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString()), 10) || 0;
    return num % 3 === 0 ? 'فاقد جایگزین' : 'کارشناسی';
  }
  if (deg === 'کارشناسی') {
    const num = parseInt((p.positionNumber || '0').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString()), 10) || 0;
    if (num % 4 === 0) return 'کارشناسی ارشد';
    if (num % 2 === 0) return 'کاردانی';
    return 'فاقد جایگزین';
  }
  if (deg === 'کاردانی') return 'دیپلم';
  return 'فاقد جایگزین';
};

const LEGACY_EMPLOYMENT_DISTRIBUTION: EmploymentType[] = [
  'رسمی',
  'رسمی',
  'رسمی',
  'پیمانی',
  'کارگر (رسمی)',
  'قرارداد مدت معین',
  'قرارداد مدت معین',
  'قرارداد مدت موقت',
  'پیمانکاری'
];

const getInitialEmploymentType = (p: {
  occupancyStatus?: string;
  employmentType?: string;
  occupantName?: string;
  positionNumber?: string;
  id?: string;
}): EmploymentType | undefined => {
  if (p.occupancyStatus !== 'دارای شاغل') return undefined;
  if (p.employmentType && (EMPLOYMENT_TYPES as readonly string[]).includes(p.employmentType)) {
    return p.employmentType as EmploymentType;
  }
  const occName = p.occupantName || '';
  if (occName.includes('کارگر')) return 'کارگر (رسمی)';
  if (occName.includes('رسمی')) return 'رسمی';
  if (occName.includes('پیمانی')) return 'پیمانی';
  if (occName.includes('مدت موقت')) return 'قرارداد مدت موقت';
  if (occName.includes('مدت معین')) return 'قرارداد مدت معین';
  if (occName.includes('پیمانکاری')) return 'پیمانکاری';
  const seed = parseInt((p.positionNumber || p.id || '0').replace(/\D/g, '').slice(-4), 10) || 0;
  return LEGACY_EMPLOYMENT_DISTRIBUTION[seed % LEGACY_EMPLOYMENT_DISTRIBUTION.length];
};

const getInitialOccupantPersonalGrade = (p: {
  occupancyStatus?: string;
  employmentType?: string;
  occupantPersonalGrade?: string;
  grade?: string;
  positionNumber?: string;
  id?: string;
  occupantName?: string;
}): string | undefined => {
  if (p.occupancyStatus !== 'دارای شاغل') return undefined;
  const empType = getInitialEmploymentType(p);
  if (!hasPersonalGrade(empType)) return undefined;
  const validExisting = normalizePersonalGradeForEmployment(p.occupantPersonalGrade, empType);
  if (validExisting) return validExisting;
  const seed = parseInt((p.positionNumber || p.id || '0').replace(/\D/g, '').slice(-3), 10) || 0;
  if (empType === 'کارگر (رسمی)') {
    const posGrade = normalizePositionGrade(p.grade) || '06';
    const wIdx = WORKER_PERSONAL_GRADES.indexOf(posGrade as typeof WORKER_PERSONAL_GRADES[number]);
    const baseIdx = wIdx !== -1 ? wIdx : (seed % WORKER_PERSONAL_GRADES.length);
    const shift = (seed % 3) - 1;
    const targetIdx = Math.max(0, Math.min(WORKER_PERSONAL_GRADES.length - 1, baseIdx + shift));
    return WORKER_PERSONAL_GRADES[targetIdx];
  }
  const posGrade = normalizePositionGrade(p.grade) || '14';
  const idx = OIL_POSITION_GRADES.indexOf(posGrade as typeof OIL_POSITION_GRADES[number]);
  if (idx === -1) return posGrade;
  const shift = (seed % 3) - 1;
  const targetIdx = Math.max(0, Math.min(OIL_POSITION_GRADES.length - 1, idx + shift));
  return OIL_POSITION_GRADES[targetIdx];
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isUsingRealData, setIsUsingRealData] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_REAL_DATA_MODE) === 'true';
    } catch {
      return false;
    }
  });

  const [pastRetirementRecords, setPastRetirementRecords] = useState<PastRetirementRecord[]>(() => {
    try {
      const realMode = localStorage.getItem(STORAGE_KEY_REAL_DATA_MODE) === 'true';
      const savedRet = localStorage.getItem(STORAGE_KEY_PAST_RETIREMENTS);
      if (realMode) {
        return savedRet ? JSON.parse(savedRet) : [];
      }
      if (savedRet) return JSON.parse(savedRet);
    } catch {
      // fallback
    }
    return PAST_RETIREMENT_RECORDS;
  });

  const [facilityStatsByKey, setFacilityStatsByKey] = useState<ImportedFacilityStatsMap>(() => {
    try {
      const savedFac = localStorage.getItem(STORAGE_KEY_FACILITY_STATS);
      if (savedFac) return JSON.parse(savedFac);
    } catch {
      // fallback
    }
    return {};
  });

  // Load initial data
  const [positions, setPositions] = useState<Position[]>(() => {
    try {
      const realMode = localStorage.getItem(STORAGE_KEY_REAL_DATA_MODE) === 'true';
      const savedV6 = localStorage.getItem(STORAGE_KEY_POSITIONS);
      if (realMode) {
        if (savedV6) {
          const parsed = JSON.parse(savedV6);
          if (Array.isArray(parsed)) {
            return parsed as Position[];
          }
        }
        return [];
      }

      const savedLegacy = !savedV6 ? localStorage.getItem(LEGACY_STORAGE_KEY_POSITIONS) : null;
      const saved = savedV6 || savedLegacy;
      const isLegacyMigration = Boolean(!savedV6 && savedLegacy);

      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((p: any) => isPositionInHierarchy(p)).map((p: any) => {
            // Find if this position exists in INITIAL_POSITIONS with official codes and hierarchy
            const initialMatch = INITIAL_POSITIONS.find(ip => ip.id === p.id);
            const famCode = initialMatch ? initialMatch.jobFamilyCode : (p.jobFamilyCode || '14');
            const famName = initialMatch ? initialMatch.jobFamilyName : (p.jobFamilyName || 'مهندسی نفت');
            const subCode = initialMatch ? initialMatch.jobSubFamilyCode : (p.jobSubFamilyCode || '12');
            const subName = initialMatch ? initialMatch.jobSubFamilyName : (p.jobSubFamilyName || 'مهندسی مخزن');
            const lvlCode = initialMatch ? initialMatch.jobLevelCode : (p.jobLevelCode || '3');
            const { jobLevelName: _ignoredJobLevelName, ...cleanPos } = p;

            const companyName = initialMatch?.companyName || p.companyName || COMPANIES[p.company as CompanyCode]?.name;
            const management = initialMatch?.management || p.management || '';
            const organization = initialMatch?.organization || p.organization || '';
            const subOrganization = initialMatch?.subOrganization || p.subOrganization || '';
            const layer5 = initialMatch?.layer5 || p.layer5 || '';
            const department = (initialMatch && !p.management) ? initialMatch.department : p.department;
            const province = initialMatch?.province || p.province || '';
            const regionCode = initialMatch?.regionCode || p.regionCode || '';
            const regionName = initialMatch?.regionName || p.regionName || '';
            const genderRequirement = p.genderRequirement || initialMatch?.genderRequirement || 'زن یا مرد';
            const veteranConversionLicense = p.veteranConversionLicense ?? initialMatch?.veteranConversionLicense;
            const postType =
              p.veteranConversionLicense === undefined && initialMatch?.veteranConversionLicense && initialMatch?.postType === '31'
                ? '31'
                : (p.postType !== undefined ? p.postType : (initialMatch?.postType || ''));
            const occupantDegreeLevel = p.occupancyStatus === 'دارای شاغل'
              ? (p.occupantDegreeLevel || initialMatch?.occupantDegreeLevel)
              : undefined;
            const occupantRetirementDate = p.occupancyStatus === 'دارای شاغل'
              ? (
                  (
                    p.occupantRetirementDate === '۱۴۰۹/۰۸/۲۰' ||
                    p.occupantRetirementDate === '۱۴۰۴/۰۳/۱۵' ||
                    p.occupantRetirementDate === '۱۴۰۴/۰۲/۱۵' ||
                    p.occupantRetirementDate === '۱۴۰۸/۰۶/۰۵' ||
                    p.occupantRetirementDate === '۱۴۱۵/۰۶/۲۵'
                  ) && initialMatch?.occupantRetirementDate
                    ? initialMatch.occupantRetirementDate
                    : (p.occupantRetirementDate || initialMatch?.occupantRetirementDate)
                )
              : undefined;
            const isOrgStructureBlocked = p.isOrgStructureBlocked !== undefined ? Boolean(p.isOrgStructureBlocked) : Boolean(initialMatch?.isOrgStructureBlocked);
            const alternativeDegreeLevel = p.alternativeDegreeLevel !== undefined ? p.alternativeDegreeLevel : (initialMatch?.alternativeDegreeLevel || getInitialAlternativeDegree(p));
            const fCode1 = getFieldCode(p.fieldOfStudyCode1) || getFieldCode(p.fieldOfStudy1) || initialMatch?.fieldOfStudyCode1 || '';
            const fCode2 = getFieldCode(p.fieldOfStudyCode2) || getFieldCode(p.fieldOfStudy2) || initialMatch?.fieldOfStudyCode2 || '';
            const fCode3 = getFieldCode(p.fieldOfStudyCode3) || getFieldCode(p.fieldOfStudy3) || initialMatch?.fieldOfStudyCode3 || '';
            const propCode = getFieldCode(p.proposedMajorCode) || getFieldCode(p.proposedMajorPlanning) || initialMatch?.proposedMajorCode || '';
            const employmentType = p.occupancyStatus === 'دارای شاغل'
              ? (p.employmentType || initialMatch?.employmentType || getInitialEmploymentType(p))
              : undefined;
            const generalRecruitmentType = p.occupancyStatus === 'دارای شاغل'
              ? (p.generalRecruitmentType || initialMatch?.generalRecruitmentType)
              : undefined;
            const grade = isLegacyMigration && initialMatch
              ? normalizePositionGrade(initialMatch.grade)
              : (normalizePositionGrade(p.grade) || normalizePositionGrade(initialMatch?.grade) || '14');
            const occupantPersonalGrade = p.occupancyStatus === 'دارای شاغل' && hasPersonalGrade(employmentType)
              ? (
                  normalizePersonalGradeForEmployment(p.occupantPersonalGrade, employmentType) ||
                  normalizePersonalGradeForEmployment(initialMatch?.occupantPersonalGrade, employmentType) ||
                  getInitialOccupantPersonalGrade({ ...p, grade, employmentType })
                )
              : undefined;

            const rawPosNumber = typeof p.positionNumber === 'string' ? p.positionNumber.trim() : '';
            const normalizedPositionNumber = rawPosNumber
              ? rawPosNumber
              : (initialMatch?.positionNumber || formatPositionNumber14(p.positionNumber));

            const normalizePlanName = (plan?: RecruitmentPlan | string | null): RecruitmentPlan | null => {
              if (!plan) return null;
              if (plan === 'طرح نخبگان') return 'جذب نخبگان';
              if (plan === 'جذب از طریق بند ج' || plan === 'جذب بند ج') {
                return 'جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور';
              }
              return plan as RecruitmentPlan;
            };
            const normalizedRecruitmentPlan = normalizePlanName(p.recruitmentPlan);
            const normalizedRecruitmentPlans = Array.isArray(p.recruitmentPlans)
              ? p.recruitmentPlans.map((pl: string) => normalizePlanName(pl) as RecruitmentPlan)
              : undefined;

            const isElite =
              p.isElite !== undefined
                ? Boolean(p.isElite)
                : Boolean(
                    initialMatch?.isElite ||
                      generalRecruitmentType === 'جذب نخبگان و استعدادهای درخشان' ||
                      normalizedRecruitmentPlan === 'جذب نخبگان' ||
                      normalizedRecruitmentPlans?.includes('جذب نخبگان')
                  );
            const rawEliteCat = p.eliteCategory || initialMatch?.eliteCategory;
            const eliteCategory = isElite
              ? (rawEliteCat && (ELITE_CATEGORIES as readonly string[]).includes(rawEliteCat)
                  ? rawEliteCat
                  : initialMatch?.eliteCategory || ELITE_CATEGORIES[0])
              : undefined;
            const eliteStatus = isElite
              ? (p.eliteStatus || initialMatch?.eliteStatus)
              : undefined;
            const eliteUniversity = isElite
              ? (p.eliteUniversity || initialMatch?.eliteUniversity)
              : undefined;
            const eliteAwardYear = isElite
              ? (p.eliteAwardYear || initialMatch?.eliteAwardYear)
              : undefined;

            return {
              ...cleanPos,
              positionNumber: normalizedPositionNumber,
              companyName,
              management,
              organization,
              subOrganization,
              layer5,
              department,
              province,
              regionCode,
              regionName,
              genderRequirement,
              employmentType,
              generalRecruitmentType,
              isElite: isElite || undefined,
              eliteCategory,
              eliteStatus,
              eliteUniversity,
              eliteAwardYear,
              occupantPersonalGrade,
              occupantDegreeLevel,
              occupantRetirementDate,
              veteranConversionLicense,
              recruitmentPlan: normalizedRecruitmentPlan,
              recruitmentPlans: normalizedRecruitmentPlans,
              grade,
              postType,
              isOrgStructureBlocked,
              alternativeDegreeLevel,
              fieldOfStudy1: fCode1 || p.fieldOfStudy1,
              fieldOfStudyCode1: fCode1,
              fieldOfStudy2: fCode2 || p.fieldOfStudy2,
              fieldOfStudyCode2: fCode2,
              fieldOfStudy3: fCode3 || p.fieldOfStudy3,
              fieldOfStudyCode3: fCode3,
              proposedMajorCode: propCode,
              jobFamilyCode: famCode,
              jobFamilyName: famName,
              jobSubFamilyCode: subCode,
              jobSubFamilyName: subName,
              jobLevelCode: lvlCode,
              jobFullCode: computeJobFullCode(famCode, subCode, lvlCode),
              requestStatus: normalizeLegacyRequestStatus(p.requestStatus)
            };
          });
        }
      }
    } catch {
      // fallback
    }
    return INITIAL_POSITIONS.map(p => {
      const fCode1 = getFieldCode(p.fieldOfStudyCode1) || getFieldCode(p.fieldOfStudy1);
      const fCode2 = getFieldCode(p.fieldOfStudyCode2) || getFieldCode(p.fieldOfStudy2);
      const fCode3 = getFieldCode(p.fieldOfStudyCode3) || getFieldCode(p.fieldOfStudy3);
      const propCode = getFieldCode(p.proposedMajorCode) || getFieldCode(p.proposedMajorPlanning);
      return {
        ...p,
        grade: normalizePositionGrade(p.grade) || '14',
        alternativeDegreeLevel: p.alternativeDegreeLevel || getInitialAlternativeDegree(p),
        fieldOfStudy1: fCode1 || p.fieldOfStudy1,
        fieldOfStudyCode1: fCode1,
        fieldOfStudy2: fCode2 || p.fieldOfStudy2,
        fieldOfStudyCode2: fCode2,
        fieldOfStudy3: fCode3 || p.fieldOfStudy3,
        fieldOfStudyCode3: fCode3,
        proposedMajorCode: propCode,
        jobFullCode: computeJobFullCode(p.jobFamilyCode, p.jobSubFamilyCode, p.jobLevelCode)
      };
    });
  });

  const [currentUser, setCurrentUser] = useState<User>(() => {
    try {
      const savedCode = localStorage.getItem(STORAGE_KEY_USER);
      if (savedCode) {
        const match = INITIAL_USERS.find(u => u.personnelCode === savedCode);
        if (match) return match;
      }
    } catch {
      // fallback
    }
    return INITIAL_USERS.find(u => u.role === 'admin') || INITIAL_USERS[0];
  });

  // Filters
  const [selectedCompanyTab, setSelectedCompanyTab] = useState<CompanyCode | 'ALL'>('ALL');
  const [filterManagement, setFilterManagementState] = useState<string | 'ALL'>('ALL');
  const [filterOrganization, setFilterOrganizationState] = useState<string | 'ALL'>('ALL');
  const [filterSubOrganization, setFilterSubOrganizationState] = useState<string | 'ALL'>('ALL');
  const [filterLayer5, setFilterLayer5State] = useState<string | 'ALL'>('ALL');

  const setCompanyTab = (c: CompanyCode | 'ALL') => {
    setSelectedCompanyTab(c);
    setFilterManagementState('ALL');
    setFilterOrganizationState('ALL');
    setFilterSubOrganizationState('ALL');
    setFilterLayer5State('ALL');
  };

  const setFilterManagement = (m: string | 'ALL') => {
    setFilterManagementState(m);
    setFilterOrganizationState('ALL');
    setFilterSubOrganizationState('ALL');
    setFilterLayer5State('ALL');
  };

  const setFilterOrganization = (o: string | 'ALL') => {
    setFilterOrganizationState(o);
    setFilterSubOrganizationState('ALL');
    setFilterLayer5State('ALL');
  };

  const setFilterSubOrganization = (s: string | 'ALL') => {
    setFilterSubOrganizationState(s);
    setFilterLayer5State('ALL');
  };

  const setFilterLayer5 = (l: string | 'ALL') => {
    setFilterLayer5State(l);
  };

  const resetHierarchyFilters = () => {
    if (currentUser.role === 'manager' && currentUser.company) {
      setSelectedCompanyTab(currentUser.company);
    } else {
      setSelectedCompanyTab('ALL');
    }
    setFilterManagementState('ALL');
    setFilterOrganizationState('ALL');
    setFilterSubOrganizationState('ALL');
    setFilterLayer5State('ALL');
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [filterOccupancy, setFilterOccupancy] = useState<OccupancyStatus | 'ALL'>('ALL');
  const [filterRecruitmentPlan, setFilterRecruitmentPlan] = useState<RecruitmentPlan | 'ALL'>('ALL');
  const [filterDegree, setFilterDegree] = useState<string | 'ALL'>('ALL');
  const [filterAlternativeDegree, setFilterAlternativeDegree] = useState<string | 'ALL'>('ALL');
  
  // Job Classification filters (خانواده، زیرخانواده، سطح)
  const [filterJobFamily, setFilterJobFamilyState] = useState<string | 'ALL'>('ALL');
  const [filterJobSubFamily, setFilterJobSubFamilyState] = useState<string | 'ALL'>('ALL');
  const [filterJobLevel, setFilterJobLevelState] = useState<string | 'ALL'>('ALL');

  const setFilterJobFamily = (f: string | 'ALL') => {
    setFilterJobFamilyState(f);
    setFilterJobSubFamilyState('ALL');
    setFilterJobLevelState('ALL');
  };

  const setFilterJobSubFamily = (sf: string | 'ALL') => {
    setFilterJobSubFamilyState(sf);
    setFilterJobLevelState('ALL');
  };

  const setFilterJobLevel = (lvl: string | 'ALL') => {
    setFilterJobLevelState(lvl);
  };

  const resetJobClassificationFilters = () => {
    setFilterJobFamilyState('ALL');
    setFilterJobSubFamilyState('ALL');
    setFilterJobLevelState('ALL');
  };

  const [filterRotational, setFilterRotational] = useState<'ALL' | 'YES' | 'NO'>('ALL');
  const [filterProvince, setFilterProvince] = useState<string | 'ALL'>('ALL');
  const [filterRegion, setFilterRegion] = useState<string | 'ALL'>('ALL');
  const [filterGender, setFilterGender] = useState<GenderRequirement | 'ALL'>('ALL');
  const [filterGrade, setFilterGrade] = useState<string | 'ALL'>('ALL');
  const [filterBlockedStatus, setFilterBlockedStatus] = useState<'ALL' | 'BLOCKED' | 'UNBLOCKED'>('ALL');
  const [filterRequestStatus, setFilterRequestStatus] = useState<RequestStatus | 'ALL'>('ALL');
  const [filterPostTypes, setFilterPostTypes] = useState<string[]>([]);

  const togglePostTypeFilter = (code: string) => {
    setFilterPostTypes(prev => 
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const resetPostTypeFilters = () => {
    setFilterPostTypes([]);
  };

  // Modals
  const [requestModalPosition, setRequestModalPosition] = useState<Position | null>(null);
  const [detailModalPosition, setDetailModalPosition] = useState<Position | null>(null);
  const [editModalPosition, setEditModalPosition] = useState<Position | null | 'NEW'>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isManualRequestModalOpen, setIsManualRequestModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_POSITIONS, JSON.stringify(positions));
  }, [positions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REAL_DATA_MODE, String(isUsingRealData));
    } catch {
      // ignore storage errors
    }
  }, [isUsingRealData]);

  useEffect(() => {
    try {
      if (isUsingRealData) {
        localStorage.setItem(STORAGE_KEY_PAST_RETIREMENTS, JSON.stringify(pastRetirementRecords));
      } else {
        localStorage.removeItem(STORAGE_KEY_PAST_RETIREMENTS);
      }
    } catch {
      // ignore storage errors
    }
  }, [isUsingRealData, pastRetirementRecords]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FACILITY_STATS, JSON.stringify(facilityStatsByKey));
    } catch {
      // ignore storage errors
    }
  }, [facilityStatsByKey]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_USER, currentUser.personnelCode);
    } catch {
      // ignore storage errors
    }
  }, [currentUser]);

  const switchUser = (personnelCode: string) => {
    const foundUser = INITIAL_USERS.find(u => u.personnelCode === personnelCode);
    if (!foundUser) return;
    setCurrentUser(foundUser);
    if (foundUser.role === 'manager' && foundUser.company) {
      setSelectedCompanyTab(foundUser.company);
    } else {
      setSelectedCompanyTab('ALL');
    }
  };

  // Synchronize company tab when switching to manager
  useEffect(() => {
    if (currentUser.role === 'manager' && currentUser.company) {
      setSelectedCompanyTab(currentUser.company);
    }
  }, [currentUser]);

  // Filter positions based on role and active search/filters
  const visiblePositions = useMemo(() => {
    const numericQuery = extractNumericSearchQuery(searchQuery);

    const filtered = positions.filter(pos => {
      // 1. Role-based isolation:
      // If user is a manager, they MUST only see their own company's positions
      if (currentUser.role === 'manager') {
        if (pos.company !== currentUser.company) {
          return false;
        }
      } else if (selectedCompanyTab !== 'ALL') {
        // Admin selected specific tab
        if (pos.company !== selectedCompanyTab) {
          return false;
        }
      }

      // 1.1 Five-Level Company Hierarchy filters
      if (filterManagement !== 'ALL' && pos.management !== filterManagement) {
        return false;
      }
      if (filterOrganization !== 'ALL' && pos.organization !== filterOrganization) {
        return false;
      }
      if (filterSubOrganization !== 'ALL' && pos.subOrganization !== filterSubOrganization) {
        return false;
      }
      if (filterLayer5 !== 'ALL' && pos.layer5 !== filterLayer5) {
        return false;
      }

      // 2. Search query filter (جستجوی ترتیبی و دقیق برای شماره سمت و جستجوی عادی برای عنوان سمت)
      if (searchQuery.trim()) {
        if (numericQuery) {
          const posDigits = normalizePositionNumberDigits(pos.positionNumber);
          if (!posDigits.startsWith(numericQuery)) {
            return false;
          }
        } else {
          const matchesNumber = matchesNormalizedSearch(pos.positionNumber, searchQuery);
          const matchesTitle = matchesNormalizedSearch(pos.title, searchQuery);

          if (!matchesNumber && !matchesTitle) {
            return false;
          }
        }
      }

      // 3. Occupancy filter
      if (filterOccupancy !== 'ALL' && pos.occupancyStatus !== filterOccupancy) {
        return false;
      }

      // 4. Recruitment Plan filter
      if (filterRecruitmentPlan !== 'ALL' && pos.recruitmentPlan !== filterRecruitmentPlan) {
        return false;
      }

      // 5. Job Family, Sub-Family & Level filters
      if (filterJobFamily !== 'ALL' && pos.jobFamilyCode !== filterJobFamily) {
        return false;
      }
      if (filterJobSubFamily !== 'ALL' && pos.jobSubFamilyCode !== filterJobSubFamily) {
        return false;
      }
      if (filterJobLevel !== 'ALL' && pos.jobLevelCode !== filterJobLevel) {
        return false;
      }

      // 6. Degree filter (مقطع تحصیلی مبنا)
      if (filterDegree !== 'ALL' && pos.degreeLevel !== filterDegree) {
        return false;
      }

      // 6.1 Alternative Degree filter (مقطع تحصیلی جایگزین)
      if (filterAlternativeDegree !== 'ALL') {
        const alt = pos.alternativeDegreeLevel || 'فاقد جایگزین';
        if (filterAlternativeDegree === 'فاقد جایگزین') {
          if (alt !== 'فاقد جایگزین') return false;
        } else {
          if (alt !== filterAlternativeDegree) return false;
        }
      }

      // 7. Rotational filter
      if (filterRotational === 'YES' && !pos.isRotational) return false;
      if (filterRotational === 'NO' && pos.isRotational) return false;

      // 8. Province filter
      if (filterProvince !== 'ALL' && pos.province !== filterProvince) {
        return false;
      }

      // 9. Region filter
      if (filterRegion !== 'ALL') {
        if (pos.regionCode !== filterRegion && pos.regionName !== filterRegion) {
          return false;
        }
      }

      // 10. Gender requirement filter (مرد، زن، زن یا مرد)
      if (filterGender !== 'ALL' && pos.genderRequirement !== filterGender) {
        return false;
      }

      // 11. Post Types filter (multi-select, including 'NONE' for فاقد کد)
      if (filterPostTypes.length > 0) {
        const matchesPostType = filterPostTypes.some(code => {
          if (code === 'NONE') {
            return !pos.postType || pos.postType.trim() === '';
          }
          return pos.postType === code;
        });
        if (!matchesPostType) {
          return false;
        }
      }

      // 12. Grade filter (پایه سمت)
      if (filterGrade !== 'ALL') {
        if (normalizePositionGrade(pos.grade) !== normalizePositionGrade(filterGrade)) {
          return false;
        }
      }

      // 13. بلوکه ساختار سازمانی
      if (filterBlockedStatus === 'BLOCKED' && !pos.isOrgStructureBlocked) {
        return false;
      }
      if (filterBlockedStatus === 'UNBLOCKED' && pos.isOrgStructureBlocked) {
        return false;
      }

      // 14. وضعیت درخواست جذب
      if (filterRequestStatus !== 'ALL' && pos.requestStatus !== filterRequestStatus) {
        return false;
      }

      return true;
    });

    if (numericQuery) {
      const exactMatches = filtered.filter(
        pos => normalizePositionNumberDigits(pos.positionNumber) === numericQuery
      );
      if (exactMatches.length > 0) {
        return exactMatches;
      }
    }

    return filtered;
  }, [
    positions, 
    currentUser, 
    selectedCompanyTab, 
    filterManagement, 
    filterOrganization, 
    filterSubOrganization, 
    filterLayer5, 
    searchQuery, 
    filterOccupancy, 
    filterRecruitmentPlan, 
    filterJobFamily, 
    filterJobSubFamily,
    filterJobLevel,
    filterDegree, 
    filterAlternativeDegree,
    filterRotational, 
    filterProvince, 
    filterRegion, 
    filterGender,
    filterGrade,
    filterBlockedStatus,
    filterRequestStatus,
    filterPostTypes
  ]);

  // Actions
  const submitRecruitmentRequest = (
    positionId: string, 
    data: {
      recruitmentPlan: RecruitmentPlan;
      recruitmentPlans?: RecruitmentPlan[];
      priority: RequestPriority;
      notes: string;
      proposedDegreeLevel?: DegreeLevel;
      proposedMajor?: string;
      proposedFieldOfStudy1?: string;
      proposedFieldOfStudyCode1?: string;
      proposedFieldOfStudy2?: string;
      proposedFieldOfStudyCode2?: string;
      proposedFieldOfStudy3?: string;
      proposedFieldOfStudyCode3?: string;
      serviceProvince?: string;
      serviceCity?: string;
      serviceCounty?: string;
      desiredGender?: GenderRequirement;
    }
  ) => {
    const targetPos = positions.find(p => p.id === positionId);
    if (targetPos?.isOrgStructureBlocked) {
      alert('این سمت توسط ساختار سازمانی بلوکه شده است و امکان ثبت درخواست جذب برای آن وجود ندارد.');
      return;
    }

    setPositions(prev => prev.map(p => {
      if (p.id !== positionId) return p;

      const plansArray = data.recruitmentPlans && data.recruitmentPlans.length > 0 
        ? data.recruitmentPlans 
        : [data.recruitmentPlan];

      const actionText = plansArray.length > 1
        ? `ثبت درخواست جذب با شیوه‌های اولویت‌دار: ${plansArray.map((pl, idx) => `[اولویت ${toPersianDigits(idx + 1)}: ${pl}]`).join(' ')}`
        : `ثبت درخواست جذب با شیوه: «${data.recruitmentPlan}»`;

      const isNewOrRejected =
        p.requestStatus === 'بدون درخواست' ||
        p.requestStatus === 'عدم تائید' ||
        p.requestStatus === 'درخواست حذف از نیاز جذب';
      const availableAction = !isNewOrRejected ? getAvailableApprovalAction(p, currentUser) : null;
      const isApprovalAdvance =
        availableAction !== null &&
        (p.requestStatus === 'در انتظار تایید رئیس برنامه‌ریزی' ||
          p.requestStatus === 'تایید رئیس برنامه‌ریزی' ||
          p.requestStatus === 'تایید مدیر منابع انسانی');

      const nextStatus: RequestStatus = isNewOrRejected
        ? 'در انتظار تایید رئیس برنامه‌ریزی'
        : isApprovalAdvance && availableAction
        ? availableAction.nextStatus
        : p.requestStatus;

      const companyLabel = COMPANIES[p.company]?.shortName || p.company;
      const provinceInfo = data.serviceProvince ? ` | استان محل خدمت: ${data.serviceProvince}` : '';
      const countyInfo = data.serviceCounty ? ` | شهرستان محل خدمت: ${data.serviceCounty}` : '';
      const cityInfo = !data.serviceCounty && data.serviceCity ? ` | شهر محل خدمت: ${data.serviceCity}` : '';
      const genderInfo = data.desiredGender ? ` | جنسیت مورد نظر: ${data.desiredGender}` : '';
      const newHistoryItem = {
        date: getTodayPersianDate(),
        userName: currentUser.name,
        action: isApprovalAdvance && availableAction ? `${availableAction.historyAction} (${actionText})` : actionText,
        note: isApprovalAdvance && availableAction
          ? `${availableAction.historyNote}${provinceInfo}${countyInfo}${cityInfo}${genderInfo} | اولویت عملیاتی: ${data.priority} - توضیحات: ${data.notes || 'بدون توضیح'}`
          : `ارسال به مرحله اول روند تایید (رئیس برنامه‌ریزی ${companyLabel})${provinceInfo}${countyInfo}${cityInfo}${genderInfo} | اولویت عملیاتی: ${data.priority} - توضیحات: ${data.notes || 'بدون توضیح'}`
      };

      const prop1 = data.proposedFieldOfStudy1 || data.proposedMajor || p.proposedFieldOfStudy1 || p.proposedMajorPlanning;
      const propCode1 = data.proposedFieldOfStudyCode1 || p.proposedFieldOfStudyCode1 || p.proposedMajorCode;
      const prop2 = data.proposedFieldOfStudy2 !== undefined ? data.proposedFieldOfStudy2 : p.proposedFieldOfStudy2;
      const propCode2 = data.proposedFieldOfStudyCode2 !== undefined ? data.proposedFieldOfStudyCode2 : p.proposedFieldOfStudyCode2;
      const prop3 = data.proposedFieldOfStudy3 !== undefined ? data.proposedFieldOfStudy3 : p.proposedFieldOfStudy3;
      const propCode3 = data.proposedFieldOfStudyCode3 !== undefined ? data.proposedFieldOfStudyCode3 : p.proposedFieldOfStudyCode3;
      const propDegree: DegreeLevel | undefined =
        data.proposedDegreeLevel ||
        p.proposedDegreeLevel ||
        (p.degreeLevel ? p.degreeLevel : undefined);

      return {
        ...p,
        recruitmentPlan: plansArray[0],
        recruitmentPlans: plansArray,
        requestStatus: nextStatus,
        requestPriority: data.priority,
        requestDate: getTodayPersianDate(),
        requestNotes: data.notes,
        removalRequestNotes: undefined,
        preRemovalRequestStatus: undefined,
        requestedByPersonnelCode: currentUser.personnelCode,
        requestedByName: currentUser.name,
        serviceProvince: data.serviceProvince || p.serviceProvince,
        serviceCity: data.serviceCity || p.serviceCity,
        serviceCounty: data.serviceCounty || p.serviceCounty,
        desiredGender: data.desiredGender || p.desiredGender,
        proposedDegreeLevel: propDegree,
        proposedMajorPlanning: prop1,
        proposedMajorCode: propCode1,
        proposedFieldOfStudy1: prop1,
        proposedFieldOfStudyCode1: propCode1,
        proposedFieldOfStudy2: prop2,
        proposedFieldOfStudyCode2: propCode2,
        proposedFieldOfStudy3: prop3,
        proposedFieldOfStudyCode3: propCode3,
        history: [newHistoryItem, ...(p.history || [])]
      };
    }));
  };

  const updatePosition = (positionId: string, updates: Partial<Position>) => {
    setPositions(prev => prev.map(p => {
      if (p.id !== positionId) return p;
      const updated = {
        ...p,
        ...updates
      };
      if (updates.fieldOfStudy1 !== undefined) {
        const code1 = getFieldCode(updates.fieldOfStudy1) || updates.fieldOfStudyCode1 || '';
        updated.fieldOfStudyCode1 = code1;
        updated.fieldOfStudy1 = code1 || updates.fieldOfStudy1;
      }
      if (updates.fieldOfStudy2 !== undefined) {
        const code2 = getFieldCode(updates.fieldOfStudy2) || updates.fieldOfStudyCode2 || '';
        updated.fieldOfStudyCode2 = code2;
        updated.fieldOfStudy2 = code2 || updates.fieldOfStudy2;
      }
      if (updates.fieldOfStudy3 !== undefined) {
        const code3 = getFieldCode(updates.fieldOfStudy3) || updates.fieldOfStudyCode3 || '';
        updated.fieldOfStudyCode3 = code3;
        updated.fieldOfStudy3 = code3 || updates.fieldOfStudy3;
      }
      if (updates.proposedMajorPlanning !== undefined) {
        const propCode = getFieldCode(updates.proposedMajorPlanning) || updates.proposedMajorCode || '';
        updated.proposedMajorCode = propCode;
      }
      if (updates.grade !== undefined) {
        updated.grade = normalizePositionGrade(updates.grade) || (isUsingRealData ? '' : '14');
      }
      if (updated.occupancyStatus === 'دارای شاغل' && hasPersonalGrade(updated.employmentType)) {
        const allowed = getAllowedPersonalGrades(updated.employmentType);
        updated.occupantPersonalGrade = isUsingRealData
          ? normalizePersonalGradeForEmployment(updated.occupantPersonalGrade, updated.employmentType) || undefined
          : normalizePersonalGradeForEmployment(updated.occupantPersonalGrade, updated.employmentType) ||
            normalizePersonalGradeForEmployment(updated.grade, updated.employmentType) ||
            allowed[0];
      } else {
        updated.occupantPersonalGrade = undefined;
      }
      // Always guarantee 5-digit code is strictly computed from family, subfamily, and level
      updated.jobFullCode = computeJobFullCode(updated.jobFamilyCode, updated.jobSubFamilyCode, updated.jobLevelCode);
      return updated;
    }));
  };

  const addPosition = (newPosData: Omit<Position, 'id' | 'history'>) => {
    const newId = `pos-${Date.now()}`;
    const code1 = getFieldCode(newPosData.fieldOfStudy1) || newPosData.fieldOfStudyCode1 || '';
    const code2 = getFieldCode(newPosData.fieldOfStudy2) || newPosData.fieldOfStudyCode2 || '';
    const code3 = getFieldCode(newPosData.fieldOfStudy3) || newPosData.fieldOfStudyCode3 || '';
    const propCode = getFieldCode(newPosData.proposedMajorPlanning) || newPosData.proposedMajorCode || '';
    const normalizedGrade = normalizePositionGrade(newPosData.grade) || (isUsingRealData ? '' : '14');

    const newPos: Position = {
      ...newPosData,
      id: newId,
      grade: normalizedGrade,
      occupantPersonalGrade: newPosData.occupancyStatus === 'دارای شاغل' && hasPersonalGrade(newPosData.employmentType)
        ? (isUsingRealData
            ? normalizePersonalGradeForEmployment(newPosData.occupantPersonalGrade, newPosData.employmentType) || undefined
            : normalizePersonalGradeForEmployment(newPosData.occupantPersonalGrade, newPosData.employmentType) ||
              normalizePersonalGradeForEmployment(normalizedGrade, newPosData.employmentType) ||
              getAllowedPersonalGrades(newPosData.employmentType)[0]
          )
        : undefined,
      fieldOfStudy1: code1 || newPosData.fieldOfStudy1,
      fieldOfStudyCode1: code1,
      fieldOfStudy2: code2 || newPosData.fieldOfStudy2,
      fieldOfStudyCode2: code2,
      fieldOfStudy3: code3 || newPosData.fieldOfStudy3,
      fieldOfStudyCode3: code3,
      proposedMajorCode: propCode,
      jobFullCode: computeJobFullCode(newPosData.jobFamilyCode, newPosData.jobSubFamilyCode, newPosData.jobLevelCode),
      history: [
        {
          date: getTodayPersianDate(),
          userName: currentUser.name,
          action: 'ایجاد سمت جدید در سامانه',
          note: `ثبت توسط ${currentUser.title}`
        }
      ]
    };
    setPositions(prev => [newPos, ...prev]);
  };

  const deletePosition = (positionId: string) => {
    setPositions(prev => prev.filter(p => p.id !== positionId));
  };

  const updateRequestStatus = (positionId: string, status: RequestStatus, note?: string) => {
    setPositions(prev => prev.map(p => {
      if (p.id !== positionId) return p;

      if (!canUserApproveOrAdvance(p, currentUser, status)) {
        return p;
      }

      const availableAction = getAvailableApprovalAction(p, currentUser);
      const isReturn = availableAction?.returnStatus === status;
      const actionLabel = isReturn
        ? (availableAction?.returnLabel || `عودت وضعیت به: «${status}»`)
        : (availableAction?.historyAction || `تغییر وضعیت به: «${status}»`);

      const historyEntry = {
        date: getTodayPersianDate(),
        userName: currentUser.name,
        action: actionLabel,
        note: note || availableAction?.historyNote || undefined
      };

      const isRemovalApproved =
        p.requestStatus === 'درخواست حذف از نیاز جذب' && status === 'بدون درخواست';
      const isRemovalRejected =
        p.requestStatus === 'درخواست حذف از نیاز جذب' && isReturn;

      if (isRemovalApproved) {
        return {
          ...p,
          requestStatus: 'بدون درخواست',
          preRemovalRequestStatus: undefined,
          removalRequestNotes: undefined,
          recruitmentPlan: null,
          recruitmentPlans: undefined,
          requestPriority: undefined,
          history: [historyEntry, ...(p.history || [])]
        };
      }

      if (isRemovalRejected) {
        return {
          ...p,
          requestStatus: status,
          preRemovalRequestStatus: undefined,
          removalRequestNotes: undefined,
          history: [historyEntry, ...(p.history || [])]
        };
      }

      return {
        ...p,
        requestStatus: status,
        history: [historyEntry, ...(p.history || [])]
      };
    }));
  };

  const rejectRecruitmentRequest = (positionId: string, reason?: string) => {
    setPositions(prev => prev.map(p => {
      if (p.id !== positionId) return p;

      const trimmedReason = (reason || '').trim();
      const historyEntry = {
        date: getTodayPersianDate(),
        userName: currentUser.name,
        action: 'عدم تائید درخواست جذب',
        note: trimmedReason ? `دلیل عدم تائید: ${trimmedReason}` : `ثبت عدم تائید توسط ${currentUser.name}`
      };

      return {
        ...p,
        requestStatus: 'عدم تائید',
        requestNotes: trimmedReason || p.requestNotes,
        history: [historyEntry, ...(p.history || [])]
      };
    }));
  };

  const requestRemovalFromRecruitmentNeed = (positionId: string, reason?: string) => {
    if (getUserApprovalLevel(currentUser) !== 'planning_head') return;

    setPositions(prev => prev.map(p => {
      if (p.id !== positionId) return p;

      const isThreeStageApproved =
        p.requestStatus === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی' ||
        p.requestStatus === 'در حال اجرای فرایند جذب' ||
        p.requestStatus === 'تکمیل جذب';
      if (!isThreeStageApproved) return p;

      const trimmedReason = (reason || '').trim();
      const historyEntry = {
        date: getTodayPersianDate(),
        userName: currentUser.name,
        action: 'درخواست حذف از نیاز جذب',
        note: trimmedReason
          ? `درخواست حذف از نیاز جذب توسط ${currentUser.name} — دلیل: ${trimmedReason}`
          : `ثبت درخواست حذف از نیاز جذب توسط ${currentUser.name}`
      };

      return {
        ...p,
        preRemovalRequestStatus: p.requestStatus,
        requestStatus: 'درخواست حذف از نیاز جذب',
        requestDate: getTodayPersianDate(),
        removalRequestNotes: trimmedReason || undefined,
        history: [historyEntry, ...(p.history || [])]
      };
    }));
  };

  const importRealData = (payload: {
    positions: Position[];
    pastRetirements?: PastRetirementRecord[];
    facilityStats?: ImportedFacilityStatsMap;
    mode: 'replace' | 'merge';
    scopedCompany?: CompanyCode;
  }) => {
    setIsUsingRealData(true);

    setPositions(prev => {
      if (payload.mode === 'replace') {
        if (payload.scopedCompany) {
          const others = isUsingRealData ? prev.filter(p => p.company !== payload.scopedCompany) : [];
          return [...others, ...payload.positions];
        }
        return payload.positions;
      }

      const base = isUsingRealData ? [...prev] : [];
      const byPosNumber = new Map<string, number>();
      base.forEach((p, idx) => {
        if (p.positionNumber) byPosNumber.set(p.positionNumber, idx);
      });
      payload.positions.forEach(newPos => {
        if (newPos.positionNumber && byPosNumber.has(newPos.positionNumber)) {
          const existingIdx = byPosNumber.get(newPos.positionNumber)!;
          base[existingIdx] = { ...newPos, id: base[existingIdx].id };
        } else {
          base.push(newPos);
        }
      });
      return base;
    });

    if (payload.mode === 'replace') {
      if (payload.scopedCompany) {
        setPastRetirementRecords(prev => {
          const base = isUsingRealData ? prev.filter(r => r.company !== payload.scopedCompany) : [];
          return [...base, ...(payload.pastRetirements || [])];
        });
        setFacilityStatsByKey(prev => {
          const next: ImportedFacilityStatsMap = {};
          if (isUsingRealData) {
            Object.entries(prev).forEach(([k, v]) => {
              if (!k.startsWith(`${payload.scopedCompany}::`)) {
                next[k] = v;
              }
            });
          }
          return { ...next, ...(payload.facilityStats || {}) };
        });
      } else {
        setPastRetirementRecords(payload.pastRetirements || []);
        setFacilityStatsByKey(payload.facilityStats || {});
      }
    } else {
      if (payload.pastRetirements && payload.pastRetirements.length > 0) {
        setPastRetirementRecords(prev => [
          ...(isUsingRealData ? prev : []),
          ...payload.pastRetirements!
        ]);
      } else if (!isUsingRealData) {
        setPastRetirementRecords([]);
      }

      if (payload.facilityStats && Object.keys(payload.facilityStats).length > 0) {
        setFacilityStatsByKey(prev => ({
          ...(isUsingRealData ? prev : {}),
          ...payload.facilityStats!
        }));
      } else if (!isUsingRealData) {
        setFacilityStatsByKey({});
      }
    }

    resetHierarchyFilters();
    resetJobClassificationFilters();
    setFilterGrade('ALL');
    setFilterBlockedStatus('ALL');
    setFilterRequestStatus('ALL');
    setFilterDegree('ALL');
    setFilterAlternativeDegree('ALL');
  };

  const clearToEmptyRealMode = () => {
    setIsUsingRealData(true);
    setPositions([]);
    setPastRetirementRecords([]);
    setFacilityStatsByKey({});
    resetHierarchyFilters();
    resetJobClassificationFilters();
    setFilterGrade('ALL');
    setFilterBlockedStatus('ALL');
    setFilterRequestStatus('ALL');
    setFilterDegree('ALL');
    setFilterAlternativeDegree('ALL');
  };

  const resetAllData = () => {
    setIsUsingRealData(false);
    setPositions(INITIAL_POSITIONS.map(p => {
      const fCode1 = getFieldCode(p.fieldOfStudy1);
      const fCode2 = getFieldCode(p.fieldOfStudy2);
      const fCode3 = getFieldCode(p.fieldOfStudy3);
      const propCode = getFieldCode(p.proposedMajorPlanning);
      return {
        ...p,
        grade: normalizePositionGrade(p.grade) || '14',
        alternativeDegreeLevel: p.alternativeDegreeLevel || getInitialAlternativeDegree(p),
        fieldOfStudy1: fCode1 || p.fieldOfStudy1,
        fieldOfStudyCode1: fCode1,
        fieldOfStudy2: fCode2 || p.fieldOfStudy2,
        fieldOfStudyCode2: fCode2,
        fieldOfStudy3: fCode3 || p.fieldOfStudy3,
        fieldOfStudyCode3: fCode3,
        proposedMajorCode: propCode,
        jobFullCode: computeJobFullCode(p.jobFamilyCode, p.jobSubFamilyCode, p.jobLevelCode)
      };
    }));
    setPastRetirementRecords(PAST_RETIREMENT_RECORDS);
    setFacilityStatsByKey({});
    localStorage.removeItem(STORAGE_KEY_POSITIONS);
    localStorage.removeItem(LEGACY_STORAGE_KEY_POSITIONS);
    localStorage.removeItem(STORAGE_KEY_REAL_DATA_MODE);
    localStorage.removeItem(STORAGE_KEY_PAST_RETIREMENTS);
    localStorage.removeItem(STORAGE_KEY_FACILITY_STATS);
    resetHierarchyFilters();
    resetJobClassificationFilters();
    setFilterGrade('ALL');
    setFilterBlockedStatus('ALL');
    setFilterRequestStatus('ALL');
    setFilterDegree('ALL');
    setFilterAlternativeDegree('ALL');
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        users: INITIAL_USERS,
        positions,
        visiblePositions,
        isUsingRealData,
        pastRetirementRecords,
        facilityStatsByKey,
        importRealData,
        clearToEmptyRealMode,
        selectedCompanyTab,
        setSelectedCompanyTab: setCompanyTab,
        filterManagement,
        setFilterManagement,
        filterOrganization,
        setFilterOrganization,
        filterSubOrganization,
        setFilterSubOrganization,
        filterLayer5,
        setFilterLayer5,
        resetHierarchyFilters,
        searchQuery,
        setSearchQuery,
        filterOccupancy,
        setFilterOccupancy,
        filterRecruitmentPlan,
        setFilterRecruitmentPlan,
        filterDegree,
        setFilterDegree,
        filterAlternativeDegree,
        setFilterAlternativeDegree,
        filterJobFamily,
        setFilterJobFamily,
        filterJobSubFamily,
        setFilterJobSubFamily,
        filterJobLevel,
        setFilterJobLevel,
        resetJobClassificationFilters,
        filterRotational,
        setFilterRotational,
        filterProvince,
        setFilterProvince,
        filterRegion,
        setFilterRegion,
        filterGender,
        setFilterGender,
        filterGrade,
        setFilterGrade,
        filterBlockedStatus,
        setFilterBlockedStatus,
        filterRequestStatus,
        setFilterRequestStatus,
        filterPostTypes,
        setFilterPostTypes,
        togglePostTypeFilter,
        resetPostTypeFilters,
        switchUser,
        submitRecruitmentRequest,
        updatePosition,
        addPosition,
        deletePosition,
        updateRequestStatus,
        rejectRecruitmentRequest,
        requestRemovalFromRecruitmentNeed,
        resetAllData,
        requestModalPosition,
        setRequestModalPosition,
        detailModalPosition,
        setDetailModalPosition,
        editModalPosition,
        setEditModalPosition,
        isExportModalOpen,
        setIsExportModalOpen,
        isManualRequestModalOpen,
        setIsManualRequestModalOpen,
        isImportModalOpen,
        setIsImportModalOpen,
        isAiAssistantOpen,
        setIsAiAssistantOpen
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
