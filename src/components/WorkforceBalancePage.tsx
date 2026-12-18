import React, { useMemo, useState } from 'react';
import {
  Building2,
  Download,
  Filter,
  GraduationCap,
  Layers,
  Lock,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  TrendingUp,
  Users
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ALL_GRADE_ORDER,
  COMPANIES,
  CompanyCode,
  DegreeLevel,
  EMPLOYMENT_TYPES,
  OIL_JOB_FAMILIES,
  POST_TYPES,
  Position,
  hasPersonalGrade
} from '../types';
import {
  formatPositionGrade,
  getTodayPersianDate,
  isKeyNaturePosition,
  matchesNormalizedSearch,
  normalizePositionGrade,
  toPersianDigits
} from '../utils/formatters';

type BalanceTab = 'all' | 'quantitative' | 'qualitative' | 'structural';
type ImbalanceCategory =
  | 'ALL'
  | 'DOWN_GRADE'
  | 'UP_GRADE'
  | 'EDU_DEFICIT'
  | 'KEY_VACANT'
  | 'KEY_NEAR_RETIREMENT'
  | 'BLOCKED_OCCUPIED'
  | 'NO_PERSONAL_GRADE';

const COMPANY_ORDER: CompanyCode[] = ['HQ', 'NIOC', 'NIORDC', 'NIGC', 'NPC', 'INDEP'];
const ORDERED_DEGREES: DegreeLevel[] = ['دیپلم', 'کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکتری'];

const GRADE_RANK = new Map<string, number>(ALL_GRADE_ORDER.map((g, idx) => [g, idx]));
const DEGREE_RANK = new Map<DegreeLevel, number>(ORDERED_DEGREES.map((d, idx) => [d, idx]));

type GradeBalanceStatus = 'match' | 'down_grade' | 'up_grade' | 'no_personal_grade' | 'vacant' | 'unknown';
type DegreeBalanceStatus = 'exact_base' | 'via_alternative' | 'higher_than_base' | 'deficit' | 'unrecorded' | 'vacant';

function evaluateGradeBalance(pos: Position): GradeBalanceStatus {
  if (pos.occupancyStatus !== 'دارای شاغل') return 'vacant';
  if (!hasPersonalGrade(pos.employmentType)) return 'no_personal_grade';
  const posG = normalizePositionGrade(pos.grade);
  const perG = normalizePositionGrade(pos.occupantPersonalGrade);
  const posRank = GRADE_RANK.get(posG);
  const perRank = GRADE_RANK.get(perG);
  if (posRank === undefined || perRank === undefined) return 'unknown';
  if (perRank === posRank) return 'match';
  return posRank < perRank ? 'down_grade' : 'up_grade';
}

function evaluateDegreeBalance(pos: Position): DegreeBalanceStatus {
  if (pos.occupancyStatus !== 'دارای شاغل') return 'vacant';
  if (!pos.occupantDegreeLevel || !pos.degreeLevel) return 'unrecorded';
  const occRank = DEGREE_RANK.get(pos.occupantDegreeLevel);
  const baseRank = DEGREE_RANK.get(pos.degreeLevel);
  if (occRank === undefined || baseRank === undefined) return 'unrecorded';

  if (occRank === baseRank) return 'exact_base';
  if (occRank > baseRank) return 'higher_than_base';

  if (
    pos.alternativeDegreeLevel &&
    pos.alternativeDegreeLevel !== 'فاقد جایگزین' &&
    DEGREE_RANK.has(pos.alternativeDegreeLevel as DegreeLevel)
  ) {
    const altRank = DEGREE_RANK.get(pos.alternativeDegreeLevel as DegreeLevel)!;
    if (occRank >= altRank) return 'via_alternative';
  }
  return 'deficit';
}

function getLevelTier(levelCode: string): 'operational' | 'specialist' | 'supervisory' | 'special' {
  if (levelCode === '0' || levelCode === '1') return 'operational';
  if (levelCode === '2' || levelCode === '3') return 'specialist';
  if (levelCode === '4' || levelCode === '5') return 'supervisory';
  return 'special';
}

const POST_TYPE_NAME_MAP = new Map<string, string>(
  POST_TYPES.filter(pt => pt.name).map(pt => [pt.code, pt.name])
);

