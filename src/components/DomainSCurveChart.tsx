import React, { useId, useMemo, useState } from 'react';
import { Activity, Layers, TrendingUp, Users } from 'lucide-react';
import { CompanyCode } from '../types';
import { toPersianDigits } from '../utils/formatters';

export interface SCurveCategoryItem {
  key: string;
  label: string;
  shortLabel?: string;
  count: number;
  color: string;
}

export interface SCurveCompanySeries {
  code: CompanyCode;
  name: string;
  shortName: string;
  total: number;
  items: SCurveCategoryItem[];
}

export interface SCurveOverlaySeries {
  label: string;
  color: string;
  total: number;
  items: SCurveCategoryItem[];
}

export interface SCurveSubView {
  id: string;
  label: string;
  chartTitle: string;
  unitLabel: string;
  standardOrderLabel: string;
  insightLabel: string;
  insightValue: string;
  emptyMessage?: string;
  total: number;
  items: SCurveCategoryItem[];
  companySeries?: SCurveCompanySeries[];
  overlaySeries?: SCurveOverlaySeries | null;
}

export interface DomainSCurveChartProps {
  scopeTitle: string;
  subViews: SCurveSubView[];
  selectedCompanyCode: 'ALL' | CompanyCode;
  hasSubsidiaryFilter: boolean;
  isCompanyScoped: boolean;
  hasCustomScopeFilter?: boolean;
  accentColor?: 'teal' | 'indigo' | 'purple' | 'emerald' | 'amber' | 'rose' | 'blue';
}

type OrderMode = 'classic_s' | 'standard';

const COMPANY_SERIES_COLORS: Record<CompanyCode, string> = {
  HQ: '#e11d48',
  NIOC: '#0d9488',
  NIORDC: '#d97706',
  NIGC: '#2563eb',
  NPC: '#7c3aed',
  INDEP: '#0284c7'
};

const ACCENT_THEMES = {
  teal: {
    border: 'border-teal-200/90',
    iconBg: 'bg-teal-50 text-teal-700 border-teal-200',
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
    activeTab: 'bg-white text-teal-800 shadow-2xs border border-teal-200/70',
    stroke: '#0f766e',
    gradStart: '#0d9488',
    gradMid: '#14b8a6',
    insightBg: 'bg-teal-50/70 border-teal-200/80',
    insightText: 'text-teal-700',
    cumBadge: 'text-teal-800 bg-teal-50 border-teal-200'
  },
  indigo: {
    border: 'border-indigo-200/90',
    iconBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    activeTab: 'bg-white text-indigo-800 shadow-2xs border border-indigo-200/70',
    stroke: '#4338ca',
    gradStart: '#4f46e5',
    gradMid: '#6366f1',
    insightBg: 'bg-indigo-50/70 border-indigo-200/80',
    insightText: 'text-indigo-700',
    cumBadge: 'text-indigo-800 bg-indigo-50 border-indigo-200'
  },
  purple: {
    border: 'border-purple-200/90',
    iconBg: 'bg-purple-50 text-purple-700 border-purple-200',
    badge: 'bg-purple-50 text-purple-800 border-purple-200',
    activeTab: 'bg-white text-purple-800 shadow-2xs border border-purple-200/70',
    stroke: '#7e22ce',
    gradStart: '#9333ea',
    gradMid: '#a855f7',
    insightBg: 'bg-purple-50/70 border-purple-200/80',
    insightText: 'text-purple-700',
    cumBadge: 'text-purple-800 bg-purple-50 border-purple-200'
  },
  emerald: {
    border: 'border-emerald-200/90',
    iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    activeTab: 'bg-white text-emerald-800 shadow-2xs border border-emerald-200/70',
    stroke: '#047857',
    gradStart: '#059669',
    gradMid: '#10b981',
    insightBg: 'bg-emerald-50/70 border-emerald-200/80',
    insightText: 'text-emerald-700',
    cumBadge: 'text-emerald-800 bg-emerald-50 border-emerald-200'
  },
  amber: {
    border: 'border-amber-200/90',
    iconBg: 'bg-amber-50 text-amber-700 border-amber-200',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    activeTab: 'bg-white text-amber-800 shadow-2xs border border-amber-200/70',
    stroke: '#b45309',
    gradStart: '#d97706',
    gradMid: '#f59e0b',
    insightBg: 'bg-amber-50/70 border-amber-200/80',
    insightText: 'text-amber-700',
    cumBadge: 'text-amber-800 bg-amber-50 border-amber-200'
  },
  rose: {
    border: 'border-rose-200/90',
    iconBg: 'bg-rose-50 text-rose-700 border-rose-200',
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
    activeTab: 'bg-white text-rose-800 shadow-2xs border border-rose-200/70',
    stroke: '#be123c',
    gradStart: '#e11d48',
    gradMid: '#f43f5e',
    insightBg: 'bg-rose-50/70 border-rose-200/80',
    insightText: 'text-rose-700',
    cumBadge: 'text-rose-800 bg-rose-50 border-rose-200'
  },
  blue: {
    border: 'border-blue-200/90',
    iconBg: 'bg-blue-50 text-blue-700 border-blue-200',
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
    activeTab: 'bg-white text-blue-800 shadow-2xs border border-blue-200/70',
    stroke: '#1d4ed8',
    gradStart: '#2563eb',
    gradMid: '#3b82f6',
    insightBg: 'bg-blue-50/70 border-blue-200/80',
    insightText: 'text-blue-700',
    cumBadge: 'text-blue-800 bg-blue-50 border-blue-200'
  }
} as const;

