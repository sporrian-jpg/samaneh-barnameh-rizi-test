import React, { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Compass,
  GitBranch,
  GraduationCap,
  KeyRound,
  Layers,
  Search,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  COMPANIES,
  CompanyCode,
  JOB_LEVELS,
  MISSING_DATA_LABEL,
  OIL_JOB_FAMILIES,
  Position,
  hasPersonalGrade
} from '../types';
import { getCompetencyProfile } from '../data/competencies';
import { getFieldTitle } from '../data/fieldsOfStudy';
import {
  comparePositionGrades,
  computeJobFullCode,
  formatPositionGrade,
  getOccupancyBadgeClass,
  isKeyNaturePosition,
  matchesNormalizedSearch,
  toPersianDigits
} from '../utils/formatters';

const COMPANY_LIST: CompanyCode[] = ['NIOC', 'NIGC', 'NPC', 'NIORDC', 'HQ'];

const LEVEL_CAREER_META: Record<
  number,
  {
    title: string;
    gradeRange: string;
    minExperience: string;
    focus: string;
    colorClass: string;
    badgeClass: string;
  }
> = {
  0: {
    title: 'پایه / بدو استخدام / عملیاتی',
    gradeRange: 'پایه ۰۴ تا ۰۸',
    minExperience: '۰ تا ۲ سال سابقه',
    focus: 'آشنایی با فرآیندهای عملیاتی، استانداردهای HSE و اجرای وظایف پایه',
    colorClass: 'border-slate-300 bg-slate-50/70',
    badgeClass: 'bg-slate-200 text-slate-800 border-slate-300'
  },
  1: {
    title: 'کاردانی / کارشناسی اجرایی',
    gradeRange: 'پایه ۰۸ تا ۱۱',
    minExperience: '۲ تا ۵ سال سابقه',
    focus: 'اجرای مستقل وظایف تخصصی و عملیاتی و گزارش‌دهی فنی',
    colorClass: 'border-sky-200 bg-sky-50/50',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300'
  },
  2: {
    title: 'کارشناسی تخصصی',
    gradeRange: 'پایه ۱۱ تا ۱۳',
    minExperience: '۵ تا ۹ سال سابقه',
    focus: 'تحلیل فنی، عیب‌یابی تخصصی، بهینه‌سازی فرآیندها و همکاری بین‌واحدی',
    colorClass: 'border-blue-200 bg-blue-50/50',
    badgeClass: 'bg-blue-100 text-blue-900 border-blue-300'
  },
  3: {
    title: 'کارشناسی ارشد تخصصی',
    gradeRange: 'پایه ۱۳ تا ۱۵',
    minExperience: '۹ تا ۱۳ سال سابقه',
    focus: 'طراحی راهکارهای تخصصی، مربی‌گری کارشناسان و راهبری پروژه‌های فنی',
    colorClass: 'border-indigo-200 bg-indigo-50/50',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300'
  },
  4: {
    title: 'سرپرست / مهندس ارشد پروژه',
    gradeRange: 'پایه ۱۵ تا ۱۷',
    minExperience: '۱۳ تا ۱۷ سال سابقه',
    focus: 'هدایت تیم‌های تخصصی، تصمیم‌گیری عملیاتی و مدیریت ریسک پروژه',
    colorClass: 'border-amber-200 bg-amber-50/60',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-300'
  },
  5: {
    title: 'رئیس اداره / مدیر عملیاتی',
    gradeRange: 'پایه ۱۷ تا A/B',
    minExperience: 'بیش از ۱۷ سال سابقه',
    focus: 'برنامه‌ریزی کلان واحد، جانشین‌پروری و هم‌راستاسازی با اهداف راهبردی شرکت',
    colorClass: 'border-emerald-200 bg-emerald-50/60',
    badgeClass: 'bg-emerald-100 text-emerald-950 border-emerald-300'
  },
  8: {
    title: 'مشاغل ویژه و طرح‌های خاص',
    gradeRange: 'پایه ۱۳ تا C',
    minExperience: 'طرح نخبگان / ماموریت‌های راهبردی',
    focus: 'مشاوره عالی، طرح‌های ویژه تحقیقاتی و راهبری مأموریت‌های استراتژیک',
    colorClass: 'border-purple-200 bg-purple-50/50',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-300'
  },
  9: {
    title: 'مشاغل موقت و عمومی',
    gradeRange: 'پایه ۰۴ تا ۱۲ / ۹۹',
    minExperience: 'مطابق نیاز طرح یا پروژه',
    focus: 'پشتیبانی تخصصی مقطعی، مشاوره موقت و انتقال تجربه سازمانی',
    colorClass: 'border-slate-200 bg-slate-50/50',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300'
  }
};

