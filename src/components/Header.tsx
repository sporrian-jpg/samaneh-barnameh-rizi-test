import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  MapPinned,
  Menu,
  Route,
  Scale,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Workflow
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { COMPANIES, User } from '../types';
import { getTodayPersianDate, toPersianDigits } from '../utils/formatters';
import { getUserApprovalLevel } from '../utils/approvalWorkflow';
import armLogo from '../assets/arm.png';
import armMinistryLogo from '../assets/arm.jpg';
import niocLogo from '../assets/nioc-logo.svg';
import nigcLogo from '../assets/nigc-logo.svg';
import npcLogo from '../assets/npc-logo.png';
import niordcLogo from '../assets/niordc-logo.svg';
import oilIndustryHeaderBg from '../assets/images/oil_industry_header_1795403525580.jpg';

const getOfficialUserLogo = (user: User): { src: string; alt: string } => {
  switch (user.company) {
    case 'NIOC':
      return { src: niocLogo, alt: 'آرم رسمی شرکت ملی نفت ایران' };
    case 'NIGC':
      return { src: nigcLogo, alt: 'آرم رسمی شرکت ملی گاز ایران' };
    case 'NPC':
      return { src: npcLogo, alt: 'آرم رسمی شرکت ملی صنایع پتروشیمی' };
    case 'NIORDC':
      return { src: niordcLogo, alt: 'آرم رسمی شرکت ملی پالایش و پخش فرآورده‌های نفتی ایران' };
    case 'HQ':
    default:
      return { src: armMinistryLogo, alt: 'آرم رسمی وزارت نفت جمهوری اسلامی ایران' };
  }
};

export type ActiveViewMode =
  | 'home'
  | 'positions'
  | 'analytics'
  | 'analytical_report'
  | 'workforce_balance'
  | 'facilities_map'
  | 'bpmn'
  | 'help'
  | 'career';

