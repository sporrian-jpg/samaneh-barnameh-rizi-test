import React from 'react';
import { 
  X, 
  Printer, 
  MapPin, 
  User, 
  Calendar, 
  Award, 
  Clock, 
  History,
  CheckCircle2,
  Lock,
  KeyRound
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { COMPANIES, MISSING_DATA_LABEL, POST_TYPES } from '../types';
import { getFieldCode, getFieldTitle } from '../data/fieldsOfStudy';
import { getCompetencyProfile } from '../data/competencies';
import { 
  toPersianDigits, 
  computeJobFullCode,
  getOccupancyBadgeClass,
  isKeyNaturePosition,
  formatPositionGrade
} from '../utils/formatters';

export const PositionDetailModal: React.FC = () => {
  const { 
    detailModalPosition, 
    setDetailModalPosition, 
    positions
  } = useApp();

  if (!detailModalPosition) return null;

  const pos = positions.find(p => p.id === detailModalPosition.id) || detailModalPosition;
  const comp = COMPANIES[pos.company];
  const occupancyBadge = getOccupancyBadgeClass(pos.occupancyStatus);
  const postTypeInfo = POST_TYPES.find(pt => pt.code === pos.postType);
  const competencies = getCompetencyProfile(pos.jobFamilyCode, pos.jobSubFamilyCode, pos.jobSubFamilyName);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full text-right overflow-hidden my-6">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold text-lg">
              {comp.code}
            </div>
            <div className="min-w-0">
              <span className="text-xs text-amber-400 font-medium flex items-center gap-1 flex-wrap leading-tight">
                {[
                  pos.companyName || comp.name,
                  pos.management,
                  pos.organization,
                  pos.subOrganization,
                  pos.layer5
                ]
                  .filter(Boolean)
                  .join(' / ')}
              </span>
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-vazir-fd tabular-nums">
                <span className="text-slate-400 font-medium">شماره سمت:</span>
                <span className="font-bold text-emerald-300 bg-slate-800/90 border border-slate-700 px-2 py-0.5 rounded-md">
                  {pos.positionNumber ? toPersianDigits(pos.positionNumber) : MISSING_DATA_LABEL}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mt-1 flex items-center gap-2 flex-wrap">
                <span>{pos.title || MISSING_DATA_LABEL}</span>
                {isKeyNaturePosition(pos) && (
                  <span
                    title="این سمت دارای ماهیت کلیدی است"
                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/50 shadow-2xs"
                  >
                    <KeyRound className="w-3 h-3 text-amber-300 shrink-0" />
                    <span>سمت کلیدی</span>
                  </span>
                )}
              </h3>
              <span className="text-xs text-slate-300 font-normal flex items-center gap-1.5 flex-wrap leading-tight mt-1">
                <span>
                  <span className="text-slate-400 font-medium ml-1">گروهبندی شغلی:</span>
                  {[
                    pos.jobFamilyName,
                    pos.jobSubFamilyName,
                    pos.jobLevelCode ? `سطح ${toPersianDigits(pos.jobLevelCode)}` : ''
                  ]
                    .filter(Boolean)
                    .join(' • ') || MISSING_DATA_LABEL}
                </span>
                {computeJobFullCode(pos.jobFamilyCode, pos.jobSubFamilyCode, pos.jobLevelCode) && (
                  <span className="font-vazir-fd font-medium text-[10px] bg-slate-800 text-amber-300 px-1.5 py-0.2 rounded border border-slate-700">
                    کد {toPersianDigits(computeJobFullCode(pos.jobFamilyCode, pos.jobSubFamilyCode, pos.jobLevelCode))}
                  </span>
                )}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors border border-slate-700"
              title="چاپ شناسنامه سمت"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDetailModalPosition(null)}
              className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-xs">
          
          {/* کادر یکپارچه مشخصات کلیدی و شرایط ساختاری/عملیاتی سمت */}
          <div className="rounded-xl border border-slate-300 bg-slate-100/60 p-2.5 space-y-2">
            {/* Main Key Attributes Banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="col-span-2 sm:col-span-2 lg:col-span-2">
                <span className="text-slate-500 block text-[11px]">شماره سمت:</span>
                <span className="text-xs sm:text-[13px] font-vazir-fd font-bold text-slate-900 whitespace-nowrap">
                  {pos.positionNumber ? toPersianDigits(pos.positionNumber) : MISSING_DATA_LABEL}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">نوع سمت:</span>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[11px] font-bold bg-purple-50 text-purple-800 border border-purple-200 font-mono">
                  {pos.postType ? (postTypeInfo?.name ? `${toPersianDigits(pos.postType)} - ${postTypeInfo.name}` : `کد ${toPersianDigits(pos.postType)}`) : 'فاقد کد'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">وضعیت تصدی:</span>
                <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[11px] font-bold ${occupancyBadge.bg}`}>
                  {occupancyBadge.label}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">بلوکه ساختار:</span>
                <span className={`inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded text-[11px] font-bold border ${
                  pos.isOrgStructureBlocked 
                    ? 'bg-rose-50 text-rose-800 border-rose-300' 
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}>
                  {pos.isOrgStructureBlocked && <Lock className="w-3 h-3 text-rose-600" />}
                  <span>{pos.isOrgStructureBlocked ? 'بله (بلوکه)' : 'خیر'}</span>
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">جنسیت:</span>
                <span className={`inline-flex items-center mt-0.5 px-2 py-0.5 rounded text-[11px] font-bold border ${
                  pos.genderRequirement === 'مرد' ? 'bg-blue-50 text-blue-800 border-blue-200' :
                  pos.genderRequirement === 'زن' ? 'bg-rose-50 text-rose-800 border-rose-200' :
                  pos.genderRequirement === 'زن یا مرد' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                  'bg-slate-100 text-slate-600 border-slate-200'
                }`}>
                  {pos.genderRequirement || MISSING_DATA_LABEL}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">پایه سمت:</span>
                <span className="text-sm font-vazir-fd font-bold text-slate-900">
                  {pos.grade ? `پایه ${formatPositionGrade(pos.grade)}` : MISSING_DATA_LABEL}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">سمت سرپرست:</span>
                <span className={`font-bold ${pos.supervisorTitle ? 'text-slate-800' : 'text-slate-400 font-normal'}`}>
                  {pos.supervisorTitle || MISSING_DATA_LABEL}
                </span>
              </div>
            </div>

            {/* باکس تلفیقی: شرایط تحصیلی مبنا و جایگزین */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-3">
              {/* شرط تحصیلی مبنا */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span className="text-xs font-bold text-emerald-950">
                    شرط تحصیلی مبنا:
                  </span>
                  <strong className="text-xs font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                    {pos.degreeLevel || MISSING_DATA_LABEL}
                  </strong>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {/* رشته مبنا ۱ */}
                  <div className="p-2.5 rounded-lg bg-emerald-50/40 border border-emerald-200/60 flex items-center">
                    <span className={`font-semibold leading-relaxed ${pos.fieldOfStudy1 ? 'text-slate-900' : 'text-slate-400 font-normal'}`}>
                      {getFieldTitle(pos.fieldOfStudy1) || MISSING_DATA_LABEL}
                      {pos.fieldOfStudy1 && (pos.fieldOfStudyCode1 || getFieldCode(pos.fieldOfStudy1)) && (
                        <span className="font-vazir-fd font-medium text-[11px] text-emerald-800 mr-1.5">
                          ({toPersianDigits(pos.fieldOfStudyCode1 || getFieldCode(pos.fieldOfStudy1))})
                        </span>
                      )}
                    </span>
                  </div>

                  {/* رشته مبنا ۲ */}
                  <div className="p-2.5 rounded-lg bg-emerald-50/40 border border-emerald-200/60 flex items-center">
                    <span className="font-semibold text-slate-900 leading-relaxed">
                      {getFieldTitle(pos.fieldOfStudy2) || '—'}
                      {pos.fieldOfStudy2 && (pos.fieldOfStudyCode2 || getFieldCode(pos.fieldOfStudy2)) && (
                        <span className="font-vazir-fd font-medium text-[11px] text-emerald-800 mr-1.5">
                          ({toPersianDigits(pos.fieldOfStudyCode2 || getFieldCode(pos.fieldOfStudy2))})
                        </span>
                      )}
                    </span>
                  </div>

                  {/* رشته مبنا ۳ */}
                  <div className="p-2.5 rounded-lg bg-emerald-50/40 border border-emerald-200/60 flex items-center">
                    <span className="font-semibold text-slate-900 leading-relaxed">
                      {getFieldTitle(pos.fieldOfStudy3) || '—'}
                      {pos.fieldOfStudy3 && (pos.fieldOfStudyCode3 || getFieldCode(pos.fieldOfStudy3)) && (
                        <span className="font-vazir-fd font-medium text-[11px] text-emerald-800 mr-1.5">
                          ({toPersianDigits(pos.fieldOfStudyCode3 || getFieldCode(pos.fieldOfStudy3))})
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* شرط تحصیلی جایگزین */}
              <div className="pt-3 border-t border-slate-200/70 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                  <span className="text-xs font-bold text-indigo-950">
                    شرط تحصیلی جایگزین:
                  </span>
                  <strong className={`text-xs px-2.5 py-0.5 rounded-lg border ${
                    pos.alternativeDegreeLevel && pos.alternativeDegreeLevel !== 'فاقد جایگزین'
                      ? 'bg-indigo-50 text-indigo-900 border-indigo-200 font-bold'
                      : 'bg-slate-50 text-slate-500 border-slate-200 font-normal'
                  }`}>
                    {pos.alternativeDegreeLevel || MISSING_DATA_LABEL}
                  </strong>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {/* رشته جایگزین ۱ */}
                  <div className="p-2.5 rounded-lg bg-indigo-50/40 border border-indigo-100 flex items-center">
                    <span className={`font-semibold leading-relaxed ${pos.altFieldOfStudy1 ? 'text-slate-900' : 'text-slate-400 font-normal'}`}>
                      {getFieldTitle(pos.altFieldOfStudy1) || '—'}
                      {(pos.altFieldOfStudyCode1 || (pos.altFieldOfStudy1 ? getFieldCode(pos.altFieldOfStudy1) : '')) && (
                        <span className="font-vazir-fd font-medium text-[11px] text-indigo-800 mr-1.5">
                          ({toPersianDigits(pos.altFieldOfStudyCode1 || getFieldCode(pos.altFieldOfStudy1))})
                        </span>
                      )}
                    </span>
                  </div>

                  {/* رشته جایگزین ۲ */}
                  <div className="p-2.5 rounded-lg bg-indigo-50/40 border border-indigo-100 flex items-center">
                    <span className={`font-semibold leading-relaxed ${pos.altFieldOfStudy2 ? 'text-slate-900' : 'text-slate-400 font-normal'}`}>
                      {getFieldTitle(pos.altFieldOfStudy2) || '—'}
                      {(pos.altFieldOfStudyCode2 || (pos.altFieldOfStudy2 ? getFieldCode(pos.altFieldOfStudy2) : '')) && (
                        <span className="font-vazir-fd font-medium text-[11px] text-indigo-800 mr-1.5">
                          ({toPersianDigits(pos.altFieldOfStudyCode2 || getFieldCode(pos.altFieldOfStudy2))})
                        </span>
                      )}
                    </span>
                  </div>

                  {/* رشته جایگزین ۳ */}
                  <div className="p-2.5 rounded-lg bg-indigo-50/40 border border-indigo-100 flex items-center">
                    <span className={`font-semibold leading-relaxed ${pos.altFieldOfStudy3 ? 'text-slate-900' : 'text-slate-400 font-normal'}`}>
                      {getFieldTitle(pos.altFieldOfStudy3) || '—'}
                      {(pos.altFieldOfStudyCode3 || (pos.altFieldOfStudy3 ? getFieldCode(pos.altFieldOfStudy3) : '')) && (
                        <span className="font-vazir-fd font-medium text-[11px] text-indigo-800 mr-1.5">
                          ({toPersianDigits(pos.altFieldOfStudyCode3 || getFieldCode(pos.altFieldOfStudy3))})
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* دو بخش: شایستگی‌های عمومی و شایستگی‌های اختصاصی (زیرخانواده شغلی) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {/* بخش ۱: شایستگی‌های عمومی */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                    <span className="text-xs font-bold text-slate-900">
                      شایستگی‌های عمومی
                    </span>
                  </div>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200">
                    {pos.jobFamilyCode === '10' ? 'سطح مدیریتی' : 'عمومی صنعت نفت'}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {competencies.general.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 p-2 rounded-lg bg-sky-50/40 border border-sky-100 text-[11px] text-slate-800 font-medium leading-relaxed"
                    >
                      <span className="w-4 h-4 rounded-full bg-sky-100 text-sky-800 font-vazir-fd font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {toPersianDigits(idx + 1)}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* بخش ۲: شایستگی‌های اختصاصی (زیرخانواده شغلی) */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    <span className="text-xs font-bold text-slate-900">
                      شایستگی‌های اختصاصی (زیرخانواده شغلی)
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 truncate max-w-[200px]" title={pos.jobSubFamilyName}>
                    {pos.jobSubFamilyName}
                    {pos.jobFamilyCode && pos.jobSubFamilyCode && (
                      <span className="font-vazir-fd mr-1 text-amber-700">
                        ({toPersianDigits(`${pos.jobFamilyCode}${pos.jobSubFamilyCode}`)})
                      </span>
                    )}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {competencies.specific.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 p-2 rounded-lg bg-amber-50/40 border border-amber-100 text-[11px] text-slate-800 font-medium leading-relaxed"
                    >
                      <span className="w-4 h-4 rounded-full bg-amber-100 text-amber-900 font-vazir-fd font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {toPersianDigits(idx + 1)}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Organizational Hierarchy & Operational Conditions */}
            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
              {/* ویژگی‌های ساختاری، جغرافیایی و عملیاتی سمت */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5">
                
                {/* ۱. استان محل خدمت */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">استان محل خدمت:</span>
                  <span className={`text-xs ${pos.province ? 'font-bold text-emerald-800' : 'text-slate-400'}`}>
                    {pos.province ? `استان ${pos.province}` : MISSING_DATA_LABEL}
                  </span>
                </div>

                {/* ۲. منطقه محل خدمت */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">منطقه محل خدمت:</span>
                  <span className={`text-xs ${pos.regionName ? 'font-bold text-blue-800' : 'text-slate-400'}`}>
                    {pos.regionName ? `${pos.regionName}${pos.regionCode ? ` (کد: ${toPersianDigits(pos.regionCode)})` : ''}` : MISSING_DATA_LABEL}
                  </span>
                </div>

                {/* ۳. موقعیت جغرافیایی / شهر / پایگاه */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">موقعیت / شهر:</span>
                  <span className={`text-xs flex items-center gap-1 ${pos.location ? 'font-medium text-slate-800' : 'text-slate-400'}`} title={pos.location}>
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{pos.location || MISSING_DATA_LABEL}</span>
                  </span>
                </div>

                {/* ۴. شرایط اقماری */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">شرایط اقماری:</span>
                  <span className={`text-xs ${pos.isRotational === null ? 'text-slate-400' : 'font-bold text-slate-800'}`}>
                    {pos.isRotational === null
                      ? MISSING_DATA_LABEL
                      : pos.isRotational
                      ? `اقماری (${pos.rotationalSchedule || 'اقماری'})`
                      : 'خیر (روزکار عادی)'}
                  </span>
                </div>

                {/* ۵. الگوی نوبتکاری / شیفت */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">الگوی نوبتکاری:</span>
                  <span className={`text-xs ${pos.isShiftWork === null ? 'text-slate-400' : 'font-bold text-slate-800'}`}>
                    {pos.isShiftWork === null
                      ? MISSING_DATA_LABEL
                      : pos.isShiftWork
                      ? `نوبتکار (${pos.shiftPattern || 'شیفت'})`
                      : 'خیر (روزکار اداری)'}
                  </span>
                </div>

                {/* ۶. جنسیت مرتبط */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">جنسیت مرتبط:</span>
                  <span className={`text-xs ${pos.genderRequirement ? 'font-bold text-slate-800' : 'text-slate-400'}`}>
                    {pos.genderRequirement || MISSING_DATA_LABEL}
                  </span>
                </div>

                {/* ۷. تاریخ خالی شدن سمت (قبل از بررسی جانمایی گروه بندی شغل) */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">تاریخ خالی شدن:</span>
                  {pos.occupancyStatus === 'بلاتصدی' ? (
                    <span className={`font-vazir-fd text-xs ${pos.vacantDate ? 'font-bold text-amber-800' : 'text-slate-400'}`}>
                      {pos.vacantDate ? toPersianDigits(pos.vacantDate) : MISSING_DATA_LABEL}
                    </span>
                  ) : pos.occupancyStatus === 'دارای شاغل' ? (
                    <span className="text-slate-400 text-xs font-normal">
                      فاقد موضوعیت (دارای شاغل)
                    </span>
                  ) : (
                    <span className="text-slate-400 text-xs">{MISSING_DATA_LABEL}</span>
                  )}
                </div>

                {/* ۸. بررسی جانمایی گروه‌بندی شغل (بعد از تاریخ خالی شدن سمت) */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">جانمایی شغل:</span>
                  <span className={`text-xs ${pos.jobGroupingReview ? 'font-bold text-slate-800' : 'text-slate-400'}`}>
                    {pos.jobGroupingReview || MISSING_DATA_LABEL}
                  </span>
                </div>

              </div>

              {/* تفکیک مفهومی: مشخصات و وضعیت شاغل سمت */}
              <div className="mt-2.5 pt-2 border-t border-slate-200/70 -mx-3 -mb-3 px-3 py-1.5 bg-slate-50/80 flex items-center justify-between flex-wrap gap-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="text-slate-600 font-medium text-[11px] shrink-0">شاغل کنونی سمت:</span>
                  {pos.occupancyStatus === 'بلاتصدی' ? (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-emerald-800">
                        بلاتصدی (فاقد شاغل فعلی)
                      </span>
                      {pos.vacantReason && (
                        <span className="text-[11px] text-slate-600">
                          | علت بلاسمتی: <strong className="text-slate-800">{pos.vacantReason}</strong>
                        </span>
                      )}
                    </div>
                  ) : pos.occupancyStatus === 'دارای شاغل' ? (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs ${pos.occupantName ? 'font-bold text-slate-900' : 'text-slate-500'}`}>
                        {pos.occupantName || MISSING_DATA_LABEL}
                      </span>
                      {pos.occupantPersonnelCode && (
                        <span className="text-[11px] text-slate-600 font-vazir-fd">
                          | کد پرسنلی: <strong className="text-slate-800">{toPersianDigits(pos.occupantPersonnelCode)}</strong>
                        </span>
                      )}
                      <span className="text-[11px] text-slate-600">
                        | رابطه استخدامی: <strong className="text-slate-800">{pos.employmentType || MISSING_DATA_LABEL}</strong>
                      </span>
                      {pos.occupantPersonalGrade && (
                        <span className="text-[11px] text-slate-600 font-vazir-fd">
                          | پایه شخصی: <strong className="text-slate-800">{formatPositionGrade(pos.occupantPersonalGrade)}</strong>
                        </span>
                      )}
                      <span className="text-[11px] text-slate-600">
                        | تحصیلات شاغل:{' '}
                        <strong className="text-slate-800">
                          {pos.occupantDegreeLevel || MISSING_DATA_LABEL}
                          {pos.occupantFieldOfStudy ? ` (${getFieldTitle(pos.occupantFieldOfStudy)})` : ''}
                        </strong>
                      </span>
                      <span className="text-[11px] text-amber-800 font-vazir-fd">
                        | بازنشستگی: {pos.occupantRetirementDate ? toPersianDigits(pos.occupantRetirementDate) : MISSING_DATA_LABEL}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">{MISSING_DATA_LABEL}</span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 font-medium hidden sm:inline-block">
                  {pos.occupancyStatus === 'دارای شاغل'
                    ? 'سمت دارای تصدی'
                    : pos.occupancyStatus === 'بلاتصدی'
                    ? 'آماده برنامه‌ریزی جذب'
                    : MISSING_DATA_LABEL}
                </span>
              </div>
            </div>
          </div>

          {/* هشدار وضعیت بلوکه ساختار سازمانی */}
          {pos.isOrgStructureBlocked && (
            <div className="bg-rose-50 border border-rose-300 rounded-xl p-4 flex items-start gap-3 text-rose-950 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-rose-200 text-rose-800 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-xs text-rose-900 flex items-center gap-1.5">
                  <span>سمت بلوکه ساختار سازمانی — ثبت درخواست جذب مسدود است</span>
                </h4>
                <p className="text-[11px] text-rose-700 leading-relaxed">
                  طبق تاییدیه ساختار سازمانی، این سمت در وضعیت <strong>«بلوکه»</strong> قرار گرفته است. به دلیل بلوکه بودن سمت، سیستم اجازه ثبت یا ارسال هیچ‌گونه درخواست جذبی را تا زمان رفع مسدودی ساختار نمی‌دهد.
                </p>
              </div>
            </div>
          )}

          {/* Audit History Timeline */}
          {pos.history && pos.history.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <History className="w-4 h-4 text-slate-600" />
                <span>سوابق و تاریخچه اقدامات جذب:</span>
              </h4>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-2">
                {pos.history.map((h, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-[11px] border-b border-slate-200/60 pb-2 last:border-0 last:pb-0">
                    <div className="w-2 h-2 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-slate-700">
                        <span className="font-bold">{h.action}</span>
                        <span className="font-mono text-slate-400">{toPersianDigits(h.date)}</span>
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        اقدام کننده: <span className="font-medium text-slate-700">{h.userName}</span>
                        {h.note && <span> — {h.note}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDetailModalPosition(null)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              بستن
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
