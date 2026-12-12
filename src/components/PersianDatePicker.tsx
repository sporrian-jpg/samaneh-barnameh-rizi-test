import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Calendar as CalendarIcon, ChevronRight, ChevronLeft, Check, X } from 'lucide-react';
import { 
  toPersianDigits, 
  toEnglishDigits, 
  PERSIAN_MONTHS, 
  PERSIAN_YEARS, 
  parsePersianDateParts, 
  formatPersianDateDetailed 
} from '../utils/formatters';

interface PersianDatePickerProps {
  value?: string;
  onChange: (newDate: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

// روز شروع هر سال خورشیدی (شنبه = ۰، یکشنبه = ۱، ... جمعه = ۶)
const YEAR_START_WEEKDAY: Record<string, number> = {
  '1400': 1, // یکشنبه
  '1401': 2, // دوشنبه
  '1402': 3, // سه‌شنبه
  '1403': 4, // چهارشنبه (کبیسه)
  '1404': 5, // جمعه
  '1405': 0, // شنبه
  '1406': 1, // یکشنبه
  '1407': 2  // دوشنبه
};

const WEEKDAY_NAMES = [
  { short: 'ش', name: 'شنبه' },
  { short: 'ی', name: 'یکشنبه' },
  { short: 'د', name: 'دوشنبه' },
  { short: 'س', name: 'سه‌شنبه' },
  { short: 'چ', name: 'چهارشنبه' },
  { short: 'پ', name: 'پنج‌شنبه' },
  { short: 'ج', name: 'جمعه', isWeekend: true }
];

export const PersianDatePicker: React.FC<PersianDatePickerProps> = ({
  value,
  onChange,
  placeholder = '۱۴۰۳/۰۴/۱۵',
  disabled = false,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // استخراج سال، ماه و روز از مقدار فعلی
  const parsed = useMemo(() => {
    return parsePersianDateParts(value || '1403/04/15');
  }, [value]);

  const [viewYear, setViewYear] = useState<string>(parsed.year || '1403');
  const [viewMonth, setViewMonth] = useState<string>(parsed.month || '04');

  // همگام‌سازی زمان باز شدن تقویم با مقدار انتخاب شده
  useEffect(() => {
    if (isOpen) {
      const p = parsePersianDateParts(value || '1403/04/15');
      setViewYear(p.year);
      setViewMonth(p.month);
    }
  }, [isOpen, value]);

  // بستن تقویم هنگام کلیک در خارج از کامپوننت
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // محاسبه تعداد روزهای ماه
  const daysInMonth = useMemo(() => {
    const m = parseInt(viewMonth, 10);
    if (m >= 1 && m <= 6) return 31;
    if (m >= 7 && m <= 11) return 30;
    // اسفند (کبیسه ۱۴۰۳ = ۳۰ روز، بقیه ۲۹ روز)
    return viewYear === '1403' ? 30 : 29;
  }, [viewMonth, viewYear]);

  // محاسبه روز هفته شروع ماه (شنبه = ۰ تا جمعه = ۶)
  const startDayOfWeek = useMemo(() => {
    const startYearDay = YEAR_START_WEEKDAY[viewYear] ?? 4;
    const m = parseInt(viewMonth, 10);
    let daysBefore = 0;
    for (let i = 1; i < m; i++) {
      if (i <= 6) daysBefore += 31;
      else daysBefore += 30;
    }
    return (startYearDay + daysBefore) % 7;
  }, [viewYear, viewMonth]);

  // ناوبری به ماه قبل
  const handlePrevMonth = () => {
    const currentM = parseInt(viewMonth, 10);
    if (currentM === 1) {
      const y = parseInt(viewYear, 10);
      if (y > 1400) {
        setViewYear(String(y - 1));
        setViewMonth('12');
      }
    } else {
      setViewMonth(String(currentM - 1).padStart(2, '0'));
    }
  };

  // ناوبری به ماه بعد
  const handleNextMonth = () => {
    const currentM = parseInt(viewMonth, 10);
    if (currentM === 12) {
      const y = parseInt(viewYear, 10);
      if (y < 1406) {
        setViewYear(String(y + 1));
        setViewMonth('01');
      }
    } else {
      setViewMonth(String(currentM + 1).padStart(2, '0'));
    }
  };

  // انتخاب یک روز خاص
  const handleSelectDay = (day: number) => {
    const dStr = String(day).padStart(2, '0');
    const newDate = `${viewYear}/${viewMonth}/${dStr}`;
    onChange(toPersianDigits(newDate));
    setIsOpen(false);
  };

  // تنظیم روی تاریخ امروز
  const handleSelectToday = () => {
    const today = '1403/08/18'; // تاریخ روز فعال در سامانه
    onChange(toPersianDigits(today));
    setIsOpen(false);
  };

  const detailedLabel = value ? formatPersianDateDetailed(value) : '';

  return (
    <div className={`relative inline-block w-full ${className}`} ref={containerRef}>
      {/* جعبه متن خلاصه و تعاملی (Text box) */}
      <div 
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`flex items-center justify-between gap-2 px-3 py-2 bg-white border rounded-xl cursor-pointer transition-all duration-150 select-none shadow-xs hover:border-emerald-500 hover:ring-2 hover:ring-emerald-100 ${
          isOpen ? 'ring-2 ring-emerald-500 border-emerald-500' : 'border-slate-300'
        } ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-50' : ''}`}
        title="جهت باز کردن تقویم خورشیدی کلیک کنید"
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <CalendarIcon className={`w-4 h-4 shrink-0 transition-colors ${isOpen ? 'text-emerald-600' : 'text-slate-500'}`} />
          <span className="text-xs font-bold font-vazir-fd text-slate-800">
            {value ? toPersianDigits(value) : <span className="text-slate-400 font-normal">{placeholder}</span>}
          </span>
          {detailedLabel && (
            <span className="hidden sm:inline-block text-[11px] text-emerald-800 font-medium bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md truncate max-w-[150px]">
              {detailedLabel}
            </span>
          )}
        </div>

        <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded font-normal shrink-0">
          {isOpen ? 'بستن' : 'تقویم 📅'}
        </span>
      </div>

      {/* تقویم بازشونده (Persian Calendar Popover) */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 z-50 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-3.5 animate-in fade-in zoom-in-95 duration-100 text-right select-none">
          {/* نوار سربرگ ماه و سال */}
          <div className="flex items-center justify-between gap-1 mb-3 pb-2.5 border-b border-slate-100">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              title="ماه قبل"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5">
              {/* انتخاب ماه */}
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {PERSIAN_MONTHS.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.name}
                  </option>
                ))}
              </select>

              {/* انتخاب سال */}
              <select
                value={viewYear}
                onChange={(e) => setViewYear(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 font-vazir-fd rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {PERSIAN_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {toPersianDigits(y)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              title="ماه بعد"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* نام روزهای هفته */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {WEEKDAY_NAMES.map((w, idx) => (
              <div 
                key={idx} 
                className={`text-[10px] font-bold py-1 ${w.isWeekend ? 'text-rose-600' : 'text-slate-500'}`}
                title={w.name}
              >
                {w.short}
              </div>
            ))}
          </div>

          {/* شبکه روزهای تقویم */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {/* خانه‌های خالی قبل از شروع ماه */}
            {Array.from({ length: startDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="w-8 h-8" />
            ))}

            {/* روزهای ماه */}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const dayNum = i + 1;
              const dayStr = String(dayNum).padStart(2, '0');
              const isSelected = 
                toEnglishDigits(parsed.year) === viewYear && 
                toEnglishDigits(parsed.month) === viewMonth && 
                parseInt(toEnglishDigits(parsed.day), 10) === dayNum;
              
              const isWeekendDay = (startDayOfWeek + i) % 7 === 6;

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => handleSelectDay(dayNum)}
                  className={`w-8 h-8 rounded-lg text-xs font-vazir-fd font-semibold transition-all flex items-center justify-center ${
                    isSelected
                      ? 'bg-emerald-600 text-white font-bold shadow-md scale-105'
                      : isWeekendDay
                      ? 'text-rose-600 hover:bg-rose-50'
                      : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                  }`}
                >
                  {toPersianDigits(dayNum)}
                </button>
              );
            })}
          </div>

          {/* پاورقی دکمه‌های سریع */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={handleSelectToday}
              className="text-emerald-700 hover:text-emerald-900 font-bold hover:underline"
            >
              امروز
            </button>

            <span className="text-[10px] text-slate-400 font-vazir-fd">
              {detailedLabel}
            </span>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-slate-500 hover:text-slate-800 font-medium"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
