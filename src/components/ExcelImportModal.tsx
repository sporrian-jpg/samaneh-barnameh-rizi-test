import React, { useRef, useState } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  Database,
  Trash2,
  RotateCcw,
  Info
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { COMPANIES, CompanyCode, MISSING_DATA_LABEL } from '../types';
import { toPersianDigits } from '../utils/formatters';
import {
  downloadExcelTemplate,
  parseExcelWorkbook,
  ParsedExcelImportResult
} from '../utils/excelData';

export const ExcelImportModal: React.FC = () => {
  const {
    isImportModalOpen,
    setIsImportModalOpen,
    isUsingRealData,
    positions,
    currentUser,
    importRealData,
    clearToEmptyRealMode,
    resetAllData
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [parsedResult, setParsedResult] = useState<ParsedExcelImportResult | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [confirmClearEmpty, setConfirmClearEmpty] = useState(false);
  const [confirmResetSample, setConfirmResetSample] = useState(false);

  if (!isImportModalOpen) return null;

  const isCompanyScoped = currentUser.role === 'manager' && Boolean(currentUser.company);
  const scopedCompany = isCompanyScoped ? currentUser.company : undefined;

  const handleClose = () => {
    setIsImportModalOpen(false);
    setConfirmClearEmpty(false);
    setConfirmResetSample(false);
  };

  const processFile = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    setParsedResult(null);
    setSelectedFileName(file.name);
    setConfirmClearEmpty(false);
    setConfirmResetSample(false);

    try {
      const result = await parseExcelWorkbook(file, { scopedCompany });
      if (result.positions.length === 0 && result.pastRetirements.length === 0 && result.facilityStatsCount === 0) {
        setParseError('هیچ ردیف معتبری در فایل اکسل یافت نشد. لطفاً ساختار ستون‌ها را مطابق فایل الگوی استاندارد بررسی کنید.');
      } else {
        setParsedResult(result);
      }
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'خطا در خواندن فایل اکسل. لطفاً فرمت فایل را بررسی کنید.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleConfirmImport = () => {
    if (!parsedResult) return;
    importRealData({
      positions: parsedResult.positions,
      pastRetirements: parsedResult.pastRetirements,
      facilityStats: parsedResult.facilityStats,
      mode: importMode,
      scopedCompany
    });
    setParsedResult(null);
    setSelectedFileName('');
    handleClose();
  };

  const companyBreakdown = parsedResult
    ? (['NIOC', 'NIGC', 'NPC', 'NIORDC', 'HQ'] as CompanyCode[])
        .map(code => ({
          code,
          name: COMPANIES[code].shortName,
          count: parsedResult.positions.filter(p => p.company === code).length
        }))
        .filter(item => item.count > 0)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full text-right overflow-hidden my-6">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-emerald-400 font-semibold">
                ورود داده‌های واقعی سازمان و نیروی انسانی
              </span>
              <h3 className="text-base sm:text-lg font-bold text-white">
                بارگذاری اطلاعات از طریق فایل اکسل
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
          {/* Status & Zero-Assumption Notice */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-start gap-3">
            <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-1 text-slate-700 leading-relaxed">
              <div className="font-bold text-emerald-950 flex items-center gap-2 flex-wrap">
                <span>اصل عدم ساخت داده فرضی در داده‌های واقعی</span>
                <span className={`text-[10px] px-2 py-0.5 rounded border font-semibold ${
                  isUsingRealData
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : 'bg-amber-100 text-amber-900 border-amber-300'
                }`}>
                  {isUsingRealData
                    ? `حالت فعلی: داده‌های واقعی (${toPersianDigits(positions.length)} سمت)`
                    : `حالت فعلی: داده‌های نمونه آزمایشی (${toPersianDigits(positions.length)} سمت)`}
                </span>
              </div>
              <p className="text-[11px]">
                هر ستون یا کاربرگی که در فایل اکسل خالی باشد، بدون تولید اطلاعات فرضی در کل سامانه با عبارت{' '}
                <strong className="text-rose-700">«{MISSING_DATA_LABEL}»</strong> نمایش داده می‌شود.
                {isCompanyScoped && scopedCompany && (
                  <span className="block mt-1 font-semibold text-sky-900">
                    دسترسی شما محدود به {COMPANIES[scopedCompany].name} است؛ تنها ردیف‌های مرتبط با این شرکت بارگذاری می‌شوند.
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Step 1: Download Template */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="font-bold text-slate-900 text-xs">
                ۱. دریافت فایل الگوی استاندارد اکسل (چهار کاربرگ)
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                شامل کاربرگ اصلی «سمت‌ها و شاغلین» و دو کاربرگ اختیاری «بازنشستگی گذشته» و «آمار تاسیسات نقشه» به همراه راهنمای تکمیل.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadExcelTemplate}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>دانلود قالب استاندارد اکسل</span>
            </button>
          </div>

          {/* Step 2: Upload Dropzone */}
          <div className="space-y-2">
            <div className="font-bold text-slate-900 text-xs">
              ۲. انتخاب یا رها کردن فایل اکسل تکمیل‌شده (.xlsx / .xls / .csv / .tsv)
            </div>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-50/70'
                  : 'border-slate-300 bg-slate-50/50 hover:border-emerald-400 hover:bg-emerald-50/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.tsv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center mb-2.5">
                <Upload className="w-6 h-6" />
              </div>
              <div className="font-bold text-slate-800 text-xs">
                {isParsing
                  ? 'در حال پردازش و خواندن فایل اکسل...'
                  : selectedFileName
                  ? `فایل انتخاب‌شده: ${selectedFileName}`
                  : 'برای انتخاب فایل اکسل کلیک کنید یا فایل را اینجا رها کنید'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                پشتیبانی خودکار از خروجی مستقیم سامانه کارگزینی/ساختار وزارت نفت (سرستون‌های تکراری کد و شرح) و قالب استاندارد
              </p>
            </div>
          </div>

          {/* Parse Error */}
          {parseError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-800 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs font-medium leading-relaxed">{parseError}</div>
            </div>
          )}

          {/* Step 3: Parsed Preview */}
          {parsedResult && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 flex-wrap">
                <div className="flex items-center gap-2 font-bold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>پیش‌نمایش اطلاعات استخراج‌شده از فایل</span>
                </div>
                <span className="text-[11px] text-slate-500 font-vazir-fd">
                  کاربرگ‌های شناسایی‌شده: {parsedResult.detectedSheets.join('، ')}
                </span>
              </div>

              {/* Metrics Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="text-[11px] text-emerald-800 font-semibold">سمت‌ها و شاغلین</div>
                  <div className="text-base font-vazir-fd font-bold text-emerald-950 mt-0.5">
                    {toPersianDigits(parsedResult.positions.length)} سمت
                  </div>
                  <div className="text-[10px] text-slate-600 mt-0.5 font-vazir-fd">
                    {toPersianDigits(parsedResult.positions.filter(p => p.occupancyStatus === 'دارای شاغل').length)} شاغل •{' '}
                    {toPersianDigits(parsedResult.positions.filter(p => p.occupancyStatus === 'بلاتصدی').length)} بلاتصدی
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-700 font-semibold">سوابق بازنشستگی گذشته</div>
                  {parsedResult.pastRetirements.length > 0 ? (
                    <div className="text-base font-vazir-fd font-bold text-slate-900 mt-0.5">
                      {toPersianDigits(parsedResult.pastRetirements.length)} ردیف
                    </div>
                  ) : (
                    <div className="text-xs font-bold text-rose-700 mt-1">
                      {MISSING_DATA_LABEL}
                    </div>
                  )}
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {parsedResult.hasPastRetirementsSheet
                      ? 'استخراج‌شده از کاربرگ بازنشستگی'
                      : 'در اکسل وارد نشده (بدون داده فرضی)'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-700 font-semibold">آمار تاسیسات نقشه</div>
                  {parsedResult.facilityStatsCount > 0 ? (
                    <div className="text-base font-vazir-fd font-bold text-slate-900 mt-0.5">
                      {toPersianDigits(parsedResult.facilityStatsCount)} تاسیسات
                    </div>
                  ) : (
                    <div className="text-xs font-bold text-rose-700 mt-1">
                      {MISSING_DATA_LABEL}
                    </div>
                  )}
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {parsedResult.hasFacilityStatsSheet
                      ? 'استخراج‌شده از کاربرگ نقشه'
                      : 'در اکسل وارد نشده (بدون داده فرضی)'}
                  </div>
                </div>
              </div>

              {/* Company Breakdown */}
              {companyBreakdown.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-semibold text-slate-600 ml-1">تفکیک شرکت:</span>
                  {companyBreakdown.map(c => (
                    <span
                      key={c.code}
                      className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800 font-vazir-fd font-medium"
                    >
                      {c.name}: {toPersianDigits(c.count)}
                    </span>
                  ))}
                </div>
              )}

              {/* Missing fields summary */}
              {parsedResult.missingFieldsSummary.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1.5">
                  <div className="font-bold text-amber-950 text-[11px]">
                    فیلدهای بدون مقدار در فایل بارگذاری‌شده (نمایش با عبارت «{MISSING_DATA_LABEL}»):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {parsedResult.missingFieldsSummary.map(item => (
                      <span
                        key={item.fieldLabel}
                        className="text-[10px] px-2 py-0.5 rounded bg-white border border-amber-200 text-amber-900 font-vazir-fd"
                      >
                        {item.fieldLabel}: {toPersianDigits(item.missingCount)} ردیف خالی
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Warnings */}
              {parsedResult.warnings.length > 0 && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 space-y-1 max-h-28 overflow-y-auto">
                  <div className="font-bold text-rose-900 text-[11px]">
                    هشدارهای خواندن ردیف‌ها ({toPersianDigits(parsedResult.warnings.length)} مورد):
                  </div>
                  {parsedResult.warnings.slice(0, 10).map((w, i) => (
                    <div key={i} className="text-[10px] text-rose-700 font-vazir-fd">
                      • {w}
                    </div>
                  ))}
                  {parsedResult.warnings.length > 10 && (
                    <div className="text-[10px] text-rose-600 font-vazir-fd">
                      ... و {toPersianDigits(parsedResult.warnings.length - 10)} هشدار دیگر
                    </div>
                  )}
                </div>
              )}

              {/* Import Mode */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="font-bold text-slate-800 text-[11px]">نحوه اعمال اطلاعات در سامانه:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                      importMode === 'replace'
                        ? 'border-emerald-500 bg-emerald-50/70'
                        : 'border-slate-200 bg-slate-50 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                      className="mt-0.5 text-emerald-600"
                    />
                    <div>
                      <div className="font-bold text-slate-900 text-xs">جایگزینی کامل با داده‌های واقعی</div>
                      <div className="text-[10px] text-slate-600 mt-0.5">
                        {isCompanyScoped
                          ? 'داده‌های شرکت شما با محتوای فایل اکسل جایگزین می‌شود.'
                          : 'کل داده‌های نمونه قبلی پاک شده و فقط داده‌های فایل اکسل فعال می‌شود.'}
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                      importMode === 'merge'
                        ? 'border-emerald-500 bg-emerald-50/70'
                        : 'border-slate-200 bg-slate-50 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                      className="mt-0.5 text-emerald-600"
                    />
                    <div>
                      <div className="font-bold text-slate-900 text-xs">افزودن و به‌روزرسانی بر اساس شماره سمت</div>
                      <div className="text-[10px] text-slate-600 mt-0.5">
                        ردیف‌های جدید اضافه و سمت‌های هم‌شماره به‌روزرسانی می‌شوند.
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Quick Dataset Reset / Empty Mode Utilities */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-[11px] text-slate-600">
              <Database className="w-4 h-4 text-slate-500 shrink-0" />
              <span>مدیریت وضعیت پایگاه داده فعلی سامانه:</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {!confirmClearEmpty ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClearEmpty(true);
                    setConfirmResetSample(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>پاکسازی داده‌های فرضی (شروع خالی)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    clearToEmptyRealMode();
                    handleClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>تایید پاکسازی کامل و شروع خالی</span>
                </button>
              )}

              {isUsingRealData && (
                !confirmResetSample ? (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmResetSample(true);
                      setConfirmClearEmpty(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>بازگشت به داده‌های نمونه اولیه</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      resetAllData();
                      handleClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تایید بازگشت به داده‌های نمونه</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded-xl transition-colors cursor-pointer"
          >
            انصراف و بستن
          </button>

          <button
            type="button"
            disabled={!parsedResult || isParsing}
            onClick={handleConfirmImport}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition-colors shadow-sm cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>ثبت و بارگذاری در سامانه</span>
          </button>
        </div>
      </div>
    </div>
  );
};