const getRecommendedNextSteps = (
  pos: Position,
  familyLevels: number[],
  allPositions: Position[]
): {
  nextLevelLabel: string;
  targetTitles: string[];
  readinessStatus: 'ready' | 'aligned' | 'developing' | 'vacant';
  readinessLabel: string;
} => {
  const currentLvl = Number(pos.jobLevelCode);
  const sortedLevels = [...familyLevels].sort((a, b) => a - b);
  const nextLvl = sortedLevels.find((l) => l > currentLvl);

  const sameFamilyNextPositions = allPositions.filter(
    (p) =>
      p.id !== pos.id &&
      p.jobFamilyCode === pos.jobFamilyCode &&
      p.jobSubFamilyCode === pos.jobSubFamilyCode &&
      Number(p.jobLevelCode) === (nextLvl ?? currentLvl + 1)
  );

  const managementBridges =
    nextLvl === undefined && pos.jobFamilyCode !== '10'
      ? allPositions.filter((p) => p.jobFamilyCode === '10')
      : [];

  const candidatePool =
    sameFamilyNextPositions.length > 0 ? sameFamilyNextPositions : managementBridges;

  const targetTitles = Array.from(new Set(candidatePool.map((p) => p.title))).slice(0, 2);

  let nextLevelLabel = 'مسیر ارتقا به رده مدیریت (خانواده ۱۰)';
  if (nextLvl !== undefined) {
    const lvlInfo = JOB_LEVELS.find((j) => Number(j.code) === nextLvl);
    nextLevelLabel = lvlInfo ? lvlInfo.name : `سطح ${toPersianDigits(nextLvl)}`;
  } else if (pos.jobFamilyCode === '10') {
    nextLevelLabel = 'عالی‌ترین سطح تخصصی در این زیرخانواده مدیریت';
  }

  if (pos.occupancyStatus === 'بلاتصدی') {
    return {
      nextLevelLabel,
      targetTitles,
      readinessStatus: 'vacant',
      readinessLabel: 'بلاتصدی — هدف ارتقا / جانشینی'
    };
  }

  if (!pos.occupantPersonalGrade || (pos.employmentType && !hasPersonalGrade(pos.employmentType))) {
    return {
      nextLevelLabel,
      targetTitles,
      readinessStatus: 'aligned',
      readinessLabel: 'شاغل بدون پایه شخصی'
    };
  }

  const gradeDiff = comparePositionGrades(pos.occupantPersonalGrade, pos.grade);
  if (gradeDiff > 0) {
    return {
      nextLevelLabel,
      targetTitles,
      readinessStatus: 'ready',
      readinessLabel: 'آماده ارتقا به رده بالاتر'
    };
  }
  if (gradeDiff === 0) {
    return {
      nextLevelLabel,
      targetTitles,
      readinessStatus: 'aligned',
      readinessLabel: 'هم‌تراز با پایه سمت'
    };
  }
  return {
    nextLevelLabel,
    targetTitles,
    readinessStatus: 'developing',
    readinessLabel: 'در مسیر توانمندسازی پایه'
  };
};

