import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  SendHorizontal, 
  CheckCircle, 
  Clock, 
  MapPin, 
  Building2, 
  Award, 
  GraduationCap, 
  Flame,
  Check,
  AlertTriangle,
  Briefcase,
  MoveHorizontal,
  Lock,
  Maximize2,
  Minimize2,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ChevronsLeft
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Position, COMPANIES, POST_TYPES, MISSING_DATA_LABEL } from '../types';
import { 
  toPersianDigits, 
  getOccupancyBadgeClass, 
  getRecruitmentPlanBadgeClass,
  getRequestStatusBadgeClass,
  getPriorityBadge,
  formatPositionGrade,
  getDecisionAuthority
} from '../utils/formatters';
import { getAvailableApprovalAction, getUserApprovalLevel } from '../utils/approvalWorkflow';

export const PositionTable: React.FC = () => {
  const { 
    positions,
    visiblePositions, 
    isUsingRealData,
    currentUser, 
    setRequestModalPosition, 
    setDetailModalPosition, 
    setIsImportModalOpen,
    updateRequestStatus
  } = useApp();

  const isDeputy = getUserApprovalLevel(currentUser) === 'deputy' || currentUser.role === 'admin';

  // حالت نمایش در صفحه (پیش‌فرض کادر اسکرول برای ثابت ماندن سرستون‌ها)
  const [viewMode, setViewMode] = useState<'full' | 'scroll'>('scroll');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);

  const totalItems = visiblePositions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [visiblePositions]);

  const paginatedPositions = useMemo(() => {
    const startIdx = (safePage - 1) * pageSize;
    return visiblePositions.slice(startIdx, startIdx + pageSize);
  }, [visiblePositions, safePage, pageSize]);

  const pageStartDisplay = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const pageEndDisplay = Math.min(safePage * pageSize, totalItems);

  // Horizontal Drag-to-Scroll implementation
  const scrollRef = useRef<HTMLDivElement>(null);

  const goToPage = (page: number) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(clamped);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  };
  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);
  const dragState = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasMoved: false,
  });

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only drag with primary (left) mouse button
    if (e.button !== 0) return;
    if (!scrollRef.current) return;

    dragState.current = {
      isDown: true,
      startX: e.clientX,
      scrollLeft: scrollRef.current.scrollLeft,
      hasMoved: false,
    };

    const handleWindowMouseMove = (moveEvent: MouseEvent) => {
      if (!dragState.current.isDown || !scrollRef.current) return;
      const dx = moveEvent.clientX - dragState.current.startX;
      if (Math.abs(dx) > 3) {
        if (!dragState.current.hasMoved) {
          dragState.current.hasMoved = true;
          isDraggingRef.current = true;
          setIsDragging(true);
        }
        scrollRef.current.scrollLeft = dragState.current.scrollLeft - dx;
      }
    };

    const handleWindowMouseUp = () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
      if (dragState.current.isDown) {
        dragState.current.isDown = false;
        setTimeout(() => {
          dragState.current.hasMoved = false;
          isDraggingRef.current = false;
          setIsDragging(false);
        }, 50);
      }
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
  };

  const handleClickCapture = (e: React.MouseEvent) => {
    if (isDraggingRef.current || dragState.current.hasMoved) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  if (visiblePositions.length === 0) {
    const isRealEmpty = isUsingRealData && positions.length === 0;
    return (
      <div className="bg-white rounded-xl p-12 text-center border border-slate-200/90 shadow-sm space-y-3">
        <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center text-2xl">
          🔍
        </div>
        <h3 className="text-base font-bold text-slate-800">
          {isRealEmpty ? MISSING_DATA_LABEL : 'هیچ سمتی با این مشخصات یافت نشد'}
        </h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          {isRealEmpty
            ? 'در حال حاضر هیچ فایل اکسل داده‌های واقعی در سامانه بارگذاری نشده است. برای مشاهده و تحلیل، فایل اکسل سازمان و نیروی انسانی را بارگذاری کنید.'
            : 'لطفاً فیلترهای جستجو، وضعیت تصدی یا برنامه جذب را تغییر دهید.'}
        </p>
        {isRealEmpty && isDeputy && (
          <div>
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="px-4 py-2 bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              بارگذاری فایل اکسل واقعی
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
      <div className="bg-slate-50 border-b border-slate-200 px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        {/* سمت راست: عنوان و تعداد سمت‌ها */}
        <div className="flex items-center flex-wrap gap-2 text-slate-700 font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>فهرست سمت‌های سازمانی</span>
          <span className="text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full border border-emerald-200 font-vazir-fd">
            {toPersianDigits(visiblePositions.length)} سمت
          </span>
          {totalItems > pageSize && (
            <span className="text-[11px] text-slate-500 font-vazir-fd">
              (نمایش {toPersianDigits(pageStartDisplay)} تا {toPersianDigits(pageEndDisplay)})
            </span>
          )}
        </div>

        {/* سمت چپ: انتخاب تعداد ردیف در هر صفحه */}
        <div className="flex items-center gap-2">
          <label className="text-[11px] text-slate-500 font-medium">تعداد در صفحه:</label>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              goToPage(1);
            }}
            className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-700 font-vazir-fd focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value={50}>{toPersianDigits(50)}</option>
            <option value={100}>{toPersianDigits(100)}</option>
            <option value={250}>{toPersianDigits(250)}</option>
            <option value={500}>{toPersianDigits(500)}</option>
          </select>
        </div>
      </div>

      <div 
        ref={scrollRef}
        onMouseDown={handleMouseDown}
        onClickCapture={handleClickCapture}
        className={`w-full overflow-x-auto ${
          viewMode === 'full' 
            ? 'max-h-none overflow-y-visible' 
            : 'max-h-[calc(100vh-250px)] min-h-[420px] overflow-y-auto'
        } transition-all relative ${
          isDragging ? 'cursor-grabbing select-none' : ''
        }`}
        style={{ userSelect: isDragging ? 'none' : 'auto' }}
      >
        <table className="w-full text-right border-collapse text-xs table-auto">
          <thead className="sticky top-0 z-20 shadow-md">
            <tr className="bg-slate-900 text-slate-200 border-b border-slate-700 text-[11px] font-bold">
              <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-3 min-w-[170px] w-[22%] border-b border-slate-700 shadow-xs">عنوان و شماره سمت</th>
              <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-1.5 text-center min-w-[48px] w-[6%] whitespace-nowrap border-b border-slate-700 shadow-xs">پایه</th>
              <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-3 min-w-[190px] w-[25%] border-b border-slate-700 shadow-xs">سطوح سازمانی</th>
              <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-2.5 text-center min-w-[130px] w-[15%] border-b border-slate-700 shadow-xs" title="خانواده و زیرخانواده شغلی">
                <div className="inline-flex flex-col items-center">
                  <span>خانواده و زیر خانواده شغلی</span>
                </div>
              </th>
              <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-2.5 min-w-[130px] w-[13%] border-b border-slate-700 shadow-xs">برنامه جذب و مرجع تصمیم‌گیری</th>
              <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-2.5 text-center min-w-[105px] w-[10%] border-b border-slate-700 shadow-xs">وضعیت درخواست</th>
              <th className="sticky top-0 z-20 bg-slate-900 py-3.5 px-2.5 text-center min-w-[115px] w-[11%] border-b border-slate-700 shadow-xs">برنامه‌های تامین نیروی انسانی</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedPositions.map((pos) => {
              const comp = COMPANIES[pos.company];
              const occupancyBadge = getOccupancyBadgeClass(pos.occupancyStatus);
              const planBadge = getRecruitmentPlanBadgeClass(pos.recruitmentPlan);
              const statusBadge = getRequestStatusBadgeClass(pos.requestStatus);
              const priorityBadge = getPriorityBadge(pos.requestPriority);
              const isVacant = pos.occupancyStatus === 'بلاتصدی';
              const isOccupied = pos.occupancyStatus === 'دارای شاغل';

              return (
                <tr key={pos.id} className={`hover:bg-slate-50/90 transition-colors ${
                    isVacant ? 'bg-emerald-50/20' : ''
                  }`}>
                    {/* عنوان و شماره سمت (شماره سمت در قسمت بالای عنوان قرار دارد) */}
                    <td className="py-3 px-3">
                      <div className="flex flex-col items-start gap-1">
                        {/* شماره سمت */}
                        <div className="relative inline-block group">
                          <span 
                            className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md text-xs font-bold font-vazir-fd whitespace-nowrap transition-all shadow-xs cursor-help select-none ${
                              isVacant 
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200 hover:border-emerald-400' 
                                : isOccupied
                                ? 'bg-rose-100 text-rose-800 border border-rose-300 hover:bg-rose-200 hover:border-rose-400'
                                : 'bg-slate-100 text-slate-700 border border-slate-300'
                            }`}
                            title={`وضعیت تصدی: ${pos.occupancyStatus || MISSING_DATA_LABEL}${pos.occupantName ? ` (شاغل: ${pos.occupantName})` : ''}`}
                          >
                            {pos.positionNumber ? toPersianDigits(pos.positionNumber) : MISSING_DATA_LABEL}
                          </span>
                          
                          {/* تولتیپ شناور سریع هنگام بردن موس روی شماره سمت */}
                          <div className="pointer-events-none absolute bottom-full mb-1.5 right-0 hidden group-hover:flex flex-col items-start z-40 whitespace-nowrap drop-shadow-md">
                            <div className="bg-slate-900 text-white text-[11px] py-1.5 px-3 rounded-lg border border-slate-700 text-right font-normal">
                              <span className="font-bold block text-amber-300">
                                وضعیت تصدی: {occupancyBadge.label}
                              </span>
                              {pos.occupantName && (
                                <span className="text-slate-300 text-[10px] block mt-0.5 max-w-[200px] truncate">
                                  شاغل: {pos.occupantName}
                                </span>
                              )}
                              {pos.postType && (
                                <span className="text-purple-300 text-[10px] block mt-0.5">
                                  کد سمت: {toPersianDigits(pos.postType)} ({POST_TYPES.find(p => p.code === pos.postType)?.name || ''})
                                </span>
                              )}
                              <span className="text-[10px] text-slate-300 block mt-0.5">
                                {pos.isOrgStructureBlocked ? '🔒 بلوکه ساختار سازمانی' : '🔓 ساختار غیر بلوکه'}
                              </span>
                            </div>
                            <div className="w-2 h-2 -mt-1 mr-3 bg-slate-900 rotate-45 border-r border-b border-slate-700" />
                          </div>
                        </div>

                        {/* عنوان سمت و نشان‌های وضعیت */}
                        <div className="flex items-center flex-wrap gap-1.5">
                          <div className="relative inline-block group/title">
                            <span 
                              onClick={() => setDetailModalPosition(pos)}
                              className="font-bold text-slate-900 hover:text-emerald-700 cursor-pointer transition-colors duration-150 inline-block border-b border-dashed border-slate-300 hover:border-emerald-600 pb-0.5"
                            >
                              {pos.title || MISSING_DATA_LABEL}
                            </span>

                            {/* تولتیپ شکیل برای نمایش سمت سرپرست */}
                            {pos.supervisorTitle && (
                              <div className="pointer-events-none absolute bottom-full mb-2 right-0 hidden group-hover/title:flex flex-col z-50 whitespace-nowrap drop-shadow-md">
                                <div className="bg-amber-50/95 backdrop-blur-xs text-slate-800 border border-amber-200/90 rounded-xl px-3 py-2 shadow-lg text-right min-w-[210px] max-w-sm">
                                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-800 border-b border-amber-200/70 pb-1 mb-1">
                                    <span className="text-amber-600 text-xs">👔</span>
                                    <span>سمت سرپرست مستقیم:</span>
                                  </div>
                                  <div className="text-xs font-bold text-slate-900 leading-normal">
                                    {pos.supervisorTitle}
                                  </div>
                                </div>
                                <div className="w-2.5 h-2.5 -mt-1.5 mr-4 bg-amber-50/95 rotate-45 border-r border-b border-amber-200/90" />
                              </div>
                            )}
                          </div>

                          {pos.isOrgStructureBlocked && (
                            <span className="text-[10px] bg-rose-100 text-rose-800 border border-rose-300 px-1.5 py-0.2 rounded font-bold inline-flex items-center gap-1" title="بلوکه ساختار سازمانی - ثبت درخواست جذب مسدود است">
                              <Lock className="w-2.5 h-2.5 text-rose-600" />
                              <span>بلوکه ساختار</span>
                            </span>
                          )}

                          {pos.requestPriority === 'فوری' && (
                            <span className="text-[10px] bg-rose-600 text-white px-1.5 py-0.2 rounded font-medium shadow-2xs">
                              فوری
                            </span>
                          )}
                        </div>

                        {/* اطلاعات موقعیت مکانی */}
                        <div className="text-[10px] text-slate-400 flex items-center flex-wrap gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          {!pos.province && !pos.regionName && !pos.location ? (
                            <span className="text-slate-400">{MISSING_DATA_LABEL}</span>
                          ) : (
                            <>
                              {pos.province && (
                                <span className="text-emerald-800 font-semibold bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                                  استان {pos.province}
                                </span>
                              )}
                              {pos.regionName && (
                                <span className="text-blue-800 font-semibold bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200" title={`کد منطقه: ${pos.regionCode}`}>
                                  منطقه {pos.regionName} ({toPersianDigits(pos.regionCode || '')})
                                </span>
                              )}
                              <span>{pos.location || MISSING_DATA_LABEL}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* پایه سمت */}
                    <td className="py-3 px-2 text-center font-vazir-fd font-bold text-slate-800 whitespace-nowrap">
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700 border border-slate-200">
                        {formatPositionGrade(pos.grade)}
                      </span>
                    </td>

                    {/* شرکت و تمام ۵ مرحله سلسله‌مراتب سازمانی */}
                    <td className="py-3 px-3">
                      <div className="flex flex-col gap-1 text-[11px] text-right min-w-[210px] max-w-[270px]">
                        {/* سطح ۱: شرکت / ستاد - فقط برای معاون برنامه‌ریزی نمایش داده می‌شود و برای کاربران شرکت‌ها مخفی است */}
                        {isDeputy && (
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded border shadow-2xs ${comp.bgLight} ${comp.color}`}>
                              {pos.companyName || comp.shortName}
                            </span>
                          </div>
                        )}

                        {/* مراحل ۲ تا ۵ سلسله‌مراتب سازمانی صنعت نفت */}
                        <div className="bg-slate-50/90 p-1.5 rounded-lg border border-slate-200/90 space-y-0.5 text-[10px] leading-tight">
                          <div className="flex items-center gap-1" title={`سطح ۲ (مدیریت / شرکت فرعی): ${pos.management || MISSING_DATA_LABEL}`}>
                            <span className="text-slate-400 font-medium shrink-0">مدیریت:</span>
                            <span className={`truncate ${pos.management ? 'font-semibold text-slate-800' : 'text-slate-400'}`}>{pos.management || MISSING_DATA_LABEL}</span>
                          </div>

                          <div className="flex items-center gap-1" title={`سطح ۳ (سازمان / منطقه): ${pos.organization || MISSING_DATA_LABEL}`}>
                            <span className="text-slate-400 font-medium shrink-0">سازمان:</span>
                            <span className={`truncate ${pos.organization ? 'text-slate-700' : 'text-slate-400'}`}>{pos.organization || MISSING_DATA_LABEL}</span>
                          </div>

                          <div className="flex items-center gap-1" title={`سطح ۴ (سازمان فرعی / اداره): ${pos.subOrganization || MISSING_DATA_LABEL}`}>
                            <span className="text-slate-400 font-medium shrink-0">اداره:</span>
                            <span className={`truncate ${pos.subOrganization ? 'text-slate-700' : 'text-slate-400'}`}>{pos.subOrganization || MISSING_DATA_LABEL}</span>
                          </div>

                          <div className="flex items-center gap-1" title={`سطح ۵ (لایه پنجم چارت سازمانی): ${pos.layer5 || MISSING_DATA_LABEL}`}>
                            <span className="text-slate-400 font-medium shrink-0">لایه ۵:</span>
                            <span className={`truncate ${pos.layer5 ? 'font-semibold text-emerald-800' : 'text-slate-400'}`}>
                              {pos.layer5 || MISSING_DATA_LABEL}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* خانواده و زیرخانواده شغلی */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="inline-flex flex-col items-center">
                        <span
                          className={`text-[11px] font-semibold max-w-[145px] truncate block ${
                            pos.jobFamilyName || pos.jobFamilyCode ? 'text-slate-800' : 'text-slate-400'
                          }`}
                          title={
                            pos.jobFamilyName
                              ? `${pos.jobFamilyName}${pos.jobFamilyCode ? ` (${toPersianDigits(pos.jobFamilyCode)})` : ''}`
                              : pos.jobFamilyCode
                              ? `کد خانواده ${toPersianDigits(pos.jobFamilyCode)}`
                              : MISSING_DATA_LABEL
                          }
                        >
                          {pos.jobFamilyName ||
                            (pos.jobFamilyCode
                              ? `کد خانواده ${toPersianDigits(pos.jobFamilyCode)}`
                              : MISSING_DATA_LABEL)}
                        </span>
                        <span
                          className="text-[10px] text-slate-500 max-w-[145px] truncate block font-vazir-fd mt-0.5"
                          title={`${
                            pos.jobSubFamilyName ||
                            (pos.jobSubFamilyCode
                              ? `کد زیرخانواده ${toPersianDigits(pos.jobSubFamilyCode)}`
                              : MISSING_DATA_LABEL)
                          }${pos.jobLevelCode ? ` - سطح ${toPersianDigits(pos.jobLevelCode)}` : ''}`}
                        >
                          {pos.jobSubFamilyName || pos.jobSubFamilyCode || pos.jobLevelCode
                            ? `${
                                pos.jobSubFamilyName ||
                                (pos.jobSubFamilyCode
                                  ? `کد زیرخانواده ${toPersianDigits(pos.jobSubFamilyCode)}`
                                  : '')
                              }${
                                pos.jobLevelCode
                                  ? `${pos.jobSubFamilyName || pos.jobSubFamilyCode ? ' ' : ''}(سطح ${toPersianDigits(pos.jobLevelCode)})`
                                  : ''
                              }`
                            : MISSING_DATA_LABEL}
                        </span>
                      </div>
                    </td>

                    {/* برنامه جذب و مرجع تصمیم‌گیری */}
                    <td className="py-3 px-3">
                      {pos.isOrgStructureBlocked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg">
                          <Lock className="w-3 h-3 text-rose-600 shrink-0" />
                          <span>فاقد امکان جذب (بلوکه ساختار)</span>
                        </span>
                      ) : (
                        <div className="flex flex-col gap-1.5">
                          {pos.recruitmentPlans && pos.recruitmentPlans.length > 0 ? (
                            <div className="flex flex-col gap-1">
                              {pos.recruitmentPlans.map((pl, pIdx) => {
                                const bCls = getRecruitmentPlanBadgeClass(pl);
                                return (
                                  <span key={pIdx} className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded border ${bCls.bg} border-slate-200 truncate`} title={pl}>
                                    {pl}
                                  </span>
                                );
                              })}
                            </div>
                          ) : pos.recruitmentPlan ? (
                            <span className={`inline-block text-[11px] font-semibold px-2 py-1 rounded-lg border ${planBadge.bg} border-slate-200`}>
                              {pos.recruitmentPlan}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">{MISSING_DATA_LABEL}</span>
                          )}

                          {/* مرجع تصمیم‌گیری */}
                          {(() => {
                            const decision = getDecisionAuthority(pos);
                            return (
                              <div className="flex items-center gap-1 text-[10px] mt-0.5 pt-1 border-t border-slate-200/60 font-semibold">
                                <span className={`px-1.5 py-0.5 rounded border ${decision.badgeClass}`}>
                                  {decision.authority}
                                </span>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </td>

                    {/* وضعیت درخواست جذب */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      {pos.isOrgStructureBlocked ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-1 rounded-lg">
                          <Lock className="w-3 h-3 text-rose-600 shrink-0" />
                          <span>غیرفعال (بلوکه ساختار)</span>
                        </span>
                      ) : (
                        <div className="flex flex-col items-center gap-1">
                          <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusBadge.bg}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                            <span>{pos.requestStatus}</span>
                          </span>
                          {pos.requestDate && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              تاریخ: {toPersianDigits(pos.requestDate)}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* اقدامات و ثبت جذب */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        
                        {/* ثبت یا ویرایش درخواست جذب (For Manager & Admin) */}
                        {pos.isOrgStructureBlocked ? (
                          <button
                            disabled
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 text-slate-400 border border-slate-300 cursor-not-allowed shadow-none"
                            title="این سمت توسط ساختار سازمانی بلوکه شده است و امکان ثبت درخواست جذب برای آن وجود ندارد"
                          >
                            <Lock className="w-3 h-3 text-rose-500" />
                            <span>بلوکه سازمانی</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => setRequestModalPosition(pos)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-600 transition-colors shadow-sm"
                            title="ثبت یا به‌روزرسانی درخواست جذب"
                          >
                            <SendHorizontal className="w-3 h-3" />
                            <span>{pos.requestStatus === 'بدون درخواست' ? 'درخواست جذب' : 'ویرایش درخواست'}</span>
                          </button>
                        )}



                        {/* Role-based 3-stage Approval Action */}
                        {(() => {
                          const approvalAction = getAvailableApprovalAction(pos, currentUser);
                          if (!approvalAction) return null;
                          return (
                            <button
                              onClick={() =>
                                updateRequestStatus(pos.id, approvalAction.nextStatus, approvalAction.historyNote)
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors border border-emerald-300 shadow-2xs"
                              title={approvalAction.tooltip}
                            >
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span>{approvalAction.shortLabel}</span>
                            </button>
                          );
                        })()}
                      </div>
                    </td>

                  </tr>


              );
            })}
          </tbody>
        </table>
      </div>

      {/* Table Footer & Pagination */}
      <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex flex-col lg:flex-row items-center justify-between text-xs text-slate-500 gap-3">
        <div className="flex items-center flex-wrap gap-2.5">
          <div className="font-vazir-fd">
            نمایش{' '}
            <strong className="font-bold text-slate-800">
              {toPersianDigits(pageStartDisplay)} تا {toPersianDigits(pageEndDisplay)}
            </strong>{' '}
            از{' '}
            <strong className="font-bold text-slate-800">
              {toPersianDigits(visiblePositions.length)}
            </strong>{' '}
            سمت سازمانی
          </div>
          <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200 font-semibold inline-flex items-center gap-1 font-vazir-fd">
            <span>صفحه {toPersianDigits(safePage)} از {toPersianDigits(totalPages)}</span>
          </span>
        </div>

        {/* کنترل‌های صفحه‌بندی */}
        {totalPages > 1 && (
          <div className="flex items-center gap-1.5 font-vazir-fd">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => goToPage(1)}
              className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="صفحه اول"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => goToPage(safePage - 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-semibold cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
              <span>قبلی</span>
            </button>
            <span className="px-2.5 py-1 text-[11px] font-bold text-slate-800 bg-white border border-slate-200 rounded-lg">
              {toPersianDigits(safePage)} / {toPersianDigits(totalPages)}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => goToPage(safePage + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-semibold cursor-pointer"
            >
              <span>بعدی</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => goToPage(totalPages)}
              className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="صفحه آخر"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* راهنمای رنگ‌ها */}
        <div className="flex items-center flex-wrap gap-3 text-[11px]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
            <span>شماره سمت سبز: بلاتصدی</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
            <span>شماره سمت قرمز: دارای شاغل</span>
          </span>
          <span className="flex items-center gap-1.5 text-rose-700 font-medium">
            <Lock className="w-3 h-3" />
            <span>بلوکه ساختار سازمانی</span>
          </span>
        </div>
      </div>
    </div>
  );
};
