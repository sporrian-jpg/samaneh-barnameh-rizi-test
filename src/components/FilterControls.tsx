import React, { useEffect, useRef, useState, useTransition } from 'react';
import { Search, Filter, RotateCcw, X, Loader2, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RECRUITMENT_PLANS, OccupancyStatus, RecruitmentPlan, OIL_JOB_FAMILIES, IRAN_PROVINCES, GenderRequirement, DEGREE_LEVELS, ALTERNATIVE_DEGREE_LEVELS, REQUEST_STATUSES, RequestStatus } from '../types';
import { OIL_REGIONS, POPULAR_OIL_REGIONS } from '../data/regionsData';
import { toPersianDigits, extractNumericSearchQuery } from '../utils/formatters';

export const FilterControls: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    filterOccupancy,
    setFilterOccupancy,
    filterRecruitmentPlan,
    setFilterRecruitmentPlan,
    filterDegree,
    setFilterDegree,
    filterAlternativeDegree,
    setFilterAlternativeDegree,
    filterJobFamily,
    setFilterJobFamily,
    filterRotational,
    setFilterRotational,
    filterProvince,
    setFilterProvince,
    filterRegion,
    setFilterRegion,
    filterGender,
    setFilterGender,
    filterGrade,
    setFilterGrade,
    filterBlockedStatus,
    setFilterBlockedStatus,
    filterRequestStatus,
    setFilterRequestStatus,
    resetHierarchyFilters,
    resetJobClassificationFilters,
    visiblePositions
  } = useApp();

  const [inputValue, setInputValue] = useState(searchQuery);
  const [isDebouncing, setIsDebouncing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const debounceTimerRef = useRef<number | null>(null);
  const prevSearchQueryRef = useRef(searchQuery);

  // Sync local input only when searchQuery changes externally (e.g., resetAllData)
  useEffect(() => {
    if (prevSearchQueryRef.current !== searchQuery) {
      prevSearchQueryRef.current = searchQuery;
      if (!isDebouncing && debounceTimerRef.current === null) {
        setInputValue(searchQuery);
      }
    }
  }, [searchQuery, isDebouncing]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const commitSearch = (nextVal: string) => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setIsDebouncing(false);
    startTransition(() => {
      setSearchQuery(nextVal);
    });
  };

  const handleSearchChange = (nextVal: string) => {
    setInputValue(nextVal);
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    if (nextVal === searchQuery) {
      setIsDebouncing(false);
      return;
    }

    setIsDebouncing(true);
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      setIsDebouncing(false);
      startTransition(() => {
        setSearchQuery(nextVal);
      });
    }, 220);
  };

  const isSearching = isDebouncing || isPending || inputValue !== searchQuery;
  const hasActiveSearchResult =
    !isSearching && inputValue.trim() !== '' && searchQuery.trim() !== '';

  const isFiltered = 
    inputValue.trim() !== '' ||
    searchQuery.trim() !== '' ||
    filterOccupancy !== 'ALL' ||
    filterBlockedStatus !== 'ALL' ||
    filterRequestStatus !== 'ALL' ||
    filterGrade !== 'ALL' ||
    filterRecruitmentPlan !== 'ALL' ||
    filterDegree !== 'ALL' ||
    filterAlternativeDegree !== 'ALL' ||
    filterJobFamily !== 'ALL' ||
    filterRotational !== 'ALL' ||
    filterProvince !== 'ALL' ||
    filterRegion !== 'ALL' ||
    filterGender !== 'ALL';

  const resetFilters = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setIsDebouncing(false);
    setInputValue('');
    startTransition(() => {
      setSearchQuery('');
      setFilterOccupancy('ALL');
      setFilterBlockedStatus('ALL');
      setFilterRequestStatus('ALL');
      setFilterGrade('ALL');
      setFilterRecruitmentPlan('ALL');
      setFilterDegree('ALL');
      setFilterAlternativeDegree('ALL');
      setFilterJobFamily('ALL');
      setFilterRotational('ALL');
      setFilterProvince('ALL');
      setFilterRegion('ALL');
      setFilterGender('ALL');
      resetHierarchyFilters();
      resetJobClassificationFilters();
    });
  };

  return (
    <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-sm space-y-3">
      {/* Top search & quick counts */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Search Box + Live Status */}
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative w-full sm:w-72 md:w-80">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              dir={extractNumericSearchQuery(inputValue) ? 'ltr' : 'rtl'}
              value={inputValue}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitSearch(inputValue);
                }
              }}
              placeholder="جستجو بر اساس شماره سمت یا عنوان سمت..."
              spellCheck={false}
              className={`w-full pl-12 pr-8 py-1.5 text-xs text-right bg-slate-50 border rounded-lg focus:outline-none focus:ring-2 transition-colors ${
                isSearching
                  ? 'border-sky-400 focus:ring-sky-500/30 focus:border-sky-600'
                  : hasActiveSearchResult
                  ? 'border-emerald-400 focus:ring-emerald-500/30 focus:border-emerald-600'
                  : 'border-slate-200 focus:ring-emerald-500/30 focus:border-emerald-600'
              }`}
            />
            {isSearching && (
              <Loader2
                className="w-3.5 h-3.5 text-sky-600 animate-spin absolute left-7 top-1/2 -translate-y-1/2"
                aria-label="در حال جستجو"
              />
            )}
            {inputValue && (
              <button
                type="button"
                onClick={() => {
                  setInputValue('');
                  commitSearch('');
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                title="پاک کردن عبارت جستجو"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Search Status Indicator */}
          {isSearching && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-200 animate-pulse">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
              <span>در حال جستجو...</span>
            </span>
          )}
          {hasActiveSearchResult && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 font-vazir-fd">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                جستجو تکمیل شد · {toPersianDigits(visiblePositions.length)} نتیجه
              </span>
            </span>
          )}
        </div>

        {/* Action button if filtered */}
        {isFiltered && (
          <div className="flex items-center justify-end gap-2 text-xs text-slate-500">
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>پاکسازی فیلترها</span>
            </button>
          </div>
        )}
      </div>

      {/* Dropdown Filters Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-10 gap-2.5 pt-1 border-t border-slate-100">
        
        {/* Request Status (وضعیت درخواست جذب) */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1 whitespace-nowrap">
            وضعیت درخواست
          </label>
          <select
            value={filterRequestStatus}
            onChange={(e) => setFilterRequestStatus(e.target.value as RequestStatus | 'ALL')}
            className={`w-full py-1.5 px-2.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium ${
              filterRequestStatus !== 'ALL' ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <option value="ALL">همه وضعیت‌ها</option>
            {REQUEST_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        {/* Blocked by Org Structure (بلوکه ساختار سازمانی) */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            بلوکه ساختار سازمانی
          </label>
          <select
            value={filterBlockedStatus}
            onChange={(e) => setFilterBlockedStatus(e.target.value as 'ALL' | 'BLOCKED' | 'UNBLOCKED')}
            className={`w-full py-1.5 px-2.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium ${
              filterBlockedStatus !== 'ALL' ? 'bg-rose-50 border-rose-300 text-rose-900 font-bold' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <option value="ALL">همه وضعیت‌ها</option>
            <option value="BLOCKED">فقط بلوکه ساختار</option>
            <option value="UNBLOCKED">فقط غیربلوکه (مجاز)</option>
          </select>
        </div>

        {/* Gender Requirement (جنسیت مجاز) */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            جنسیت مجاز
          </label>
          <select
            value={filterGender}
            onChange={(e) => setFilterGender(e.target.value as GenderRequirement | 'ALL')}
            className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
          >
            <option value="ALL">همه جنسیت‌ها</option>
            <option value="مرد">مرد</option>
            <option value="زن">زن</option>
            <option value="زن یا مرد">زن یا مرد</option>
          </select>
        </div>

        {/* Job Family */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            خانواده شغلی
          </label>
          <select
            value={filterJobFamily}
            onChange={(e) => setFilterJobFamily(e.target.value)}
            className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
          >
            <option value="ALL">همه خانواده‌ها</option>
            {OIL_JOB_FAMILIES.map((fam) => (
              <option key={fam.familyCode} value={fam.familyCode}>
                کد {fam.familyCode} - {fam.familyName}
              </option>
            ))}
          </select>
        </div>

        {/* Recruitment Plan */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            برنامه جذب
          </label>
          <select
            value={filterRecruitmentPlan}
            onChange={(e) => setFilterRecruitmentPlan(e.target.value as RecruitmentPlan | 'ALL')}
            className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="ALL">همه برنامه‌ها</option>
            {RECRUITMENT_PLANS.map((plan) => (
              <option key={plan} value={plan}>
                {plan}
              </option>
            ))}
          </select>
        </div>

        {/* Base Degree Level (مقطع تحصیلی مبنا) */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1 whitespace-nowrap">
            مقطع تحصیلی مبنا
          </label>
          <select
            value={filterDegree}
            onChange={(e) => setFilterDegree(e.target.value)}
            className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
          >
            <option value="ALL">همه مقاطع مبنا</option>
            {DEGREE_LEVELS.map(deg => (
              <option key={deg} value={deg}>{deg}</option>
            ))}
          </select>
        </div>

        {/* Alternative Degree Level (مقطع تحصیلی جایگزین) */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1 whitespace-nowrap">
            مقطع تحصیلی جایگزین
          </label>
          <select
            value={filterAlternativeDegree}
            onChange={(e) => setFilterAlternativeDegree(e.target.value)}
            className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
          >
            <option value="ALL">همه مقاطع جایگزین</option>
            {ALTERNATIVE_DEGREE_LEVELS.map(alt => (
              <option key={alt} value={alt}>{alt}</option>
            ))}
          </select>
        </div>

        {/* Rotational (اقماری) */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            شرایط اقماری
          </label>
          <select
            value={filterRotational}
            onChange={(e) => setFilterRotational(e.target.value as 'ALL' | 'YES' | 'NO')}
            className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="ALL">همه شرایط</option>
            <option value="YES">اقماری / سکو</option>
            <option value="NO">روزکار اداری</option>
          </select>
        </div>

        {/* Province (استان) */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            استان خدمت
          </label>
          <select
            value={filterProvince}
            onChange={(e) => setFilterProvince(e.target.value)}
            className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="ALL">همه استان‌ها</option>
            {IRAN_PROVINCES.map((prv) => (
              <option key={prv} value={prv}>
                {prv}
              </option>
            ))}
          </select>
        </div>

        {/* Region (منطقه از فایل mantagheh.json) */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            منطقه خدمت
          </label>
          <select
            value={filterRegion}
            onChange={(e) => setFilterRegion(e.target.value)}
            className="w-full py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium truncate"
          >
            <option value="ALL">همه مناطق</option>
            <optgroup label="مناطق پرکاربرد صنعت نفت">
              {POPULAR_OIL_REGIONS.map((reg) => (
                <option key={`pop-${reg.code}-${reg.name}`} value={reg.code}>
                  {reg.name} ({reg.code})
                </option>
              ))}
            </optgroup>
            <optgroup label="سایر مناطق بر اساس فایل سامانه">
              {OIL_REGIONS.filter(r => !POPULAR_OIL_REGIONS.some(p => p.code === r.code && p.name === r.name)).slice(0, 150).map((reg) => (
                <option key={`oth-${reg.code}-${reg.name}`} value={reg.code}>
                  {reg.name} ({reg.code})
                </option>
              ))}
            </optgroup>
          </select>
        </div>

      </div>
    </div>
  );
};
