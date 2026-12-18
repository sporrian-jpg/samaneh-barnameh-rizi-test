import React from 'react';
import { useApp } from '../context/AppContext';
import { toPersianDigits } from '../utils/formatters';
import { COMPANIES } from '../types';

export const StatsOverview: React.FC = () => {
  const { positions, visiblePositions, currentUser, selectedCompanyTab } = useApp();

  const allPositionsTotal =
    currentUser.role === 'manager' && currentUser.company
      ? positions.filter(p => p.company === currentUser.company).length
      : positions.length;

  const visibleTotal = visiblePositions.length;
  const occupied = visiblePositions.filter(p => p.occupancyStatus === 'دارای شاغل').length;
  const vacant = visiblePositions.filter(p => p.occupancyStatus === 'بلاتصدی').length;
  const blocked = visiblePositions.filter(p => p.isOrgStructureBlocked).length;
  const withActiveRequest = visiblePositions.filter(p => p.requestStatus !== 'بدون درخواست').length;
  
  const occupiedRate = visibleTotal > 0 ? Math.round((occupied / visibleTotal) * 100) : 0;
  const vacancyRate = visibleTotal > 0 ? Math.round((vacant / visibleTotal) * 100) : 0;

  const entityTitle = currentUser.role === 'manager' && currentUser.company
    ? COMPANIES[currentUser.company].name
    : selectedCompanyTab !== 'ALL'
    ? COMPANIES[selectedCompanyTab].name
    : 'چهار شرکت اصلی و ستاد وزارت نفت';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-l from-slate-900 to-slate-800 text-white px-4 py-2.5 rounded-xl border border-slate-700 shadow-sm">
      <div className="flex items-center gap-2 text-xs sm:text-sm">
        <span className="font-bold text-amber-300">{entityTitle}</span>
      </div>
      <div className="text-xs text-slate-300 flex items-center flex-wrap gap-3">
        <span>کل سمت‌ها: <strong className="text-blue-300 font-vazir-fd font-bold">{toPersianDigits(allPositionsTotal)}</strong></span>
        <span>دارای شاغل: <strong className="text-emerald-400 font-vazir-fd font-bold">{toPersianDigits(occupied)} ({toPersianDigits(occupiedRate)}٪)</strong></span>
        <span>بلاتصدی: <strong className="text-rose-400 font-vazir-fd font-bold">{toPersianDigits(vacant)} ({toPersianDigits(vacancyRate)}٪)</strong></span>
        <span>بلوکه ساختار: <strong className="text-rose-400 font-vazir-fd font-bold">{toPersianDigits(blocked)}</strong></span>
        <span>درخواست‌های فعال جذب: <strong className="text-amber-400 font-vazir-fd font-bold">{toPersianDigits(withActiveRequest)}</strong></span>
      </div>
    </div>
  );
};
