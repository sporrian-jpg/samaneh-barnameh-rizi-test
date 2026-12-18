import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Download,
  Printer,
  FileSpreadsheet,
  Building2,
  Lock,
  UserCheck,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  toPersianDigits,
  getTodayPersianDate,
  computeJobFullCode,
  normalizePositionGrade,
  formatPositionGrade
} from '../utils/formatters';
import { ApprovalLevel, COMPANIES, CompanyCode, MISSING_DATA_LABEL, Position } from '../types';
import { getFieldCode, getFieldTitle } from '../data/fieldsOfStudy';
import { getUserApprovalLevel } from '../utils/approvalWorkflow';

const COMPANY_ORDER: CompanyCode[] = ['HQ', 'NIOC', 'NIORDC', 'NIGC', 'NPC', 'INDEP'];

interface ApproverTierMeta {
  level: ApprovalLevel;
  title: string;
  shortTitle: string;
  description: string;
  accentClasses: string;
  badgeClasses: string;
}

const APPROVER_TIERS: ApproverTierMeta[] = [
  {
    level: 'planning_head',
    title: 'تائید شده توسط رئیس برنامه‌ریزی شرکت',
    shortTitle: 'رئیس برنامه‌ریزی شرکت',
    description: 'سمت‌های دارای تایید مرحله اول (آماده بررسی مدیر منابع انسانی شرکت)',
    accentClasses: 'border-sky-500 bg-sky-50 text-sky-950 shadow-sm',
    badgeClasses: 'bg-sky-100 text-sky-800 border-sky-200'
  },
  {
    level: 'hr_manager',
    title: 'تائید شده توسط مدیر منابع انسانی شرکت',
    shortTitle: 'مدیر منابع انسانی شرکت',
    description: 'سمت‌های دارای تایید مرحله دوم (ارسال شده به معاونت جهت تصویب نهایی)',
    accentClasses: 'border-amber-500 bg-amber-50 text-amber-950 shadow-sm',
    badgeClasses: 'bg-amber-100 text-amber-800 border-amber-200'
  },
  {
    level: 'deputy',
    title: 'تائید شده توسط معاون طرح و برنامه‌ریزی نیروی انسانی',
    shortTitle: 'معاون طرح و برنامه‌ریزی',
    description: 'سمت‌های دارای مجوز نهایی جذب، در حال اجرا یا تکمیل جذب',
    accentClasses: 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-sm',
    badgeClasses: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  }
];

function matchesApproverTier(pos: Position, tier: ApprovalLevel): boolean {
  switch (tier) {
    case 'planning_head':
      return pos.requestStatus === 'تایید رئیس برنامه‌ریزی';
    case 'hr_manager':
      return pos.requestStatus === 'تایید مدیر منابع انسانی';
    case 'deputy':
      return (
        pos.requestStatus === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی' ||
        pos.requestStatus === 'در حال اجرای فرایند جذب' ||
        pos.requestStatus === 'تکمیل جذب'
      );
  }
}