export const WorkforceBalancePage: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { positions, currentUser, setDetailModalPosition } = useApp();

  const isCompanyScoped = currentUser.role === 'manager' && Boolean(currentUser.company);
  const scopedCompanyOrder = useMemo<CompanyCode[]>(() => {
    if (isCompanyScoped && currentUser.company) {
      return [currentUser.company];
    }
    return COMPANY_ORDER;
  }, [isCompanyScoped, currentUser.company]);

  const rolePositions = useMemo(() => {
    if (isCompanyScoped && currentUser.company) {
      return positions.filter(p => p.company === currentUser.company);
    }
    return positions;
  }, [positions, isCompanyScoped, currentUser.company]);

  const [activeTab, setActiveTab] = useState<BalanceTab>('all');
  const [selectedCompany, setSelectedCompany] = useState<'ALL' | CompanyCode>('ALL');
  const [selectedManagement, setSelectedManagement] = useState<'ALL' | string>('ALL');
  const [selectedFamily, setSelectedFamily] = useState<'ALL' | string>('ALL');
  const [imbalanceFilter, setImbalanceFilter] = useState<ImbalanceCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const managementOptions = useMemo(() => {
    const source =
      selectedCompany === 'ALL'
        ? rolePositions
        : rolePositions.filter(p => p.company === selectedCompany);
    const set = new Set<string>();
    source.forEach(p => {
      if (p.management && p.management.trim()) set.add(p.management.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fa'));
  }, [rolePositions, selectedCompany]);

  const filteredPositions = useMemo(() => {
    return rolePositions.filter(p => {
      if (selectedCompany !== 'ALL' && p.company !== selectedCompany) return false;
      if (selectedManagement !== 'ALL' && (p.management || '').trim() !== selectedManagement) return false;
      if (selectedFamily !== 'ALL' && p.jobFamilyCode !== selectedFamily) return false;
      return true;
    });
  }, [rolePositions, selectedCompany, selectedManagement, selectedFamily]);

  // 1. Quantitative Metrics (تراز کمی)
  const quantMetrics = useMemo(() => {
    const total = filteredPositions.length;
    const occupied = filteredPositions.filter(p => p.occupancyStatus === 'دارای شاغل');
    const vacant = filteredPositions.filter(p => p.occupancyStatus === 'بلاتصدی');
    const blocked = filteredPositions.filter(p => Boolean(p.isOrgStructureBlocked));
    const activeTotal = total - blocked.length;
    const recruitableVacant = vacant.filter(p => !p.isOrgStructureBlocked).length;
    const activeRequests = vacant.filter(
      p =>
        !p.isOrgStructureBlocked &&
        p.requestStatus !== 'بدون درخواست' &&
        p.requestStatus !== 'عدم تائید'
    ).length;
    const nearRetirement = occupied.filter(p => Boolean(p.isNearRetirement)).length;
    const deferredRetirement = occupied.filter(p => Boolean(p.hasRetirementDeferral)).length;
    const occupancyRate = total > 0 ? Math.round((occupied.length / total) * 1000) / 10 : 0;
    const activeOccupancyRate = activeTotal > 0 ? Math.round((occupied.length / activeTotal) * 1000) / 10 : 0;
    const projectedOccupiedAfterRetire = Math.max(0, occupied.length - nearRetirement);
    const projectedGap = activeTotal - projectedOccupiedAfterRetire;

    const byEmployment = EMPLOYMENT_TYPES.map(emp => ({
      type: emp,
      count: occupied.filter(p => p.employmentType === emp).length,
      hasGrade: hasPersonalGrade(emp)
    })).filter(item => item.count > 0);

    return {
      total,
      occupiedCount: occupied.length,
      vacantCount: vacant.length,
      blockedCount: blocked.length,
      activeTotal,
      recruitableVacant,
      activeRequests,
      nearRetirement,
      deferredRetirement,
      occupancyRate,
      activeOccupancyRate,
      projectedOccupiedAfterRetire,
      projectedGap,
      byEmployment
    };
  }, [filteredPositions]);

  // 2. Qualitative Metrics (تراز کیفی: پایه شخصی و تحصیلی)
  const qualMetrics = useMemo(() => {
    const occupied = filteredPositions.filter(p => p.occupancyStatus === 'دارای شاغل');

    let gradeMatch = 0;
    let gradeDown = 0;
    let gradeUp = 0;
    let gradeNoPersonal = 0;
    let gradeUnknown = 0;

    let degExactBase = 0;
    let degViaAlt = 0;
    let degHigher = 0;
    let degDeficit = 0;
    let degUnrecorded = 0;

    occupied.forEach(p => {
      const gb = evaluateGradeBalance(p);
      if (gb === 'match') gradeMatch++;
      else if (gb === 'down_grade') gradeDown++;
      else if (gb === 'up_grade') gradeUp++;
      else if (gb === 'no_personal_grade') gradeNoPersonal++;
      else if (gb === 'unknown') gradeUnknown++;

      const db = evaluateDegreeBalance(p);
      if (db === 'exact_base') degExactBase++;
      else if (db === 'via_alternative') degViaAlt++;
      else if (db === 'higher_than_base') degHigher++;
      else if (db === 'deficit') degDeficit++;
      else if (db === 'unrecorded') degUnrecorded++;
    });

    const officialWithGradeCount = gradeMatch + gradeDown + gradeUp;
    const gradeMatchRate =
      officialWithGradeCount > 0 ? Math.round((gradeMatch / officialWithGradeCount) * 1000) / 10 : 0;

    const degEvaluatedCount = degExactBase + degViaAlt + degHigher + degDeficit;
    const degCompliantCount = degExactBase + degViaAlt + degHigher;
    const degComplianceRate =
      degEvaluatedCount > 0 ? Math.round((degCompliantCount / degEvaluatedCount) * 1000) / 10 : 0;

    // Cross matrix: Position Base Degree vs Occupant Degree
    const degreeCrossRows = ORDERED_DEGREES.map(baseDeg => {
      const subset = occupied.filter(p => p.degreeLevel === baseDeg);
      const countsByOcc = ORDERED_DEGREES.map(occDeg => ({
        occDeg,
        count: subset.filter(p => p.occupantDegreeLevel === occDeg).length
      }));
      const unrec = subset.filter(p => !p.occupantDegreeLevel).length;
      const deficitCount = subset.filter(p => evaluateDegreeBalance(p) === 'deficit').length;
      return {
        baseDeg,
        total: subset.length,
        countsByOcc,
        unrecorded: unrec,
        deficitCount
      };
    });

    return {
      occupiedTotal: occupied.length,
      gradeMatch,
      gradeDown,
      gradeUp,
      gradeNoPersonal,
      gradeUnknown,
      officialWithGradeCount,
      gradeMatchRate,
      degExactBase,
      degViaAlt,
      degHigher,
      degDeficit,
      degUnrecorded,
      degEvaluatedCount,
      degCompliantCount,
      degComplianceRate,
      degreeCrossRows
    };
  }, [filteredPositions]);

  // 3. Structural Metrics (تراز ساختاری)
  const structMetrics = useMemo(() => {
    const total = filteredPositions.length;
    const blockedPositions = filteredPositions.filter(p => Boolean(p.isOrgStructureBlocked));
    const blockedOccupied = blockedPositions.filter(p => p.occupancyStatus === 'دارای شاغل').length;
    const blockedVacant = blockedPositions.filter(p => p.occupancyStatus === 'بلاتصدی').length;

    const keyPositions = filteredPositions.filter(p => isKeyNaturePosition(p));
    const keyOccupied = keyPositions.filter(p => p.occupancyStatus === 'دارای شاغل').length;
    const keyVacant = keyPositions.filter(p => p.occupancyStatus === 'بلاتصدی').length;
    const keyNearRetire = keyPositions.filter(
      p => p.occupancyStatus === 'دارای شاغل' && Boolean(p.isNearRetirement)
    ).length;

    const rotational = filteredPositions.filter(p => p.isRotational).length;
    const shiftWork = filteredPositions.filter(p => p.isShiftWork).length;
    const withPostType = filteredPositions.filter(p => Boolean(p.postType && p.postType.trim() !== ''));

    const postTypeBreakdownMap = new Map<string, number>();
    withPostType.forEach(p => {
      const code = (p.postType || '').trim();
      postTypeBreakdownMap.set(code, (postTypeBreakdownMap.get(code) || 0) + 1);
    });
    const postTypeBreakdown = Array.from(postTypeBreakdownMap.entries())
      .map(([code, count]) => ({
        code,
        name: POST_TYPE_NAME_MAP.get(code) || `کد نوع سمت ${toPersianDigits(code)}`,
        count
      }))
      .sort((a, b) => b.count - a.count);

    const tiers = [
      { key: 'operational', label: 'سطوح عملیاتی و اجرایی (۰ و ۱)' },
      { key: 'specialist', label: 'سطوح کارشناسی و تخصصی (۲ و ۳)' },
      { key: 'supervisory', label: 'سطوح سرپرستی و مدیریتی (۴ و ۵)' },
      { key: 'special', label: 'مشاغل ویژه و طرح‌های خاص (۸ و ۹)' }
    ].map(t => {
      const list = filteredPositions.filter(p => getLevelTier(p.jobLevelCode) === t.key);
      const occ = list.filter(p => p.occupancyStatus === 'دارای شاغل').length;
      const vac = list.filter(p => p.occupancyStatus === 'بلاتصدی').length;
      const blk = list.filter(p => Boolean(p.isOrgStructureBlocked)).length;
      const share = total > 0 ? Math.round((list.length / total) * 1000) / 10 : 0;
      return { ...t, total: list.length, occupied: occ, vacant: vac, blocked: blk, share };
    });

    const familyStats = OIL_JOB_FAMILIES.map(fam => {
      const list = filteredPositions.filter(p => p.jobFamilyCode === fam.familyCode);
      const occ = list.filter(p => p.occupancyStatus === 'دارای شاغل');
      const vac = list.filter(p => p.occupancyStatus === 'بلاتصدی').length;
      const blk = list.filter(p => Boolean(p.isOrgStructureBlocked)).length;
      const downG = occ.filter(p => evaluateGradeBalance(p) === 'down_grade').length;
      const eduDef = occ.filter(p => evaluateDegreeBalance(p) === 'deficit').length;
      const rate = list.length > 0 ? Math.round((occ.length / list.length) * 1000) / 10 : 0;
      return {
        code: fam.familyCode,
        name: fam.familyName,
        total: list.length,
        occupied: occ.length,
        vacant: vac,
        blocked: blk,
        downGrade: downG,
        eduDeficit: eduDef,
        occupancyRate: rate
      };
    })
      .filter(f => f.total > 0)
      .sort((a, b) => b.total - a.total);

    const healthyStructuralShare =
      total > 0 ? Math.round(((total - blockedPositions.length) / total) * 1000) / 10 : 0;

    return {
      total,
      blockedCount: blockedPositions.length,
      blockedOccupied,
      blockedVacant,
      healthyStructuralShare,
      keyTotal: keyPositions.length,
      keyOccupied,
      keyVacant,
      keyNearRetire,
      rotational,
      shiftWork,
      withPostTypeCount: withPostType.length,
      postTypeBreakdown,
      tiers,
      familyStats
    };
  }, [filteredPositions]);

  // Company or Management Breakdown Table (depending on scope)
  const unitBalanceRows = useMemo(() => {
    const useManagementUnits = isCompanyScoped || selectedCompany !== 'ALL';

    if (useManagementUnits) {
      const map = new Map<string, Position[]>();
      filteredPositions.forEach(p => {
        const key = (p.management && p.management.trim()) || COMPANIES[p.company]?.shortName || p.company;
        const arr = map.get(key) || [];
        arr.push(p);
        map.set(key, arr);
      });
      return Array.from(map.entries())
        .map(([label, list]) => {
          const occ = list.filter(p => p.occupancyStatus === 'دارای شاغل');
          const vac = list.filter(p => p.occupancyStatus === 'بلاتصدی');
          const blk = list.filter(p => Boolean(p.isOrgStructureBlocked));
          const nearRet = occ.filter(p => Boolean(p.isNearRetirement)).length;
          const downG = occ.filter(p => evaluateGradeBalance(p) === 'down_grade').length;
          const upG = occ.filter(p => evaluateGradeBalance(p) === 'up_grade').length;
          const noGrade = occ.filter(p => evaluateGradeBalance(p) === 'no_personal_grade').length;
          const eduDef = occ.filter(p => evaluateDegreeBalance(p) === 'deficit').length;
          const activeReq = vac.filter(
            p => !p.isOrgStructureBlocked && p.requestStatus !== 'بدون درخواست' && p.requestStatus !== 'عدم تائید'
          ).length;
          const occRate = list.length > 0 ? Math.round((occ.length / list.length) * 1000) / 10 : 0;
          return {
            key: label,
            label,
            total: list.length,
            occupied: occ.length,
            vacant: vac.length,
            blocked: blk.length,
            nearRetirement: nearRet,
            activeRequests: activeReq,
            downGrade: downG,
            upGrade: upG,
            noPersonalGrade: noGrade,
            eduDeficit: eduDef,
            occupancyRate: occRate
          };
        })
        .sort((a, b) => b.total - a.total);
    }

    return scopedCompanyOrder
      .map(code => {
        const list = filteredPositions.filter(p => p.company === code);
        const occ = list.filter(p => p.occupancyStatus === 'دارای شاغل');
        const vac = list.filter(p => p.occupancyStatus === 'بلاتصدی');
        const blk = list.filter(p => Boolean(p.isOrgStructureBlocked));
        const nearRet = occ.filter(p => Boolean(p.isNearRetirement)).length;
        const downG = occ.filter(p => evaluateGradeBalance(p) === 'down_grade').length;
        const upG = occ.filter(p => evaluateGradeBalance(p) === 'up_grade').length;
        const noGrade = occ.filter(p => evaluateGradeBalance(p) === 'no_personal_grade').length;
        const eduDef = occ.filter(p => evaluateDegreeBalance(p) === 'deficit').length;
        const activeReq = vac.filter(
          p => !p.isOrgStructureBlocked && p.requestStatus !== 'بدون درخواست' && p.requestStatus !== 'عدم تائید'
        ).length;
        const occRate = list.length > 0 ? Math.round((occ.length / list.length) * 1000) / 10 : 0;
        return {
          key: code,
          label: COMPANIES[code].shortName,
          total: list.length,
          occupied: occ.length,
          vacant: vac.length,
          blocked: blk.length,
          nearRetirement: nearRet,
          activeRequests: activeReq,
          downGrade: downG,
          upGrade: upG,
          noPersonalGrade: noGrade,
          eduDeficit: eduDef,
          occupancyRate: occRate
        };
      })
      .filter(r => r.total > 0);
  }, [filteredPositions, isCompanyScoped, selectedCompany, scopedCompanyOrder]);

  // Imbalance Audit List
  const imbalanceRows = useMemo(() => {
    const rows = filteredPositions
      .map(pos => {
        const gb = evaluateGradeBalance(pos);
        const db = evaluateDegreeBalance(pos);
        const isKey = isKeyNaturePosition(pos);
        const reasons: { tag: ImbalanceCategory; label: string; tone: string }[] = [];

        if (gb === 'down_grade') {
          reasons.push({
            tag: 'DOWN_GRADE',
            label: `Down Grade — پایه سمت پایین‌تر از پایه شخصی (سمت ${formatPositionGrade(pos.grade)} / شخصی ${formatPositionGrade(pos.occupantPersonalGrade)})`,
            tone: 'text-rose-700'
          });
        }
        if (gb === 'up_grade') {
          reasons.push({
            tag: 'UP_GRADE',
            label: `Up Grade — پایه سمت بالاتر از پایه شخصی (سمت ${formatPositionGrade(pos.grade)} / شخصی ${formatPositionGrade(pos.occupantPersonalGrade)})`,
            tone: 'text-sky-700'
          });
        }
        if (gb === 'no_personal_grade') {
          reasons.push({
            tag: 'NO_PERSONAL_GRADE',
            label: `بدون پایه شخصی (${pos.employmentType || 'غیررسمی'})`,
            tone: 'text-slate-700'
          });
        }
        if (db === 'deficit') {
          reasons.push({
            tag: 'EDU_DEFICIT',
            label: `کسری تحصیلی (${pos.occupantDegreeLevel} زیر شرط ${pos.degreeLevel})`,
            tone: 'text-rose-700'
          });
        }
        if (isKey && pos.occupancyStatus === 'بلاتصدی') {
          reasons.push({
            tag: 'KEY_VACANT',
            label: 'سمت کلیدی بلاتصدی',
            tone: 'text-rose-700'
          });
        }
        if (isKey && pos.occupancyStatus === 'دارای شاغل' && pos.isNearRetirement) {
          reasons.push({
            tag: 'KEY_NEAR_RETIREMENT',
            label: 'سمت کلیدی در آستانه بازنشستگی',
            tone: 'text-orange-700'
          });
        }
        if (pos.isOrgStructureBlocked && pos.occupancyStatus === 'دارای شاغل') {
          reasons.push({
            tag: 'BLOCKED_OCCUPIED',
            label: 'سمت بلوکه دارای شاغل',
            tone: 'text-purple-700'
          });
        }

        return { pos, reasons };
      })
      .filter(item => item.reasons.length > 0);

    return rows.filter(({ pos, reasons }) => {
      if (imbalanceFilter !== 'ALL' && !reasons.some(r => r.tag === imbalanceFilter)) {
        return false;
      }
      if (searchQuery.trim()) {
        const matchNum = matchesNormalizedSearch(pos.positionNumber, searchQuery);
        const matchTitle = matchesNormalizedSearch(pos.title, searchQuery);
        const matchOcc = matchesNormalizedSearch(pos.occupantName, searchQuery);
        if (!matchNum && !matchTitle && !matchOcc) return false;
      }
      return true;
    });
  }, [filteredPositions, imbalanceFilter, searchQuery]);

  const handleResetFilters = () => {
    setSelectedCompany('ALL');
    setSelectedManagement('ALL');
    setSelectedFamily('ALL');
    setImbalanceFilter('ALL');
    setSearchQuery('');
  };

  const handleExportCsv = () => {
    const headers = [
      'واحد / شرکت',
      'سمت مصوب',
      'دارای شاغل',
      'بلاتصدی',
      'نرخ تصدی (درصد)',
      'بلوکه ساختار',
      'در آستانه بازنشستگی',
      'درخواست جذب فعال',
      'پایه سمت پایین‌تر (Down Grade)',
      'پایه سمت بالاتر (Up Grade)',
      'بدون پایه شخصی',
      'کسری تحصیلی'
    ];
    const csvRows = [
      headers.join(','),
      ...unitBalanceRows.map(r =>
        [
          `"${r.label}"`,
          r.total,
          r.occupied,
          r.vacant,
          r.occupancyRate,
          r.blocked,
          r.nearRetirement,
          r.activeRequests,
          r.downGrade,
          r.upGrade,
          r.noPersonalGrade,
          r.eduDeficit
        ].join(',')
      )
    ];
    const bom = '\uFEFF';
    const blob = new Blob([bom + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `workforce-balance-report-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasActiveFilters =
    selectedCompany !== 'ALL' || selectedManagement !== 'ALL' || selectedFamily !== 'ALL';

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Filter, Dimension Tabs & Export Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 print:hidden">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          {/* Interactive Dimension Segmented Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(
              [
                { id: 'all', label: 'نمای جامع تراز' },
                { id: 'quantitative', label: '۱. تراز کمی' },
                { id: 'qualitative', label: '۲. تراز کیفی' },
                { id: 'structural', label: '۳. تراز ساختاری' }
              ] as { id: BalanceTab; label: string }[]
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Scope Filters */}
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            {!isCompanyScoped && (
              <select
                value={selectedCompany}
                onChange={e => {
                  setSelectedCompany(e.target.value as 'ALL' | CompanyCode);
                  setSelectedManagement('ALL');
                }}
                aria-label="فیلتر شرکت اصلی"
                className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600"
              >
                <option value="ALL">همه شرکت‌های اصلی و ستاد</option>
                {COMPANY_ORDER.map(c => (
                  <option key={c} value={c}>
                    {COMPANIES[c].name}
                  </option>
                ))}
              </select>
            )}

            <select
              value={selectedManagement}
              onChange={e => setSelectedManagement(e.target.value)}
              aria-label="فیلتر مدیریت یا شرکت فرعی"
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600 max-w-[240px]"
            >
              <option value="ALL">همه مدیریت‌ها و شرکت‌های فرعی</option>
              {managementOptions.map(m => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={selectedFamily}
              onChange={e => setSelectedFamily(e.target.value)}
              aria-label="فیلتر خانواده شغلی"
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600 max-w-[230px]"
            >
              <option value="ALL">همه خانواده‌های شغلی</option>
              {OIL_JOB_FAMILIES.map(f => (
                <option key={f.familyCode} value={f.familyCode}>
                  {toPersianDigits(f.familyCode)} - {f.familyName}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>بازنشانی</span>
              </button>
            )}

            <div className="flex items-center gap-1.5 border-r border-slate-200 pr-2 mr-1">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                <span>خروجی اکسل (CSV)</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5 text-slate-600" />
                <span>چاپ</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Executive Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-700">تراز کمی (نرخ تصدی مصوب)</span>
            <Users className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-slate-900 font-vazir-fd tabular-nums">
              {toPersianDigits(quantMetrics.occupancyRate)}٪
            </span>
            <span className="text-xs text-slate-600 font-vazir-fd tabular-nums">
              {toPersianDigits(quantMetrics.occupiedCount)} از {toPersianDigits(quantMetrics.total)} سمت
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-vazir-fd tabular-nums">
            بلاتصدی: {toPersianDigits(quantMetrics.vacantCount)} · آستانه بازنشستگی: {toPersianDigits(quantMetrics.nearRetirement)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-700">تراز کیفی پایه (تطبیق پایه)</span>
            <TrendingUp className="w-4 h-4 text-blue-700" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-slate-900 font-vazir-fd tabular-nums">
              {toPersianDigits(qualMetrics.gradeMatchRate)}٪
            </span>
            <span className="text-xs text-slate-600 font-vazir-fd tabular-nums">
              {toPersianDigits(qualMetrics.gradeMatch)} از {toPersianDigits(qualMetrics.officialWithGradeCount)} رسمی
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-vazir-fd tabular-nums">
            Down Grade: {toPersianDigits(qualMetrics.gradeDown)} · بدون پایه شخصی: {toPersianDigits(qualMetrics.gradeNoPersonal)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-700">تراز کیفی تحصیلی</span>
            <GraduationCap className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-slate-900 font-vazir-fd tabular-nums">
              {toPersianDigits(qualMetrics.degComplianceRate)}٪
            </span>
            <span className="text-xs text-slate-600 font-vazir-fd tabular-nums">
              {toPersianDigits(qualMetrics.degCompliantCount)} از {toPersianDigits(qualMetrics.degEvaluatedCount)} شاغل
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-vazir-fd tabular-nums">
            کسری تحصیلی: {toPersianDigits(qualMetrics.degDeficit)} · مازاد تحصیلی: {toPersianDigits(qualMetrics.degHigher)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-700">تراز ساختاری (ساختار فعال)</span>
            <Layers className="w-4 h-4 text-amber-700" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-slate-900 font-vazir-fd tabular-nums">
              {toPersianDigits(structMetrics.healthyStructuralShare)}٪
            </span>
            <span className="text-xs text-slate-600 font-vazir-fd tabular-nums">
              {toPersianDigits(quantMetrics.activeTotal)} سمت فعال
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-vazir-fd tabular-nums">
            بلوکه ساختار: {toPersianDigits(structMetrics.blockedCount)} · سمت کلیدی بلاتصدی: {toPersianDigits(structMetrics.keyVacant)}
          </div>
        </div>
      </div>

      {/* SECTION 1: QUANTITATIVE BALANCE */}
      {(activeTab === 'all' || activeTab === 'quantitative') && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-700" />
                <span>۱. تراز کمی نیروی انسانی (ظرفیت مصوب، تصدی و پیش‌بینی شکاف بازنشستگی)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                تمامی شاغلین رسمی، کارگر رسمی، پیمانی، قرارداد مدت معین و سایر روابط استخدامی در شمارش تصدی لحاظ شده‌اند.
              </p>
            </div>
            <div className="text-xs text-slate-600 font-vazir-fd tabular-nums">
              شکاف خالص آتی (با کسر در آستانه بازنشستگی):{' '}
              <span className="font-bold text-rose-700">{toPersianDigits(quantMetrics.projectedGap)} سمت</span>
            </div>
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-6 border-b border-slate-200">
            <div className="lg:col-span-2 overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">شرکت / مدیریت</th>
                    <th className="py-2.5 px-2 text-center">سمت مصوب</th>
                    <th className="py-2.5 px-2 text-center">دارای شاغل</th>
                    <th className="py-2.5 px-2 text-center">بلاتصدی</th>
                    <th className="py-2.5 px-2 text-center">بلوکه</th>
                    <th className="py-2.5 px-2 text-center">آستانه بازنشستگی</th>
                    <th className="py-2.5 px-2 text-center">درخواست فعال</th>
                    <th className="py-2.5 px-3 text-left">نرخ تصدی</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-vazir-fd tabular-nums">
                  {unitBalanceRows.map(row => (
                    <tr key={row.key} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-800">{row.label}</td>
                      <td className="py-2.5 px-2 text-center text-slate-800">{toPersianDigits(row.total)}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-emerald-700">{toPersianDigits(row.occupied)}</td>
                      <td className="py-2.5 px-2 text-center font-semibold text-rose-700">{toPersianDigits(row.vacant)}</td>
                      <td className="py-2.5 px-2 text-center text-slate-600">{toPersianDigits(row.blocked)}</td>
                      <td className="py-2.5 px-2 text-center text-amber-700">{toPersianDigits(row.nearRetirement)}</td>
                      <td className="py-2.5 px-2 text-center text-blue-700">{toPersianDigits(row.activeRequests)}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                row.occupancyRate >= 85
                                  ? 'bg-emerald-600'
                                  : row.occupancyRate >= 70
                                  ? 'bg-amber-500'
                                  : 'bg-rose-600'
                              }`}
                              style={{ width: `${Math.min(100, row.occupancyRate)}%` }}
                            />
                          </div>
                          <span className="font-bold text-slate-800 w-11 text-left">
                            {toPersianDigits(row.occupancyRate)}٪
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {unitBalanceRows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-slate-400 font-sans">
                        داده‌ای برای فیلترهای انتخاب‌شده یافت نشد.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Employment Type Breakdown for Quantitative Occupancy */}
            <div className="border-t lg:border-t-0 lg:border-r border-slate-200 pt-4 lg:pt-0 lg:pr-5">
              <div className="text-xs font-bold text-slate-800 mb-3">
                ترکیب شاغلین بر حسب رابطه استخدامی ({toPersianDigits(quantMetrics.occupiedCount)} نفر)
              </div>
              <div className="space-y-2.5">
                {quantMetrics.byEmployment.map(item => {
                  const pct =
                    quantMetrics.occupiedCount > 0
                      ? Math.round((item.count / quantMetrics.occupiedCount) * 1000) / 10
                      : 0;
                  return (
                    <div key={item.type} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {item.type}
                          {!item.hasGrade && (
                            <span className="text-[11px] text-slate-400 mr-1">(بدون پایه شخصی)</span>
                          )}
                        </span>
                        <span className="font-vazir-fd tabular-nums font-bold text-slate-900">
                          {toPersianDigits(item.count)} ({toPersianDigits(pct)}٪)
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.hasGrade ? 'bg-emerald-600' : 'bg-amber-500'}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {quantMetrics.byEmployment.length === 0 && (
                  <div className="text-xs text-slate-400">شاغلی در این دامنه ثبت نشده است.</div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 text-[11px] text-slate-600 space-y-1 font-vazir-fd tabular-nums">
                <div className="flex justify-between">
                  <span>بلاتصدی‌های مجاز به جذب:</span>
                  <span className="font-bold text-slate-900">{toPersianDigits(quantMetrics.recruitableVacant)} سمت</span>
                </div>
                <div className="flex justify-between">
                  <span>پوشش درخواست جذب فعال:</span>
                  <span className="font-bold text-blue-700">{toPersianDigits(quantMetrics.activeRequests)} درخواست</span>
                </div>
                <div className="flex justify-between">
                  <span>تعویق بازنشستگی دارای مجوز:</span>
                  <span className="font-bold text-amber-700">{toPersianDigits(quantMetrics.deferredRetirement)} نفر</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: QUALITATIVE BALANCE */}
      {(activeTab === 'all' || activeTab === 'qualitative') && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-blue-700" />
                <span>۲. تراز کیفی نیروی انسانی (انطباق پایه شخصی و صلاحیت تحصیلی شاغل با سمت)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                مقایسه پایه شخصی رسمی و کارگر رسمی با پایه سمت مصوب، و ارزیابی مدرک تحصیلی شاغل نسبت به مقطع مبنا و جایگزین.
              </p>
            </div>
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Grade Alignment Summary */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                  تراز پایه سمت در برابر پایه شخصی شاغل
                </h4>
                <span className="text-xs text-slate-500 font-vazir-fd tabular-nums">
                  کل شاغلین: {toPersianDigits(qualMetrics.occupiedTotal)} نفر
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-vazir-fd tabular-nums">
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] font-sans text-slate-500">تطبیق کامل (Same)</div>
                  <div className="text-lg font-bold text-emerald-700 mt-1">
                    {toPersianDigits(qualMetrics.gradeMatch)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] font-sans text-slate-500">پایه سمت پایین‌تر (Down Grade)</div>
                  <div className="text-lg font-bold text-rose-700 mt-1">
                    {toPersianDigits(qualMetrics.gradeDown)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] font-sans text-slate-500">پایه سمت بالاتر (Up Grade)</div>
                  <div className="text-lg font-bold text-blue-700 mt-1">
                    {toPersianDigits(qualMetrics.gradeUp)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] font-sans text-slate-500">بدون پایه شخصی</div>
                  <div className="text-lg font-bold text-slate-800 mt-1">
                    {toPersianDigits(qualMetrics.gradeNoPersonal)}
                  </div>
                </div>
              </div>

              {/* Unit Grade Imbalance Breakdown */}
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-xs text-right">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2 px-3">واحد / شرکت</th>
                      <th className="py-2 px-2 text-center">پایه سمت پایین‌تر (Down Grade)</th>
                      <th className="py-2 px-2 text-center">پایه سمت بالاتر (Up Grade)</th>
                      <th className="py-2 px-2 text-center">بدون پایه شخصی</th>
                      <th className="py-2 px-2 text-center">کسری تحصیلی</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-vazir-fd tabular-nums">
                    {unitBalanceRows.map(row => (
                      <tr key={row.key} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-sans font-medium text-slate-800">{row.label}</td>
                        <td className="py-2 px-2 text-center font-semibold text-rose-700">
                          {toPersianDigits(row.downGrade)}
                        </td>
                        <td className="py-2 px-2 text-center text-blue-700">
                          {toPersianDigits(row.upGrade)}
                        </td>
                        <td className="py-2 px-2 text-center text-slate-700">
                          {toPersianDigits(row.noPersonalGrade)}
                        </td>
                        <td className="py-2 px-2 text-center font-semibold text-rose-700">
                          {toPersianDigits(row.eduDeficit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Educational Cross Matrix */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                  ماتریس تراز مقطع تحصیلی مصوب در برابر مدرک شاغل
                </h4>
                <span className="text-xs text-slate-500 font-vazir-fd tabular-nums">
                  انطباق کل: {toPersianDigits(qualMetrics.degComplianceRate)}٪
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-vazir-fd tabular-nums">
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] font-sans text-slate-500">مطابق مبنا</div>
                  <div className="text-lg font-bold text-emerald-700 mt-1">
                    {toPersianDigits(qualMetrics.degExactBase)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] font-sans text-slate-500">مطابق جایگزین</div>
                  <div className="text-lg font-bold text-teal-700 mt-1">
                    {toPersianDigits(qualMetrics.degViaAlt)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] font-sans text-slate-500">مازاد تحصیلی</div>
                  <div className="text-lg font-bold text-indigo-700 mt-1">
                    {toPersianDigits(qualMetrics.degHigher)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] font-sans text-slate-500">کسری تحصیلی</div>
                  <div className="text-lg font-bold text-rose-700 mt-1">
                    {toPersianDigits(qualMetrics.degDeficit)}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-[11px] text-right">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2 px-2.5">مقطع مبنای سمت</th>
                      {ORDERED_DEGREES.map(d => (
                        <th key={d} className="py-2 px-1.5 text-center whitespace-nowrap">
                          {d}
                        </th>
                      ))}
                      <th className="py-2 px-2 text-center">ثبت‌نشده</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-vazir-fd tabular-nums">
                    {qualMetrics.degreeCrossRows.map(row => (
                      <tr key={row.baseDeg} className="hover:bg-slate-50/70">
                        <td className="py-2 px-2.5 font-sans font-semibold text-slate-800 whitespace-nowrap">
                          {row.baseDeg}
                        </td>
                        {row.countsByOcc.map(cell => {
                          const baseIdx = DEGREE_RANK.get(row.baseDeg) ?? 0;
                          const occIdx = DEGREE_RANK.get(cell.occDeg) ?? 0;
                          const cellTone =
                            cell.count === 0
                              ? 'text-slate-300'
                              : occIdx === baseIdx
                              ? 'font-bold text-emerald-700 bg-emerald-50/50'
                              : occIdx > baseIdx
                              ? 'font-semibold text-indigo-700'
                              : 'font-semibold text-rose-700 bg-rose-50/40';
                          return (
                            <td key={cell.occDeg} className={`py-2 px-1.5 text-center ${cellTone}`}>
                              {cell.count > 0 ? toPersianDigits(cell.count) : '—'}
                            </td>
                          );
                        })}
                        <td className="py-2 px-2 text-center text-slate-500">
                          {row.unrecorded > 0 ? toPersianDigits(row.unrecorded) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: STRUCTURAL BALANCE */}
      {(activeTab === 'all' || activeTab === 'structural') && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-700" />
                <span>۳. تراز ساختاری نیروی انسانی (هرم سطوح شغلی، خانواده‌های شغلی و وضعیت بلوکه)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                بررسی توزیع هرم سازمانی در سطوح عملیاتی، تخصصی و مدیریتی، انضباط ساختار (بلوکه) و پایداری سمت‌های کلیدی.
              </p>
            </div>
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Level Pyramid + Structural Integrity */}
            <div className="space-y-4">
              <h4 className="text-xs sm:text-sm font-bold text-slate-800">هرم سطوح شغلی</h4>
              <div className="space-y-3">
                {structMetrics.tiers.map(tier => (
                  <div key={tier.key} className="border border-slate-200 rounded-lg p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{tier.label}</span>
                      <span className="font-vazir-fd tabular-nums font-bold text-slate-900">
                        {toPersianDigits(tier.total)} ({toPersianDigits(tier.share)}٪)
                      </span>
                    </div>
                    <div className="mt-2 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-800 rounded-full"
                        style={{ width: `${Math.min(100, tier.share)}%` }}
                      />
                    </div>
                    <div className="mt-1.5 text-[11px] text-slate-500 font-vazir-fd tabular-nums">
                      شاغل: {toPersianDigits(tier.occupied)} · بلاتصدی: {toPersianDigits(tier.vacant)} · بلوکه: {toPersianDigits(tier.blocked)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border border-slate-200 rounded-lg p-3.5 space-y-2 text-xs font-vazir-fd tabular-nums">
                <div className="font-sans font-bold text-slate-800 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  <span>شاخص‌های ویژه ساختاری</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>سمت‌های بلوکه (دارای شاغل / بلاتصدی):</span>
                  <span className="font-bold text-slate-900">
                    {toPersianDigits(structMetrics.blockedOccupied)} / {toPersianDigits(structMetrics.blockedVacant)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>سمت‌های کلیدی (شاغل / بلاتصدی / آستانه بازنشستگی):</span>
                  <span className="font-bold text-slate-900">
                    {toPersianDigits(structMetrics.keyOccupied)} / {toPersianDigits(structMetrics.keyVacant)} / {toPersianDigits(structMetrics.keyNearRetire)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>شرایط کار (اقماری / نوبتکاری):</span>
                  <span className="font-bold text-slate-900">
                    {toPersianDigits(structMetrics.rotational)} / {toPersianDigits(structMetrics.shiftWork)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>سمت‌های دارای کد نوع سمت ویژه:</span>
                  <span className="font-bold text-slate-900">
                    {toPersianDigits(structMetrics.withPostTypeCount)} سمت
                  </span>
                </div>
              </div>
            </div>

            {/* Job Families Balance Table */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                  تراز خانواده‌های شغلی ({toPersianDigits(structMetrics.familyStats.length)} خانواده فعال)
                </h4>
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-[430px] overflow-y-auto">
                <table className="w-full text-xs text-right">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">خانواده شغلی</th>
                      <th className="py-2.5 px-2 text-center">مصوب</th>
                      <th className="py-2.5 px-2 text-center">شاغل</th>
                      <th className="py-2.5 px-2 text-center">بلاتصدی</th>
                      <th className="py-2.5 px-2 text-center">بلوکه</th>
                      <th className="py-2.5 px-2 text-center">Down Grade</th>
                      <th className="py-2.5 px-2 text-center">کسری تحصیلی</th>
                      <th className="py-2.5 px-3 text-left">نرخ تصدی</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-vazir-fd tabular-nums">
                    {structMetrics.familyStats.map(fam => (
                      <tr key={fam.code} className="hover:bg-slate-50/80">
                        <td className="py-2 px-3 font-sans font-medium text-slate-800">
                          <span className="font-vazir-fd text-slate-400 ml-1.5">{toPersianDigits(fam.code)}</span>
                          {fam.name}
                        </td>
                        <td className="py-2 px-2 text-center text-slate-800">{toPersianDigits(fam.total)}</td>
                        <td className="py-2 px-2 text-center font-bold text-emerald-700">{toPersianDigits(fam.occupied)}</td>
                        <td className="py-2 px-2 text-center text-rose-700">{toPersianDigits(fam.vacant)}</td>
                        <td className="py-2 px-2 text-center text-slate-600">{toPersianDigits(fam.blocked)}</td>
                        <td className="py-2 px-2 text-center text-rose-700">{toPersianDigits(fam.downGrade)}</td>
                        <td className="py-2 px-2 text-center text-rose-700">{toPersianDigits(fam.eduDeficit)}</td>
                        <td className="py-2 px-3 text-left font-bold text-slate-800">
                          {toPersianDigits(fam.occupancyRate)}٪
                        </td>
                      </tr>
                    ))}
                    {structMetrics.familyStats.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-6 text-center text-slate-400 font-sans">
                          خانواده شغلی در این دامنه یافت نشد.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 4: IMBALANCE AUDIT LIST */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-700" />
              <span>فهرست سمت‌های نیازمند اصلاح تراز ({toPersianDigits(imbalanceRows.length)} مورد)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              جهت مشاهده شناسنامه کامل و سابقه هر سمت، روی ردیف مورد نظر کلیک کنید.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap print:hidden">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="جستجوی شماره سمت، عنوان یا شاغل..."
                className="pr-8 pl-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 w-60"
              />
            </div>

            <select
              value={imbalanceFilter}
              onChange={e => setImbalanceFilter(e.target.value as ImbalanceCategory)}
              aria-label="فیلتر نوع عدم تراز"
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600"
            >
              <option value="ALL">همه موارد عدم تراز</option>
              <option value="DOWN_GRADE">پایه سمت پایین‌تر از پایه شخصی (Down Grade)</option>
              <option value="UP_GRADE">پایه سمت بالاتر از پایه شخصی (Up Grade)</option>
              <option value="NO_PERSONAL_GRADE">بدون پایه شخصی (پیمانی / مدت معین)</option>
              <option value="EDU_DEFICIT">کسری تحصیلی شاغل</option>
              <option value="KEY_VACANT">سمت کلیدی بلاتصدی</option>
              <option value="KEY_NEAR_RETIREMENT">سمت کلیدی در آستانه بازنشستگی</option>
              <option value="BLOCKED_OCCUPIED">سمت بلوکه دارای شاغل</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
          <table className="w-full text-xs text-right">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-2.5 px-3">شماره سمت</th>
                <th className="py-2.5 px-3">عنوان سمت و واحد</th>
                <th className="py-2.5 px-2 text-center">شرکت</th>
                <th className="py-2.5 px-2 text-center">پایه سمت / شخصی</th>
                <th className="py-2.5 px-2 text-center">مدرک مبنا / شاغل</th>
                <th className="py-2.5 px-3">وضعیت شاغل و نوع عدم تراز</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {imbalanceRows.slice(0, 100).map(({ pos, reasons }) => (
                <tr
                  key={pos.id}
                  onClick={() => setDetailModalPosition(pos)}
                  className="hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <td className="py-2.5 px-3 font-vazir-fd tabular-nums text-slate-700 whitespace-nowrap">
                    {toPersianDigits(pos.positionNumber)}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900">{pos.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-xs">
                      {pos.management || pos.department}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-center text-slate-700 whitespace-nowrap">
                    {COMPANIES[pos.company]?.shortName}
                  </td>
                  <td className="py-2.5 px-2 text-center font-vazir-fd tabular-nums whitespace-nowrap">
                    <span className="font-semibold text-slate-800">{formatPositionGrade(pos.grade)}</span>
                    <span className="mx-1 text-slate-300">/</span>
                    <span className="text-slate-600">
                      {pos.occupancyStatus === 'بلاتصدی'
                        ? 'بلاتصدی'
                        : pos.occupantPersonalGrade
                        ? formatPositionGrade(pos.occupantPersonalGrade)
                        : 'بدون پایه'}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-center whitespace-nowrap">
                    <span className="text-slate-800">{pos.degreeLevel}</span>
                    <span className="mx-1 text-slate-300">/</span>
                    <span className="text-slate-600">
                      {pos.occupancyStatus === 'بلاتصدی' ? '—' : pos.occupantDegreeLevel || 'ثبت‌نشده'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="text-[11px] text-slate-700 font-medium">
                      {pos.occupancyStatus === 'دارای شاغل'
                        ? `${pos.occupantName || 'شاغل'} · ${pos.employmentType || ''}`
                        : 'بلاتصدی'}
                    </div>
                    <div className="text-[11px] mt-0.5 flex flex-wrap gap-x-2">
                      {reasons.map((r, i) => (
                        <span key={r.tag} className={`font-semibold ${r.tone}`}>
                          {i > 0 && <span className="text-slate-300 ml-2">·</span>}
                          {r.label}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {imbalanceRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    موردی با معیار انتخاب‌شده یافت نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {imbalanceRows.length > 100 && (
            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 font-vazir-fd tabular-nums">
              نمایش ۱۰۰ مورد نخست از {toPersianDigits(imbalanceRows.length)} مورد — برای مشاهده دقیق‌تر از جستجو یا فیلتر نوع عدم تراز استفاده کنید.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
