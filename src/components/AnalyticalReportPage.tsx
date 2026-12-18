import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  FileText,
  Filter,
  GitBranch,
  GraduationCap,
  Layers,
  MapPin,
  Printer,
  RotateCcw,
  Search,
  SlidersHorizontal,
  TrendingUp,
  UserCheck,
  Users,
  AlertTriangle,
  X
} from 'lucide-react';
import { AnalyticalReportChartsSection } from './AnalyticalReportChartsSection';
import { useApp } from '../context/AppContext';
import {
  COMPANIES,
  CompanyCode,
  DegreeLevel,
  EMPLOYMENT_TYPES,
  EmploymentType,
  IRAN_PROVINCES,
  OIL_JOB_FAMILIES,
  OIL_POSITION_GRADES,
  ALL_GRADE_ORDER,
  hasPersonalGrade,
  MISSING_DATA_LABEL,
  POST_TYPES,
  Position
} from '../types';
import {
  comparePositionGrades,
  formatPositionGrade,
  getTodayPersianDate,
  matchesNormalizedSearch,
  normalizePositionGrade,
  toEnglishDigits,
  toPersianDigits
} from '../utils/formatters';

const ORDERED_DEGREES: DegreeLevel[] = ['دیپلم', 'کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکتری'];
const COMPANY_ORDER: CompanyCode[] = ['HQ', 'NIOC', 'NIORDC', 'NIGC', 'NPC', 'INDEP'];

type AgeBucketKey = 'UNDER_30' | '30_39' | '40_49' | '50_59' | '60_PLUS' | 'MISSING';
type ServiceBucketKey = 'UNDER_5' | '5_10' | '11_20' | '21_29' | '30_PLUS' | 'MISSING';

const AGE_BUCKET_OPTIONS: { key: AgeBucketKey; label: string }[] = [
  { key: 'UNDER_30', label: 'زیر ۳۰ سال' },
  { key: '30_39', label: '۳۰ تا ۳۹ سال' },
  { key: '40_49', label: '۴۰ تا ۴۹ سال' },
  { key: '50_59', label: '۵۰ تا ۵۹ سال' },
  { key: '60_PLUS', label: '۶۰ سال و بالاتر' }
];

const AGE_BUCKET_LABELS: Record<AgeBucketKey, string> = {
  UNDER_30: 'زیر ۳۰ سال',
  '30_39': '۳۰ تا ۳۹ سال',
  '40_49': '۴۰ تا ۴۹ سال',
  '50_59': '۵۰ تا ۵۹ سال',
  '60_PLUS': '۶۰ سال و بالاتر',
  MISSING: MISSING_DATA_LABEL
};

const SERVICE_BUCKET_OPTIONS: { key: ServiceBucketKey; label: string }[] = [
  { key: 'UNDER_5', label: 'کمتر از ۵ سال' },
  { key: '5_10', label: '۵ تا ۱۰ سال' },
  { key: '11_20', label: '۱۱ تا ۲۰ سال' },
  { key: '21_29', label: '۲۱ تا ۲۹ سال' },
  { key: '30_PLUS', label: '۳۰ سال و بالاتر' }
];

const SERVICE_BUCKET_LABELS: Record<ServiceBucketKey, string> = {
  UNDER_5: 'کمتر از ۵ سال',
  '5_10': '۵ تا ۱۰ سال',
  '11_20': '۱۱ تا ۲۰ سال',
  '21_29': '۲۱ تا ۲۹ سال',
  '30_PLUS': '۳۰ سال و بالاتر',
  MISSING: MISSING_DATA_LABEL
};

const FEMALE_NAME_KEYWORDS = [
  'خانم', 'سارا', 'مریم', 'زهرا', 'فاطمه', 'سمیه', 'نازنین',
  'لیلا', 'نگار', 'شیما', 'مینا', 'الهام', 'نیلوفر', 'مهسا', 'پریسا', 'نرگس'
];
const MALE_NAME_KEYWORDS = [
  'آقای', 'رضا', 'علی', 'حسین', 'حسن', 'محمد', 'داود', 'کامران',
  'آرین', 'مهدی', 'سعید', 'امیر', 'حمید', 'محسن', 'احمد', 'جواد'
];

function getCurrentJalaliYear(): number {
  try {
    const formatted = new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric' }).format(
      new Date()
    );
    const parsed = parseInt(toEnglishDigits(formatted).replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed) && parsed >= 1380 && parsed <= 1450) {
      return parsed;
    }
  } catch {
    // Fallback if Persian calendar locale is unavailable
  }
  return 1405;
}

function getOccupantGender(pos: Position): 'مرد' | 'زن' | typeof MISSING_DATA_LABEL {
  if (pos.occupantGender === 'مرد' || pos.occupantGender === 'زن') {
    return pos.occupantGender;
  }
  const name = pos.occupantName || '';
  if (FEMALE_NAME_KEYWORDS.some(k => name.includes(k))) return 'زن';
  if (MALE_NAME_KEYWORDS.some(k => name.includes(k))) return 'مرد';
  if (pos.genderRequirement === 'زن') return 'زن';
  if (pos.genderRequirement === 'مرد') return 'مرد';
  return MISSING_DATA_LABEL;
}

function getOccupantAge(pos: Position, currentJalaliYear: number): number | null {
  if (pos.occupancyStatus !== 'دارای شاغل' || !pos.occupantBirthDate) return null;
  const eng = toEnglishDigits(pos.occupantBirthDate);
  const match = eng.match(/\b(13\d{2}|14\d{2})\b/);
  if (!match) return null;
  const birthYear = parseInt(match[1], 10);
  const age = currentJalaliYear - birthYear;
  return age >= 18 && age <= 85 ? age : null;
}

function getAgeBucket(age: number | null): AgeBucketKey {
  if (age === null) return 'MISSING';
  if (age < 30) return 'UNDER_30';
  if (age <= 39) return '30_39';
  if (age <= 49) return '40_49';
  if (age <= 59) return '50_59';
  return '60_PLUS';
}

function getOccupantServiceYears(pos: Position, currentJalaliYear: number): number | null {
  if (pos.occupancyStatus !== 'دارای شاغل') return null;
  if (
    typeof pos.occupantServiceYears === 'number' &&
    Number.isFinite(pos.occupantServiceYears) &&
    pos.occupantServiceYears >= 0 &&
    pos.occupantServiceYears <= 60
  ) {
    return Math.round(pos.occupantServiceYears);
  }
  if (pos.occupantHireDate) {
    const eng = toEnglishDigits(pos.occupantHireDate);
    const match = eng.match(/\b(13\d{2}|14\d{2})\b/);
    if (match) {
      const hireYear = parseInt(match[1], 10);
      if (hireYear >= 1340 && hireYear <= currentJalaliYear) {
        return currentJalaliYear - hireYear;
      }
    }
  }
  return null;
}

function getServiceBucket(years: number | null): ServiceBucketKey {
  if (years === null) return 'MISSING';
  if (years < 5) return 'UNDER_5';
  if (years <= 10) return '5_10';
  if (years <= 20) return '11_20';
  if (years <= 29) return '21_29';
  return '30_PLUS';
}

type SpecialConditionFilter =
  | 'NEAR_RETIREMENT'
  | 'DEFERRED_RETIREMENT'
  | 'VETERAN_CONVERSION'
  | 'ORG_BLOCKED'
  | 'ACTIVE_REQUEST'
  | 'KEY_POSITION';

type OccupancyFilterValue = 'دارای شاغل' | 'بلاتصدی';

type CrossTabAxisMode =
  | 'grade_vs_personal'
  | 'degree_vs_occupant_degree'
  | 'family_vs_company'
  | 'grade_vs_occupant_degree'
  | 'employment_vs_occupant_degree'
  | 'age_vs_service'
  | 'gender_vs_degree';

interface ReportFilterState {
  companies: CompanyCode[];
  managements: string[];
  jobFamilies: string[];
  jobSubFamilies: string[];
  positionGrades: string[];
  personalGrades: string[];
  positionDegrees: DegreeLevel[];
  occupantDegrees: DegreeLevel[];
  occupancyStatuses: OccupancyFilterValue[];
  occupantGenders: string[];
  occupantAgeGroups: AgeBucketKey[];
  occupantServiceGroups: ServiceBucketKey[];
  employmentTypes: EmploymentType[];
  postTypes: string[];
  provinces: string[];
  specialConditions: SpecialConditionFilter[];
}

interface ReportSectionsConfig {
  narrative: boolean;
  visualCharts: boolean;
  gradeBalance: boolean;
  degreeBalance: boolean;
  crossTab: boolean;
  companyBreakdown: boolean;
  detailTable: boolean;
}

const DEFAULT_FILTERS: ReportFilterState = {
  companies: [],
  managements: [],
  jobFamilies: [],
  jobSubFamilies: [],
  positionGrades: [],
  personalGrades: [],
  positionDegrees: [],
  occupantDegrees: [],
  occupancyStatuses: [],
  occupantGenders: [],
  occupantAgeGroups: [],
  occupantServiceGroups: [],
  employmentTypes: [],
  postTypes: [],
  provinces: [],
  specialConditions: []
};

const DEFAULT_SECTIONS: ReportSectionsConfig = {
  narrative: true,
  visualCharts: true,
  gradeBalance: true,
  degreeBalance: true,
  crossTab: true,
  companyBreakdown: true,
  detailTable: true
};

const GRADE_RANK = new Map<string, number>(
  ALL_GRADE_ORDER.map((g, idx) => [g, idx])
);

const DEGREE_RANK = new Map<DegreeLevel, number>(
  ORDERED_DEGREES.map((d, idx) => [d, idx])
);

function getGradeMatchStatus(pos: Position): 'match' | 'personal_higher' | 'personal_lower' | 'unknown' {
  if (pos.occupancyStatus !== 'دارای شاغل') return 'unknown';
  if (pos.employmentType && !hasPersonalGrade(pos.employmentType)) return 'unknown';
  const posG = normalizePositionGrade(pos.grade);
  const perG = normalizePositionGrade(pos.occupantPersonalGrade);
  const posRank = GRADE_RANK.get(posG);
  const perRank = GRADE_RANK.get(perG);
  if (posRank === undefined || perRank === undefined) return 'unknown';
  if (perRank === posRank) return 'match';
  return perRank > posRank ? 'personal_higher' : 'personal_lower';
}

function getDegreeMatchStatus(pos: Position): 'match' | 'occupant_higher' | 'occupant_lower' | 'unknown' {
  if (pos.occupancyStatus !== 'دارای شاغل' || !pos.occupantDegreeLevel || !pos.degreeLevel) return 'unknown';
  const posRank = DEGREE_RANK.get(pos.degreeLevel);
  const occRank = DEGREE_RANK.get(pos.occupantDegreeLevel);
  if (posRank === undefined || occRank === undefined) return 'unknown';
  if (occRank === posRank) return 'match';
  return occRank > posRank ? 'occupant_higher' : 'occupant_lower';
}

function toggleArrayItem<T>(arr: T[], item: T): T[] {
  return arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item];
}

const SPECIAL_CONDITION_LABELS: Record<SpecialConditionFilter, string> = {
  NEAR_RETIREMENT: 'در آستانه بازنشستگی',
  DEFERRED_RETIREMENT: 'دارای مجوز تعویق بازنشستگی',
  VETERAN_CONVERSION: 'تبدیل وضعیت ایثارگری',
  ORG_BLOCKED: 'بلوکه ساختار سازمانی',
  ACTIVE_REQUEST: 'دارای درخواست فعال جذب',
  KEY_POSITION: 'سمت‌های کلیدی'
};

const SPECIAL_CONDITION_LIST: SpecialConditionFilter[] = [
  'NEAR_RETIREMENT',
  'DEFERRED_RETIREMENT',
  'VETERAN_CONVERSION',
  'ORG_BLOCKED',
  'ACTIVE_REQUEST',
  'KEY_POSITION'
];

function matchesSpecialCondition(p: Position, cond: SpecialConditionFilter): boolean {
  switch (cond) {
    case 'NEAR_RETIREMENT':
      return p.occupancyStatus === 'دارای شاغل' && Boolean(p.isNearRetirement);
    case 'DEFERRED_RETIREMENT':
      return p.occupancyStatus === 'دارای شاغل' && Boolean(p.hasRetirementDeferral);
    case 'VETERAN_CONVERSION':
      return p.occupancyStatus === 'دارای شاغل' && Boolean(p.veteranConversionLicense);
    case 'ORG_BLOCKED':
      return Boolean(p.isOrgStructureBlocked);
    case 'ACTIVE_REQUEST':
      return (
        p.requestStatus !== 'بدون درخواست' &&
        p.requestStatus !== 'عدم تائید' &&
        p.requestStatus !== 'درخواست حذف از نیاز جذب'
      );
    case 'KEY_POSITION':
      return Boolean(p.isKeyPosition);
  }
}

interface ComboOption {
  value: string;
  label: string;
  subtitle?: string;
  code?: string;
}

interface ReportMultiSelectComboProps {
  comboKey: string;
  label: string;
  icon?: React.ReactNode;
  options: ComboOption[];
  selectedValues: string[];
  onToggle: (value: string) => void;
  onSelectAll: () => void;
  onSelectValues?: (values: string[]) => void;
  allLabel: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  emptyMessage?: string;
  alignLeftOnLg?: boolean;
}