export const CareerPathPage: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { positions, setDetailModalPosition } = useApp();

  const defaultFamilyCode = useMemo(() => {
    const preferred = OIL_JOB_FAMILIES.find((f) => f.familyCode === '14');
    return preferred ? preferred.familyCode : OIL_JOB_FAMILIES[0]?.familyCode || '10';
  }, []);

  const [selectedFamilyCode, setSelectedFamilyCode] = useState<string>(defaultFamilyCode);
  const selectedFamily = useMemo(
    () => OIL_JOB_FAMILIES.find((f) => f.familyCode === selectedFamilyCode) || OIL_JOB_FAMILIES[0],
    [selectedFamilyCode]
  );

  const [selectedSubFamilyCode, setSelectedSubFamilyCode] = useState<string>(
    () => selectedFamily?.subFamilies[0]?.subFamilyCode || ''
  );

  const selectedSubFamily = useMemo(() => {
    if (!selectedFamily) return undefined;
    return (
      selectedFamily.subFamilies.find((sf) => sf.subFamilyCode === selectedSubFamilyCode) ||
      selectedFamily.subFamilies[0]
    );
  }, [selectedFamily, selectedSubFamilyCode]);

  const [companyFilter, setCompanyFilter] = useState<'ALL' | CompanyCode>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [highlightedLevel, setHighlightedLevel] = useState<number | null>(null);

  const handleSelectFamily = (famCode: string) => {
    setSelectedFamilyCode(famCode);
    const fam = OIL_JOB_FAMILIES.find((f) => f.familyCode === famCode);
    setSelectedSubFamilyCode(fam?.subFamilies[0]?.subFamilyCode || '');
    setHighlightedLevel(null);
  };

  const handleSelectSubFamily = (subCode: string) => {
    setSelectedSubFamilyCode(subCode);
    setHighlightedLevel(null);
  };

  const scopedPositions = useMemo(() => {
    return companyFilter === 'ALL'
      ? positions
      : positions.filter((p) => p.company === companyFilter);
  }, [positions, companyFilter]);

  const subFamilyPositions = useMemo(() => {
    if (!selectedFamily || !selectedSubFamily) return [];
    return scopedPositions.filter(
      (p) =>
        p.jobFamilyCode === selectedFamily.familyCode &&
        p.jobSubFamilyCode === selectedSubFamily.subFamilyCode
    );
  }, [scopedPositions, selectedFamily, selectedSubFamily]);

  const filteredTrackPositions = useMemo(() => {
    let list = subFamilyPositions;
    if (highlightedLevel !== null) {
      list = list.filter((p) => Number(p.jobLevelCode) === highlightedLevel);
    }
    if (searchTerm.trim()) {
      list = list.filter(
        (p) =>
          matchesNormalizedSearch(p.title, searchTerm) ||
          matchesNormalizedSearch(p.positionNumber, searchTerm) ||
          matchesNormalizedSearch(p.department, searchTerm) ||
          matchesNormalizedSearch(p.occupantName || '', searchTerm)
      );
    }
    return list;
  }, [subFamilyPositions, highlightedLevel, searchTerm]);

  const totalSubFamilies = useMemo(
    () => OIL_JOB_FAMILIES.reduce((sum, f) => sum + f.subFamilies.length, 0),
    []
  );

  const successionAndKeyCount = useMemo(
    () =>
      scopedPositions.filter(
        (p) =>
          isKeyNaturePosition(p) ||
          p.recruitmentPlan === 'طرح جانشینی' ||
          Boolean(p.recruitmentPlans?.includes('طرح جانشینی'))
      ).length,
    [scopedPositions]
  );

  const promotionReadyCount = useMemo(
    () =>
      scopedPositions.filter(
        (p) =>
          p.occupancyStatus === 'دارای شاغل' &&
          p.occupantPersonalGrade &&
          comparePositionGrades(p.occupantPersonalGrade, p.grade) > 0
      ).length,
    [scopedPositions]
  );

  const competencies = useMemo(() => {
    if (!selectedFamily || !selectedSubFamily) {
      return getCompetencyProfile('10', '12', '');
    }
    return getCompetencyProfile(
      selectedFamily.familyCode,
      selectedSubFamily.subFamilyCode,
      selectedSubFamily.subFamilyName
    );
  }, [selectedFamily, selectedSubFamily]);

  const sortedLevels = useMemo(() => {
    if (!selectedSubFamily) return [];
    return [...selectedSubFamily.levels].sort((a, b) => a - b);
  }, [selectedSubFamily]);

  const managementBridgeSubFamilies = useMemo(() => {
    const mgmtFamily = OIL_JOB_FAMILIES.find((f) => f.familyCode === '10');
    if (!mgmtFamily) return [];
    return mgmtFamily.subFamilies.slice(0, 6);
  }, []);

  const siblingSubFamilies = useMemo(() => {
    if (!selectedFamily || !selectedSubFamily) return [];
    return selectedFamily.subFamilies.filter(
      (sf) => sf.subFamilyCode !== selectedSubFamily.subFamilyCode
    );
  }, [selectedFamily, selectedSubFamily]);

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-600">ساختار کارراهه صنعت نفت</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-lg font-vazir-fd font-bold text-slate-900">
                {toPersianDigits(OIL_JOB_FAMILIES.length)}
              </span>
              <span className="text-xs text-slate-600 font-medium">
                خانواده / {toPersianDigits(totalSubFamilies)} زیرخانواده
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-600">سمت‌های در مسیر منتخب</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-lg font-vazir-fd font-bold text-blue-800">
                {toPersianDigits(subFamilyPositions.length)}
              </span>
              <span className="text-xs text-slate-600 font-medium">
                سمت در {toPersianDigits(sortedLevels.length)} پله شغلی
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-600">سمت‌های کلیدی و جانشینی</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-lg font-vazir-fd font-bold text-amber-800">
                {toPersianDigits(successionAndKeyCount)}
              </span>
              <span className="text-xs text-slate-600 font-medium">
                سمت راهبردی در محدوده فعلی
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-600">شاغلین آماده ارتقای پایه</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-lg font-vazir-fd font-bold text-emerald-800">
                {toPersianDigits(promotionReadyCount)}
              </span>
              <span className="text-xs text-slate-600 font-medium">
                نفر دارای پایه شخصی بالاتر از سمت
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Career Path Selection Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <Compass className="w-4 h-4 text-indigo-600" />
            <span>انتخاب مسیر و کارراهه شغلی مورد بررسی</span>
          </div>
          <span className="text-[11px] font-vazir-fd text-slate-500">
            کد خانواده و زیرخانواده:{' '}
            <strong className="text-indigo-800">
              {toPersianDigits(`${selectedFamily?.familyCode || ''}${selectedSubFamily?.subFamilyCode || ''}`)}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Job Family */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              خانواده شغلی:
            </label>
            <select
              value={selectedFamilyCode}
              onChange={(e) => handleSelectFamily(e.target.value)}
              className="w-full py-2 px-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 cursor-pointer"
            >
              {OIL_JOB_FAMILIES.map((fam) => (
                <option key={fam.familyCode} value={fam.familyCode}>
                  {toPersianDigits(fam.familyCode)} — {fam.familyName}
                </option>
              ))}
            </select>
          </div>

          {/* SubFamily */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              زیرخانواده شغلی (رسته تخصصی):
            </label>
            <select
              value={selectedSubFamily?.subFamilyCode || ''}
              onChange={(e) => handleSelectSubFamily(e.target.value)}
              className="w-full py-2 px-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 cursor-pointer"
            >
              {selectedFamily?.subFamilies.map((sf) => (
                <option key={sf.subFamilyCode} value={sf.subFamilyCode}>
                  {toPersianDigits(sf.subFamilyCode)} — {sf.subFamilyName} ({toPersianDigits(sf.levels.length)} پله)
                </option>
              ))}
            </select>
          </div>

          {/* Company Scope */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              محدوده شرکت / ستاد:
            </label>
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value as 'ALL' | CompanyCode)}
              className="w-full py-2 px-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 cursor-pointer"
            >
              <option value="ALL">کل صنعت نفت (تمامی شرکت‌های اصلی و ستاد)</option>
              {COMPANY_LIST.map((code) => (
                <option key={code} value={code}>
                  {COMPANIES[code].name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Career Ladder + Competencies Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Career Ladder Steps (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <span>
                  پلکان ارتقای عمودی: {selectedFamily?.familyName} — {selectedSubFamily?.subFamilyName}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                روی هر پله شغلی کلیک کنید تا سمت‌های سازمانی متناظر آن پله در جدول پایین فیلتر شوند.
              </p>
            </div>
            {highlightedLevel !== null && (
              <button
                type="button"
                onClick={() => setHighlightedLevel(null)}
                className="text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              >
                نمایش همه پله‌ها
              </button>
            )}
          </div>

          <div className="space-y-3">
            {sortedLevels.map((lvl, index) => {
              const meta = LEVEL_CAREER_META[lvl] || LEVEL_CAREER_META[2];
              const fullCode = computeJobFullCode(
                selectedFamily?.familyCode,
                selectedSubFamily?.subFamilyCode,
                lvl
              );
              const levelPositions = subFamilyPositions.filter(
                (p) => Number(p.jobLevelCode) === lvl
              );
              const vacantInLevel = levelPositions.filter(
                (p) => p.occupancyStatus === 'بلاتصدی'
              ).length;
              const occupiedInLevel = levelPositions.length - vacantInLevel;
              const degrees = Array.from(
                new Set(levelPositions.map((p) => p.degreeLevel).filter(Boolean))
              );
              const actualGrades = Array.from(
                new Set(levelPositions.map((p) => formatPositionGrade(p.grade)).filter(g => g && g !== MISSING_DATA_LABEL))
              ).sort((a, b) => comparePositionGrades(a, b));
              const isSelected = highlightedLevel === lvl;

              return (
                <div key={lvl} className="relative">
                  <button
                    type="button"
                    onClick={() => setHighlightedLevel(isSelected ? null : lvl)}
                    className={`w-full text-right p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-400/30 shadow-sm'
                        : `${meta.colorClass} hover:border-indigo-300 hover:shadow-xs`
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-slate-900 text-amber-300 font-vazir-fd font-bold text-xs flex items-center justify-center shrink-0">
                          {toPersianDigits(index + 1)}
                        </span>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-extrabold text-slate-900">
                              سطح {toPersianDigits(lvl)}: {meta.title}
                            </span>
                            <span
                              className={`text-[10px] font-vazir-fd font-bold px-2 py-0.5 rounded-md border ${meta.badgeClass}`}
                            >
                              کد {toPersianDigits(fullCode)}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                            {meta.focus}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-vazir-fd">
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-bold">
                          {actualGrades.length > 0
                            ? `پایه‌های موجود: ${actualGrades.join('، ')}`
                            : meta.gradeRange}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 font-semibold">
                          {meta.minExperience}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2 flex-wrap text-[11px]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                          <Building2 className="w-3.5 h-3.5 text-slate-500" />
                          <span>سمت‌های چارت: {toPersianDigits(levelPositions.length)}</span>
                        </span>
                        <span className="text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-vazir-fd font-semibold">
                          {toPersianDigits(occupiedInLevel)} دارای شاغل
                        </span>
                        <span className="text-rose-800 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md font-vazir-fd font-semibold">
                          {toPersianDigits(vacantInLevel)} بلاتصدی
                        </span>
                      </div>

                      {degrees.length > 0 && (
                        <div className="flex items-center gap-1 text-[10px] text-slate-600">
                          <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                          <span>مدرک احراز: {degrees.join(' / ')}</span>
                        </div>
                      )}
                    </div>
                  </button>

                  {index < sortedLevels.length - 1 && (
                    <div className="flex justify-center py-0.5 text-indigo-400">
                      <span className="text-[11px] font-bold">↑ ارتقای مسیر شغلی</span>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Bridge to Management Family (10) */}
            {selectedFamily?.familyCode !== '10' && (
              <div className="p-4 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                    <Award className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>گام راهبردی بعدی: انتقال به خانواده شغلی مدیریت (کد ۱۰)</span>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
                    مسیر انتصاب مدیریتی
                  </span>
                </div>
                <p className="text-[11px] text-amber-900/90 leading-relaxed">
                  کارشناسان ارشد و سرپرستان دارای عملکرد برتر در رده‌های بالاتر می‌توانند به سمت‌های مدیریتی زیرخانواده‌های متناظر در خانواده «مدیریت» ارتقا یابند:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {managementBridgeSubFamilies.map((mf) => (
                    <button
                      key={mf.subFamilyCode}
                      type="button"
                      onClick={() => {
                        setSelectedFamilyCode('10');
                        setSelectedSubFamilyCode(mf.subFamilyCode);
                        setHighlightedLevel(null);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white text-amber-950 border border-amber-300 hover:bg-amber-100 transition-colors cursor-pointer"
                    >
                      <span>مدیریت {mf.subFamilyName}</span>
                      <ChevronLeft className="w-3.5 h-3.5 text-amber-700" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Competencies & Horizontal Mobility */}
        <div className="space-y-4">
          {/* Required Competencies */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <h3 className="text-xs font-bold text-slate-900">
                شایستگی‌های محور ارتقا در این کارراهه
              </h3>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold text-indigo-900">
                شایستگی‌های تخصصی ({selectedSubFamily?.subFamilyName}):
              </div>
              <ul className="space-y-1.5">
                {competencies.specific.map((compItem, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 p-2 rounded-lg bg-amber-50/50 border border-amber-100 text-[11px] text-slate-800 leading-relaxed"
                  >
                    <span className="w-4 h-4 rounded-full bg-amber-100 text-amber-900 font-vazir-fd font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {toPersianDigits(idx + 1)}
                    </span>
                    <span>{compItem}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-[11px] font-bold text-sky-900">
                شایستگی‌های عمومی و رفتاری:
              </div>
              <ul className="space-y-1.5">
                {competencies.general.map((genItem, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 p-2 rounded-lg bg-sky-50/50 border border-sky-100 text-[11px] text-slate-800 leading-relaxed"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                    <span>{genItem}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Horizontal Mobility */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <GitBranch className="w-4 h-4 text-emerald-600 shrink-0" />
              <h3 className="text-xs font-bold text-slate-900">
                مسیرهای چرخش افقی و توسعه شغلی
              </h3>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              زیرخانواده‌های هم‌خانواده با «{selectedFamily?.familyName}» جهت جابجایی افقی و غنی‌سازی تجربه:
            </p>
            {siblingSubFamilies.length === 0 ? (
              <div className="text-[11px] text-slate-400 bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
                این خانواده شغلی دارای یک زیرخانواده تخصصی است.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {siblingSubFamilies.map((sf) => (
                  <button
                    key={sf.subFamilyCode}
                    type="button"
                    onClick={() => handleSelectSubFamily(sf.subFamilyCode)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50/60 hover:bg-emerald-100 text-emerald-950 border border-emerald-200 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <span>{sf.subFamilyName}</span>
                    <span className="font-vazir-fd text-[10px] text-emerald-700">
                      ({toPersianDigits(sf.levels.length)} پله)
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Positions & Readiness Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              <span>
                پایش سمت‌ها و گام بعدی کارراهه در زیرخانواده «{selectedSubFamily?.subFamilyName}»
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              نمایش {toPersianDigits(filteredTrackPositions.length)} سمت سازمانی (با کلیک روی هر ردیف، شناسنامه کامل سمت باز می‌شود)
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="جستجو بر اساس عنوان، شماره سمت، شاغل..."
              className="w-full pr-9 pl-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
        </div>

        {filteredTrackPositions.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 space-y-1.5">
            <UserCheck className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="font-bold text-slate-700">
              در محدوده فیلتر فعلی سمتی برای این زیرخانواده/پله ثبت نشده است.
            </div>
            <div>
              می‌توانید شرکت یا سطح شغلی را تغییر دهید یا سایر پله‌های کارراهه را بررسی کنید.
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-slate-200 text-[11px] font-bold">
                  <th className="py-3 px-3">شماره و عنوان سمت</th>
                  <th className="py-3 px-3">شرکت و واحد سازمانی</th>
                  <th className="py-3 px-3 text-center">سطح و پایه سمت</th>
                  <th className="py-3 px-3">شاغل و پایه شخصی</th>
                  <th className="py-3 px-3">شرط تحصیلی</th>
                  <th className="py-3 px-3">وضعیت تراز و گام بعدی کارراهه</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTrackPositions.map((pos) => {
                  const occBadge = getOccupancyBadgeClass(pos.occupancyStatus);
                  const nextInfo = getRecommendedNextSteps(
                    pos,
                    selectedSubFamily?.levels || [],
                    scopedPositions
                  );
                  const compInfo = COMPANIES[pos.company];

                  return (
                    <tr
                      key={pos.id}
                      onClick={() => setDetailModalPosition(pos)}
                      className="hover:bg-indigo-50/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-vazir-fd font-bold text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                            {toPersianDigits(pos.positionNumber)}
                          </span>
                          <span className="font-bold text-slate-900">{pos.title}</span>
                          {isKeyNaturePosition(pos) && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                              کلیدی
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">{compInfo.shortName}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[230px]" title={pos.department}>
                          {pos.department}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <div className="inline-flex flex-col items-center gap-1">
                          <span className="font-vazir-fd font-bold text-[11px] px-2 py-0.5 rounded bg-indigo-50 text-indigo-900 border border-indigo-200">
                            سطح {toPersianDigits(pos.jobLevelCode)}
                          </span>
                          <span className="text-[11px] font-vazir-fd font-bold text-slate-700">
                            پایه {formatPositionGrade(pos.grade)}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${occBadge.bg}`}>
                          {occBadge.label}
                        </span>
                        {pos.occupantName && (
                          <div className="text-[11px] text-slate-700 mt-1 font-medium">
                            {pos.occupantName}
                            {pos.occupantPersonalGrade && (
                              <span className="font-vazir-fd text-slate-500 mr-1">
                                (پایه شخصی: {formatPositionGrade(pos.occupantPersonalGrade)})
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800">{pos.degreeLevel || MISSING_DATA_LABEL}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[170px]">
                          {getFieldTitle(pos.fieldOfStudy1) || MISSING_DATA_LABEL}
                        </div>
                      </td>

                      <td className="py-3 px-3 space-y-1">
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            nextInfo.readinessStatus === 'ready'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : nextInfo.readinessStatus === 'aligned'
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : nextInfo.readinessStatus === 'vacant'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {nextInfo.readinessLabel}
                        </span>
                        <div className="text-[11px] font-semibold text-indigo-900">
                          {nextInfo.nextLevelLabel}
                        </div>
                        {nextInfo.targetTitles.length > 0 && (
                          <div className="text-[10px] text-slate-500 truncate max-w-[230px]">
                            سمت‌های هدف: {nextInfo.targetTitles.join('، ')}
                          </div>
                        )}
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
  );
};