interface SCurvePoint {
  x: number;
  y: number;
  key: string;
  label: string;
  shortLabel: string;
  count: number;
  percent: number;
  cumulativeCount: number;
  cumulativePercent: number;
  color: string;
  overlayCount?: number;
  overlayCumulativeCount?: number;
  overlayCumulativePercent?: number;
}

function buildMonotoneSvgPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)} L ${points[1].x.toFixed(2)} ${points[1].y.toFixed(2)}`;
  }

  const n = points.length;
  const dx: number[] = [];
  const dy: number[] = [];
  const slopes: number[] = [];

  for (let i = 0; i < n - 1; i++) {
    const dxi = points[i + 1].x - points[i].x;
    const dyi = points[i + 1].y - points[i].y;
    dx.push(dxi);
    dy.push(dyi);
    slopes.push(dxi !== 0 ? dyi / dxi : 0);
  }

  const tangents: number[] = new Array(n).fill(0);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(slopes[i]) < 1e-9) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const alpha = tangents[i] / slopes[i];
      const beta = tangents[i + 1] / slopes[i];
      const norm = Math.hypot(alpha, beta);
      if (norm > 3) {
        const scale = 3 / norm;
        tangents[i] = scale * alpha * slopes[i];
        tangents[i + 1] = scale * beta * slopes[i];
      }
    }
  }

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const stepX = dx[i] / 3;
    const cp1x = points[i].x + stepX;
    const cp1y = points[i].y + tangents[i] * stepX;
    const cp2x = points[i + 1].x - stepX;
    const cp2y = points[i + 1].y - tangents[i + 1] * stepX;
    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${points[i + 1].x.toFixed(2)} ${points[i + 1].y.toFixed(2)}`;
  }
  return path;
}

function orderBellShape(items: SCurveCategoryItem[]): SCurveCategoryItem[] {
  const sortedDesc = [...items].sort((a, b) => b.count - a.count);
  const left: SCurveCategoryItem[] = [];
  const right: SCurveCategoryItem[] = [];

  sortedDesc.forEach((item, idx) => {
    if (idx % 2 === 0) {
      left.unshift(item);
    } else {
      right.push(item);
    }
  });

  return [...left, ...right];
}