export const ExportReportModal: React.FC = () => {
  const {
    isExportModalOpen,
    setIsExportModalOpen,
    positions,
    users,
    currentUser,
    selectedCompanyTab
  } = useApp();
  const printRef = useRef<HTMLDivElement>(null);

  const userLevel = getUserApprovalLevel(currentUser);
  const isDeputy = userLevel === 'deputy';

  const defaultCompany: CompanyCode =
    !isDeputy && currentUser.company
      ? currentUser.company
      : selectedCompanyTab !== 'ALL'
      ? selectedCompanyTab
      : 'NIOC';

  const [activeCompany, setActiveCompany] = useState<CompanyCode>(defaultCompany);
  const [activeTier, setActiveTier] = useState<ApprovalLevel>(userLevel);

  useEffect(() => {
    if (!isExportModalOpen) return;
    if (!isDeputy && currentUser.company) {
      setActiveCompany(currentUser.company);
    } else if (selectedCompanyTab !== 'ALL') {
      setActiveCompany(selectedCompanyTab);
    } else {
      setActiveCompany('NIOC');
    }
    setActiveTier(userLevel);
  }, [isExportModalOpen, currentUser, isDeputy, userLevel, selectedCompanyTab]);

  // Enforce company access: deputy sees all 5 companies; company users only see their own company
  const effectiveCompany: CompanyCode =
    !isDeputy && currentUser.company ? currentUser.company : activeCompany;

  const companyPositions = useMemo(
    () => positions.filter(p => p.company === effectiveCompany),
    [positions, effectiveCompany]
  );

  const positionsByTier = useMemo(() => {
    return {
      planning_head: companyPositions.filter(p => matchesApproverTier(p, 'planning_head')),
      hr_manager: companyPositions.filter(p => matchesApproverTier(p, 'hr_manager')),
      deputy: companyPositions.filter(p => matchesApproverTier(p, 'deputy'))
    };
  }, [companyPositions]);

  const activeTierPositions = positionsByTier[activeTier];
  const activeTierMeta = APPROVER_TIERS.find(t => t.level === activeTier) || APPROVER_TIERS[0];

  const companyTotals = useMemo(() => {
    const map: Record<CompanyCode, number> = {
      HQ: 0,
      NIOC: 0,
      NIORDC: 0,
      NIGC: 0,
      NPC: 0,
      INDEP: 0
    };
    for (const pos of positions) {
      if (
        matchesApproverTier(pos, 'planning_head') ||
        matchesApproverTier(pos, 'hr_manager') ||
        matchesApproverTier(pos, 'deputy')
      ) {
        map[pos.company] = (map[pos.company] || 0) + 1;
      }
    }
    return map;
  }, [positions]);

  const planningHeadUser = useMemo(
    () =>
      users.find(
        u => u.company === effectiveCompany && getUserApprovalLevel(u) === 'planning_head'
      ),
    [users, effectiveCompany]
  );
  const hrManagerUser = useMemo(
    () =>
      users.find(
        u => u.company === effectiveCompany && getUserApprovalLevel(u) === 'hr_manager'
      ),
    [users, effectiveCompany]
  );
  const deputyUser = useMemo(
    () => users.find(u => getUserApprovalLevel(u) === 'deputy'),
    [users]
  );

  if (!isExportModalOpen) return null;

  const entityTitle = COMPANIES[effectiveCompany].name;
  const companyShortLabel =
    effectiveCompany === 'HQ' ? 'ستاد وزارت نفت' : COMPANIES[effectiveCompany].shortName;

  const handleExportCSV = () => {
    // Generate CSV content with UTF-8 BOM so Excel opens Persian text cleanly
    const headers = [
      'شماره سمت',
      'عنوان سمت',
      'شرکت',
      'مرجع تایید خروجی',
      'کد سمت (Post Type)',
      'مدیریت / شرکت فرعی',
      'سازمان / منطقه',
      'سازمان فرعی / اداره',
      'لایه پنجم',
      'مسیر ساختار سازمانی',
      'استان محل خدمت',
      'کد منطقه',
      'منطقه محل خدمت',
      'محل خدمت',
      'وضعیت تصدی',
      'بلوکه ساختار سازمانی',
      'جنسیت مجاز',
      'کد کلی ۵ رقمی خانواده شغلی',
      'خانواده شغلی (۲ رقم)',
      'زیرخانواده شغلی (۲ رقم)',
      'سطح شغلی (۱ رقم)',
      'برنامه جذب',
      'پایه سمت',
      'اقماری',
      'نوبتکاری',
      'سمت سرپرست',
      'مقطع تحصیلی مبنا',
      'کد رشته و گرایش مبنا ۱',
      'رشته و گرایش تحصیلی مبنا ۱',
      'کد رشته و گرایش مبنا ۲',
      'رشته و گرایش تحصیلی مبنا ۲',
      'کد رشته و گرایش مبنا ۳',
      'رشته و گرایش تحصیلی مبنا ۳',
      'مقطع تحصیلی جایگزین',
      'تاریخ خالی شدن سمت',
      'کد رشته و گرایش جایگزین ۱',
      'رشته و گرایش تحصیلی جایگزین ۱',
      'کد رشته و گرایش جایگزین ۲',
      'رشته و گرایش تحصیلی جایگزین ۲',
      'کد رشته و گرایش جایگزین ۳',
      'رشته و گرایش تحصیلی جایگزین ۳',
      'کد رشته پیشنهادی ۱',
      'رشته و گرایش پیشنهادی ۱',
      'کد رشته پیشنهادی ۲',
      'رشته و گرایش پیشنهادی ۲',
      'کد رشته پیشنهادی ۳',
      'رشته و گرایش پیشنهادی ۳',
      'بررسی جانمایی گروه بندی شغل',
      'وضعیت درخواست جذب',
      'اولویت جذب'
    ];

    const rows = activeTierPositions.map(p => [
      `"${p.positionNumber}"`,
      `"${p.title.replace(/"/g, '""')}"`,
      `"${p.companyName || COMPANIES[p.company].name}"`,
      `"${activeTierMeta.shortTitle}"`,
      `"${p.postType ? `${p.postType}` : 'فاقد کد'}"`,
      `"${(p.management || '').replace(/"/g, '""')}"`,
      `"${(p.organization || '').replace(/"/g, '""')}"`,
      `"${(p.subOrganization || '').replace(/"/g, '""')}"`,
      `"${(p.layer5 || '').replace(/"/g, '""')}"`,
      `"${(p.department || '').replace(/"/g, '""')}"`,
      `"${(p.province || '').replace(/"/g, '""')}"`,
      `"${(p.regionCode || '').replace(/"/g, '""')}"`,
      `"${(p.regionName || '').replace(/"/g, '""')}"`,
      `"${(p.location || '').replace(/"/g, '""')}"`,
      `"${p.occupancyStatus || MISSING_DATA_LABEL}"`,
      `"${p.isOrgStructureBlocked ? 'بله (بلوکه شده)' : 'خیر'}"`,
      `"${p.genderRequirement || MISSING_DATA_LABEL}"`,
      `"${computeJobFullCode(p.jobFamilyCode, p.jobSubFamilyCode, p.jobLevelCode) || MISSING_DATA_LABEL}"`,
      `"${p.jobFamilyName ? `${p.jobFamilyCode} - ${p.jobFamilyName}` : MISSING_DATA_LABEL}"`,
      `"${p.jobSubFamilyName ? `${p.jobSubFamilyCode} - ${p.jobSubFamilyName}` : MISSING_DATA_LABEL}"`,
      `"${p.jobLevelCode || MISSING_DATA_LABEL}"`,
      `"${p.recruitmentPlan || MISSING_DATA_LABEL}"`,
      `"${normalizePositionGrade(p.grade) || MISSING_DATA_LABEL}"`,
      `"${p.isRotational === null ? MISSING_DATA_LABEL : p.isRotational ? 'بله' : 'خیر'}"`,
      `"${p.isShiftWork === null ? MISSING_DATA_LABEL : p.isShiftWork ? 'نوبتکار' : 'روزکار'}"`,
      `"${(p.supervisorTitle || MISSING_DATA_LABEL).replace(/"/g, '""')}"`,
      `"${p.degreeLevel || MISSING_DATA_LABEL}"`,
      `"${p.fieldOfStudyCode1 || getFieldCode(p.fieldOfStudy1)}"`,
      `"${(getFieldTitle(p.fieldOfStudy1) || '').replace(/"/g, '""')}"`,
      `"${p.fieldOfStudyCode2 || (p.fieldOfStudy2 ? getFieldCode(p.fieldOfStudy2) : '')}"`,
      `"${(getFieldTitle(p.fieldOfStudy2) || '').replace(/"/g, '""')}"`,
      `"${p.fieldOfStudyCode3 || (p.fieldOfStudy3 ? getFieldCode(p.fieldOfStudy3) : '')}"`,
      `"${(getFieldTitle(p.fieldOfStudy3) || '').replace(/"/g, '""')}"`,
      `"${p.alternativeDegreeLevel || MISSING_DATA_LABEL}"`,
      `"${p.vacantDate || (p.occupancyStatus === 'بلاتصدی' ? MISSING_DATA_LABEL : '—')}"`,
      `"${p.altFieldOfStudyCode1 || (p.altFieldOfStudy1 ? getFieldCode(p.altFieldOfStudy1) : '')}"`,
      `"${(getFieldTitle(p.altFieldOfStudy1) || '').replace(/"/g, '""')}"`,
      `"${p.altFieldOfStudyCode2 || (p.altFieldOfStudy2 ? getFieldCode(p.altFieldOfStudy2) : '')}"`,
      `"${(getFieldTitle(p.altFieldOfStudy2) || '').replace(/"/g, '""')}"`,
      `"${p.altFieldOfStudyCode3 || (p.altFieldOfStudy3 ? getFieldCode(p.altFieldOfStudy3) : '')}"`,
      `"${(getFieldTitle(p.altFieldOfStudy3) || '').replace(/"/g, '""')}"`,
      `"${p.proposedFieldOfStudyCode1 || p.proposedMajorCode || (p.proposedFieldOfStudy1 || p.proposedMajorPlanning ? getFieldCode(p.proposedFieldOfStudy1 || p.proposedMajorPlanning) : '')}"`,
      `"${(getFieldTitle(p.proposedFieldOfStudy1 || p.proposedMajorPlanning) || p.proposedFieldOfStudy1 || p.proposedMajorPlanning || '').replace(/"/g, '""')}"`,
      `"${p.proposedFieldOfStudyCode2 || (p.proposedFieldOfStudy2 ? getFieldCode(p.proposedFieldOfStudy2) : '')}"`,
      `"${(getFieldTitle(p.proposedFieldOfStudy2) || p.proposedFieldOfStudy2 || '').replace(/"/g, '""')}"`,
      `"${p.proposedFieldOfStudyCode3 || (p.proposedFieldOfStudy3 ? getFieldCode(p.proposedFieldOfStudy3) : '')}"`,
      `"${(getFieldTitle(p.proposedFieldOfStudy3) || p.proposedFieldOfStudy3 || '').replace(/"/g, '""')}"`,
      `"${p.jobGroupingReview || MISSING_DATA_LABEL}"`,
      `"${p.requestStatus}"`,
      `"${p.requestPriority || MISSING_DATA_LABEL}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `mop_recruitment_${effectiveCompany}_${activeTier}_${Date.now()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const getTierApproverUser = (tier: ApprovalLevel) => {
    if (tier === 'planning_head') return planningHeadUser;
    if (tier === 'hr_manager') return hrManagerUser;
    return deputyUser;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full text-right overflow-hidden my-6">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-emerald-400 font-semibold">
                مرکز صدور گزارش و مستندات رسمی
              </span>
              <h3 className="text-base sm:text-lg font-bold text-white">
                خروجی اکسل و پیش نمایش جدول نیاز استخدامی در صنعت نفت
              </h3>
            </div>
          </div>
          <button
            onClick={() => setIsExportModalOpen(false)}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action bar */}
        <div className="p-4 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="text-xs text-slate-700 flex flex-wrap items-center gap-1.5">
            <span>تعداد سمت‌های این خروجی: </span>
            <strong className="font-mono text-emerald-800 font-bold">
              {toPersianDigits(activeTierPositions.length)}
            </strong>{' '}
            <span>سمت</span>
            <span className="text-slate-500">
              ({entityTitle} — {activeTierMeta.shortTitle})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              disabled={activeTierPositions.length === 0}
              className="px-3.5 py-1.5 bg-emerald-700 text-white hover:bg-emerald-600 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>دانلود فایل اکسل (CSV UTF-8)</span>
            </button>
            <button
              onClick={handlePrint}
              disabled={activeTierPositions.length === 0}
              className="px-3.5 py-1.5 bg-slate-800 text-white hover:bg-slate-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ فرم رسمی</span>
            </button>
          </div>
        </div>

        {/* Printable Official Document Preview */}
        <div className="p-6 max-h-[72vh] overflow-y-auto" ref={printRef}>
          <div className="border border-slate-300 p-6 rounded-xl bg-white space-y-5 text-xs shadow-inner">
            {/* Independent Company Menus & Separate Approver Outputs */}
            <div className="space-y-4 pb-4 border-b border-slate-200 print:hidden">
              {/* Company Menu Strip */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Building2 className="w-4 h-4 text-emerald-700" />
                    <span>منوی مستقل شرکت‌ها و ستاد وزارت نفت</span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                    {isDeputy
                      ? 'سطح دسترسی معاونت: دسترسی کامل به همه شرکت‌ها و ستاد'
                      : `سطح دسترسی شرکتی: فقط ${companyShortLabel}`}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {COMPANY_ORDER.map(code => {
                    const info = COMPANIES[code];
                    const canAccess = isDeputy || currentUser.company === code;
                    const isSelected = effectiveCompany === code;
                    const totalApprovedInCompany = companyTotals[code] || 0;

                    return (
                      <button
                        key={code}
                        type="button"
                        disabled={!canAccess}
                        onClick={() => canAccess && setActiveCompany(code)}
                        title={
                          canAccess
                            ? `مشاهده منوی مستقل ${info.name}`
                            : `دسترسی محدود به ${companyShortLabel}`
                        }
                        className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between gap-1.5 ${
                          isSelected
                            ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                            : canAccess
                            ? 'border-slate-200 bg-slate-50 hover:bg-white hover:border-slate-400 text-slate-800'
                            : 'border-slate-200 bg-slate-100/70 text-slate-400 cursor-not-allowed opacity-65'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-[11px] leading-tight">
                            {info.shortName}
                          </span>
                          {!canAccess && <Lock className="w-3.5 h-3.5 shrink-0 text-slate-400" />}
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                            {canAccess ? 'مجموع تاییدشده:' : 'غیرقابل دسترس'}
                          </span>
                          {canAccess && (
                            <span
                              className={`font-mono font-bold px-1.5 py-0.5 rounded ${
                                isSelected
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-white text-slate-800 border border-slate-200'
                              }`}
                            >
                              {toPersianDigits(totalApprovedInCompany)}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Three Separate Approver Outputs Inside Active Company */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <ShieldCheck className="w-4 h-4 text-sky-700" />
                  <span>
                    تفکیک خروجی سمت‌های تائیدشده برای جذب در {entityTitle} (به صورت مجزا بر اساس
                    مرجع تایید):
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {APPROVER_TIERS.map(tier => {
                    const isTierActive = activeTier === tier.level;
                    const count = positionsByTier[tier.level].length;
                    const approver = getTierApproverUser(tier.level);

                    return (
                      <button
                        key={tier.level}
                        type="button"
                        onClick={() => setActiveTier(tier.level)}
                        className={`p-3 rounded-xl border-2 text-right transition-all flex flex-col justify-between gap-2 ${
                          isTierActive
                            ? tier.accentClasses
                            : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="font-bold text-[11px] leading-snug">{tier.title}</div>
                            {approver && (
                              <div className="text-[10px] text-slate-600 flex items-center gap-1">
                                <UserCheck className="w-3 h-3 shrink-0 text-slate-500" />
                                <span>{approver.name}</span>
                              </div>
                            )}
                          </div>
                          <span
                            className={`font-mono font-bold text-xs px-2 py-0.5 rounded-lg border shrink-0 ${tier.badgeClasses}`}
                          >
                            {toPersianDigits(count)} سمت
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 leading-relaxed">
                          {tier.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Official Header */}
            <div className="flex items-center justify-between border-b-2 border-slate-800 pb-4">
              <div className="text-right">
                <div className="text-[11px] text-slate-500">جمهوری اسلامی ایران</div>
                <div className="text-sm font-bold text-slate-900">وزارت نفت</div>
                <div className="text-xs font-semibold text-emerald-800">
                  معاونت توسعه مدیریت و سرمایه انسانی
                </div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 mx-auto rounded-full bg-slate-900 text-amber-400 flex items-center justify-center text-xl font-bold mb-1">
                  🛢️
                </div>
                <div className="text-xs font-bold text-slate-900">
                  فرم رسمی خروجی سمت‌های تائیدشده جهت جذب نیروی انسانی
                </div>
                <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
                  {entityTitle} — {activeTierMeta.title}
                </div>
              </div>
              <div className="text-left font-mono text-[11px] text-slate-600 space-y-0.5">
                <div>تاریخ: {toPersianDigits(getTodayPersianDate())}</div>
                <div>پیوست: جدول سمت‌ها ({toPersianDigits(activeTierPositions.length)})</div>
              </div>
            </div>

            {/* Active Tier Summary Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 text-[11px]">
              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  فهرست مجزای سمت‌های {activeTierMeta.title} در {entityTitle}
                </span>
              </div>
              <div className="text-slate-600">
                تعداد کل:{' '}
                <strong className="font-mono text-slate-900">
                  {toPersianDigits(activeTierPositions.length)}
                </strong>{' '}
                سمت سازمانی
              </div>
            </div>

            {/* Table of positions */}
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              {activeTierPositions.length === 0 ? (
                <div className="p-8 text-center text-slate-500 space-y-1 bg-slate-50/50">
                  <div className="font-bold text-slate-700 text-xs">
                    هیچ سمت تائیدشده‌ای در این مرجع تایید برای {entityTitle} ثبت نشده است.
                  </div>
                  <div className="text-[11px]">
                    برای مشاهده سایر سمت‌ها، یکی دیگر از مراجع تایید یا منوی شرکت‌ها را انتخاب کنید.
                  </div>
                </div>
              ) : (
                <table className="w-full text-right border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-200 font-bold">
                      <th className="p-2 w-8 text-center">ردیف</th>
                      <th className="p-2">شماره سمت</th>
                      <th className="p-2">عنوان سمت سازمانی</th>
                      <th className="p-2">شرکت</th>
                      <th className="p-2 text-center">کد ۵ رقمی شغل</th>
                      <th className="p-2 text-center">وضعیت تصدی</th>
                      <th className="p-2 text-center">بلوکه ساختار</th>
                      <th className="p-2 text-center">جنسیت</th>
                      <th className="p-2">برنامه جذب</th>
                      <th className="p-2 text-center">پایه</th>
                      <th className="p-2 min-w-[140px]">مقطع مبنا / جایگزین و رشته و گرایش ۱</th>
                      <th className="p-2">رشته و گرایش پیشنهادی</th>
                      <th className="p-2">جانمایی شغل</th>
                      <th className="p-2">وضعیت تایید / جذب</th>
                      <th className="p-2">اولویت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeTierPositions.slice(0, 20).map((pos, idx) => (
                      <tr key={pos.id} className="hover:bg-slate-50">
                        <td className="p-2 text-center font-mono text-slate-500">
                          {toPersianDigits(idx + 1)}
                        </td>
                        <td className="p-2 font-mono font-bold">
                          {toPersianDigits(pos.positionNumber)}
                        </td>
                        <td className="p-2 font-bold text-slate-900">{pos.title}</td>
                        <td className="p-2">{COMPANIES[pos.company].shortName}</td>
                        <td className="p-2 text-center font-mono font-bold text-amber-900">
                          {toPersianDigits(
                            pos.jobFullCode ||
                              `${pos.jobFamilyCode}${pos.jobSubFamilyCode}${pos.jobLevelCode}`
                          )}
                        </td>
                        <td className="p-2 text-center">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              pos.occupancyStatus === 'بلاتصدی'
                                ? 'bg-rose-100 text-rose-800'
                                : pos.occupancyStatus === 'دارای شاغل'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {pos.occupancyStatus || MISSING_DATA_LABEL}
                          </span>
                        </td>
                        <td className="p-2 text-center">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              pos.isOrgStructureBlocked
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {pos.isOrgStructureBlocked ? 'بلوکه' : 'خیر'}
                          </span>
                        </td>
                        <td className="p-2 text-center whitespace-nowrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              pos.genderRequirement === 'مرد'
                                ? 'bg-blue-100 text-blue-800'
                                : pos.genderRequirement === 'زن'
                                ? 'bg-rose-100 text-rose-800'
                                : pos.genderRequirement === 'زن یا مرد'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {pos.genderRequirement || MISSING_DATA_LABEL}
                          </span>
                        </td>
                        <td className="p-2 font-medium text-slate-800">
                          {pos.recruitmentPlan || MISSING_DATA_LABEL}
                        </td>
                        <td className="p-2 text-center font-mono">
                          {formatPositionGrade(pos.grade)}
                        </td>
                        <td className="p-2">
                          <div className="space-y-1">
                            {/* Base Education */}
                            <div className="bg-emerald-50/70 p-1.5 rounded border border-emerald-100 text-[10px]">
                              <div className="font-bold text-emerald-800 flex items-center justify-between">
                                <span>مبنا: {pos.degreeLevel || MISSING_DATA_LABEL}</span>
                              </div>
                              <div className="text-slate-700 mt-0.5 space-y-0.5">
                                {[
                                  { title: pos.fieldOfStudy1, code: pos.fieldOfStudyCode1 },
                                  { title: pos.fieldOfStudy2, code: pos.fieldOfStudyCode2 },
                                  { title: pos.fieldOfStudy3, code: pos.fieldOfStudyCode3 }
                                ]
                                  .filter(f => f.title)
                                  .map((f, i) => (
                                    <div key={i} className="flex items-center gap-1">
                                      {(f.code || getFieldCode(f.title!)) && (
                                        <span className="font-vazir-fd font-bold text-[8px] bg-emerald-100 text-emerald-900 border border-emerald-200 px-1 rounded">
                                          کد {toPersianDigits(f.code || getFieldCode(f.title!))}
                                        </span>
                                      )}
                                      <span className="truncate">{getFieldTitle(f.title!)}</span>
                                    </div>
                                  ))}
                              </div>
                            </div>

                            {/* Alternative Education */}
                            {pos.alternativeDegreeLevel &&
                              pos.alternativeDegreeLevel !== 'فاقد جایگزین' && (
                                <div className="bg-indigo-50/70 p-1.5 rounded border border-indigo-100 text-[10px]">
                                  <div className="font-bold text-indigo-800 flex items-center justify-between">
                                    <span>جایگزین: {pos.alternativeDegreeLevel}</span>
                                  </div>
                                  <div className="text-slate-700 mt-0.5 space-y-0.5">
                                    {[
                                      { title: pos.altFieldOfStudy1, code: pos.altFieldOfStudyCode1 },
                                      { title: pos.altFieldOfStudy2, code: pos.altFieldOfStudyCode2 },
                                      { title: pos.altFieldOfStudy3, code: pos.altFieldOfStudyCode3 }
                                    ]
                                      .filter(f => f.title)
                                      .map((f, i) => (
                                        <div key={i} className="flex items-center gap-1">
                                          {(f.code || getFieldCode(f.title!)) && (
                                            <span className="font-vazir-fd font-bold text-[8px] bg-indigo-100 text-indigo-900 border border-indigo-200 px-1 rounded">
                                              کد {toPersianDigits(f.code || getFieldCode(f.title!))}
                                            </span>
                                          )}
                                          <span className="truncate">{getFieldTitle(f.title!)}</span>
                                        </div>
                                      ))}
                                  </div>
                                </div>
                              )}
                          </div>
                        </td>
                        <td className="p-2 text-amber-900">
                          {(() => {
                            const proposedList = [
                              {
                                title: pos.proposedFieldOfStudy1 || pos.proposedMajorPlanning,
                                code: pos.proposedFieldOfStudyCode1 || pos.proposedMajorCode
                              },
                              { title: pos.proposedFieldOfStudy2, code: pos.proposedFieldOfStudyCode2 },
                              { title: pos.proposedFieldOfStudy3, code: pos.proposedFieldOfStudyCode3 }
                            ].filter(p => p.title);

                            if (proposedList.length === 0)
                              return <span className="text-slate-400">—</span>;

                            return (
                              <div className="space-y-1">
                                {proposedList.map((p, pIdx) => (
                                  <div key={pIdx} className="flex items-center gap-1 text-[10px]">
                                    <span className="w-3.5 h-3.5 rounded-full bg-amber-200 text-amber-900 text-[8px] font-bold flex items-center justify-center shrink-0">
                                      {toPersianDigits(pIdx + 1)}
                                    </span>
                                    {(p.code || getFieldCode(p.title!)) && (
                                      <span className="font-vazir-fd font-bold text-[8px] bg-amber-100 text-amber-800 border border-amber-300 px-1 rounded">
                                        کد {toPersianDigits(p.code || getFieldCode(p.title!))}
                                      </span>
                                    )}
                                    <span className="truncate">
                                      {getFieldTitle(p.title!) || p.title}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="p-2">{pos.jobGroupingReview}</td>
                        <td className="p-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold whitespace-nowrap ${activeTierMeta.badgeClasses}`}
                          >
                            {pos.requestStatus}
                          </span>
                        </td>
                        <td className="p-2 font-bold">{pos.requestPriority || 'عادی'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {activeTierPositions.length > 20 && (
              <div className="text-[10px] text-slate-500 text-center italic">
                ... و {toPersianDigits(activeTierPositions.length - 20)} سمت سازمانی دیگر در فایل
                ضمیمه اکسل
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end print:hidden">
          <button
            onClick={() => setIsExportModalOpen(false)}
            className="px-5 py-2 text-xs font-semibold text-slate-700 bg-slate-200 hover:bg-slate-300 rounded-lg transition-colors"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
