import React, { useState } from 'react';
import {
  HelpCircle,
  Search,
  SendHorizontal,
  GitBranch,
  BarChart3,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Layers
} from 'lucide-react';
import { toPersianDigits } from '../utils/formatters';

interface SystemHelpPageProps {
  onClose: () => void;
}

type HelpSectionId = 'all' | 'overview' | 'filters' | 'request' | 'workflow' | 'dashboard';

const HELP_TABS: { id: HelpSectionId; title: string; icon: React.ReactNode }[] = [
  { id: 'all', title: 'همه بخش‌ها', icon: <Layers className="w-4 h-4" /> },
  { id: 'overview', title: 'آشنایی و نقش‌ها', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 'filters', title: 'جستجو و فیلترها', icon: <Search className="w-4 h-4" /> },
  { id: 'request', title: 'ثبت درخواست جذب', icon: <SendHorizontal className="w-4 h-4" /> },
  { id: 'workflow', title: 'مراحل تایید درخواست', icon: <GitBranch className="w-4 h-4" /> },
  { id: 'dashboard', title: 'داشبورد تحلیلی', icon: <BarChart3 className="w-4 h-4" /> }
];

export const SystemHelpPage: React.FC<SystemHelpPageProps> = ({ onClose }) => {
  const [activeSection, setActiveSection] = useState<HelpSectionId>('all');

  const showSection = (id: Exclude<HelpSectionId, 'all'>) =>
    activeSection === 'all' || activeSection === id;

  return (
    <div className="space-y-6">
      {/* Section Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs flex items-center gap-2 overflow-x-auto">
        {HELP_TABS.map((tab) => {
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
              }`}
            >
              <span className={isActive ? 'text-amber-300' : 'text-emerald-700'}>{tab.icon}</span>
              <span>{tab.title}</span>
            </button>
          );
        })}
      </div>

      {/* Guide Sections */}
      <div className="space-y-5 text-xs text-slate-700 leading-relaxed">
        {showSection('overview') && (
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                ۱. آشنایی کلی و سطوح دسترسی کاربران
              </h3>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
              <h4 className="text-xs sm:text-sm font-bold text-emerald-950 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>هدف و کاربرد سامانه</span>
              </h4>
              <p className="text-slate-700">
                این سامانه در جهت مدیریت و برنامه‌ریزی نیروی انسانی طراحی گردیده است. در مرحله اول مدیریت جذب و داشبورد مدیریتی در سطح صنعت نفت در دستور کار قرار گرفته و پس از نهایی شدن فرایندهای مذکور بخش مسیرهای شغلی و کارراهه شغلی تکمیل خواهد شد.
                <br />
                بخش‌های دیگر نظام برنامه‌ریزی نیروی انسانی به زودی به سامانه اضافه خواهند شد.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h5 className="text-xs font-bold text-slate-900">کاربران شرکت‌های اصلی و ستاد</h5>
                <ul className="space-y-1.5 list-disc pr-4 text-slate-700">
                  <li>در حال حاضر امکان دسترسی برای <strong>روسای برنامه‌ریزی</strong> و <strong>مدیران منابع انسانی</strong> شرکت‌های اصلی و ستاد فراهم است.</li>
                  <li>هر شرکت امکان مشاهده و رویت <strong>داشبورد</strong> و همچنین ثبت درخواست تامین نیروی انسانی بر اساس شیوه‌های مشخص‌شده یا حذف آن را در سطح شرکت‌های فرعی و تابعه خود دارد.</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2">
                <h5 className="text-xs font-bold text-amber-950">ادمین (ستاد وزارت نفت)</h5>
                <ul className="space-y-1.5 list-disc pr-4 text-slate-700">
                  <li>مشاهده یکپارچه تمامی سمت‌ها در سطح <strong>هر چهار شرکت اصلی و ستاد</strong>.</li>
                  <li>دسترسی به <strong>داشبورد جامع کل صنعت</strong>، مقایسه تطبیقی شرکت‌ها و نمودار فرآیند <strong>BPMN 2.0</strong>.</li>
                  <li>انجام تایید نهایی درخواست‌ها، شروع اجرای فرایند جذب، خروجی گزارش رسمی و ثبت دستی درخواست.</li>
                </ul>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-950 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <span>
                برای جابجایی سریع بین نقش‌های کاربری (رئیس برنامه‌ریزی، مدیر منابع انسانی و ادمین)، از منوی نام کاربر در گوشه سمت چپ نوار بالای صفحه استفاده کنید.
              </span>
            </div>
          </section>
        )}

        {showSection('filters') && (
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Search className="w-5 h-5 text-blue-700 shrink-0" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                ۲. جستجو و فیلترهای چندلایه سمت‌ها
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold text-slate-900">فیلترهای ساختار سازمانی و گروه‌بندی مشاغل</h4>
                <ul className="space-y-2 list-disc pr-4">
                  <li>
                    <strong>سطوح سازمانی ۵گانه:</strong> امکان پالایش سمت‌ها از سطح شرکت/ستاد تا مدیریت، سازمان، سازمان فرعی و لایه پنجم (اداره/واحد).
                  </li>
                  <li>
                    <strong>گروه‌بندی مشاغل:</strong> انتخاب بر اساس خانواده شغلی، زیرخانواده و سطح شغل همراه با نمایش کد ۵ رقمی استاندارد شغل.
                  </li>
                  <li>
                    <strong>وضعیت تصدی، پایه و کد سمت:</strong> فیلتر سریع سمت‌های «بلاتصدی» یا «دارای شاغل»، پایه سمت سازمانی و انواع کد سمت (کارآموز، ستاره‌دار، ایثارگری، فاقد کد و...).
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold text-slate-900">جستجو و فیلترهای تکمیلی جدول</h4>
                <ul className="space-y-2 list-disc pr-4">
                  <li>جستجوی مستقیم بر اساس <strong>شماره سمت</strong> یا <strong>عنوان سمت</strong> (بدون حساسیت به نوع اعداد فارسی/انگلیسی).</li>
                  <li>فیلتر بر اساس استان و منطقه محل خدمت، وضعیت اقماری، جنسیت مجاز، وضعیت بلوکه ساختار و وضعیت درخواست جذب.</li>
                  <li>رنگ شماره سمت در جدول: <span className="font-bold text-emerald-700">سبز</span> نشانه سمت بلاتصدی (آماده جذب) و <span className="font-bold text-rose-700">قرمز</span> نشانه سمت دارای شاغل است.</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold text-slate-900">جستجو و پالایش بین نمودارها</h4>
                <ul className="space-y-2 list-disc pr-4">
                  <li>
                    <strong>انتخاب تعاملی روی نمودارها:</strong> در داشبورد تحلیلی با کلیک روی هر برش یا ستون نمودارها (مانند شیوه‌های جذب یا کد سمت)، داده‌ها و جزئیات همان بخش به‌صورت آنی تفکیک می‌شوند.
                  </li>
                  <li>
                    <strong>جستجو و فیلتر در نمای نمودار:</strong> در پنجره تحلیلی هر نمودار می‌توانید همزمان بر اساس <strong>شرکت اصلی، مدیریت/شرکت فرعی و خانواده شغلی</strong> جستجو و پالایش انجام دهید و نمودار <strong>منحنی S</strong> را مقایسه کنید.
                  </li>
                  <li>
                    <strong>جستجوی متنی در صفحات تحلیلی:</strong> در بخش‌های <strong>گزارش تحلیلی</strong> و <strong>تراز نیروی انسانی</strong> امکان جستجوی مستقیم نام/کد خانواده شغلی، شماره سمت و نام شاغل در کنار نمودارها فراهم است.
                  </li>
                </ul>
              </div>
            </div>
          </section>
        )}

        {showSection('request') && (
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <SendHorizontal className="w-5 h-5 text-amber-700 shrink-0" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                ۳. قواعد و فیلدهای الزامی در ثبت درخواست جذب
              </h3>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2.5">
              <h4 className="text-xs sm:text-sm font-bold text-amber-950">شرایط و فیلدهای الزامی فرم «درخواست جذب»</h4>
              <p>با زدن دکمه <strong>«درخواست جذب»</strong> یا <strong>«ویرایش درخواست»</strong> در ردیف هر سمت، تکمیل موارد زیر پیش از ارسال الزامی است:</p>
              <ol className="space-y-2 list-decimal pr-5 font-medium text-slate-800">
                <li><strong>مقطع تحصیلی پیشنهادی</strong> و حداقل <strong>رشته و گرایش پیشنهادی ۱</strong> (از فهرست مصوب کد رشته‌های صنعت نفت؛ تا ۳ اولویت قابل انتخاب است).</li>
                <li><strong>شیوه و برنامه جذب مورد تقاضا:</strong> انتخاب حداقل ۱ و حداکثر ۳ شیوه از برنامه‌های مصوب به ترتیب اولویت (۱، ۲ و ۳).</li>
                <li><strong>استان محل خدمت، شهر محل خدمت و جنسیت مورد نظر:</strong> هر سه مورد در یک ردیف نمایش داده می‌شوند و انتخاب آن‌ها الزامی است.</li>
                <li><strong>اولویت عملیاتی (عادی / فوری)</strong> و در صورت نیاز درج شرح دلایل توجیهی ضرورت تامین نیرو.</li>
              </ol>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong>سمت‌های بلوکه ساختار سازمانی:</strong> در صورتی که سمتی در ساختار سازمانی به حالت «بلوکه» ثبت شده باشد، امکان ثبت درخواست جذب برای آن مسدود بوده و فقط توسط ساختار قابل بررسی است.
              </div>
            </div>
          </section>
        )}

        {showSection('workflow') && (
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <GitBranch className="w-5 h-5 text-emerald-700 shrink-0" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                ۴. چرخه سه‌مرحله‌ای تایید درخواست تا شروع فرایند جذب
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-amber-50/40 border border-amber-200 space-y-1.5">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">مرحله {toPersianDigits(1)}</span>
                <div className="font-bold text-slate-900 mt-1">رئیس برنامه‌ریزی شرکت</div>
                <p className="text-[11px] text-slate-600">ثبت و بررسی اولیه درخواست شرکت و ارجاع به مدیریت منابع انسانی شرکت.</p>
              </div>
              <div className="p-4 rounded-xl bg-sky-50/40 border border-sky-200 space-y-1.5">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-900">مرحله {toPersianDigits(2)}</span>
                <div className="font-bold text-slate-900 mt-1">مدیر منابع انسانی شرکت</div>
                <p className="text-[11px] text-slate-600">تایید شرایط احراز و نیاز منابع انسانی و ارسال به ستاد وزارت نفت (یا عودت).</p>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-200 space-y-1.5">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">مرحله {toPersianDigits(3)} (نهایی)</span>
                <div className="font-bold text-slate-900 mt-1">معاون طرح و برنامه‌ریزی وزارت نفت</div>
                <p className="text-[11px] text-slate-600">تایید نهایی، صدور مجوز و ورود پرونده به وضعیت <strong>«شروع فرایند جذب»</strong>.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                پس از انجام تایید نهایی در مرحله سوم، دکمه تایید/ارسال در فرم درخواست غیرفعال شده و وضعیت <strong>«شروع فرایند جذب»</strong> نمایش داده می‌شود. همچنین در هر مرحله امکان ثبت <strong>«عدم تائید»</strong> با ذکر دلیل وجود دارد.
              </span>
            </div>
          </section>
        )}

        {showSection('dashboard') && (
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <BarChart3 className="w-5 h-5 text-purple-700 shrink-0" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                ۵. امکانات «داشبورد تحلیلی جذب»
              </h3>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <ul className="space-y-2 list-disc pr-4">
                <li>
                  <strong>محدوده نمایش اطلاعات:</strong> هر کاربر آمار و نمودارهای مربوط به <strong>شرکت خود</strong> را می‌بیند و کاربر ادمین نمای یکپارچه <strong>کل صنعت و مقایسه شرکت‌ها</strong> را مشاهده می‌کند.
                </li>
                <li>
                  <strong>کارت‌های شاخص کلیدی (KPI):</strong> با کلیک روی هر کارت (کل سمت‌ها، دارای شاغل، بلاتصدی، درخواست فعال و بلوکه ساختار)، جزئیات کامل به تفکیک خانواده‌های شغلی و فهرست سمت‌ها باز می‌شود.
                </li>
                <li>
                  <strong>نمودارهای تعاملی و جداول تحلیلی:</strong> شامل توزیع شیوه‌های نه‌گانه جذب، نوع سمت (کد سمت)، مقاطع تحصیلی مبنا و جایگزین، شرایط کاری (اقماری/نوبتکار)، جنسیت، پراکندگی استانی، رابطه استخدامی و پایه‌های سمت.
                </li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>پایش تطابق پایه شخصی و پایه سمت:</strong> در بخش پایه‌های سمت، ستون «پایه شخصی شاغل» به همراه هشدار تعداد افراد <span dir="ltr" className="font-sans font-bold text-emerald-700">Same Grade</span> (پایه سمت برابر با پایه شخصی) و <span dir="ltr" className="font-sans font-bold text-rose-700">Down Grade</span> (پایه سمت پایین‌تر از پایه شخصی) برای رصد وضعیت شاغلین نمایش داده می‌شود.
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