const ReportMultiSelectCombo: React.FC<ReportMultiSelectComboProps> = ({
  comboKey,
  label,
  icon,
  options,
  selectedValues,
  onToggle,
  onSelectAll,
  onSelectValues,
  allLabel,
  searchPlaceholder = 'جستجو...',
  searchable,
  isOpen,
  onToggleOpen,
  onClose,
  emptyMessage = 'موردی با این عبارت یافت نشد',
  alignLeftOnLg = false
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const showSearch = searchable ?? options.length > 6;

  useEffect(() => {
    if (!isOpen && searchQuery) {
      setSearchQuery('');
    }
  }, [isOpen, searchQuery]);

  const filteredOptions = useMemo(() => {
    if (!showSearch || !searchQuery.trim()) return options;
    return options.filter(
      opt =>
        matchesNormalizedSearch(opt.label, searchQuery) ||
        (opt.subtitle && matchesNormalizedSearch(opt.subtitle, searchQuery)) ||
        (opt.code && matchesNormalizedSearch(opt.code, searchQuery))
    );
  }, [options, showSearch, searchQuery]);

  const selectedLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    options.forEach(opt => map.set(opt.value, opt.label));
    return map;
  }, [options]);

  const summaryText = useMemo(() => {
    if (selectedValues.length === 0) return allLabel;
    if (selectedValues.length === 1) {
      return selectedLabelMap.get(selectedValues[0]) || selectedValues[0];
    }
    const firstLabel = selectedLabelMap.get(selectedValues[0]) || selectedValues[0];
    return `${firstLabel} و ${toPersianDigits(selectedValues.length - 1)} مورد دیگر`;
  }, [selectedValues, selectedLabelMap, allLabel]);

  const hasSelection = selectedValues.length > 0;

  return (
    <div className="relative" data-combo-key={comboKey}>
      <div className="flex items-center justify-between gap-1 mb-1 px-0.5">
        <span
          title={label}
          className="text-[11px] font-bold text-slate-700 flex items-center gap-1 min-w-0"
        >
          {icon && <span className="shrink-0 flex items-center [&>svg]:w-3 [&>svg]:h-3">{icon}</span>}
          <span className="truncate">{label}</span>
        </span>
        {hasSelection && (
          <span className="text-[9px] font-vazir-fd tabular-nums px-1 py-0.5 rounded shrink-0 bg-indigo-100 text-indigo-800 font-bold leading-none">
            {toPersianDigits(selectedValues.length)} انتخاب
          </span>
        )}
      </div>

      <div
        className={`flex items-center h-8 rounded-lg border bg-white transition-all ${
          isOpen
            ? 'border-indigo-500 ring-2 ring-indigo-500/15'
            : hasSelection
            ? 'border-indigo-300 bg-indigo-50/20'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          title={summaryText}
          className="flex-1 min-w-0 h-full px-2 flex items-center justify-between gap-1 text-right text-[11px] cursor-pointer"
        >
          <span
            className={`truncate ${
              hasSelection ? 'text-slate-900 font-semibold' : 'text-slate-500 font-medium'
            }`}
          >
            {summaryText}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-indigo-600' : ''
            }`}
          />
        </button>

        {hasSelection && (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onSelectAll();
            }}
            title="بازگشت به همه موارد"
            className="h-full px-1.5 text-slate-400 hover:text-rose-600 border-r border-slate-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          className={`absolute top-full mt-1.5 z-40 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden min-w-[240px] ${
            alignLeftOnLg ? 'right-0 lg:right-auto lg:left-0' : 'right-0'
          }`}
        >
          {showSearch && (
            <div className="p-2 border-b border-slate-100 bg-slate-50/70">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pr-8 pl-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="px-2 py-1.5 border-b border-slate-100 bg-slate-50/40 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onSelectAll}
              className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                !hasSelection
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Check className={`w-3.5 h-3.5 ${!hasSelection ? 'opacity-100' : 'opacity-30'}`} />
              <span>{allLabel} (بدون محدودیت)</span>
            </button>

            {onSelectValues && filteredOptions.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const merged = new Set(selectedValues);
                  filteredOptions.forEach(o => merged.add(o.value));
                  onSelectValues(Array.from(merged));
                }}
                className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 px-1.5 py-1 rounded hover:bg-indigo-50 cursor-pointer shrink-0"
              >
                انتخاب {searchQuery.trim() ? 'نتایج' : 'همه'} ({toPersianDigits(filteredOptions.length)})
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5 divide-y divide-slate-50">
            {filteredOptions.length === 0 ? (
              <div className="py-6 text-center text-[11px] text-slate-400">{emptyMessage}</div>
            ) : (
              filteredOptions.map(opt => {
                const selected = selectedValues.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onToggle(opt.value)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-right transition-colors cursor-pointer ${
                      selected
                        ? 'bg-indigo-50/80 text-indigo-950 font-bold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                          selected
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate">{opt.label}</div>
                        {opt.subtitle && (
                          <div className="text-[10px] text-slate-400 font-normal truncate">
                            {opt.subtitle}
                          </div>
                        )}
                      </div>
                    </div>
                    {opt.code && (
                      <span className="text-[10px] font-vazir-fd tabular-nums text-slate-400 shrink-0">
                        {toPersianDigits(opt.code)}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 font-vazir-fd tabular-nums">
              {hasSelection
                ? `${toPersianDigits(selectedValues.length)} مورد انتخاب شده`
                : `همه ${toPersianDigits(options.length)} مورد`}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
            >
              تأیید و بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const AnalyticalReportPage: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { positions, currentUser } = useApp();

  const isCompanyScoped = currentUser.role === 'manager' && Boolean(currentUser.company);
  const scopedCompanyInfo = isCompanyScoped && currentUser.company ? COMPANIES[currentUser.company] : null;

  const scopedBasePositions = useMemo(() => {
    if (isCompanyScoped && currentUser.company) {
      return positions.filter(p => p.company === currentUser.company);
    }
    return positions;
  }, [positions, isCompanyScoped, currentUser.company]);

  const [draftFilters, setDraftFilters] = useState<ReportFilterState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<ReportFilterState>(DEFAULT_FILTERS);
  const [sections, setSections] = useState<ReportSectionsConfig>(DEFAULT_SECTIONS);
  const [crossTabMode, setCrossTabMode] = useState<CrossTabAxisMode>('grade_vs_personal');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [openComboKey, setOpenComboKey] = useState<string | null>(null);
  const [copiedNarrative, setCopiedNarrative] = useState(false);
  const [generatedAt, setGeneratedAt] = useState<string>(() => getTodayPersianDate());

  useEffect(() => {
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setOpenComboKey(null);
  }, [currentUser.personnelCode]);

  useEffect(() => {
    if (!openComboKey) return;
    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest(`[data-combo-key="${openComboKey}"]`)) {
        setOpenComboKey(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenComboKey(null);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openComboKey]);

  // Available options extracted from scoped data
  const availableManagements = useMemo(() => {
    const source = draftFilters.companies.length > 0
      ? scopedBasePositions.filter(p => draftFilters.companies.includes(p.company))
      : scopedBasePositions;
    const set = new Set<string>();
    source.forEach(p => {
      if (p.management && p.management.trim()) set.add(p.management.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fa'));
  }, [scopedBasePositions, draftFilters.companies]);

  const availableProvinces = useMemo(() => {
    const baseSet = new Set<string>(IRAN_PROVINCES);
    const extraProvinces = new Set<string>();
    scopedBasePositions.forEach(p => {
      const prov = p.province?.trim();
      if (prov && !baseSet.has(prov)) {
        extraProvinces.add(prov);
      }
    });
    return [
      ...IRAN_PROVINCES,
      ...Array.from(extraProvinces).sort((a, b) => a.localeCompare(b, 'fa'))
    ];
  }, [scopedBasePositions]);

  const availableGrades = useMemo(() => {
    const set = new Set<string>();
    scopedBasePositions.forEach(p => {
      const g = normalizePositionGrade(p.grade);
      if (g) set.add(g);
      const pg = normalizePositionGrade(p.occupantPersonalGrade);
      if (pg) set.add(pg);
    });
    return ALL_GRADE_ORDER.filter(g => set.has(g));
  }, [scopedBasePositions]);

  const availablePostTypes = useMemo(() => {
    const set = new Set<string>();
    scopedBasePositions.forEach(p => {
      if (p.postType && p.postType.trim()) set.add(p.postType.trim());
    });
    return Array.from(set).sort();
  }, [scopedBasePositions]);

  const availableSubFamilyOptions = useMemo(() => {
    const targetFamilies =
      draftFilters.jobFamilies.length > 0
        ? OIL_JOB_FAMILIES.filter(f => draftFilters.jobFamilies.includes(f.familyCode))
        : OIL_JOB_FAMILIES;
    return targetFamilies.flatMap(fam =>
      fam.subFamilies.map(sf => ({
        key: `${fam.familyCode}:${sf.subFamilyCode}`,
        familyCode: fam.familyCode,
        familyName: fam.familyName,
        subFamilyCode: sf.subFamilyCode,
        subFamilyName: sf.subFamilyName
      }))
    );
  }, [draftFilters.jobFamilies]);

  const currentJalaliYear = useMemo(() => getCurrentJalaliYear(), []);

  const availableGenderOptions = useMemo<ComboOption[]>(() => {
    let hasMissing = false;
    scopedBasePositions.forEach(p => {
      if (p.occupancyStatus === 'دارای شاغل' && getOccupantGender(p) === MISSING_DATA_LABEL) {
        hasMissing = true;
      }
    });
    const opts: ComboOption[] = [
      { value: 'مرد', label: 'مرد' },
      { value: 'زن', label: 'زن' }
    ];
    if (hasMissing) {
      opts.push({ value: MISSING_DATA_LABEL, label: MISSING_DATA_LABEL });
    }
    return opts;
  }, [scopedBasePositions]);

  const availableAgeOptions = useMemo<ComboOption[]>(() => {
    let hasMissing = false;
    scopedBasePositions.forEach(p => {
      if (p.occupancyStatus === 'دارای شاغل' && getOccupantAge(p, currentJalaliYear) === null) {
        hasMissing = true;
      }
    });
    const opts: ComboOption[] = AGE_BUCKET_OPTIONS.map(item => ({
      value: item.key,
      label: item.label
    }));
    if (hasMissing) {
      opts.push({ value: 'MISSING', label: MISSING_DATA_LABEL });
    }
    return opts;
  }, [scopedBasePositions, currentJalaliYear]);

  const availableServiceOptions = useMemo<ComboOption[]>(() => {
    let hasMissing = false;
    scopedBasePositions.forEach(p => {
      if (p.occupancyStatus === 'دارای شاغل' && getOccupantServiceYears(p, currentJalaliYear) === null) {
        hasMissing = true;
      }
    });
    const opts: ComboOption[] = SERVICE_BUCKET_OPTIONS.map(item => ({
      value: item.key,
      label: item.label
    }));
    if (hasMissing) {
      opts.push({ value: 'MISSING', label: MISSING_DATA_LABEL });
    }
    return opts;
  }, [scopedBasePositions, currentJalaliYear]);

  const filterPositions = (source: Position[], filters: ReportFilterState): Position[] => {
    return source.filter(p => {
      if (filters.companies.length > 0 && !filters.companies.includes(p.company)) return false;
      if (filters.managements.length > 0 && !filters.managements.includes((p.management || '').trim())) return false;
      if (filters.jobFamilies.length > 0 && !filters.jobFamilies.includes(p.jobFamilyCode)) return false;
      if (
        filters.jobSubFamilies.length > 0 &&
        !filters.jobSubFamilies.includes(`${p.jobFamilyCode}:${p.jobSubFamilyCode}`)
      ) {
        return false;
      }

      if (filters.positionGrades.length > 0) {
        const g = normalizePositionGrade(p.grade);
        if (!filters.positionGrades.includes(g)) return false;
      }

      if (filters.personalGrades.length > 0) {
        const pg = normalizePositionGrade(p.occupantPersonalGrade);
        if (!pg || !filters.personalGrades.includes(pg)) return false;
      }

      if (filters.positionDegrees.length > 0 && (!p.degreeLevel || !filters.positionDegrees.includes(p.degreeLevel))) return false;

      if (filters.occupantDegrees.length > 0) {
        if (!p.occupantDegreeLevel || !filters.occupantDegrees.includes(p.occupantDegreeLevel)) return false;
      }

      if (filters.occupancyStatuses.length > 0) {
        if (!p.occupancyStatus || !filters.occupancyStatuses.includes(p.occupancyStatus)) {
          return false;
        }
      }

      if (filters.occupantGenders.length > 0) {
        if (p.occupancyStatus !== 'دارای شاغل') return false;
        const gender = getOccupantGender(p);
        if (!filters.occupantGenders.includes(gender)) return false;
      }

      if (filters.occupantAgeGroups.length > 0) {
        if (p.occupancyStatus !== 'دارای شاغل') return false;
        const ageBucket = getAgeBucket(getOccupantAge(p, currentJalaliYear));
        if (!filters.occupantAgeGroups.includes(ageBucket)) return false;
      }

      if (filters.occupantServiceGroups.length > 0) {
        if (p.occupancyStatus !== 'دارای شاغل') return false;
        const serviceBucket = getServiceBucket(getOccupantServiceYears(p, currentJalaliYear));
        if (!filters.occupantServiceGroups.includes(serviceBucket)) return false;
      }

      if (filters.employmentTypes.length > 0) {
        if (!p.employmentType || !filters.employmentTypes.includes(p.employmentType)) return false;
      }

      if (filters.postTypes.length > 0) {
        const pt = (p.postType || '').trim();
        if (!pt || !filters.postTypes.includes(pt)) return false;
      }

      if (filters.provinces.length > 0) {
        if (!p.province || !filters.provinces.includes(p.province)) return false;
      }

      if (
        filters.specialConditions.length > 0 &&
        !filters.specialConditions.some(cond => matchesSpecialCondition(p, cond))
      ) {
        return false;
      }

      return true;
    });
  };

  const draftPreviewPositions = useMemo(
    () => filterPositions(scopedBasePositions, draftFilters),
    [scopedBasePositions, draftFilters, currentJalaliYear]
  );

  const reportPositions = useMemo(
    () => filterPositions(scopedBasePositions, appliedFilters),
    [scopedBasePositions, appliedFilters, currentJalaliYear]
  );

  const hasPendingFilterChanges = useMemo(
    () => JSON.stringify(draftFilters) !== JSON.stringify(appliedFilters),
    [draftFilters, appliedFilters]
  );

  const handleGenerateReport = () => {
    setOpenComboKey(null);
    setAppliedFilters(draftFilters);
    setGeneratedAt(getTodayPersianDate());
  };

  const handleResetFilters = () => {
    setOpenComboKey(null);
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setGeneratedAt(getTodayPersianDate());
  };


  // Core analytical aggregations on reportPositions
  const analytics = useMemo(() => {
    const total = reportPositions.length;
    const occupiedList = reportPositions.filter(p => p.occupancyStatus === 'دارای شاغل');
    const vacantList = reportPositions.filter(p => p.occupancyStatus === 'بلاتصدی');
    const occupied = occupiedList.length;
    const vacant = vacantList.length;
    const occupiedPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
    const vacantPct = total > 0 ? Math.round((vacant / total) * 100) : 0;

    let gradeMatch = 0;
    let gradePersonalHigher = 0;
    let gradePersonalLower = 0;
    let gradeUnknown = 0;

    let degreeMatch = 0;
    let degreeOccupantHigher = 0;
    let degreeOccupantLower = 0;
    let degreeUnknown = 0;

    let nearRetirementCount = 0;
    let deferredCount = 0;
    let veteranCount = 0;
    let blockedCount = 0;
    let activeReqCount = 0;
    let vacantWithReqCount = 0;
    let vacantWithoutReqCount = 0;
    let keyPositionCount = 0;

    const posGradeCounts = new Map<string, number>();
    const personalGradeCounts = new Map<string, number>();
    const posDegreeCounts = new Map<DegreeLevel, number>();
    const occDegreeCounts = new Map<DegreeLevel, number>();
    const employmentCounts = new Map<string, number>();
    const subFamilyCounts = new Map<string, number>();
    const familyCounts = new Map<string, { code: string; name: string; total: number; occupied: number }>();

    reportPositions.forEach(p => {
      const g = normalizePositionGrade(p.grade);
      if (g) posGradeCounts.set(g, (posGradeCounts.get(g) || 0) + 1);

      if (p.degreeLevel) {
        posDegreeCounts.set(p.degreeLevel, (posDegreeCounts.get(p.degreeLevel) || 0) + 1);
      }

      if (p.jobSubFamilyName) {
        subFamilyCounts.set(p.jobSubFamilyName, (subFamilyCounts.get(p.jobSubFamilyName) || 0) + 1);
      }

      const famEntry = familyCounts.get(p.jobFamilyCode) || {
        code: p.jobFamilyCode,
        name: p.jobFamilyName,
        total: 0,
        occupied: 0
      };
      famEntry.total += 1;
      if (p.occupancyStatus === 'دارای شاغل') famEntry.occupied += 1;
      familyCounts.set(p.jobFamilyCode, famEntry);

      if (p.isKeyPosition) keyPositionCount += 1;
      if (p.isOrgStructureBlocked) blockedCount += 1;
      const hasActiveReq =
        p.requestStatus !== 'بدون درخواست' &&
        p.requestStatus !== 'عدم تائید' &&
        p.requestStatus !== 'درخواست حذف از نیاز جذب';
      if (hasActiveReq) {
        activeReqCount += 1;
      }

      if (p.occupancyStatus === 'دارای شاغل') {
        const pg = normalizePositionGrade(p.occupantPersonalGrade);
        if (pg) personalGradeCounts.set(pg, (personalGradeCounts.get(pg) || 0) + 1);

        if (p.occupantDegreeLevel) {
          occDegreeCounts.set(p.occupantDegreeLevel, (occDegreeCounts.get(p.occupantDegreeLevel) || 0) + 1);
        }

        if (p.employmentType) {
          employmentCounts.set(p.employmentType, (employmentCounts.get(p.employmentType) || 0) + 1);
        }

        const gm = getGradeMatchStatus(p);
        if (gm === 'match') gradeMatch += 1;
        else if (gm === 'personal_higher') gradePersonalHigher += 1;
        else if (gm === 'personal_lower') gradePersonalLower += 1;
        else gradeUnknown += 1;

        const dm = getDegreeMatchStatus(p);
        if (dm === 'match') degreeMatch += 1;
        else if (dm === 'occupant_higher') degreeOccupantHigher += 1;
        else if (dm === 'occupant_lower') degreeOccupantLower += 1;
        else degreeUnknown += 1;

        if (p.isNearRetirement) nearRetirementCount += 1;
        if (p.hasRetirementDeferral) deferredCount += 1;
        if (p.veteranConversionLicense) veteranCount += 1;
      } else {
        if (hasActiveReq) vacantWithReqCount += 1;
        else vacantWithoutReqCount += 1;
      }
    });

    const gradeComparedTotal = gradeMatch + gradePersonalHigher + gradePersonalLower;
    const degreeComparedTotal = degreeMatch + degreeOccupantHigher + degreeOccupantLower;

    // Grade comparison rows
    const allSeenGrades = OIL_POSITION_GRADES.filter(
      g => posGradeCounts.has(g) || personalGradeCounts.has(g)
    );
    const gradeComparisonRows = allSeenGrades.map(g => ({
      grade: g,
      posCount: posGradeCounts.get(g) || 0,
      personalCount: personalGradeCounts.get(g) || 0
    }));

    // Degree comparison rows
    const degreeComparisonRows = ORDERED_DEGREES.map(deg => ({
      degree: deg,
      posCount: posDegreeCounts.get(deg) || 0,
      occCount: occDegreeCounts.get(deg) || 0
    }));

    // Most frequent grades, degrees, employment types & subfamilies
    const topPosGrade = [...posGradeCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const topPersonalGrade = [...personalGradeCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const topPosDegree = [...posDegreeCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const topOccDegree = [...occDegreeCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const topFamily = [...familyCounts.values()].sort((a, b) => b.total - a.total)[0];
    const topSubFamily = [...subFamilyCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const topEmploymentTypes = [...employmentCounts.entries()].sort((a, b) => b[1] - a[1]);

    // Company breakdown
    const companyRows = (isCompanyScoped && currentUser.company ? [currentUser.company] : COMPANY_ORDER)
      .map(code => {
        const list = reportPositions.filter(p => p.company === code);
        const occList = list.filter(p => p.occupancyStatus === 'دارای شاغل');
        const gMatch = occList.filter(p => getGradeMatchStatus(p) === 'match').length;
        const gHigh = occList.filter(p => getGradeMatchStatus(p) === 'personal_higher').length;
        const gLow = occList.filter(p => getGradeMatchStatus(p) === 'personal_lower').length;
        const dMatch = occList.filter(p => getDegreeMatchStatus(p) === 'match').length;
        const dLow = occList.filter(p => getDegreeMatchStatus(p) === 'occupant_lower').length;
        const nearRet = occList.filter(p => p.isNearRetirement).length;
        return {
          code,
          name: COMPANIES[code].name,
          shortName: COMPANIES[code].shortName,
          total: list.length,
          occupied: occList.length,
          vacant: list.length - occList.length,
          gMatch,
          gHigh,
          gLow,
          dMatch,
          dLow,
          nearRet
        };
      })
      .filter(r => r.total > 0);

    const occHealthyCount = Math.max(0, occupied - nearRetirementCount);
    const familyRows = [...familyCounts.values()]
      .map(fam => ({
        code: fam.code,
        name: fam.name,
        total: fam.total,
        occupied: fam.occupied,
        vacant: Math.max(0, fam.total - fam.occupied)
      }))
      .sort((a, b) => b.total - a.total);

    // Occupant Gender, Age & Service Years Breakdown
    const genderCounts = { male: 0, female: 0, missing: 0 };
    const ageBucketsMap = new Map<
      AgeBucketKey,
      { male: number; female: number; missing: number; total: number }
    >();
    const serviceBucketsMap = new Map<ServiceBucketKey, number>();

    let ageSum = 0;
    let ageValidCount = 0;
    let serviceSum = 0;
    let serviceValidCount = 0;

    occupiedList.forEach(p => {
      const gender = getOccupantGender(p);
      if (gender === 'مرد') genderCounts.male += 1;
      else if (gender === 'زن') genderCounts.female += 1;
      else genderCounts.missing += 1;

      const age = getOccupantAge(p, currentJalaliYear);
      if (age !== null) {
        ageSum += age;
        ageValidCount += 1;
      }
      const ageBucket = getAgeBucket(age);
      const ageEntry = ageBucketsMap.get(ageBucket) || { male: 0, female: 0, missing: 0, total: 0 };
      ageEntry.total += 1;
      if (gender === 'مرد') ageEntry.male += 1;
      else if (gender === 'زن') ageEntry.female += 1;
      else ageEntry.missing += 1;
      ageBucketsMap.set(ageBucket, ageEntry);

      const svcYears = getOccupantServiceYears(p, currentJalaliYear);
      if (svcYears !== null) {
        serviceSum += svcYears;
        serviceValidCount += 1;
      }
      const svcBucket = getServiceBucket(svcYears);
      serviceBucketsMap.set(svcBucket, (serviceBucketsMap.get(svcBucket) || 0) + 1);
    });

    const ageGenderRows = [
      ...AGE_BUCKET_OPTIONS.map(item => {
        const entry = ageBucketsMap.get(item.key) || { male: 0, female: 0, missing: 0, total: 0 };
        return { key: item.key, label: item.label, ...entry };
      }),
      ...(ageBucketsMap.has('MISSING')
        ? [
            {
              key: 'MISSING',
              label: MISSING_DATA_LABEL,
              ...(ageBucketsMap.get('MISSING') || { male: 0, female: 0, missing: 0, total: 0 })
            }
          ]
        : [])
    ];

    const serviceBracketRows = [
      ...SERVICE_BUCKET_OPTIONS.map(item => ({
        key: item.key,
        label: item.label,
        count: serviceBucketsMap.get(item.key) || 0
      })),
      ...(serviceBucketsMap.has('MISSING')
        ? [
            {
              key: 'MISSING',
              label: MISSING_DATA_LABEL,
              count: serviceBucketsMap.get('MISSING') || 0
            }
          ]
        : [])
    ];

    const avgAge = ageValidCount > 0 ? Math.round((ageSum / ageValidCount) * 10) / 10 : null;
    const avgServiceYears =
      serviceValidCount > 0 ? Math.round((serviceSum / serviceValidCount) * 10) / 10 : null;

    return {
      total,
      occupied,
      vacant,
      occupiedPct,
      vacantPct,
      occHealthyCount,
      vacantWithReqCount,
      vacantWithoutReqCount,
      gradeMatch,
      gradePersonalHigher,
      gradePersonalLower,
      gradeUnknown,
      gradeComparedTotal,
      degreeMatch,
      degreeOccupantHigher,
      degreeOccupantLower,
      degreeUnknown,
      degreeComparedTotal,
      nearRetirementCount,
      deferredCount,
      veteranCount,
      blockedCount,
      activeReqCount,
      keyPositionCount,
      gradeComparisonRows,
      degreeComparisonRows,
      topPosGrade,
      topPersonalGrade,
      topPosDegree,
      topOccDegree,
      topFamily,
      topSubFamily,
      topEmploymentTypes,
      companyRows,
      familyRows,
      genderCounts,
      ageGenderRows,
      serviceBracketRows,
      avgAge,
      avgServiceYears
    };
  }, [reportPositions, isCompanyScoped, currentUser.company, currentJalaliYear]);

  // Dynamic Cross-Tab Matrix computation
  const crossTab = useMemo(() => {
    let rowTitle = '';
    let colTitle = '';
    let rowKeys: string[] = [];
    let colKeys: string[] = [];
    const matrix = new Map<string, Map<string, number>>();
    let highlightDiagonal = false;

    const addCell = (r: string, c: string) => {
      if (!matrix.has(r)) matrix.set(r, new Map());
      const rowMap = matrix.get(r)!;
      rowMap.set(c, (rowMap.get(c) || 0) + 1);
    };

    if (crossTabMode === 'grade_vs_personal') {
      rowTitle = 'پایه سمت سازمانی';
      colTitle = 'پایه شخصی شاغل';
      highlightDiagonal = true;
      const rSet = new Set<string>();
      const cSet = new Set<string>();
      reportPositions.forEach(p => {
        if (p.occupancyStatus !== 'دارای شاغل') return;
        const rg = normalizePositionGrade(p.grade) || MISSING_DATA_LABEL;
        const cg = normalizePositionGrade(p.occupantPersonalGrade) || 'بدون پایه شخصی';
        rSet.add(rg);
        cSet.add(cg);
        addCell(rg, cg);
      });
      rowKeys = Array.from(rSet).sort(comparePositionGrades);
      colKeys = Array.from(cSet).sort(comparePositionGrades);
    } else if (crossTabMode === 'degree_vs_occupant_degree') {
      rowTitle = 'تحصیلات مبنای سمت';
      colTitle = 'تحصیلات شاغل';
      highlightDiagonal = true;
      const rSet = new Set<string>();
      const cSet = new Set<string>();
      reportPositions.forEach(p => {
        if (p.occupancyStatus !== 'دارای شاغل') return;
        const rd = p.degreeLevel || MISSING_DATA_LABEL;
        const cd = p.occupantDegreeLevel || MISSING_DATA_LABEL;
        rSet.add(rd);
        cSet.add(cd);
        addCell(rd, cd);
      });
      rowKeys = [
        ...ORDERED_DEGREES.filter(d => rSet.has(d)),
        ...(rSet.has(MISSING_DATA_LABEL) ? [MISSING_DATA_LABEL] : [])
      ];
      colKeys = [
        ...ORDERED_DEGREES.filter(d => cSet.has(d)),
        ...(cSet.has(MISSING_DATA_LABEL) ? [MISSING_DATA_LABEL] : [])
      ];
    } else if (crossTabMode === 'family_vs_company') {
      rowTitle = 'خانواده شغلی';
      colTitle = 'شرکت اصلی';
      const rSet = new Set<string>();
      const cSet = new Set<string>();
      reportPositions.forEach(p => {
        const rf = p.jobFamilyName ? `${p.jobFamilyName} (${toPersianDigits(p.jobFamilyCode)})` : MISSING_DATA_LABEL;
        const cc = COMPANIES[p.company].shortName;
        rSet.add(rf);
        cSet.add(cc);
        addCell(rf, cc);
      });
      rowKeys = Array.from(rSet).sort((a, b) => a.localeCompare(b, 'fa'));
      colKeys = COMPANY_ORDER.map(c => COMPANIES[c].shortName).filter(name => cSet.has(name));
    } else if (crossTabMode === 'grade_vs_occupant_degree') {
      rowTitle = 'پایه سمت سازمانی';
      colTitle = 'تحصیلات شاغل';
      const rSet = new Set<string>();
      const cSet = new Set<string>();
      reportPositions.forEach(p => {
        if (p.occupancyStatus !== 'دارای شاغل') return;
        const rg = normalizePositionGrade(p.grade) || MISSING_DATA_LABEL;
        const cd = p.occupantDegreeLevel || MISSING_DATA_LABEL;
        rSet.add(rg);
        cSet.add(cd);
        addCell(rg, cd);
      });
      rowKeys = Array.from(rSet).sort(comparePositionGrades);
      colKeys = [
        ...ORDERED_DEGREES.filter(d => cSet.has(d)),
        ...(cSet.has(MISSING_DATA_LABEL) ? [MISSING_DATA_LABEL] : [])
      ];
    } else if (crossTabMode === 'age_vs_service') {
      rowTitle = 'گروه سنی شاغلین';
      colTitle = 'سابقه خدمت';
      const rSet = new Set<AgeBucketKey>();
      const cSet = new Set<ServiceBucketKey>();
      reportPositions.forEach(p => {
        if (p.occupancyStatus !== 'دارای شاغل') return;
        const rk = getAgeBucket(getOccupantAge(p, currentJalaliYear));
        const ck = getServiceBucket(getOccupantServiceYears(p, currentJalaliYear));
        rSet.add(rk);
        cSet.add(ck);
        addCell(AGE_BUCKET_LABELS[rk], SERVICE_BUCKET_LABELS[ck]);
      });
      const orderedAges: AgeBucketKey[] = [
        ...AGE_BUCKET_OPTIONS.map(o => o.key),
        'MISSING'
      ];
      const orderedSvc: ServiceBucketKey[] = [
        ...SERVICE_BUCKET_OPTIONS.map(o => o.key),
        'MISSING'
      ];
      rowKeys = orderedAges.filter(k => rSet.has(k)).map(k => AGE_BUCKET_LABELS[k]);
      colKeys = orderedSvc.filter(k => cSet.has(k)).map(k => SERVICE_BUCKET_LABELS[k]);
    } else if (crossTabMode === 'gender_vs_degree') {
      rowTitle = 'جنسیت شاغلین';
      colTitle = 'تحصیلات شاغل';
      const rSet = new Set<string>();
      const cSet = new Set<string>();
      reportPositions.forEach(p => {
        if (p.occupancyStatus !== 'دارای شاغل') return;
        const rg = getOccupantGender(p);
        const cd = p.occupantDegreeLevel || MISSING_DATA_LABEL;
        rSet.add(rg);
        cSet.add(cd);
        addCell(rg, cd);
      });
      rowKeys = ['مرد', 'زن', MISSING_DATA_LABEL].filter(g => rSet.has(g));
      colKeys = [
        ...ORDERED_DEGREES.filter(d => cSet.has(d)),
        ...(cSet.has(MISSING_DATA_LABEL) ? [MISSING_DATA_LABEL] : [])
      ];
    } else {
      rowTitle = 'رابطه استخدامی';
      colTitle = 'تحصیلات شاغل';
      const rSet = new Set<string>();
      const cSet = new Set<string>();
      reportPositions.forEach(p => {
        if (p.occupancyStatus !== 'دارای شاغل') return;
        const re = p.employmentType || MISSING_DATA_LABEL;
        const cd = p.occupantDegreeLevel || MISSING_DATA_LABEL;
        rSet.add(re);
        cSet.add(cd);
        addCell(re, cd);
      });
      rowKeys = [
        ...EMPLOYMENT_TYPES.filter(e => rSet.has(e)),
        ...(rSet.has(MISSING_DATA_LABEL) ? [MISSING_DATA_LABEL] : [])
      ];
      colKeys = [
        ...ORDERED_DEGREES.filter(d => cSet.has(d)),
        ...(cSet.has(MISSING_DATA_LABEL) ? [MISSING_DATA_LABEL] : [])
      ];
    }

    const rowTotals = rowKeys.map(r =>
      colKeys.reduce((acc, c) => acc + (matrix.get(r)?.get(c) || 0), 0)
    );
    const colTotals = colKeys.map(c =>
      rowKeys.reduce((acc, r) => acc + (matrix.get(r)?.get(c) || 0), 0)
    );
    const grandTotal = rowTotals.reduce((a, b) => a + b, 0);

    return { rowTitle, colTitle, rowKeys, colKeys, matrix, rowTotals, colTotals, grandTotal, highlightDiagonal };
  }, [reportPositions, crossTabMode, currentJalaliYear]);

  // Active filter summary labels
  const activeFilterTags = useMemo(() => {
    const tags: { label: string; value: string }[] = [];
    if (appliedFilters.companies.length > 0) {
      tags.push({
        label: 'شرکت',
        value: appliedFilters.companies.map(c => COMPANIES[c].shortName).join('، ')
      });
    }
    if (appliedFilters.managements.length > 0) {
      tags.push({ label: 'شرکت فرعی', value: appliedFilters.managements.join('، ') });
    }
    if (appliedFilters.jobFamilies.length > 0) {
      const names = appliedFilters.jobFamilies.map(
        code => OIL_JOB_FAMILIES.find(f => f.familyCode === code)?.familyName || code
      );
      tags.push({ label: 'خانواده شغلی', value: names.join('، ') });
    }
    if (appliedFilters.jobSubFamilies.length > 0) {
      const names = appliedFilters.jobSubFamilies.map(key => {
        const [famCode, subCode] = key.split(':');
        const fam = OIL_JOB_FAMILIES.find(f => f.familyCode === famCode);
        const sf = fam?.subFamilies.find(s => s.subFamilyCode === subCode);
        if (!sf) return key;
        return appliedFilters.jobFamilies.length === 1
          ? sf.subFamilyName
          : `${sf.subFamilyName} (${fam?.familyName || famCode})`;
      });
      tags.push({ label: 'زیرخانواده شغلی', value: names.join('، ') });
    }
    if (appliedFilters.positionGrades.length > 0) {
      tags.push({
        label: 'پایه سازمانی',
        value: appliedFilters.positionGrades.map(g => formatPositionGrade(g)).join('، ')
      });
    }
    if (appliedFilters.personalGrades.length > 0) {
      tags.push({
        label: 'پایه شخصی',
        value: appliedFilters.personalGrades.map(g => formatPositionGrade(g)).join('، ')
      });
    }
    if (appliedFilters.positionDegrees.length > 0) {
      tags.push({ label: 'تحصیلات سمت', value: appliedFilters.positionDegrees.join('، ') });
    }
    if (appliedFilters.occupantDegrees.length > 0) {
      tags.push({ label: 'تحصیلات شاغل', value: appliedFilters.occupantDegrees.join('، ') });
    }
    if (appliedFilters.occupancyStatuses.length > 0) {
      tags.push({ label: 'تصدی', value: appliedFilters.occupancyStatuses.join('، ') });
    }
    if (appliedFilters.occupantGenders.length > 0) {
      tags.push({ label: 'جنسیت شاغلین', value: appliedFilters.occupantGenders.join('، ') });
    }
    if (appliedFilters.occupantAgeGroups.length > 0) {
      tags.push({
        label: 'سن شاغلین',
        value: appliedFilters.occupantAgeGroups.map(k => AGE_BUCKET_LABELS[k]).join('، ')
      });
    }
    if (appliedFilters.occupantServiceGroups.length > 0) {
      tags.push({
        label: 'سابقه خدمت شاغلین',
        value: appliedFilters.occupantServiceGroups.map(k => SERVICE_BUCKET_LABELS[k]).join('، ')
      });
    }
    if (appliedFilters.employmentTypes.length > 0) {
      tags.push({ label: 'رابطه استخدامی', value: appliedFilters.employmentTypes.join('، ') });
    }
    if (appliedFilters.postTypes.length > 0) {
      tags.push({ label: 'کد سمت', value: appliedFilters.postTypes.map(toPersianDigits).join('، ') });
    }
    if (appliedFilters.provinces.length > 0) {
      tags.push({ label: 'استان', value: appliedFilters.provinces.join('، ') });
    }
    if (appliedFilters.specialConditions.length > 0) {
      tags.push({
        label: 'وضعیت ویژه',
        value: appliedFilters.specialConditions.map(c => SPECIAL_CONDITION_LABELS[c]).join('، ')
      });
    }
    return tags;
  }, [appliedFilters]);

  // Cohesive formal narrative report synthesized from current filtered dataset
  const cohesiveNarrativeParagraphs = useMemo(() => {
    if (reportPositions.length === 0) return [];

    const scopeLabel = scopedCompanyInfo
      ? scopedCompanyInfo.name
      : 'وزارت نفت و شرکت‌های اصلی تابعه';
    const filterSummaryText =
      activeFilterTags.length > 0
        ? `با اعمال فیلترهای «${activeFilterTags.map(t => `${t.label}: ${t.value}`).join('؛ ')}»`
        : 'در نمای جامع کل جامعه آماری بدون محدودیت فیلتر';

    const sortedCompanies = [...analytics.companyRows].sort((a, b) => b.total - a.total);
    const companyLeadText =
      sortedCompanies.length > 1
        ? `از منظر توزیع سازمانی، بیشترین سهم سمت‌های این برش در ${sortedCompanies[0].name} (${toPersianDigits(sortedCompanies[0].total)} سمت معادل ${toPersianDigits(Math.round((sortedCompanies[0].total / analytics.total) * 100))}٪) و پس از آن در ${sortedCompanies[1].name} (${toPersianDigits(sortedCompanies[1].total)} سمت) متمرکز است.`
        : sortedCompanies.length === 1
        ? `تمامی سمت‌های این برش در حوزه ${sortedCompanies[0].name} قرار دارند.`
        : '';

    const knownGenderTotal = analytics.genderCounts.male + analytics.genderCounts.female;
    const demographicBits: string[] = [];
    if (knownGenderTotal > 0) {
      const malePct = Math.round((analytics.genderCounts.male / knownGenderTotal) * 100);
      demographicBits.push(
        `ترکیب جنسیتی شاغلین شامل ${toPersianDigits(analytics.genderCounts.male)} مرد (${toPersianDigits(
          malePct
        )}٪) و ${toPersianDigits(analytics.genderCounts.female)} زن (${toPersianDigits(
          100 - malePct
        )}٪) است`
      );
    }
    if (analytics.avgAge !== null) {
      demographicBits.push(`میانگین سنی شاغلین ${toPersianDigits(analytics.avgAge)} سال`);
    }
    if (analytics.avgServiceYears !== null) {
      demographicBits.push(`میانگین سابقه خدمت ${toPersianDigits(analytics.avgServiceYears)} سال`);
    }
    const demographicSummaryText =
      demographicBits.length > 0 ? `از نظر مشخصات فردی، ${demographicBits.join(' و ')}.` : '';

    const employmentSummaryText =
      analytics.topEmploymentTypes.length > 0
        ? `در ترکیب رابطه استخدامی شاغلین، سهم اصلی به ترتیب مربوط به ${analytics.topEmploymentTypes
            .slice(0, 3)
            .map(
              ([emp, cnt]) =>
                `«${emp}» (${toPersianDigits(cnt)} نفر، ${toPersianDigits(
                  analytics.occupied > 0 ? Math.round((cnt / analytics.occupied) * 100) : 0
                )}٪)`
            )
            .join('، ')} است.`
        : '';

    const p1 = `بر اساس داده‌های ثبت‌شده در ${scopeLabel} ${filterSummaryText}، مجموعاً ${toPersianDigits(
      analytics.total
    )} سمت سازمانی شناسایی شد که از این تعداد، ${toPersianDigits(
      analytics.occupied
    )} سمت (${toPersianDigits(analytics.occupiedPct)}٪) دارای شاغل و ${toPersianDigits(
      analytics.vacant
    )} سمت (${toPersianDigits(analytics.vacantPct)}٪) در وضعیت بلاتصدی قرار دارد. ${
      analytics.topFamily
        ? `بیشترین تمرکز ساختاری در خانواده شغلی «${analytics.topFamily.name}» با ${toPersianDigits(
            analytics.topFamily.total
          )} سمت${
            analytics.topSubFamily
              ? ` و به‌طور ویژه در زیرخانواده «${analytics.topSubFamily[0]}» (${toPersianDigits(
                  analytics.topSubFamily[1]
                )} سمت)`
              : ''
          } مشاهده می‌شود. `
        : ''
    }${companyLeadText} ${demographicSummaryText} ${employmentSummaryText}`.trim();

    let p2 = '';
    if (analytics.gradeComparedTotal > 0) {
      const matchPct = Math.round((analytics.gradeMatch / analytics.gradeComparedTotal) * 100);
      const highPct = Math.round((analytics.gradePersonalHigher / analytics.gradeComparedTotal) * 100);
      const lowPct = Math.round((analytics.gradePersonalLower / analytics.gradeComparedTotal) * 100);
      p2 = `در ارزیابی هم‌ترازی پایه شخصی شاغلین با پایه سمت‌های سازمانی (مجموع ${toPersianDigits(
        analytics.gradeComparedTotal
      )} شاغل دارای داده کامل)، ${toPersianDigits(analytics.gradeMatch)} نفر (${toPersianDigits(
        matchPct
      )}٪) دقیقاً هم‌پایه با جایگاه سازمانی خود هستند. در مقابل، ${toPersianDigits(
        analytics.gradePersonalHigher
      )} نفر (${toPersianDigits(
        highPct
      )}٪) دارای پایه شخصی بالاتر از پایه سمت بوده که بیانگر ظرفیت آماده برای انتصاب در سطوح بالاتر یا جانشین‌پروری است، و ${toPersianDigits(
        analytics.gradePersonalLower
      )} نفر (${toPersianDigits(
        lowPct
      )}٪) با پایه شخصی پایین‌تر از پایه سمت مشغول به خدمت هستند که نیازمند برنامه‌ریزی ارتقاء شغلی و تطبیق مسیر حرفه‌ای می‌باشند.${
        analytics.topPosGrade && analytics.topPersonalGrade
          ? ` بیشترین فراوانی در پایه‌های سازمانی مربوط به پایه ${formatPositionGrade(
              analytics.topPosGrade[0]
            )} (${toPersianDigits(
              analytics.topPosGrade[1]
            )} سمت) و در پایه‌های شخصی شاغلین مربوط به پایه ${formatPositionGrade(
              analytics.topPersonalGrade[0]
            )} (${toPersianDigits(analytics.topPersonalGrade[1])} نفر) است.`
          : ''
      }`;
    } else {
      p2 =
        'در برش انتخاب‌شده، اطلاعات هم‌زمان پایه سمت سازمانی و پایه شخصی شاغل برای تحلیل مقایسه پایه‌ها موجود نیست یا سمت‌ها بلاتصدی هستند.';
    }

    let p3 = '';
    if (analytics.degreeComparedTotal > 0) {
      const degMatchPct = Math.round((analytics.degreeMatch / analytics.degreeComparedTotal) * 100);
      p3 = `از حیث تطابق سطح تحصیلات شاغلین با شرایط احراز مبنای سمت، از میان ${toPersianDigits(
        analytics.degreeComparedTotal
      )} شاغل ارزیابی‌شده، ${toPersianDigits(analytics.degreeMatch)} نفر (${toPersianDigits(
        degMatchPct
      )}٪) دارای مدرک منطبق با سطح مبنای سمت هستند. همچنین ${toPersianDigits(
        analytics.degreeOccupantHigher
      )} نفر دارای مدرک تحصیلی بالاتر از سطح مبنای سمت هستند که نشان‌دهنده سرمایه علمی مازاد در این گروه است و ${toPersianDigits(
        analytics.degreeOccupantLower
      )} نفر دارای مدرک پایین‌تر از سطح مبنا می‌باشند.${
        analytics.topPosDegree && analytics.topOccDegree
          ? ` مقطع تحصیلی غالب در شرایط احراز سمت‌ها «${analytics.topPosDegree[0]}» (${toPersianDigits(
              analytics.topPosDegree[1]
            )} سمت) و در میان شاغلین «${analytics.topOccDegree[0]}» (${toPersianDigits(
              analytics.topOccDegree[1]
            )} نفر) است.`
          : ''
      }`;
    } else {
      p3 =
        'در این محدوده، داده مقایسه‌ای برای تطابق مدرک تحصیلی شاغل با مقطع مبنای سمت وجود ندارد.';
    }

    const retPct =
      analytics.occupied > 0 ? Math.round((analytics.nearRetirementCount / analytics.occupied) * 100) : 0;
    const recommendations: string[] = [];
    if (analytics.vacantPct >= 25) {
      recommendations.push(
        `با توجه به نرخ قابل‌توجه بلاتصدی (${toPersianDigits(analytics.vacantPct)}٪)، تسریع در تعیین‌تکلیف شیوه‌های جذب و فعال‌سازی درخواست‌های استخدامی برای سمت‌های بلاتصدی اولویت دارد`
      );
    }
    if (analytics.gradePersonalLower > analytics.gradePersonalHigher && analytics.gradePersonalLower > 0) {
      recommendations.push(
        'سهم بیشتر شاغلین با پایه شخصی پایین‌تر از سمت، بازنگری مسیر کارراهه و تسریع فرآیند ارزیابی و ارتقاء پایه را ایجاب می‌کند'
      );
    } else if (analytics.gradePersonalHigher > 0) {
      recommendations.push(
        'بهره‌گیری از شاغلین با پایه شخصی بالاتر از پایه سمت به‌عنوان ذخیره مدیریتی و کاندیدای جانشینی سمت‌های بلاتصدی توصیه می‌شود'
      );
    }
    if (analytics.degreeOccupantLower > 0) {
      recommendations.push(
        'برای شاغلین با شکاف تحصیلی نسبت به شرایط احراز مبنا، استفاده از سازوکار رشته/مقطع جایگزین یا توانمندسازی علمی در دستور کار قرار گیرد'
      );
    }
    if (analytics.nearRetirementCount > 0) {
      recommendations.push(
        `به‌دلیل قرار داشتن ${toPersianDigits(analytics.nearRetirementCount)} شاغل (${toPersianDigits(
          retPct
        )}٪ از شاغلین این برش) در آستانه بازنشستگی، تدوین برنامه جانشین‌پروری و انتقال دانش پیش از خروج ضروری است`
      );
    }

    const p4 = `در ارزیابی ریسک‌های نگهداشت و وضعیت ساختاری، ${toPersianDigits(
      analytics.nearRetirementCount
    )} نفر (${toPersianDigits(retPct)}٪ شاغلین) در آستانه بازنشستگی، ${toPersianDigits(
      analytics.deferredCount
    )} نفر دارای مجوز تعویق بازنشستگی و ${toPersianDigits(
      analytics.veteranCount
    )} نفر مشمول تبدیل وضعیت ایثارگری هستند. از نظر وضعیت ساختاری نیز ${toPersianDigits(
      analytics.keyPositionCount
    )} سمت ماهیت کلیدی داشته، ${toPersianDigits(
      analytics.activeReqCount
    )} سمت دارای درخواست فعال جذب است و ${toPersianDigits(
      analytics.blockedCount
    )} سمت در وضعیت بلوکه ساختار قرار دارد. جمع‌بندی پیشنهادی: ${
      recommendations.length > 0
        ? recommendations.join('؛ ') + '.'
        : 'توازن کلی شاخص‌های این برش در وضعیت مطلوب و متعادل ارزیابی می‌شود.'
    }`;

    return [
      { title: '۱. ساختار کلی، تصدی و توزیع سازمانی', text: p1 },
      { title: '۲. تراز پایه شخصی شاغلین و پایه سازمانی سمت‌ها', text: p2 },
      { title: '۳. انطباق سطح تحصیلات و سرمایه علمی', text: p3 },
      { title: '۴. ریسک‌های بازنشستگی، ساختار و جمع‌بندی راهبردی', text: p4 }
    ];
  }, [reportPositions.length, scopedCompanyInfo, activeFilterTags, analytics]);

  const handleCopyNarrative = async () => {
    if (cohesiveNarrativeParagraphs.length === 0) return;
    const fullText = [
      `گزارش تحلیلی وضعیت نیروی انسانی (${generatedAt})`,
      ...cohesiveNarrativeParagraphs.map(p => `${p.title}\n${p.text}`)
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedNarrative(true);
      setTimeout(() => setCopiedNarrative(false), 2500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  // CSV Export for analytical report
  const handleExportCsv = () => {
    const headers = [
      'شماره سمت',
      'عنوان سمت',
      'شرکت اصلی',
      'شرکت فرعی / مدیریت',
      'خانواده شغلی',
      'زیرخانواده شغلی',
      'وضعیت تصدی',
      'نام شاغل',
      'جنسیت شاغل',
      'سن شاغل',
      'سابقه خدمت شاغل (سال)',
      'رابطه استخدامی',
      'پایه سمت سازمانی',
      'پایه شخصی شاغل',
      'تراز پایه شخصی و سازمانی',
      'تحصیلات مبنای سمت',
      'تحصیلات شاغل',
      'تراز تحصیلی',
      'در آستانه بازنشستگی',
      'دارای تعویق بازنشستگی',
      'تبدیل وضعیت ایثارگری',
      'وضعیت درخواست جذب'
    ];

    const gradeMatchLabel = (p: Position) => {
      const st = getGradeMatchStatus(p);
      if (st === 'match') return 'منطبق';
      if (st === 'personal_higher') return 'پایه شخصی بالاتر از سمت';
      if (st === 'personal_lower') return 'پایه شخصی پایین‌تر از سمت';
      return '—';
    };

    const degreeMatchLabel = (p: Position) => {
      const st = getDegreeMatchStatus(p);
      if (st === 'match') return 'منطبق';
      if (st === 'occupant_higher') return 'تحصیلات شاغل بالاتر از مبنا';
      if (st === 'occupant_lower') return 'تحصیلات شاغل پایین‌تر از مبنا';
      return '—';
    };

    const rows = reportPositions.map(p => {
      const occAge = getOccupantAge(p, currentJalaliYear);
      const occSvc = getOccupantServiceYears(p, currentJalaliYear);
      const occGender = p.occupancyStatus === 'دارای شاغل' ? getOccupantGender(p) : '—';
      return [
        `"${p.positionNumber}"`,
        `"${p.title.replace(/"/g, '""')}"`,
        `"${COMPANIES[p.company].name}"`,
        `"${(p.management || '').replace(/"/g, '""')}"`,
        `"${p.jobFamilyName}"`,
        `"${p.jobSubFamilyName}"`,
        `"${p.occupancyStatus}"`,
        `"${(p.occupantName || '—').replace(/"/g, '""')}"`,
        `"${occGender}"`,
        `"${occAge !== null ? occAge : '—'}"`,
        `"${occSvc !== null ? occSvc : '—'}"`,
        `"${p.employmentType || '—'}"`,
        `"${normalizePositionGrade(p.grade) || '—'}"`,
        `"${normalizePositionGrade(p.occupantPersonalGrade) || '—'}"`,
        `"${gradeMatchLabel(p)}"`,
        `"${p.degreeLevel}"`,
        `"${p.occupantDegreeLevel || '—'}"`,
        `"${degreeMatchLabel(p)}"`,
        `"${p.isNearRetirement ? 'بله' : 'خیر'}"`,
        `"${p.hasRetirementDeferral ? 'بله' : 'خیر'}"`,
        `"${p.veteranConversionLicense || '—'}"`,
        `"${p.requestStatus}"`
      ];
    });

    const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analytical-hr-report-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Indicator & Filter Builder */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-visible print:hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 rounded-t-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-[13px] font-bold text-slate-900">انتخاب شاخص‌ها و فیلتر متغیرهای گزارش</h3>
            </div>
          </div>
        </div>

        <div className="p-3.5 sm:p-4 space-y-3">
          {/* Primary 12 Indicators in Compact 6-Column Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {/* 1. Companies (or Scoped Company Badge) */}
            {isCompanyScoped && scopedCompanyInfo ? (
              <div>
                <div className="flex items-center justify-between gap-1 mb-1 px-0.5">
                  <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1 min-w-0">
                    <Building2 className="w-3 h-3 text-slate-700 shrink-0" />
                    <span className="truncate">شرکت اصلی / ستاد</span>
                  </span>
                  <span className="text-[9px] px-1 py-0.5 rounded bg-slate-100 text-slate-500 font-medium shrink-0 leading-none">
                    محدوده
                  </span>
                </div>
                <div
                  title={scopedCompanyInfo.name}
                  className="h-8 px-2 rounded-lg border border-slate-200 bg-slate-50 flex items-center text-[11px] font-bold text-slate-800 truncate"
                >
                  {scopedCompanyInfo.name}
                </div>
              </div>
            ) : (
              <ReportMultiSelectCombo
                comboKey="companies"
                label="شرکت اصلی / ستاد"
                icon={<Building2 className="w-3.5 h-3.5 text-slate-700" />}
                options={COMPANY_ORDER.map(code => ({
                  value: code,
                  label: COMPANIES[code].shortName,
                  subtitle: COMPANIES[code].name
                }))}
                selectedValues={draftFilters.companies}
                onToggle={val =>
                  setDraftFilters(f => ({
                    ...f,
                    companies: toggleArrayItem(f.companies, val as CompanyCode),
                    managements: []
                  }))
                }
                onSelectValues={vals =>
                  setDraftFilters(f => ({
                    ...f,
                    companies: vals as CompanyCode[],
                    managements: []
                  }))
                }
                onSelectAll={() =>
                  setDraftFilters(f => ({ ...f, companies: [], managements: [] }))
                }
                allLabel="همه شرکت‌های اصلی و ستاد"
                searchable={false}
                isOpen={openComboKey === 'companies'}
                onToggleOpen={() =>
                  setOpenComboKey(k => (k === 'companies' ? null : 'companies'))
                }
                onClose={() => setOpenComboKey(null)}
              />
            )}

            {/* 2. Job Family */}
            <ReportMultiSelectCombo
              comboKey="jobFamilies"
              label="خانواده شغلی"
              icon={<Briefcase className="w-3.5 h-3.5 text-indigo-600" />}
              options={OIL_JOB_FAMILIES.map(f => ({
                value: f.familyCode,
                label: f.familyName,
                code: f.familyCode
              }))}
              selectedValues={draftFilters.jobFamilies}
              onToggle={code =>
                setDraftFilters(f => {
                  const nextFamilies = toggleArrayItem(f.jobFamilies, code);
                  const nextSubFamilies =
                    nextFamilies.length > 0
                      ? f.jobSubFamilies.filter(k => nextFamilies.includes(k.split(':')[0]))
                      : f.jobSubFamilies;
                  return {
                    ...f,
                    jobFamilies: nextFamilies,
                    jobSubFamilies: nextSubFamilies
                  };
                })
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({
                  ...f,
                  jobFamilies: vals,
                  jobSubFamilies:
                    vals.length > 0
                      ? f.jobSubFamilies.filter(k => vals.includes(k.split(':')[0]))
                      : f.jobSubFamilies
                }))
              }
              onSelectAll={() =>
                setDraftFilters(f => ({ ...f, jobFamilies: [], jobSubFamilies: [] }))
              }
              allLabel="همه خانواده‌های شغلی"
              searchPlaceholder="جستجو در خانواده‌های شغلی..."
              searchable
              isOpen={openComboKey === 'jobFamilies'}
              onToggleOpen={() =>
                setOpenComboKey(k => (k === 'jobFamilies' ? null : 'jobFamilies'))
              }
              onClose={() => setOpenComboKey(null)}
            />

            {/* 3. Job Sub-Family */}
            <ReportMultiSelectCombo
              comboKey="jobSubFamilies"
              label="زیرخانواده شغلی"
              icon={<GitBranch className="w-3.5 h-3.5 text-amber-600" />}
              options={availableSubFamilyOptions.map(sf => ({
                value: sf.key,
                label: sf.subFamilyName,
                subtitle: draftFilters.jobFamilies.length !== 1 ? sf.familyName : undefined,
                code: `${sf.familyCode}${sf.subFamilyCode}`
              }))}
              selectedValues={draftFilters.jobSubFamilies}
              onToggle={val =>
                setDraftFilters(f => ({
                  ...f,
                  jobSubFamilies: toggleArrayItem(f.jobSubFamilies, val)
                }))
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({ ...f, jobSubFamilies: vals }))
              }
              onSelectAll={() =>
                setDraftFilters(f => ({ ...f, jobSubFamilies: [] }))
              }
              allLabel="همه زیرخانواده‌های شغلی"
              searchPlaceholder="جستجو در زیرخانواده‌ها..."
              searchable
              isOpen={openComboKey === 'jobSubFamilies'}
              onToggleOpen={() =>
                setOpenComboKey(k => (k === 'jobSubFamilies' ? null : 'jobSubFamilies'))
              }
              onClose={() => setOpenComboKey(null)}
              emptyMessage="زیرخانواده‌ای با این عبارت یافت نشد"
            />

            {/* 4. Province */}
            <ReportMultiSelectCombo
              comboKey="provinces"
              label="استان محل خدمت"
              icon={<MapPin className="w-3.5 h-3.5 text-emerald-700" />}
              options={availableProvinces.map(prov => ({
                value: prov,
                label: prov
              }))}
              selectedValues={draftFilters.provinces}
              onToggle={val =>
                setDraftFilters(f => ({
                  ...f,
                  provinces: toggleArrayItem(f.provinces, val)
                }))
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({ ...f, provinces: vals }))
              }
              onSelectAll={() => setDraftFilters(f => ({ ...f, provinces: [] }))}
              allLabel={`همه استان‌ها (${toPersianDigits(availableProvinces.length)})`}
              searchPlaceholder="جستجوی استان..."
              searchable
              isOpen={openComboKey === 'provinces'}
              onToggleOpen={() =>
                setOpenComboKey(k => (k === 'provinces' ? null : 'provinces'))
              }
              onClose={() => setOpenComboKey(null)}
              emptyMessage="استانی با این نام یافت نشد"
            />

            {/* 5. Position Grade */}
            <ReportMultiSelectCombo
              comboKey="positionGrades"
              label="پایه سمت سازمانی"
              icon={<Layers className="w-3.5 h-3.5 text-blue-600" />}
              options={availableGrades.map(g => ({
                value: g,
                label: `پایه ${formatPositionGrade(g)}`
              }))}
              selectedValues={draftFilters.positionGrades}
              onToggle={val =>
                setDraftFilters(f => ({
                  ...f,
                  positionGrades: toggleArrayItem(f.positionGrades, val)
                }))
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({ ...f, positionGrades: vals }))
              }
              onSelectAll={() =>
                setDraftFilters(f => ({ ...f, positionGrades: [] }))
              }
              allLabel="همه پایه‌های سازمانی"
              searchPlaceholder="جستجوی پایه..."
              searchable={availableGrades.length > 8}
              isOpen={openComboKey === 'positionGrades'}
              onToggleOpen={() =>
                setOpenComboKey(k => (k === 'positionGrades' ? null : 'positionGrades'))
              }
              onClose={() => setOpenComboKey(null)}
            />

            {/* 6. Personal Grade */}
            <ReportMultiSelectCombo
              comboKey="personalGrades"
              label="پایه شخصی شاغل"
              icon={<UserCheck className="w-3.5 h-3.5 text-emerald-600" />}
              options={availableGrades.map(g => ({
                value: g,
                label: `پایه ${formatPositionGrade(g)}`
              }))}
              selectedValues={draftFilters.personalGrades}
              onToggle={val =>
                setDraftFilters(f => ({
                  ...f,
                  personalGrades: toggleArrayItem(f.personalGrades, val)
                }))
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({ ...f, personalGrades: vals }))
              }
              onSelectAll={() =>
                setDraftFilters(f => ({ ...f, personalGrades: [] }))
              }
              allLabel="همه پایه‌های شخصی"
              searchPlaceholder="جستجوی پایه..."
              searchable={availableGrades.length > 8}
              isOpen={openComboKey === 'personalGrades'}
              onToggleOpen={() =>
                setOpenComboKey(k => (k === 'personalGrades' ? null : 'personalGrades'))
              }
              onClose={() => setOpenComboKey(null)}
              alignLeftOnLg
            />

            {/* 7. Position Base Degree */}
            <ReportMultiSelectCombo
              comboKey="positionDegrees"
              label="سطح تحصیلات سمت (مبنا)"
              icon={<GraduationCap className="w-3.5 h-3.5 text-violet-600" />}
              options={ORDERED_DEGREES.map(deg => ({
                value: deg,
                label: deg
              }))}
              selectedValues={draftFilters.positionDegrees}
              onToggle={val =>
                setDraftFilters(f => ({
                  ...f,
                  positionDegrees: toggleArrayItem(f.positionDegrees, val as DegreeLevel)
                }))
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({
                  ...f,
                  positionDegrees: vals as DegreeLevel[]
                }))
              }
              onSelectAll={() =>
                setDraftFilters(f => ({ ...f, positionDegrees: [] }))
              }
              allLabel="همه مقاطع مبنای سمت"
              searchable={false}
              isOpen={openComboKey === 'positionDegrees'}
              onToggleOpen={() =>
                setOpenComboKey(k => (k === 'positionDegrees' ? null : 'positionDegrees'))
              }
              onClose={() => setOpenComboKey(null)}
            />

            {/* 8. Occupant Degree */}
            <ReportMultiSelectCombo
              comboKey="occupantDegrees"
              label="سطح تحصیلات شاغل"
              icon={<GraduationCap className="w-3.5 h-3.5 text-teal-600" />}
              options={ORDERED_DEGREES.map(deg => ({
                value: deg,
                label: deg
              }))}
              selectedValues={draftFilters.occupantDegrees}
              onToggle={val =>
                setDraftFilters(f => ({
                  ...f,
                  occupantDegrees: toggleArrayItem(f.occupantDegrees, val as DegreeLevel)
                }))
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({
                  ...f,
                  occupantDegrees: vals as DegreeLevel[]
                }))
              }
              onSelectAll={() =>
                setDraftFilters(f => ({ ...f, occupantDegrees: [] }))
              }
              allLabel="همه مقاطع شاغلین"
              searchable={false}
              isOpen={openComboKey === 'occupantDegrees'}
              onToggleOpen={() =>
                setOpenComboKey(k => (k === 'occupantDegrees' ? null : 'occupantDegrees'))
              }
              onClose={() => setOpenComboKey(null)}
            />

            {/* 9. Occupancy Status */}
            <ReportMultiSelectCombo
              comboKey="occupancyStatuses"
              label="وضعیت تصدی"
              icon={<UserCheck className="w-3.5 h-3.5 text-slate-700" />}
              options={[
                { value: 'دارای شاغل', label: 'دارای شاغل' },
                { value: 'بلاتصدی', label: 'بلاتصدی' }
              ]}
              selectedValues={draftFilters.occupancyStatuses}
              onToggle={val =>
                setDraftFilters(f => ({
                  ...f,
                  occupancyStatuses: toggleArrayItem(
                    f.occupancyStatuses,
                    val as OccupancyFilterValue
                  )
                }))
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({
                  ...f,
                  occupancyStatuses: vals as OccupancyFilterValue[]
                }))
              }
              onSelectAll={() =>
                setDraftFilters(f => ({ ...f, occupancyStatuses: [] }))
              }
              allLabel="همه وضعیت‌های تصدی"
              searchable={false}
              isOpen={openComboKey === 'occupancyStatuses'}
              onToggleOpen={() =>
                setOpenComboKey(k => (k === 'occupancyStatuses' ? null : 'occupancyStatuses'))
              }
              onClose={() => setOpenComboKey(null)}
            />

            {/* 10. Occupant Gender */}
            <ReportMultiSelectCombo
              comboKey="occupantGenders"
              label="جنسیت شاغلین"
              icon={<Users className="w-3.5 h-3.5 text-pink-600" />}
              options={availableGenderOptions}
              selectedValues={draftFilters.occupantGenders}
              onToggle={val =>
                setDraftFilters(f => ({
                  ...f,
                  occupantGenders: toggleArrayItem(f.occupantGenders, val)
                }))
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({ ...f, occupantGenders: vals }))
              }
              onSelectAll={() =>
                setDraftFilters(f => ({ ...f, occupantGenders: [] }))
              }
              allLabel="همه شاغلین (زن و مرد)"
              searchable={false}
              isOpen={openComboKey === 'occupantGenders'}
              onToggleOpen={() =>
                setOpenComboKey(k => (k === 'occupantGenders' ? null : 'occupantGenders'))
              }
              onClose={() => setOpenComboKey(null)}
            />

            {/* 11. Occupant Age Groups */}
            <ReportMultiSelectCombo
              comboKey="occupantAgeGroups"
              label="سن شاغلین"
              icon={<Calendar className="w-3.5 h-3.5 text-sky-600" />}
              options={availableAgeOptions}
              selectedValues={draftFilters.occupantAgeGroups}
              onToggle={val =>
                setDraftFilters(f => ({
                  ...f,
                  occupantAgeGroups: toggleArrayItem(f.occupantAgeGroups, val as AgeBucketKey)
                }))
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({
                  ...f,
                  occupantAgeGroups: vals as AgeBucketKey[]
                }))
              }
              onSelectAll={() =>
                setDraftFilters(f => ({ ...f, occupantAgeGroups: [] }))
              }
              allLabel="همه رده‌های سنی"
              searchable={false}
              isOpen={openComboKey === 'occupantAgeGroups'}
              onToggleOpen={() =>
                setOpenComboKey(k => (k === 'occupantAgeGroups' ? null : 'occupantAgeGroups'))
              }
              onClose={() => setOpenComboKey(null)}
            />

            {/* 12. Occupant Service Tenure Groups */}
            <ReportMultiSelectCombo
              comboKey="occupantServiceGroups"
              label="سابقه خدمت شاغلین"
              icon={<Clock className="w-3.5 h-3.5 text-amber-600" />}
              options={availableServiceOptions}
              selectedValues={draftFilters.occupantServiceGroups}
              onToggle={val =>
                setDraftFilters(f => ({
                  ...f,
                  occupantServiceGroups: toggleArrayItem(
                    f.occupantServiceGroups,
                    val as ServiceBucketKey
                  )
                }))
              }
              onSelectValues={vals =>
                setDraftFilters(f => ({
                  ...f,
                  occupantServiceGroups: vals as ServiceBucketKey[]
                }))
              }
              onSelectAll={() =>
                setDraftFilters(f => ({ ...f, occupantServiceGroups: [] }))
              }
              allLabel="همه بازه‌های سابقه خدمت"
              searchable={false}
              isOpen={openComboKey === 'occupantServiceGroups'}
              onToggleOpen={() =>
                setOpenComboKey(k =>
                  k === 'occupantServiceGroups' ? null : 'occupantServiceGroups'
                )
              }
              onClose={() => setOpenComboKey(null)}
              alignLeftOnLg
            />
          </div>

          {/* Toggle for Additional Indicators */}
          <div className="border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={() => setShowAdvancedFilters(v => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>شاخص‌های تکمیلی (شرکت فرعی / مدیریت، رابطه استخدامی، کد سمت و وضعیت ویژه)</span>
              {showAdvancedFilters ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showAdvancedFilters && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 mt-2.5 pt-2.5 border-t border-slate-100">
                {/* 10. Subsidiary / Management */}
                <ReportMultiSelectCombo
                  comboKey="managements"
                  label="شرکت فرعی / مدیریت"
                  options={availableManagements.map(m => ({
                    value: m,
                    label: m
                  }))}
                  selectedValues={draftFilters.managements}
                  onToggle={val =>
                    setDraftFilters(f => ({
                      ...f,
                      managements: toggleArrayItem(f.managements, val)
                    }))
                  }
                  onSelectValues={vals =>
                    setDraftFilters(f => ({ ...f, managements: vals }))
                  }
                  onSelectAll={() =>
                    setDraftFilters(f => ({ ...f, managements: [] }))
                  }
                  allLabel="همه شرکت‌های فرعی / مدیریت‌ها"
                  searchPlaceholder="جستجوی مدیریت یا شرکت فرعی..."
                  searchable={availableManagements.length > 5}
                  isOpen={openComboKey === 'managements'}
                  onToggleOpen={() =>
                    setOpenComboKey(k => (k === 'managements' ? null : 'managements'))
                  }
                  onClose={() => setOpenComboKey(null)}
                />

                {/* 11. Employment Type */}
                <ReportMultiSelectCombo
                  comboKey="employmentTypes"
                  label="رابطه استخدامی شاغل"
                  options={EMPLOYMENT_TYPES.map(emp => ({
                    value: emp,
                    label: emp
                  }))}
                  selectedValues={draftFilters.employmentTypes}
                  onToggle={val =>
                    setDraftFilters(f => ({
                      ...f,
                      employmentTypes: toggleArrayItem(
                        f.employmentTypes,
                        val as EmploymentType
                      )
                    }))
                  }
                  onSelectValues={vals =>
                    setDraftFilters(f => ({
                      ...f,
                      employmentTypes: vals as EmploymentType[]
                    }))
                  }
                  onSelectAll={() =>
                    setDraftFilters(f => ({ ...f, employmentTypes: [] }))
                  }
                  allLabel="همه روابط استخدامی"
                  searchable={false}
                  isOpen={openComboKey === 'employmentTypes'}
                  onToggleOpen={() =>
                    setOpenComboKey(k => (k === 'employmentTypes' ? null : 'employmentTypes'))
                  }
                  onClose={() => setOpenComboKey(null)}
                />

                {/* 12. Post Type */}
                <ReportMultiSelectCombo
                  comboKey="postTypes"
                  label="کد سمت (Post Type)"
                  options={availablePostTypes.map(pt => {
                    const info = POST_TYPES.find(item => item.code === pt);
                    return {
                      value: pt,
                      label: `کد ${toPersianDigits(pt)}${info?.name ? ` — ${info.name}` : ''}`,
                      code: pt
                    };
                  })}
                  selectedValues={draftFilters.postTypes}
                  onToggle={val =>
                    setDraftFilters(f => ({
                      ...f,
                      postTypes: toggleArrayItem(f.postTypes, val)
                    }))
                  }
                  onSelectValues={vals =>
                    setDraftFilters(f => ({ ...f, postTypes: vals }))
                  }
                  onSelectAll={() =>
                    setDraftFilters(f => ({ ...f, postTypes: [] }))
                  }
                  allLabel="همه کدهای سمت"
                  searchPlaceholder="جستجوی کد یا عنوان سمت..."
                  searchable={availablePostTypes.length > 5}
                  isOpen={openComboKey === 'postTypes'}
                  onToggleOpen={() =>
                    setOpenComboKey(k => (k === 'postTypes' ? null : 'postTypes'))
                  }
                  onClose={() => setOpenComboKey(null)}
                />

                {/* 13. Special Conditions */}
                <ReportMultiSelectCombo
                  comboKey="specialConditions"
                  label="وضعیت ویژه نیروی انسانی / ساختار"
                  options={SPECIAL_CONDITION_LIST.map(key => ({
                    value: key,
                    label: SPECIAL_CONDITION_LABELS[key]
                  }))}
                  selectedValues={draftFilters.specialConditions}
                  onToggle={val =>
                    setDraftFilters(f => ({
                      ...f,
                      specialConditions: toggleArrayItem(
                        f.specialConditions,
                        val as SpecialConditionFilter
                      )
                    }))
                  }
                  onSelectValues={vals =>
                    setDraftFilters(f => ({
                      ...f,
                      specialConditions: vals as SpecialConditionFilter[]
                    }))
                  }
                  onSelectAll={() =>
                    setDraftFilters(f => ({ ...f, specialConditions: [] }))
                  }
                  allLabel="همه وضعیت‌های ویژه"
                  searchable={false}
                  isOpen={openComboKey === 'specialConditions'}
                  onToggleOpen={() =>
                    setOpenComboKey(k => (k === 'specialConditions' ? null : 'specialConditions'))
                  }
                  onClose={() => setOpenComboKey(null)}
                />
              </div>
            )}
          </div>

          {/* Report Sections Selector & Primary CTA */}
          <div className="pt-2.5 border-t border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[11px] font-bold text-slate-700">بخش‌های گزارش:</span>
              {([
                ['narrative', 'تحلیل متنی مدیریتی'],
                ['visualCharts', 'گزارش نمودار و تفسیر مبتنی بر نمودار'],
                ['gradeBalance', 'تراز پایه شخصی و سازمانی'],
                ['degreeBalance', 'تراز تحصیلات'],
                ['crossTab', 'جدول تقاطعی'],
                ['companyBreakdown', 'تفکیک شرکت‌ها'],
                ['detailTable', 'گزارش متنی منسجم']
              ] as [keyof ReportSectionsConfig, string][]).map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-1 text-[11px] text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={sections[key]}
                    onChange={() => setSections(s => ({ ...s, [key]: !s[key] }))}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg font-vazir-fd tabular-nums">
                جامعه منطبق فعلی: <strong className="text-slate-900">{toPersianDigits(draftPreviewPositions.length)}</strong> سمت
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>بازنشانی</span>
              </button>
              <button
                type="button"
                onClick={handleGenerateReport}
                className={`px-4 py-1.5 rounded-lg text-[11px] font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-sm ${
                  hasPendingFilterChanges
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white ring-2 ring-indigo-500/25'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>{hasPendingFilterChanges ? 'به‌روزرسانی و تهیه گزارش تحلیلی' : 'تهیه گزارش تحلیلی'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* GENERATED REPORT OUTPUT */}
      <div className="space-y-5">
        {/* Report Certificate Header */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">
                گزارش تحلیلی وضعیت نیروی انسانی
              </h3>
              <span className="text-xs text-slate-400">|</span>
              <span className="text-xs font-vazir-fd tabular-nums text-slate-500">
                تاریخ تهیه: {generatedAt}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-slate-500 font-medium">متغیرهای اعمال‌شده:</span>
              {activeFilterTags.length === 0 ? (
                <span className="text-slate-700 font-semibold">کل جامعه آماری (بدون محدودیت فیلتر)</span>
              ) : (
                activeFilterTags.map(tag => (
                  <span
                    key={`${tag.label}-${tag.value}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11px]"
                  >
                    <span className="text-slate-500">{tag.label}:</span>
                    <strong className="font-semibold">{tag.value}</strong>
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 print:hidden">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={reportPositions.length === 0}
              className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>خروجی اکسل (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={reportPositions.length === 0}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>چاپ گزارش</span>
            </button>
          </div>
        </div>

        {reportPositions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
            <div className="text-sm font-bold text-slate-800">
              هیچ سمت یا شاغلی با ترکیب فیلترهای انتخاب‌شده یافت نشد
            </div>
            <p className="text-xs text-slate-500">
              لطفاً یکی از فیلترهای پایه شخصی، پایه سازمانی یا تحصیلات را تعدیل کرده و مجدداً گزارش بگیرید.
            </p>
          </div>
        ) : (
          <>
            {/* 4 Executive Analytical KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* KPI 1: Population & Occupancy */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="h-1 bg-indigo-600" />
                <div className="p-4 space-y-3">
                  <div className="text-xs font-bold text-slate-700">حجم جامعه بررسی‌شده</div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-vazir-fd tabular-nums font-extrabold text-slate-900">
                      {toPersianDigits(analytics.total)}
                    </span>
                    <span className="text-xs text-slate-500">سمت سازمانی</span>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs font-vazir-fd tabular-nums">
                    <div>
                      <span className="text-slate-500 text-[11px] block">دارای شاغل</span>
                      <span className="font-bold text-emerald-700">
                        {toPersianDigits(analytics.occupied)} ({toPersianDigits(analytics.occupiedPct)}٪)
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[11px] block">بلاتصدی</span>
                      <span className="font-bold text-rose-700">
                        {toPersianDigits(analytics.vacant)} ({toPersianDigits(analytics.vacantPct)}٪)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* KPI 2: Grade Balance (Personal vs Position) */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="h-1 bg-blue-600" />
                <div className="p-4 space-y-3">
                  <div className="text-xs font-bold text-slate-700">تراز پایه شخصی و پایه سازمانی</div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-vazir-fd tabular-nums font-extrabold text-blue-700">
                      {analytics.gradeComparedTotal > 0
                        ? `${toPersianDigits(Math.round((analytics.gradeMatch / analytics.gradeComparedTotal) * 100))}٪`
                        : '—'}
                    </span>
                    <span className="text-xs text-slate-500">انطباق پایه</span>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 space-y-1 text-[11px] font-vazir-fd tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-600">منطبق (هم‌تراز):</span>
                      <span className="font-bold text-emerald-700">{toPersianDigits(analytics.gradeMatch)} نفر</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">پایه سمت پایین‌تر از شخصی (Down Grade):</span>
                      <span className="font-bold text-rose-700">{toPersianDigits(analytics.gradePersonalHigher)} نفر</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">پایه شخصی پایین‌تر از سمت:</span>
                      <span className="font-bold text-amber-700">{toPersianDigits(analytics.gradePersonalLower)} نفر</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* KPI 3: Education Balance */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="h-1 bg-emerald-600" />
                <div className="p-4 space-y-3">
                  <div className="text-xs font-bold text-slate-700">تراز سطح تحصیلات شاغل و سمت</div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-vazir-fd tabular-nums font-extrabold text-emerald-700">
                      {analytics.degreeComparedTotal > 0
                        ? `${toPersianDigits(Math.round((analytics.degreeMatch / analytics.degreeComparedTotal) * 100))}٪`
                        : '—'}
                    </span>
                    <span className="text-xs text-slate-500">انطباق مدرک</span>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 space-y-1 text-[11px] font-vazir-fd tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-600">هم‌سطح با مبنای سمت:</span>
                      <span className="font-bold text-emerald-700">{toPersianDigits(analytics.degreeMatch)} نفر</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">تحصیلات بالاتر از نیاز سمت:</span>
                      <span className="font-bold text-indigo-700">{toPersianDigits(analytics.degreeOccupantHigher)} نفر</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">تحصیلات پایین‌تر از نیاز سمت:</span>
                      <span className="font-bold text-rose-700">{toPersianDigits(analytics.degreeOccupantLower)} نفر</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* KPI 4: Retirement & Structural Status */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="h-1 bg-amber-500" />
                <div className="p-4 space-y-3">
                  <div className="text-xs font-bold text-slate-700">پویایی، ریسک بازنشستگی و ساختار</div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-vazir-fd tabular-nums font-extrabold text-rose-700">
                      {toPersianDigits(analytics.nearRetirementCount)}
                    </span>
                    <span className="text-xs text-slate-500">در آستانه بازنشستگی</span>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 space-y-1 text-[11px] font-vazir-fd tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-600">دارای مجوز تعویق:</span>
                      <span className="font-bold text-slate-800">{toPersianDigits(analytics.deferredCount)} نفر</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">درخواست فعال جذب:</span>
                      <span className="font-bold text-amber-700">{toPersianDigits(analytics.activeReqCount)} سمت</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">بلوکه ساختار:</span>
                      <span className="font-bold text-rose-700">{toPersianDigits(analytics.blockedCount)} سمت</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 1: Narrative Executive Analysis */}
            {sections.narrative && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-3">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <TrendingUp className="w-4 h-4 text-indigo-600" />
                  <h4 className="text-sm font-bold text-slate-900">تحلیل متنی مدیریتی و یافته‌های کلیدی</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed text-slate-700">
                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1">
                    <div className="font-bold text-slate-900">۱. وضعیت تصدی و تمرکز سازمانی</div>
                    <p>
                      در برش انتخاب‌شده مجموعاً <strong className="font-vazir-fd">{toPersianDigits(analytics.total)}</strong> سمت وجود دارد که{' '}
                      <strong className="text-emerald-700 font-vazir-fd">{toPersianDigits(analytics.occupiedPct)}٪</strong> (
                      <span className="font-vazir-fd">{toPersianDigits(analytics.occupied)}</span> سمت) دارای شاغل و{' '}
                      <strong className="text-rose-700 font-vazir-fd">{toPersianDigits(analytics.vacantPct)}٪</strong> (
                      <span className="font-vazir-fd">{toPersianDigits(analytics.vacant)}</span> سمت) بلاتصدی است.
                      {analytics.topFamily && (
                        <>
                          {' '}بیشترین تمرکز سمت‌ها در خانواده شغلی <strong>{analytics.topFamily.name}</strong> با{' '}
                          <span className="font-vazir-fd">{toPersianDigits(analytics.topFamily.total)}</span> سمت ثبت شده است.
                        </>
                      )}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1">
                    <div className="font-bold text-slate-900">۲. تحلیل تراز پایه شخصی و پایه سازمانی</div>
                    {analytics.gradeComparedTotal > 0 ? (
                      <p>
                        از مجموع <span className="font-vazir-fd">{toPersianDigits(analytics.gradeComparedTotal)}</span> شاغل دارای پایه مشخص،{' '}
                        <strong className="text-emerald-700 font-vazir-fd">
                          {toPersianDigits(Math.round((analytics.gradeMatch / analytics.gradeComparedTotal) * 100))}٪
                        </strong>{' '}
                        دقیقاً هم‌پایه با سمت سازمانی خود هستند.{' '}
                        <strong className="text-blue-700 font-vazir-fd">{toPersianDigits(analytics.gradePersonalHigher)}</strong> نفر دارای پایه شخصی بالاتر از پایه سمت و{' '}
                        <strong className="text-amber-700 font-vazir-fd">{toPersianDigits(analytics.gradePersonalLower)}</strong> نفر دارای پایه شخصی پایین‌تر از سمت هستند
                        {analytics.topPosGrade && analytics.topPersonalGrade
                          ? ` (پربسامدترین پایه سازمانی: ${formatPositionGrade(analytics.topPosGrade[0])} و پربسامدترین پایه شخصی: ${formatPositionGrade(analytics.topPersonalGrade[0])}).`
                          : '.'}
                      </p>
                    ) : (
                      <p>در این برش، شاغلی با اطلاعات هم‌زمان پایه سازمانی و پایه شخصی ثبت نشده است.</p>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1">
                    <div className="font-bold text-slate-900">۳. تحلیل انطباق مدرک تحصیلی</div>
                    {analytics.degreeComparedTotal > 0 ? (
                      <p>
                        در بررسی تطابق مدرک تحصیلی شاغلین با شرایط احراز مبنای سمت،{' '}
                        <strong className="text-emerald-700 font-vazir-fd">
                          {toPersianDigits(Math.round((analytics.degreeMatch / analytics.degreeComparedTotal) * 100))}٪
                        </strong>{' '}
                        انطباق کامل دارند،{' '}
                        <strong className="text-indigo-700 font-vazir-fd">{toPersianDigits(analytics.degreeOccupantHigher)}</strong> نفر دارای مدرک بالاتر از نیاز سمت (ظرفیت ارتقاء) و{' '}
                        <strong className="text-rose-700 font-vazir-fd">{toPersianDigits(analytics.degreeOccupantLower)}</strong> نفر دارای مدرک پایین‌تر از سطح مبنا هستند
                        {analytics.topOccDegree ? ` (مقطع غالب شاغلین: ${analytics.topOccDegree[0]}).` : '.'}
                      </p>
                    ) : (
                      <p>در این برش، داده‌ای برای مقایسه مدرک تحصیلی شاغل با سمت وجود ندارد.</p>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1">
                    <div className="font-bold text-slate-900">۴. ریسک بازنشستگی و پیشنهاد اجرایی</div>
                    <p>
                      تعداد <strong className="text-rose-700 font-vazir-fd">{toPersianDigits(analytics.nearRetirementCount)}</strong> شاغل در آستانه بازنشستگی و{' '}
                      <strong className="font-vazir-fd">{toPersianDigits(analytics.deferredCount)}</strong> شاغل دارای مجوز تعویق هستند. همچنین{' '}
                      <strong className="text-amber-700 font-vazir-fd">{toPersianDigits(analytics.activeReqCount)}</strong> سمت دارای درخواست فعال جذب و{' '}
                      <strong className="font-vazir-fd">{toPersianDigits(analytics.blockedCount)}</strong> سمت در وضعیت بلوکه ساختار قرار دارند
                      {analytics.gradePersonalLower > analytics.gradePersonalHigher
                        ? '؛ با توجه به سهم بیشتر افراد با پایه شخصی پایین‌تر از سمت، برنامه‌ریزی مسیر ارتقاء و آموزش هدفمند توصیه می‌شود.'
                        : analytics.gradePersonalHigher > 0
                        ? '؛ وجود نیروهای با پایه شخصی بالاتر از سمت، ظرفیت مناسبی برای انتصاب در رده‌های بالاتر یا جانشین‌پروری فراهم می‌کند.'
                        : '.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Visual Charts & Chart-Based Interpretation Section */}
            {sections.visualCharts && <AnalyticalReportChartsSection data={analytics} />}

            {/* Section 2 & 3: Grade Balance + Degree Balance */}
            {(sections.gradeBalance || sections.degreeBalance) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {sections.gradeBalance && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-blue-600" />
                        <span>مقایسه توزیع پایه سازمانی سمت و پایه شخصی شاغل</span>
                      </h4>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      <div className="grid grid-cols-12 text-[11px] font-bold text-slate-500 pb-2 px-1">
                        <div className="col-span-3">پایه</div>
                        <div className="col-span-4 text-center">تعداد سمت (سازمانی)</div>
                        <div className="col-span-5 text-center">تعداد شاغل (پایه شخصی)</div>
                      </div>
                      {analytics.gradeComparisonRows.map(row => {
                        const diff = row.personalCount - row.posCount;
                        return (
                          <div key={row.grade} className="grid grid-cols-12 items-center py-2 px-1 text-xs font-vazir-fd tabular-nums">
                            <div className="col-span-3 font-bold text-slate-800">
                              پایه {formatPositionGrade(row.grade)}
                            </div>
                            <div className="col-span-4 text-center font-semibold text-blue-700">
                              {toPersianDigits(row.posCount)}
                            </div>
                            <div className="col-span-5 flex items-center justify-center gap-2">
                              <span className="font-semibold text-emerald-700">{toPersianDigits(row.personalCount)}</span>
                              {diff !== 0 && (
                                <span
                                  className={`text-[10px] px-1.5 py-0.5 rounded ${
                                    diff > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {diff > 0 ? `+${toPersianDigits(diff)}` : toPersianDigits(diff)}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {sections.degreeBalance && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-emerald-600" />
                        <span>مقایسه توزیع سطح تحصیلات سمت و شاغل</span>
                      </h4>
                    </div>
                    <div className="divide-y divide-slate-100">
                      <div className="grid grid-cols-12 text-[11px] font-bold text-slate-500 pb-2 px-1">
                        <div className="col-span-4">مقطع تحصیلی</div>
                        <div className="col-span-4 text-center">مبنای سمت</div>
                        <div className="col-span-4 text-center">مدرک شاغلین</div>
                      </div>
                      {analytics.degreeComparisonRows.map(row => {
                        const posPct = analytics.total > 0 ? Math.round((row.posCount / analytics.total) * 100) : 0;
                        const occPct = analytics.occupied > 0 ? Math.round((row.occCount / analytics.occupied) * 100) : 0;
                        return (
                          <div key={row.degree} className="grid grid-cols-12 items-center py-2.5 px-1 text-xs">
                            <div className="col-span-4 font-bold text-slate-800">{row.degree}</div>
                            <div className="col-span-4 text-center font-vazir-fd tabular-nums">
                              <span className="font-bold text-violet-700">{toPersianDigits(row.posCount)}</span>
                              <span className="text-[10px] text-slate-400 mr-1">({toPersianDigits(posPct)}٪)</span>
                            </div>
                            <div className="col-span-4 text-center font-vazir-fd tabular-nums">
                              <span className="font-bold text-teal-700">{toPersianDigits(row.occCount)}</span>
                              <span className="text-[10px] text-slate-400 mr-1">({toPersianDigits(occPct)}٪)</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Section 4: Dynamic Cross-Tabulation Matrix */}
            {sections.crossTab && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      ماتریس تحلیل تقاطعی متغیرها: {crossTab.rowTitle} × {crossTab.colTitle}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      سطرها و ستون‌ها را متناسب با زاویه تحلیل دلخواه خود تغییر دهید.
                    </p>
                  </div>
                  <select
                    value={crossTabMode}
                    onChange={e => setCrossTabMode(e.target.value as CrossTabAxisMode)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-400"
                  >
                    <option value="grade_vs_personal">پایه سازمانی سمت × پایه شخصی شاغل</option>
                    <option value="degree_vs_occupant_degree">تحصیلات سمت × تحصیلات شاغل</option>
                    <option value="family_vs_company">خانواده شغلی × شرکت اصلی</option>
                    <option value="grade_vs_occupant_degree">پایه سازمانی × تحصیلات شاغل</option>
                    <option value="employment_vs_occupant_degree">رابطه استخدامی × تحصیلات شاغل</option>
                    <option value="age_vs_service">گروه سنی شاغلین × سابقه خدمت</option>
                    <option value="gender_vs_degree">جنسیت شاغلین × تحصیلات شاغل</option>
                  </select>
                </div>

                {crossTab.rowKeys.length === 0 || crossTab.colKeys.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    داده‌ای برای نمایش ماتریس تقاطعی در این محور وجود ندارد.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse font-vazir-fd tabular-nums">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <th className="py-2.5 px-3 text-right font-bold border-l border-slate-200 sticky right-0 bg-slate-50">
                            {crossTab.rowTitle} \ {crossTab.colTitle}
                          </th>
                          {crossTab.colKeys.map(col => (
                            <th key={col} className="py-2.5 px-2.5 text-center font-bold whitespace-nowrap">
                              {crossTabMode === 'grade_vs_personal' ? formatPositionGrade(col) : col}
                            </th>
                          ))}
                          <th className="py-2.5 px-3 text-center font-bold bg-slate-100 text-slate-800">جمع</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {crossTab.rowKeys.map((row, rIdx) => (
                          <tr key={row} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3 font-bold text-slate-800 border-l border-slate-200 sticky right-0 bg-white whitespace-nowrap">
                              {crossTabMode === 'grade_vs_personal' || crossTabMode === 'grade_vs_occupant_degree'
                                ? formatPositionGrade(row)
                                : row}
                            </td>
                            {crossTab.colKeys.map(col => {
                              const val = crossTab.matrix.get(row)?.get(col) || 0;
                              const isDiag = crossTab.highlightDiagonal && row === col && val > 0;
                              return (
                                <td
                                  key={`${row}-${col}`}
                                  className={`py-2 px-2.5 text-center ${
                                    isDiag
                                      ? 'bg-emerald-50 text-emerald-800 font-extrabold'
                                      : val > 0
                                      ? 'text-slate-800 font-semibold'
                                      : 'text-slate-300'
                                  }`}
                                >
                                  {val > 0 ? toPersianDigits(val) : '—'}
                                </td>
                              );
                            })}
                            <td className="py-2 px-3 text-center font-extrabold bg-slate-50 text-slate-900">
                              {toPersianDigits(crossTab.rowTotals[rIdx])}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-100/80 border-t border-slate-200 font-extrabold text-slate-900">
                          <td className="py-2.5 px-3 border-l border-slate-200 sticky right-0 bg-slate-100">جمع کل</td>
                          {crossTab.colTotals.map((t, idx) => (
                            <td key={idx} className="py-2.5 px-2.5 text-center">
                              {toPersianDigits(t)}
                            </td>
                          ))}
                          <td className="py-2.5 px-3 text-center bg-indigo-50 text-indigo-900">
                            {toPersianDigits(crossTab.grandTotal)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Section 5: Company Breakdown */}
            {sections.companyBreakdown && analytics.companyRows.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <Building2 className="w-4 h-4 text-slate-700" />
                  <h4 className="text-sm font-bold text-slate-900">تفکیک شاخص‌های تحلیلی بر اساس شرکت اصلی</h4>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-vazir-fd tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                        <th className="py-2.5 px-3 text-right font-bold">شرکت / ستاد</th>
                        <th className="py-2.5 px-2.5 text-center font-bold">کل سمت‌ها</th>
                        <th className="py-2.5 px-2.5 text-center font-bold">دارای شاغل</th>
                        <th className="py-2.5 px-2.5 text-center font-bold">بلاتصدی</th>
                        <th className="py-2.5 px-2.5 text-center font-bold">پایه منطبق</th>
                        <th className="py-2.5 px-2.5 text-center font-bold">پایه سمت پایین‌تر (Down Grade)</th>
                        <th className="py-2.5 px-2.5 text-center font-bold">پایه شخصی پایین‌تر</th>
                        <th className="py-2.5 px-2.5 text-center font-bold">تحصیلات منطبق</th>
                        <th className="py-2.5 px-2.5 text-center font-bold">شکاف تحصیلی</th>
                        <th className="py-2.5 px-2.5 text-center font-bold">آستانه بازنشستگی</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {analytics.companyRows.map(row => (
                        <tr key={row.code} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-bold text-slate-800">{row.name}</td>
                          <td className="py-2.5 px-2.5 text-center font-bold text-slate-900">{toPersianDigits(row.total)}</td>
                          <td className="py-2.5 px-2.5 text-center text-emerald-700 font-semibold">{toPersianDigits(row.occupied)}</td>
                          <td className="py-2.5 px-2.5 text-center text-rose-700 font-semibold">{toPersianDigits(row.vacant)}</td>
                          <td className="py-2.5 px-2.5 text-center text-emerald-700">{toPersianDigits(row.gMatch)}</td>
                          <td className="py-2.5 px-2.5 text-center text-blue-700">{toPersianDigits(row.gHigh)}</td>
                          <td className="py-2.5 px-2.5 text-center text-amber-700">{toPersianDigits(row.gLow)}</td>
                          <td className="py-2.5 px-2.5 text-center text-teal-700">{toPersianDigits(row.dMatch)}</td>
                          <td className="py-2.5 px-2.5 text-center text-rose-700">{toPersianDigits(row.dLow)}</td>
                          <td className="py-2.5 px-2.5 text-center text-rose-700 font-semibold">{toPersianDigits(row.nearRet)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Section 6: Cohesive Textual Analytical Report */}
            {sections.detailTable && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">گزارش متنی منسجم وضعیت نیروی انسانی</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        تحلیل یکپارچه و مستند استخراج‌شده از داده‌های برش انتخاب‌شده (آماده استفاده در مکاتبات و گزارش‌های مدیریتی)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyNarrative}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer print:hidden"
                  >
                    {copiedNarrative ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">متن گزارش کپی شد</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>کپی متن گزارش</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-5 text-xs sm:text-[13px] leading-8 text-slate-800 text-justify">
                  {cohesiveNarrativeParagraphs.map(section => (
                    <div key={section.title} className="space-y-1.5">
                      <h5 className="text-xs sm:text-sm font-extrabold text-slate-900">
                        {section.title}
                      </h5>
                      <p className="text-slate-700 font-vazir-fd">{section.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