function splitLabelLines(text: string, maxChars = 13): string[] {
  if (text.length <= maxChars) return [text];
  const words = text.split(' ');
  if (words.length <= 1) return [text];

  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if ((current + ' ' + w).length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  if (lines.length > 2) {
    return [lines[0], lines.slice(1).join(' ')];
  }
  return lines;
}

export const DomainSCurveChart: React.FC<DomainSCurveChartProps> = ({
  scopeTitle,
  subViews,
  selectedCompanyCode,
  hasSubsidiaryFilter,
  isCompanyScoped,
  hasCustomScopeFilter = false,
  accentColor = 'teal'
}) => {
  const gradId = useId().replace(/:/g, '');
  const theme = ACCENT_THEMES[accentColor];

  const [activeSubViewId, setActiveSubViewId] = useState<string>(subViews[0]?.id || '');
  const [orderMode, setOrderMode] = useState<OrderMode>('classic_s');
  const [showCompanyComparison, setShowCompanyComparison] = useState<boolean>(false);
  const [showOverlayCurve, setShowOverlayCurve] = useState<boolean>(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const activeView = useMemo(() => {
    return subViews.find(v => v.id === activeSubViewId) || subViews[0];
  }, [subViews, activeSubViewId]);

  const orderedItems = useMemo(() => {
    if (!activeView) return [];
    if (orderMode === 'classic_s') {
      return orderBellShape(activeView.items);
    }
    return activeView.items;
  }, [activeView, orderMode]);

  const isDenseAxis = orderedItems.length > 10;
  const hasWrappedLabels = !isDenseAxis && orderedItems.some(i => (i.shortLabel || i.label).length > 13);

  const width = isDenseAxis ? 960 : 880;
  const height = hasWrappedLabels ? 378 : 352;
  const padLeft = 64;
  const padRight = 64;
  const padTop = 30;
  const padBottom = hasWrappedLabels ? 88 : 68;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const {
    mainPoints,
    mainPath,
    areaPath,
    overlayPath,
    overlayPoints,
    maxCount,
    medianStep,
    dominantItem
  } = useMemo(() => {
    if (!activeView) {
      return {
        mainPoints: [],
        mainPath: '',
        areaPath: '',
        overlayPath: '',
        overlayPoints: [],
        maxCount: 1,
        medianStep: null,
        dominantItem: null
      };
    }

    const total = activeView.total;
    const stepCount = Math.max(1, orderedItems.length);
    const maxItemCount = Math.max(1, ...orderedItems.map(i => i.count));
    const overlay = activeView.overlaySeries;
    const overlayMap = new Map<string, number>();
    if (overlay) {
      overlay.items.forEach(item => overlayMap.set(item.key, item.count));
    }

    const pts: SCurvePoint[] = [
      {
        x: padLeft,
        y: padTop + plotH,
        key: '__origin__',
        label: 'مبدأ (۰٪)',
        shortLabel: 'مبدأ',
        count: 0,
        percent: 0,
        cumulativeCount: 0,
        cumulativePercent: 0,
        color: theme.stroke,
        overlayCount: 0,
        overlayCumulativeCount: 0,
        overlayCumulativePercent: 0
      }
    ];

    const ovPts: { x: number; y: number }[] = [{ x: padLeft, y: padTop + plotH }];

    let running = 0;
    let ovRunning = 0;
    let foundMedian: string | null = null;

    orderedItems.forEach((item, idx) => {
      running += item.count;
      const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
      const cumPct = total > 0 ? (running / total) * 100 : 0;
      if (!foundMedian && cumPct >= 50 && item.count > 0) {
        foundMedian = item.label;
      }

      const ovCount = overlay ? (overlayMap.get(item.key) ?? 0) : 0;
      ovRunning += ovCount;
      const ovCumPct = overlay && overlay.total > 0 ? (ovRunning / overlay.total) * 100 : 0;

      const x = padLeft + ((idx + 1) / stepCount) * plotW;
      const y = padTop + plotH - (cumPct / 100) * plotH;
      const ovY = padTop + plotH - (ovCumPct / 100) * plotH;

      pts.push({
        x,
        y,
        key: item.key,
        label: item.label,
        shortLabel: item.shortLabel || item.label,
        count: item.count,
        percent: pct,
        cumulativeCount: running,
        cumulativePercent: Math.round(cumPct * 10) / 10,
        color: item.color,
        overlayCount: ovCount,
        overlayCumulativeCount: ovRunning,
        overlayCumulativePercent: Math.round(ovCumPct * 10) / 10
      });

      if (overlay && overlay.total > 0) {
        ovPts.push({ x, y: ovY });
      }
    });

    const curve = buildMonotoneSvgPath(pts);
    const lastPt = pts[pts.length - 1];
    const firstPt = pts[0];
    const area = `${curve} L ${lastPt.x.toFixed(2)} ${(padTop + plotH).toFixed(2)} L ${firstPt.x.toFixed(2)} ${(padTop + plotH).toFixed(2)} Z`;

    const ovCurve = overlay && overlay.total > 0 && showOverlayCurve ? buildMonotoneSvgPath(ovPts) : '';
    const sortedTop = [...activeView.items].sort((a, b) => b.count - a.count)[0];

    return {
      mainPoints: pts,
      mainPath: curve,
      areaPath: area,
      overlayPath: ovCurve,
      overlayPoints: overlay && overlay.total > 0 && showOverlayCurve ? ovPts : [],
      maxCount: maxItemCount,
      medianStep: foundMedian,
      dominantItem: sortedTop && sortedTop.count > 0 ? sortedTop : null
    };
  }, [activeView, orderedItems, plotW, plotH, padTop, theme.stroke, showOverlayCurve]);

  const canCompareCompanies =
    !isCompanyScoped &&
    selectedCompanyCode === 'ALL' &&
    !hasSubsidiaryFilter &&
    !hasCustomScopeFilter &&
    Boolean(activeView?.companySeries && activeView.companySeries.length > 0);

  const companyOverlayPaths = useMemo(() => {
    if (!showCompanyComparison || !canCompareCompanies || !activeView?.companySeries) {
      return [];
    }
    const orderedKeys = orderedItems.map(i => i.key);
    const stepCount = Math.max(1, orderedKeys.length);

    return activeView.companySeries.map(comp => {
      const pts: { x: number; y: number }[] = [{ x: padLeft, y: padTop + plotH }];
      let running = 0;
      orderedKeys.forEach((key, idx) => {
        const found = comp.items.find(e => e.key === key);
        running += found ? found.count : 0;
        const cumPct = comp.total > 0 ? (running / comp.total) * 100 : 0;
        pts.push({
          x: padLeft + ((idx + 1) / stepCount) * plotW,
          y: padTop + plotH - (cumPct / 100) * plotH
        });
      });
      return {
        code: comp.code,
        shortName: comp.shortName,
        color: COMPANY_SERIES_COLORS[comp.code],
        total: comp.total,
        path: buildMonotoneSvgPath(pts)
      };
    });
  }, [showCompanyComparison, canCompareCompanies, activeView, orderedItems, plotW, plotH, padTop]);

  if (!activeView) return null;

  const activePoint = hoveredIdx !== null ? mainPoints[hoveredIdx] : null;
  const hasOverlay = Boolean(activeView.overlaySeries && activeView.overlaySeries.total > 0);

  return (
    <div className={`bg-white rounded-2xl border ${theme.border} p-4 sm:p-5 shadow-xs space-y-4`}>
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${theme.iconBg}`}>
            <Activity className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2 flex-wrap">
              <span>{activeView.chartTitle}</span>
              <span className={`text-[11px] font-vazir-fd px-2 py-0.5 rounded-md border font-bold ${theme.badge}`}>
                {toPersianDigits(activeView.total)} {activeView.unitLabel}
              </span>
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              محدوده نمایش: <strong className="text-slate-700">{scopeTitle}</strong> — روند تجمعی از ۰٪ تا ۱۰۰٪
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasOverlay && activeView.overlaySeries && (
            <button
              type="button"
              onClick={() => setShowOverlayCurve(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                showOverlayCurve
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: activeView.overlaySeries.color }}
              />
              <span>مقایسه با {activeView.overlaySeries.label}</span>
            </button>
          )}

          {canCompareCompanies && (
            <button
              type="button"
              onClick={() => setShowCompanyComparison(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                showCompanyComparison
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>مقایسه منحنی شرکت‌های اصلی</span>
            </button>
          )}

          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
            <button
              type="button"
              onClick={() => setOrderMode('classic_s')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                orderMode === 'classic_s' ? theme.activeTab : 'text-slate-600 hover:text-slate-900'
              }`}
              title="چیدمان متقارن برای نمایش شکل استاندارد منحنی S (کمترین فراوانی در ابتدا و انتها و بیشترین فراوانی در مرکز)"
            >
              منحنی S کلاسیک
            </button>
            <button
              type="button"
              onClick={() => setOrderMode('standard')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                orderMode === 'standard' ? theme.activeTab : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {activeView.standardOrderLabel}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-view switcher when section has multiple analytical dimensions */}
      {subViews.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-50/90 p-2 rounded-xl border border-slate-200/80">
          <span className="text-[11px] font-bold text-slate-500 px-1.5">نمایش منحنی بر اساس:</span>
          {subViews.map(sv => {
            const isActive = sv.id === activeView.id;
            return (
              <button
                key={sv.id}
                type="button"
                onClick={() => {
                  setActiveSubViewId(sv.id);
                  setHoveredIdx(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{sv.label}</span>
                <span className={`text-[10px] font-vazir-fd px-1.5 rounded ${
                  isActive ? 'bg-slate-800 text-amber-300' : 'bg-slate-100 text-slate-600'
                }`}>
                  {toPersianDigits(sv.total)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {activeView.total === 0 || orderedItems.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
          {activeView.emptyMessage || 'در این محدوده سازمانی، داده‌ای برای ترسیم نمودار S-Curve ثبت نشده است.'}
        </div>
      ) : (
        <>
          {/* Interactive Hover Readout Bar */}
          <div className="bg-slate-50/90 border border-slate-200/80 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            {activePoint && activePoint.key !== '__origin__' ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activePoint.color }}
                  />
                  <span className="font-bold text-slate-900 truncate">{activePoint.label}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 font-vazir-fd text-[11px]">
                  <span className="text-slate-600">
                    فراوانی منفرد: <strong className="text-slate-900 font-bold">{toPersianDigits(activePoint.count)} {activeView.unitLabel}</strong> ({toPersianDigits(activePoint.percent)}٪)
                  </span>
                  <span className={`px-2 py-0.5 rounded-md border ${theme.cumBadge}`}>
                    نقطه روی منحنی S (تجمعی): <strong className="font-bold">{toPersianDigits(activePoint.cumulativeCount)} {activeView.unitLabel}</strong> ({toPersianDigits(activePoint.cumulativePercent)}٪)
                  </span>
                  {hasOverlay && showOverlayCurve && activeView.overlaySeries && (
                    <span
                      className="px-2 py-0.5 rounded-md border bg-white text-slate-800"
                      style={{ borderColor: activeView.overlaySeries.color }}
                    >
                      {activeView.overlaySeries.label}: <strong className="font-bold">{toPersianDigits(activePoint.overlayCount || 0)}</strong> (تجمعی: {toPersianDigits(activePoint.overlayCumulativePercent || 0)}٪)
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between w-full gap-2 text-[11px] text-slate-500">
                <span>برای مشاهده جزئیات دقیق تعداد منفرد و درصد تجمعی روی منحنی S، نشانگر را روی هر نقطه یا ستون ببرید.</span>
                <div className="flex flex-wrap items-center gap-3 font-medium">
                  <span className="inline-flex items-center gap-1.5 text-slate-800">
                    <span className="w-3.5 h-0.5 rounded-full inline-block" style={{ backgroundColor: theme.stroke }} />
                    <span>منحنی S تجمعی (٪)</span>
                  </span>
                  {hasOverlay && showOverlayCurve && activeView.overlaySeries && (
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <span
                        className="w-3.5 h-0.5 inline-block border-t-2 border-dashed"
                        style={{ borderColor: activeView.overlaySeries.color }}
                      />
                      <span>{activeView.overlaySeries.label}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <span
                      className="w-2.5 h-2.5 rounded-xs inline-block border"
                      style={{ backgroundColor: `${theme.gradStart}33`, borderColor: `${theme.gradStart}66` }}
                    />
                    <span>فراوانی منفرد هر دسته</span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* S-Curve SVG Chart */}
          <div className="w-full overflow-x-auto">
            <div className={isDenseAxis ? 'min-w-[740px]' : 'min-w-[640px]'}>
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={activeView.chartTitle}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <defs>
                  <linearGradient id={`scurve-grad-${gradId}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={theme.gradStart} stopOpacity="0.22" />
                    <stop offset="70%" stopColor={theme.gradMid} stopOpacity="0.07" />
                    <stop offset="100%" stopColor={theme.gradMid} stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines (0%, 25%, 50%, 75%, 100%) */}
                {[0, 25, 50, 75, 100].map(pct => {
                  const y = padTop + plotH - (pct / 100) * plotH;
                  const cumCountAtPct = Math.round((pct / 100) * activeView.total);
                  const isMedian = pct === 50;
                  return (
                    <g key={pct}>
                      <line
                        x1={padLeft}
                        y1={y}
                        x2={width - padRight}
                        y2={y}
                        stroke={isMedian ? '#f59e0b' : '#e2e8f0'}
                        strokeWidth={isMedian ? 1.2 : 1}
                        strokeDasharray={isMedian ? '5 4' : pct === 0 ? undefined : '3 3'}
                      />
                      <text
                        x={padLeft - 10}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="11"
                        fontWeight={isMedian ? '700' : '500'}
                        fill={isMedian ? '#b45309' : '#64748b'}
                        className="font-vazir-fd"
                      >
                        {toPersianDigits(pct)}٪
                      </text>
                      <text
                        x={width - padRight + 10}
                        y={y + 4}
                        textAnchor="start"
                        fontSize="10.5"
                        fontWeight="500"
                        fill="#64748b"
                        className="font-vazir-fd"
                      >
                        {toPersianDigits(cumCountAtPct)} {activeView.unitLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Axis Titles */}
                <text
                  x={padLeft - 10}
                  y={14}
                  textAnchor="end"
                  fontSize="10.5"
                  fontWeight="700"
                  fill={theme.stroke}
                >
                  درصد تجمعی
                </text>
                <text
                  x={width - padRight + 10}
                  y={14}
                  textAnchor="start"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="#475569"
                >
                  تعداد تجمعی
                </text>

                {/* Subtle Vertical Frequency Bars */}
                {mainPoints.slice(1).map((pt, idx) => {
                  const pointIdx = idx + 1;
                  const barW = Math.min(44, (plotW / mainPoints.length) * 0.46);
                  const barH = maxCount > 0 ? (pt.count / maxCount) * (plotH * 0.72) : 0;
                  const barY = padTop + plotH - barH;
                  const isHovered = hoveredIdx === pointIdx;

                  return (
                    <g
                      key={pt.key}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(pointIdx)}
                    >
                      {isHovered && (
                        <line
                          x1={pt.x}
                          y1={padTop}
                          x2={pt.x}
                          y2={padTop + plotH}
                          stroke={theme.stroke}
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                          opacity="0.65"
                        />
                      )}

                      <rect
                        x={pt.x - plotW / mainPoints.length / 2}
                        y={padTop}
                        width={plotW / mainPoints.length}
                        height={plotH + 55}
                        fill="transparent"
                      />

                      {pt.count > 0 && (
                        <rect
                          x={pt.x - barW / 2}
                          y={barY}
                          width={barW}
                          height={barH}
                          rx="5"
                          fill={pt.color}
                          fillOpacity={isHovered ? 0.28 : 0.14}
                          stroke={pt.color}
                          strokeOpacity={isHovered ? 0.65 : 0.3}
                          strokeWidth="1"
                          className="transition-all duration-150"
                        />
                      )}

                      <text
                        x={pt.x}
                        y={Math.min(padTop + plotH - 8, barY - 6)}
                        textAnchor="middle"
                        fontSize={isDenseAxis ? '9' : '10'}
                        fontWeight="700"
                        fill={pt.count > 0 ? '#334155' : '#94a3b8'}
                        className="font-vazir-fd"
                      >
                        {toPersianDigits(pt.count)}
                      </text>
                    </g>
                  );
                })}

                {/* Area Fill under Main S-Curve */}
                <path d={areaPath} fill={`url(#scurve-grad-${gradId})`} pointerEvents="none" />

                {/* Optional Company Comparison S-Curves */}
                {companyOverlayPaths.map(series => (
                  <path
                    key={series.code}
                    d={series.path}
                    fill="none"
                    stroke={series.color}
                    strokeWidth="2"
                    strokeDasharray="6 3"
                    strokeLinecap="round"
                    opacity="0.78"
                    pointerEvents="none"
                  />
                ))}

                {/* Optional Secondary Domain Overlay S-Curve */}
                {overlayPath && activeView.overlaySeries && (
                  <>
                    <path
                      d={overlayPath}
                      fill="none"
                      stroke={activeView.overlaySeries.color}
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                      strokeLinecap="round"
                      opacity="0.9"
                      pointerEvents="none"
                    />
                    {overlayPoints.slice(1).map((ovPt, i) => (
                      <circle
                        key={`ov-${i}`}
                        cx={ovPt.x}
                        cy={ovPt.y}
                        r={hoveredIdx === i + 1 ? 5 : 3.5}
                        fill="#ffffff"
                        stroke={activeView.overlaySeries!.color}
                        strokeWidth="2"
                        pointerEvents="none"
                      />
                    ))}
                  </>
                )}

                {/* Main Smooth S-Curve */}
                <path
                  d={mainPath}
                  fill="none"
                  stroke={theme.stroke}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pointerEvents="none"
                />

                {/* Data Points & X-Axis Labels */}
                {mainPoints.map((pt, idx) => {
                  const isOrigin = idx === 0;
                  const isHovered = hoveredIdx === idx;
                  const lines = isOrigin ? [pt.shortLabel] : splitLabelLines(pt.shortLabel, isDenseAxis ? 8 : 13);

                  return (
                    <g
                      key={pt.key}
                      className={isOrigin ? undefined : 'cursor-pointer'}
                      onMouseEnter={() => {
                        if (!isOrigin) setHoveredIdx(idx);
                      }}
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isOrigin ? 4 : isHovered ? 7 : isDenseAxis ? 4 : 5}
                        fill={isHovered ? pt.color : '#ffffff'}
                        stroke={isOrigin ? theme.stroke : pt.color}
                        strokeWidth={isHovered ? 3 : 2.2}
                        className="transition-all duration-150"
                      />

                      {!isOrigin && (!isDenseAxis || isHovered || idx % 2 === 1) && (
                        <text
                          x={pt.x}
                          y={Math.max(padTop + 12, pt.y - 12)}
                          textAnchor="middle"
                          fontSize={isDenseAxis ? '9' : '10.5'}
                          fontWeight="800"
                          fill={isHovered ? '#0f172a' : theme.stroke}
                          className="font-vazir-fd"
                        >
                          {toPersianDigits(pt.cumulativePercent)}٪
                        </text>
                      )}

                      <text
                        x={pt.x}
                        y={padTop + plotH + 20}
                        textAnchor="middle"
                        fontSize={isDenseAxis ? '9.5' : orderedItems.length > 6 ? '10' : '11'}
                        fontWeight={isHovered ? '800' : isOrigin ? '500' : '700'}
                        fill={isHovered ? theme.stroke : isOrigin ? '#94a3b8' : '#1e293b'}
                      >
                        {lines.map((line, lIdx) => (
                          <tspan key={lIdx} x={pt.x} dy={lIdx === 0 ? 0 : 13}>
                            {line}
                          </tspan>
                        ))}
                      </text>

                      {!isOrigin && (
                        <text
                          x={pt.x}
                          y={padTop + plotH + (lines.length > 1 ? 50 : 38)}
                          textAnchor="middle"
                          fontSize={isDenseAxis ? '8.5' : '9.5'}
                          fontWeight="500"
                          fill="#64748b"
                          className="font-vazir-fd"
                        >
                          {isDenseAxis ? `${toPersianDigits(pt.percent)}٪` : `سهم: ${toPersianDigits(pt.percent)}٪`}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Company Comparison Legend */}
          {companyOverlayPaths.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-4 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-4 h-0.5 inline-block" style={{ backgroundColor: theme.stroke }} />
                <span>کل صنعت نفت (منحنی اصلی)</span>
              </span>
              {companyOverlayPaths.map(series => (
                <span key={series.code} className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                  <span
                    className="w-4 h-0.5 inline-block border-t-2 border-dashed"
                    style={{ borderColor: series.color }}
                  />
                  <span>{series.shortName}</span>
                  <span className="text-[10px] text-slate-400 font-vazir-fd">
                    ({toPersianDigits(series.total)})
                  </span>
                </span>
              ))}
            </div>
          )}

          {/* Bottom Summary Insights Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className={`p-3 rounded-xl border flex items-center gap-2.5 ${theme.insightBg}`}>
              <Users className={`w-4 h-4 shrink-0 ${theme.insightText}`} />
              <div className="min-w-0">
                <div className={`text-[10px] font-semibold ${theme.insightText}`}>بیشترین فراوانی</div>
                <div className="text-xs font-bold text-slate-900 truncate mt-0.5" title={dominantItem?.label}>
                  {dominantItem
                    ? `${dominantItem.label} (${toPersianDigits(dominantItem.count)} ${activeView.unitLabel})`
                    : '—'}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-center gap-2.5">
              <TrendingUp className="w-4 h-4 text-amber-700 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-amber-800">نقطه عطف میانه (۵۰٪ تجمعی)</div>
                <div className="text-xs font-bold text-slate-900 truncate mt-0.5" title={medianStep || undefined}>
                  {medianStep || '—'}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
              <Activity className="w-4 h-4 text-slate-700 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-600">{activeView.insightLabel}</div>
                <div className="text-xs font-bold text-slate-900 font-vazir-fd mt-0.5 truncate">
                  {activeView.insightValue}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