export const Header: React.FC<{
  activeView: ActiveViewMode;
  onSelectView: (view: ActiveViewMode) => void;
  onOpenMobileMenu?: () => void;
  onOpenAnalytics?: () => void;
  isAnalyticsOpen?: boolean;
}> = ({ activeView, onSelectView, onOpenMobileMenu }) => {
  const {
    currentUser,
    users,
    positions,
    switchUser,
    isUsingRealData
  } = useApp();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const currentCompany = currentUser.company ? COMPANIES[currentUser.company] : null;
  const isCompanyScoped = currentUser.role === 'manager' && Boolean(currentUser.company);
  const scopedPositionsCount = useMemo(() => {
    if (isCompanyScoped && currentUser.company) {
      return positions.filter(p => p.company === currentUser.company).length;
    }
    return positions.length;
  }, [positions, isCompanyScoped, currentUser.company]);

  const isDeputy = currentUser.role === 'admin' || getUserApprovalLevel(currentUser) === 'deputy';

  const effectiveView: ActiveViewMode = useMemo(() => {
    if (!isDeputy && (activeView === 'bpmn' || activeView === 'career' || activeView === 'workforce_balance')) {
      return 'home';
    }
    return activeView;
  }, [activeView, isDeputy]);

  const activeSectionMeta = useMemo(() => {
    const scopeLabel = currentCompany
      ? currentCompany.name
      : 'وزارت نفت و شرکت‌های تابعه (نمای جامع کل صنعت)';

    switch (effectiveView) {
      case 'positions':
        return {
          icon: Briefcase,
          iconColorClass: 'text-emerald-300',
          badge: 'مدیریت جذب و تامین نیروی انسانی',
          meta: scopeLabel,
          title: 'برنامه‌های جذب و تامین نیروی انسانی',
          description:
            'مدیریت سمت‌های بلاتصدی و شاغل، پایش ساختار سازمانی و پیگیری درخواست‌های جذب'
        };
      case 'analytics':
        return {
          icon: Sparkles,
          iconColorClass: 'text-emerald-300',
          badge: currentUser.role === 'admin' ? 'داشبورد سازمان و نیروی انسانی' : 'داشبورد تحلیلی جذب',
          meta: scopeLabel,
          title: 'گزارش آماری وضعیت سمتهای سازمانی و نیروی انسانی شاغل در صنعت نفت',
          description:
            'پایش شاخص‌های کلیدی سمت‌های سازمانی، وضعیت تصدی، بازنشستگی، تحصیلات و ترکیب نیروی انسانی'
        };
      case 'analytical_report':
        return {
          icon: BarChart3,
          iconColorClass: 'text-indigo-300',
          badge: 'گزارش‌ساز و تحلیل چندمتغیره سرمایه انسانی',
          meta: scopeLabel,
          title: 'گزارش تحلیلی وضعیت نیروی انسانی بر اساس شاخص‌های انتخابی',
          description:
            'تولید گزارش‌های ترکیبی و جدول‌های متقاطع بر اساس خانواده شغلی، پایه سازمانی، پایه شخصی و مدارک تحصیلی'
        };
      case 'workforce_balance':
        return {
          icon: Scale,
          iconColorClass: 'text-emerald-300',
          badge: `تاریخ گزارش: ${getTodayPersianDate()}`,
          meta: `دامنه بررسی: ${toPersianDigits(scopedPositionsCount)} سمت · ${scopeLabel}`,
          title: 'تراز کمی، کیفی و ساختاری نیروی انسانی',
          description:
            'پایش یکپارچه تعادل نیروی انسانی شاغل در برابر ساختار سازمانی مصوب در سه محور کمی (ظرفیت، تصدی و ریسک بازنشستگی)، کیفی (انطباق پایه شخصی و شرایط احراز تحصیلی) و ساختاری (هرم سطوح شغلی، سمت‌های بلوکه و مشاغل کلیدی)'
        };
      case 'facilities_map':
        return {
          icon: MapPinned,
          iconColorClass: 'text-amber-300',
          badge: 'اطلس جغرافیایی صنعت نفت',
          meta: '۳۱ استان کشور · چهار شرکت اصلی',
          title: 'نقشه پراکندگی و اطلس تاسیسات صنعت نفت ایران',
          description:
            'نمایش تاسیسات در ۳۱ استان به تفکیک چهار شرکت اصلی نفت، گاز، پالایش و پخش و پتروشیمی'
        };
      case 'bpmn':
        return {
          icon: Workflow,
          iconColorClass: 'text-amber-300',
          badge: 'استاندارد مدل‌سازی فرآیندهای کسب‌وکار (OMG BPMN 2.0)',
          meta: 'نسخه مصوب ۱۴۰۴',
          title: 'فرآیند جامع گردش و تایید درخواست‌های تامین نیروی انسانی صنعت نفت',
          description:
            'نمودار ۴ شناسه سازمانی (Swimlanes)، وظایف کاربری، گیت‌وی‌های انحصاری (XOR)، شروط اعتبارسنجی چارت و اتصال زنده به وضعیت درخواست‌های فعال سامانه.'
        };
      case 'career':
        return {
          icon: Route,
          iconColorClass: 'text-indigo-300',
          badge: 'ویژه معاون طرح و برنامه‌ریزی نیروی انسانی',
          meta: 'چارچوب رسمی مشاغل و رده‌های سازمانی صنعت نفت',
          title: 'مسیر شغلی و کارراهه شغلی (Career Path & Ladder)',
          description:
            'طراحی و پایش پلکان ارتقای عمودی، چرخش افقی بین زیرخانواده‌های شغلی، الزامات شایستگی و آمادگی جانشینی در سطح صنعت نفت'
        };
      case 'help':
        return {
          icon: BookOpen,
          iconColorClass: 'text-amber-300',
          badge: 'راهنمای جامع سامانه',
          meta: 'مستندات و آموزش کاربری',
          title: 'آموزش سامانه تامین و جذب نیروی انسانی صنعت نفت',
          description:
            'آشنایی گام‌به‌گام با سطوح دسترسی، فیلترهای جستجو، قواعد فرم درخواست جذب، چرخه سه‌مرحله‌ای تایید و داشبورد تحلیلی'
        };
      case 'home':
      default:
        return null;
    }
  }, [effectiveView, currentCompany, currentUser.role, scopedPositionsCount]);

  const getUserRoleTitle = (u: User) => {
    if (u.personnelCode === '563254') return 'معاون طرح و برنامه ریزی نیروی انسانی';
    if (u.role === 'admin') return 'ادمین';
    if (u.personnelCode === '615695') return 'مدیر منابع انسانی شرکت ملی نفت ایران';
    if (u.personnelCode === '510846') return 'مدیر منابع انسانی شرکت ملی گاز ایران';
    if (u.personnelCode === '537730') return 'مدیر منابع انسانی شرکت ملی صنایع پتروشیمی';
    if (u.personnelCode === '559487') return 'مدیر منابع انسانی شرکت ملی پالایش و پخش فرآورده های نفتی ایران';
    if (u.personnelCode === '593074') return 'مدیر کل منابع انسانی ستاد';
    if (u.company === 'NIGC') return 'رئیس برنامه ریزی شرکت ملی گاز ایران';
    if (u.company === 'NIOC') return 'رئیس برنامه ریزی شرکت ملی نفت ایران';
    if (u.company === 'NPC') return 'رئیس برنامه ریزی شرکت صنایع پتروشیمی';
    if (u.company === 'NIORDC') return 'رئیس برنامه ریزی شرکت ملی پالایش و پخش فرآورده های نفتی ایران';
    if (u.company === 'HQ') return 'رئیس برنامه ریزی ستاد وزارت نفت';
    return 'مدیر تامین نیرو';
  };

  const userProfileSwitcher = (
    <div className="relative shrink-0">
      <button
        onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
        className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-800/90 border border-slate-700 hover:border-slate-600 text-right transition-all group cursor-pointer"
      >
        <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-200 border border-slate-600 group-hover:border-amber-400/50">
          {currentUser.role === 'admin' ? (
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          ) : (
            <Briefcase className="w-4 h-4 text-emerald-400" />
          )}
        </div>
        <div className="hidden sm:block text-xs leading-tight">
          <div className="font-semibold text-slate-100 flex items-center gap-1.5">
            <span>{currentUser.name}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded font-normal ${
                currentUser.role === 'admin'
                  ? 'bg-amber-950 text-amber-300 border border-amber-800'
                  : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
              }`}
            >
              {getUserRoleTitle(currentUser)}
            </span>
          </div>
          <div className="text-slate-300 flex items-center gap-2 text-[11px] mt-0.5">
            <span>
              کد پرسنلی:{' '}
              <span className="font-vazir-fd font-bold text-amber-300 text-xs tracking-wide">
                {toPersianDigits(currentUser.personnelCode)}
              </span>
            </span>
            {currentCompany && (
              <span className="text-slate-300 font-medium">| {currentCompany.shortName}</span>
            )}
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform ${
            isUserMenuOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Passwordless User Profile & Role Selector Dropdown */}
      {isUserMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsUserMenuOpen(false)}
          />
          <div className="absolute left-0 mt-2 w-80 sm:w-[420px] bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-800 text-right animate-in fade-in zoom-in-95 duration-100">
            <div className="p-3 bg-slate-800/80 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-medium text-slate-400">
                  انتخاب نقش و دسترسی کاربری
                </div>
                <div className="text-xs font-bold text-slate-100 mt-0.5">
                  {currentUser.name}
                </div>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-md font-medium border bg-emerald-950/70 text-emerald-300 border-emerald-700/60">
                دسترسی آزاد بدون رمز ورود
              </span>
            </div>

            <div className="max-h-[420px] overflow-y-auto p-2.5 space-y-1.5">
              <div className="px-1.5 py-1 text-[11px] text-slate-400 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>برای استفاده با هر جایگاه سازمانی، روی کاربر مورد نظر کلیک کنید:</span>
              </div>

              {users.map(u => {
                const isActive = u.personnelCode === currentUser.personnelCode;
                const logo = getOfficialUserLogo(u);
                const comp = u.company ? COMPANIES[u.company] : null;
                const isUserAdmin = u.role === 'admin';

                return (
                  <button
                    key={u.personnelCode}
                    type="button"
                    onClick={() => {
                      switchUser(u.personnelCode);
                      const nextIsDeputy = u.role === 'admin' || getUserApprovalLevel(u) === 'deputy';
                      if (
                        !nextIsDeputy &&
                        (activeView === 'bpmn' ||
                          activeView === 'career' ||
                          activeView === 'workforce_balance')
                      ) {
                        onSelectView('home');
                      }
                      setIsUserMenuOpen(false);
                    }}
                    className={`w-full p-2.5 rounded-lg border text-right transition-all flex items-center gap-2.5 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-950/60 border-emerald-500/70 ring-1 ring-emerald-500/30'
                        : 'bg-slate-800/50 border-slate-700/70 hover:bg-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white p-0.5 shrink-0 shadow-xs border border-slate-200/80 overflow-hidden">
                      <img
                        src={logo.src}
                        alt={logo.alt}
                        className="w-full h-full object-contain"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-100 truncate">
                          {u.name}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-medium shrink-0 ${
                            isUserAdmin
                              ? 'bg-amber-950 text-amber-300 border border-amber-800'
                              : 'bg-slate-700 text-slate-200'
                          }`}
                        >
                          {isUserAdmin ? 'دسترسی کامل ستاد' : comp?.shortName}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {getUserRoleTitle(u)}
                      </div>
                    </div>
                    {isActive && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <header
      className={`text-white shadow-lg border-b sticky top-0 z-30 ${
        activeView === 'home'
          ? 'bg-slate-950/60 backdrop-blur-md border-white/10'
          : 'bg-slate-900 border-slate-800'
      }`}
    >
      {/* Top Ministry Accent Bar */}
      <div className="relative z-10 h-1.5 bg-gradient-to-r from-amber-500 via-emerald-500 to-blue-600 w-full" />

      <div className="relative z-10 max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-2 gap-3">
          {/* System Title with Official Ministry Emblem */}
          <div className="flex items-center gap-2.5 min-w-0">
            {onOpenMobileMenu && (
              <button
                type="button"
                onClick={onOpenMobileMenu}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
                aria-label="باز کردن منوی قابلیت‌ها"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <div
              onClick={() => onSelectView('home')}
              className="flex items-center gap-3 cursor-pointer select-none group transition-opacity hover:opacity-95 min-w-0"
              title="بازگشت به صفحه اصلی ورود سامانه"
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  onSelectView('home');
                }
              }}
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                <img
                  src={armLogo}
                  alt="نشان رسمی وزارت نفت جمهوری اسلامی ایران"
                  className="w-full h-full object-contain drop-shadow-[0_2px_8px_rgba(255,255,255,0.2)]"
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-lg font-bold tracking-tight text-white drop-shadow-[0_1px_4px_rgba(2,6,23,0.9)] group-hover:text-amber-300 transition-colors flex items-center gap-2 flex-wrap">
                  <span className="truncate">سامانه برنامه‌ریزی نیروی انسانی صنعت نفت</span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                      isUsingRealData
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                    }`}
                  >
                    {isUsingRealData ? 'داده‌های واقعی' : 'نسخه آزمایشی'}
                  </span>
                </h1>
                <div className="text-[11px] sm:text-xs font-bold text-slate-300 mt-0.5 truncate">
                  وزارت نفت جمهوری اسلامی ایران — معاونت توسعه مدیریت و سرمایه انسانی
                </div>
              </div>
            </div>
          </div>

          {/* Active User Profile Switcher (hidden on home page) */}
          {activeView !== 'home' && userProfileSwitcher}
        </div>

        {/* Active Section Information Bar (shown when inside any section) */}
        {activeSectionMeta && (() => {
          const SectionIcon = activeSectionMeta.icon;
          return (
            <div className="border-t border-white/15 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl bg-slate-950/65 border border-white/15 flex items-center justify-center shrink-0 mt-0.5 backdrop-blur-xs ${activeSectionMeta.iconColorClass}`}
                >
                  <SectionIcon className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-950/65 text-amber-300 border border-amber-400/30 font-semibold">
                      {activeSectionMeta.badge}
                    </span>
                    <span className="text-[11px] text-slate-200 font-medium truncate">
                      {activeSectionMeta.meta}
                    </span>
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-white leading-snug drop-shadow-[0_1px_3px_rgba(2,6,23,0.9)]">
                    {activeSectionMeta.title}
                  </h2>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Oil Industry Header Background Image (hidden on home page) */}
      {activeView !== 'home' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
        >
          <img
            src={oilIndustryHeaderBg}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[50%_62%] opacity-90 contrast-110 brightness-105"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-slate-950/60 via-slate-900/25 to-slate-950/45" />
        </div>
      )}
    </header>
  );
};
