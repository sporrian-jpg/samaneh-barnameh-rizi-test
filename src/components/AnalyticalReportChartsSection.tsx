import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Clock,
  GitBranch,
  GraduationCap,
  Layers,
  PieChart,
  TrendingUp
} from 'lucide-react';
import { formatPositionGrade, toPersianDigits } from '../utils/formatters';

export interface AnalyticalChartsData {
  total: number;
  occupied: number;
  vacant: number;
  occupiedPct: number;
  vacantPct: number;
  occHealthyCount: number;
  nearRetirementCount: number;
  vacantWithReqCount: number;
  vacantWithoutReqCount: number;
  gradeMatch: number;
  gradePersonalHigher: number;
  gradePersonalLower: number;
  gradeComparedTotal: number;
  degreeMatch: number;
  degreeOccupantHigher: number;
  degreeOccupantLower: number;
  degreeComparedTotal: number;
  gradeComparisonRows: { grade: string; posCount: number; personalCount: number }[];
  degreeComparisonRows: { degree: string; posCount: number; occCount: number }[];
  topPosGrade?: [string, number];
  topPersonalGrade?: [string, number];
  topPosDegree?: [string, number];
  topOccDegree?: [string, number];
  companyRows: {
    code: string;
    name: string;
    shortName: string;
    total: number;
    occupied: number;
    vacant: number;
    nearRet: number;
  }[];
  familyRows: {
    code: string;
    name: string;
    total: number;
    occupied: number;
    vacant: number;
  }[];
  genderCounts: { male: number; female: number; missing: number };
  ageGenderRows: {
    key: string;
    label: string;
    male: number;
    female: number;
    missing: number;
    total: number;
  }[];
  serviceBracketRows: {
    key: string;
    label: string;
    count: number;
  }[];
  avgAge: number | null;
  avgServiceYears: number | null;
}

interface DonutSlice {
  key: string;
  label: string;
  value: number;
  pct: number;
  color: string;
  dotClass: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function describeDonutArc(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z'
  ].join(' ');
}

export const AnalyticalReportChartsSection: React.FC<{ data: AnalyticalChartsData }> = ({ data }) => {
  const canShowCompanyBreakdown = data.companyRows.length > 1;
  const [distributionView, setDistributionView] = useState<'company' | 'family'>(
    canShowCompanyBreakdown ? 'company' : 'family'
  );
  const [hoveredGrade, setHoveredGrade] = useState<string | null>(null);
  const [hoveredDegree, setHoveredDegree] = useState<string | null>(null);
  const [hoveredSliceKey, setHoveredSliceKey] = useState<string | null>(null);
  const [hoveredAgeKey, setHoveredAgeKey] = useState<string | null>(null);
  const [hoveredServiceKey, setHoveredServiceKey] = useState<string | null>(null);

  const effectiveDistView =
    distributionView === 'company' && !canShowCompanyBreakdown ? 'family' : distributionView;

  // 1. Donut Chart Data
  const donutSlices = useMemo<DonutSlice[]>(() => {
    const raw: Omit<DonutSlice, 'pct'>[] = [
      {
        key: 'occ_healthy',
        label: 'شاغل (پایدار)',
        value: data.occHealthyCount,
        color: '#059669',
        dotClass: 'bg-emerald-600'
      },
      {
        key: 'occ_near_ret',
        label: 'شاغل (آستانه بازنشستگی)',
        value: data.nearRetirementCount,
        color: '#d97706',
        dotClass: 'bg-amber-600'
      },
      {
        key: 'vac_req',
        label: 'بلاتصدی (دارای درخواست فعال)',
        value: data.vacantWithReqCount,
        color: '#4f46e5',
        dotClass: 'bg-indigo-600'
      },
      {
        key: 'vac_no_req',
        label: 'بلاتصدی (فاقد درخواست)',
        value: data.vacantWithoutReqCount,
        color: '#e11d48',
        dotClass: 'bg-rose-600'
      }
    ];

    return raw
      .filter(s => s.value > 0)
      .map(s => ({
        ...s,
        pct: data.total > 0 ? Math.round((s.value / data.total) * 100) : 0
      }));
  }, [data]);

  const donutGeometry = useMemo(() => {
    const cx = 195;
    const cy = 112;
    const outerR = 72;
    const innerR = 41;
    let currentAngle = 0;

    const rawSlices = donutSlices.map(slice => {
      const sweep = data.total > 0 ? (slice.value / data.total) * 360 : 0;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sweep;
      const midAngle = startAngle + sweep / 2;
      currentAngle = endAngle;

      const isFullCircle = sweep >= 359.9;
      const innerMidR = (outerR + innerR) / 2;
      const innerPoint = polarToCartesian(cx, cy, innerMidR, midAngle);
      const edgePoint = polarToCartesian(cx, cy, outerR + 3, midAngle);
      const kneePoint = polarToCartesian(cx, cy, outerR + 18, midAngle);
      const isRightSide = kneePoint.x >= cx;
      const labelX = isRightSide ? kneePoint.x + 14 : kneePoint.x - 14;

      return {
        ...slice,
        startAngle,
        endAngle,
        midAngle,
        sweep,
        isFullCircle,
        innerPoint,
        edgePoint,
        kneePoint,
        isRightSide,
        labelX,
        labelY: kneePoint.y,
        path: isFullCircle ? '' : describeDonutArc(cx, cy, outerR, innerR, startAngle, endAngle)
      };
    });

    const spreadSide = (items: typeof rawSlices) => {
      const sorted = [...items].sort((a, b) => a.labelY - b.labelY);
      const minGap = 18;
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].labelY - sorted[i - 1].labelY < minGap) {
          sorted[i].labelY = sorted[i - 1].labelY + minGap;
        }
      }
      for (let i = sorted.length - 1; i >= 0; i--) {
        if (sorted[i].labelY > 208) {
          sorted[i].labelY = 208;
        }
        if (i > 0 && sorted[i].labelY - sorted[i - 1].labelY < minGap) {
          sorted[i - 1].labelY = Math.max(16, sorted[i].labelY - minGap);
        }
      }
    };

    spreadSide(rawSlices.filter(s => s.isRightSide));
    spreadSide(rawSlices.filter(s => !s.isRightSide));

    return rawSlices;
  }, [donutSlices, data.total]);

  // 2. Grade Chart Geometry
  const gradeChartRows = data.gradeComparisonRows;
  const maxGradeCount = useMemo(() => {
    const m = Math.max(
      1,
      ...gradeChartRows.map(r => Math.max(r.posCount, r.personalCount))
    );
    return m;
  }, [gradeChartRows]);

  // 3. Degree Chart Geometry
  const degreeChartRows = data.degreeComparisonRows;
  const maxDegreeCount = useMemo(() => {
    return Math.max(
      1,
      ...degreeChartRows.map(r => Math.max(r.posCount, r.occCount))
    );
  }, [degreeChartRows]);

  // 4. Distribution Rows (Company or Top Families)
  const distributionRows = useMemo(() => {
    if (effectiveDistView === 'company') {
      return [...data.companyRows]
        .sort((a, b) => b.total - a.total)
        .map(r => ({
          key: r.code,
          label: r.shortName,
          fullName: r.name,
          total: r.total,
          occupied: r.occupied,
          vacant: r.vacant
        }));
    }

    const sortedFamilies = [...data.familyRows].sort((a, b) => b.total - a.total);
    const top7 = sortedFamilies.slice(0, 7);
    const rest = sortedFamilies.slice(7);
    const result = top7.map(f => ({
      key: f.code,
      label: f.name,
      fullName: f.name,
      total: f.total,
      occupied: f.occupied,
      vacant: f.vacant
    }));

    if (rest.length > 0) {
      const restTotal = rest.reduce((s, r) => s + r.total, 0);
      const restOcc = rest.reduce((s, r) => s + r.occupied, 0);
      const restVac = rest.reduce((s, r) => s + r.vacant, 0);
      result.push({
        key: 'other_families',
        label: `سایر خانواده‌ها (${toPersianDigits(rest.length)})`,
        fullName: 'سایر خانواده‌های شغلی',
        total: restTotal,
        occupied: restOcc,
        vacant: restVac
      });
    }
    return result;
  }, [effectiveDistView, data.companyRows, data.familyRows]);

  const maxDistTotal = useMemo(
    () => Math.max(1, ...distributionRows.map(r => r.total)),
    [distributionRows]
  );

  // 5. Age x Gender Chart Geometry
  const ageGenderChartRows = data.ageGenderRows;
  const maxAgeGenderCount = useMemo(
    () =>
      Math.max(
        1,
        ...ageGenderChartRows.map(r => Math.max(r.male, r.female))
      ),
    [ageGenderChartRows]
  );

  // 6. Service Tenure Chart Geometry
  const serviceChartRows = data.serviceBracketRows;
  const maxServiceCount = useMemo(
    () => Math.max(1, ...serviceChartRows.map(r => r.count)),
    [serviceChartRows]
  );

  // Dynamic Chart-Based Interpretations
  const donutInterpretation = useMemo(() => {
    const retShareOfOcc =
      data.occupied > 0 ? Math.round((data.nearRetirementCount / data.occupied) * 100) : 0;
    const vacCoveragePct =
      data.vacant > 0 ? Math.round((data.vacantWithReqCount / data.vacant) * 100) : 0;

    return `بر اساس نمودار وضعیت تصدی، ${toPersianDigits(data.occupiedPct)}٪ از سمت‌ها (${toPersianDigits(
      data.occupied
    )} سمت) دارای شاغل و ${toPersianDigits(data.vacantPct)}٪ (${toPersianDigits(
      data.vacant
    )} سمت) بلاتصدی است. از میان شاغلین، ${toPersianDigits(
      data.nearRetirementCount
    )} نفر (${toPersianDigits(retShareOfOcc)}٪ شاغلین) در آستانه بازنشستگی هستند که نیازمند برنامه‌ریزی جایگزینی پیش از خروج است.${
      data.vacant > 0
        ? ` همچنین در بخش سمت‌های بلاتصدی، ${toPersianDigits(
            vacCoveragePct
          )}٪ (${toPersianDigits(data.vacantWithReqCount)} سمت) دارای درخواست فعال جذب بوده و ${toPersianDigits(
            data.vacantWithoutReqCount
          )} سمت هنوز وارد چرخه درخواست نشده است.`
        : ' در این برش سمت بلاتصدی وجود ندارد.'
    }`;
  }, [data]);

  const gradeInterpretation = useMemo(() => {
    if (gradeChartRows.length === 0) {
      return 'داده‌ای برای ترسیم توزیع پایه سازمانی و پایه شخصی در این برش ثبت نشده است.';
    }
    const matchPct =
      data.gradeComparedTotal > 0
        ? Math.round((data.gradeMatch / data.gradeComparedTotal) * 100)
        : 0;
    const posLead = data.topPosGrade
      ? `بیشترین تراکم سمت‌ها در پایه ${formatPositionGrade(data.topPosGrade[0])} (${toPersianDigits(
          data.topPosGrade[1]
        )} سمت)`
      : '';
    const perLead = data.topPersonalGrade
      ? ` و بیشترین تمرکز پایه شخصی شاغلین در پایه ${formatPositionGrade(
          data.topPersonalGrade[0]
        )} (${toPersianDigits(data.topPersonalGrade[1])} نفر)`
      : '';

    const balanceNote =
      data.gradeComparedTotal === 0
        ? 'اطلاعات مقایسه‌ای پایه شخصی برای شاغلین این برش موجود نیست.'
        : data.gradePersonalHigher > data.gradePersonalLower
        ? `انطباق دقیق پایه برابر با ${toPersianDigits(matchPct)}٪ است و غلبه ستون پایه شخصی در رده‌های بالاتر (${toPersianDigits(
            data.gradePersonalHigher
          )} نفر بالاتر در برابر ${toPersianDigits(
            data.gradePersonalLower
          )} نفر پایین‌تر) نشان‌دهنده ظرفیت آماده برای انتصاب و ارتقای جایگاه است.`
        : data.gradePersonalLower > data.gradePersonalHigher
        ? `انطباق دقیق پایه ${toPersianDigits(matchPct)}٪ است و تراکم بیشتر شاغلین با پایه شخصی پایین‌تر از سمت (${toPersianDigits(
            data.gradePersonalLower
          )} نفر در برابر ${toPersianDigits(
            data.gradePersonalHigher
          )} نفر بالاتر) ضرورت تسریع مسیر ارتقای پایه را نشان می‌دهد.`
        : `انطباق دقیق پایه برابر با ${toPersianDigits(matchPct)}٪ بوده و توزیع انحراف مثبت و منفی متعادل است.`;

    return `مطابق نمودار ستونی پایه‌ها، ${posLead}${perLead} مشاهده می‌شود. ${balanceNote}`;
  }, [data, gradeChartRows.length]);

  const degreeInterpretation = useMemo(() => {
    const matchPct =
      data.degreeComparedTotal > 0
        ? Math.round((data.degreeMatch / data.degreeComparedTotal) * 100)
        : 0;
    const reqPeak = data.topPosDegree
      ? `سقف نیاز ساختاری سمت‌ها در مقطع «${data.topPosDegree[0]}» (${toPersianDigits(
          data.topPosDegree[1]
        )} سمت)`
      : '';
    const occPeak = data.topOccDegree
      ? ` و مقطع غالب شاغلین «${data.topOccDegree[0]}» (${toPersianDigits(
          data.topOccDegree[1]
        )} نفر)`
      : '';

    if (data.degreeComparedTotal === 0) {
      return `در نمودار سطح تحصیلات، ${reqPeak} قرار دارد اما داده مقایسه‌ای برای مدرک شاغلین ثبت نشده است.`;
    }

    return `مطابق نمودار مقایسه‌ای تحصیلات، ${reqPeak}${occPeak} است. نرخ انطباق دقیق مدرک با مبنای سمت ${toPersianDigits(
      matchPct
    )}٪ می‌باشد؛ ضمن آن‌که ${toPersianDigits(
      data.degreeOccupantHigher
    )} شاغل دارای مدرک بالاتر از نیاز سمت (سرمایه علمی مازاد) و ${toPersianDigits(
      data.degreeOccupantLower
    )} شاغل دارای مدرک پایین‌تر از مقطع مبنا هستند.`;
  }, [data]);

  const distributionInterpretation = useMemo(() => {
    if (distributionRows.length === 0) {
      return 'داده‌ای برای نمایش توزیع در این محور موجود نیست.';
    }
    const topItem = distributionRows[0];
    const topSharePct = data.total > 0 ? Math.round((topItem.total / data.total) * 100) : 0;
    const highestVac = [...distributionRows]
      .filter(r => r.total > 0)
      .sort((a, b) => b.vacant / b.total - a.vacant / a.total)[0];
    const highestVacPct =
      highestVac && highestVac.total > 0
        ? Math.round((highestVac.vacant / highestVac.total) * 100)
        : 0;

    const unitNoun = effectiveDistView === 'company' ? 'شرکت' : 'خانواده شغلی';

    return `بر اساس نمودار توزیع، بیشترین حجم سمت‌ها در ${unitNoun} «${topItem.fullName}» با ${toPersianDigits(
      topItem.total
    )} سمت (${toPersianDigits(topSharePct)}٪ کل برش، شامل ${toPersianDigits(
      topItem.occupied
    )} شاغل و ${toPersianDigits(topItem.vacant)} بلاتصدی) متمرکز است.${
      highestVac && highestVac.vacant > 0
        ? ` بیشترین نرخ بلاتصدی نیز در «${highestVac.fullName}» با ${toPersianDigits(
            highestVacPct
          )}٪ (${toPersianDigits(highestVac.vacant)} سمت بلاتصدی) دیده می‌شود.`
        : ' تمامی بخش‌های این نمودار دارای پوشش کامل تصدی هستند.'
    }`;
  }, [distributionRows, data.total, effectiveDistView]);

  const ageGenderInterpretation = useMemo(() => {
    const knownGenderTotal = data.genderCounts.male + data.genderCounts.female;
    if (data.occupied === 0 || (knownGenderTotal === 0 && ageGenderChartRows.every(r => r.total === 0))) {
      return 'در این برش شاغلی با اطلاعات ثبت‌شده سن و جنسیت وجود ندارد.';
    }
    const malePct =
      knownGenderTotal > 0 ? Math.round((data.genderCounts.male / knownGenderTotal) * 100) : 0;
    const femalePct = knownGenderTotal > 0 ? 100 - malePct : 0;

    const validAgeRows = ageGenderChartRows.filter(r => r.key !== 'MISSING' && r.total > 0);
    const peakAgeRow = [...validAgeRows].sort((a, b) => b.total - a.total)[0];
    const peakSharePct =
      peakAgeRow && data.occupied > 0 ? Math.round((peakAgeRow.total / data.occupied) * 100) : 0;

    const avgAgeText =
      data.avgAge !== null ? ` میانگین سنی شاغلین برابر با ${toPersianDigits(data.avgAge)} سال است.` : '';
    const peakText = peakAgeRow
      ? ` بیشترین تراکم سنی در بازه «${peakAgeRow.label}» با ${toPersianDigits(peakAgeRow.total)} نفر (${toPersianDigits(
          peakSharePct
        )}٪ شاغلین) دیده می‌شود.`
      : '';

    return `بر اساس نمودار سن و جنسیت شاغلین، از میان ${toPersianDigits(knownGenderTotal)} شاغل دارای جنسیت مشخص، ${toPersianDigits(
      data.genderCounts.male
    )} نفر (${toPersianDigits(malePct)}٪) مرد و ${toPersianDigits(
      data.genderCounts.female
    )} نفر (${toPersianDigits(femalePct)}٪) زن هستند.${peakText}${avgAgeText}`;
  }, [data.occupied, data.genderCounts, data.avgAge, ageGenderChartRows]);

  const serviceInterpretation = useMemo(() => {
    const validRows = serviceChartRows.filter(r => r.key !== 'MISSING' && r.count > 0);
    if (data.occupied === 0 || validRows.length === 0) {
      return 'در این برش داده‌ای برای توزیع سابقه خدمت شاغلین ثبت نشده است.';
    }
    const knownTotal = validRows.reduce((s, r) => s + r.count, 0);
    const peakRow = [...validRows].sort((a, b) => b.count - a.count)[0];
    const peakPct = knownTotal > 0 ? Math.round((peakRow.count / knownTotal) * 100) : 0;
    const seniorCount = validRows
      .filter(r => r.key === '21_29' || r.key === '30_PLUS')
      .reduce((s, r) => s + r.count, 0);
    const seniorPct = knownTotal > 0 ? Math.round((seniorCount / knownTotal) * 100) : 0;
    const avgSvcText =
      data.avgServiceYears !== null
        ? ` میانگین سابقه خدمت شاغلین ${toPersianDigits(data.avgServiceYears)} سال است.`
        : '';

    return `مطابق نمودار سابقه خدمت، بیشترین فراوانی در بازه «${peakRow.label}» با ${toPersianDigits(
      peakRow.count
    )} نفر (${toPersianDigits(peakPct)}٪ شاغلین دارای سابقه مشخص) قرار دارد.${avgSvcText} همچنین ${toPersianDigits(
      seniorCount
    )} شاغل (${toPersianDigits(seniorPct)}٪) دارای بیش از ۲۰ سال سابقه خدمت هستند که نیازمند برنامه‌ریزی انتقال تجربه و جانشین‌پروری است.`;
  }, [data.occupied, data.avgServiceYears, serviceChartRows]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <PieChart className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              گزارش نمودار و تفسیر مبتنی بر نمودار
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5">
              نمایش مقادیر و درصدها به‌صورت مستقیم روی نمودارها همراه با تحلیل اختصاصی هر نمودار
            </p>
          </div>
        </div>
      </div>

      {/* 2x2 Analytical Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* CHART 1: Occupancy & Risk Donut */}
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/30 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h5 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
              <span>ساختار تصدی، ریسک بازنشستگی و پوشش جذب</span>
            </h5>
            <span className="text-[11px] font-vazir-fd tabular-nums text-slate-500 font-semibold">
              کل: {toPersianDigits(data.total)} سمت
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-100 p-3" dir="ltr">
            <svg
              viewBox="0 0 390 224"
              className="w-full h-56 select-none overflow-visible"
              role="img"
              aria-label="نمودار دایره‌ای وضعیت تصدی و ریسک بازنشستگی"
            >
              {/* Center Hole Total */}
              <text
                x="195"
                y="107"
                textAnchor="middle"
                className="font-vazir-fd fill-slate-900 text-[18px] font-extrabold"
              >
                {toPersianDigits(data.total)}
              </text>
              <text
                x="195"
                y="124"
                textAnchor="middle"
                className="font-vazir-fd fill-slate-500 text-[10px] font-semibold"
              >
                کل سمت‌ها
              </text>

              {donutGeometry.map(slice => {
                const isHovered = hoveredSliceKey === slice.key;
                return (
                  <g
                    key={slice.key}
                    onMouseEnter={() => setHoveredSliceKey(slice.key)}
                    onMouseLeave={() => setHoveredSliceKey(null)}
                    className="cursor-pointer transition-opacity"
                    opacity={hoveredSliceKey && !isHovered ? 0.55 : 1}
                  >
                    {slice.isFullCircle ? (
                      <>
                        <circle cx={195} cy={112} r={72} fill={slice.color} />
                        <circle cx={195} cy={112} r={41} fill="#ffffff" />
                      </>
                    ) : (
                      <path
                        d={slice.path}
                        fill={slice.color}
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    )}

                    {/* Percentage inside thick donut ring if >= 10% */}
                    {slice.pct >= 10 && (
                      <text
                        x={slice.innerPoint.x}
                        y={slice.innerPoint.y + 3.5}
                        textAnchor="middle"
                        className="font-vazir-fd fill-white text-[10px] font-extrabold pointer-events-none"
                      >
                        {toPersianDigits(slice.pct)}٪
                      </text>
                    )}

                    {/* Callout connector + external exact count & pct directly on chart */}
                    <polyline
                      points={`${slice.edgePoint.x.toFixed(1)},${slice.edgePoint.y.toFixed(1)} ${slice.kneePoint.x.toFixed(1)},${slice.labelY.toFixed(1)} ${slice.labelX.toFixed(1)},${slice.labelY.toFixed(1)}`}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={1.3}
                      strokeOpacity={0.75}
                    />
                    <circle
                      cx={slice.labelX}
                      cy={slice.labelY}
                      r={2.5}
                      fill={slice.color}
                    />
                    <text
                      x={slice.isRightSide ? slice.labelX + 5 : slice.labelX - 5}
                      y={slice.labelY + 3.5}
                      textAnchor={slice.isRightSide ? 'start' : 'end'}
                      className="font-vazir-fd fill-slate-800 text-[10.5px] font-bold"
                    >
                      {toPersianDigits(slice.value)} ({toPersianDigits(slice.pct)}٪)
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Compact Legend */}
            <div dir="rtl" className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px] font-vazir-fd tabular-nums">
              {donutSlices.map(s => (
                <div
                  key={s.key}
                  onMouseEnter={() => setHoveredSliceKey(s.key)}
                  onMouseLeave={() => setHoveredSliceKey(null)}
                  className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg transition-colors ${
                    hoveredSliceKey === s.key ? 'bg-slate-100' : 'bg-slate-50/70'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0 text-slate-700">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${s.dotClass}`} />
                    <span className="truncate">{s.label}</span>
                  </span>
                  <span className="font-bold text-slate-900 shrink-0">
                    {toPersianDigits(s.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-indigo-100/90 p-3 text-xs leading-6 text-slate-700">
            <span className="font-bold text-indigo-900 ml-1">تفسیر مبتنی بر نمودار:</span>
            <span className="font-vazir-fd">{donutInterpretation}</span>
          </div>
        </div>

        {/* CHART 2: Position Grade vs Personal Grade Grouped Bar Chart */}
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/30 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h5 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-600" />
              <span>مقایسه پایه سازمانی سمت و پایه شخصی شاغل</span>
            </h5>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" />
                پایه سمت سازمانی
              </span>
              <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
                پایه شخصی شاغل
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-100 p-3">
            {gradeChartRows.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                داده‌ای برای ترسیم نمودار پایه وجود ندارد
              </div>
            ) : (
              (() => {
                const svgW = Math.max(540, gradeChartRows.length * 52 + 50);
                const svgH = 235;
                const padL = 36;
                const padR = 16;
                const padT = 26;
                const padB = 42;
                const plotW = svgW - padL - padR;
                const plotH = svgH - padT - padB;
                const groupW = plotW / gradeChartRows.length;
                const barW = Math.min(18, Math.max(10, groupW * 0.32));

                return (
                  <div className="overflow-x-auto" dir="ltr">
                    <svg
                      viewBox={`0 0 ${svgW} ${svgH}`}
                      className="w-full min-w-[460px] h-56 select-none"
                      role="img"
                      aria-label="نمودار ستونی مقایسه پایه سازمانی سمت و پایه شخصی شاغل"
                    >
                      {/* Horizontal Grid Lines */}
                      {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                        const y = padT + plotH - ratio * plotH;
                        const tickVal = Math.round(maxGradeCount * ratio);
                        return (
                          <g key={ratio}>
                            <line
                              x1={padL}
                              y1={y}
                              x2={svgW - padR}
                              y2={y}
                              stroke={ratio === 0 ? '#cbd5e1' : '#f1f5f9'}
                              strokeDasharray={ratio === 0 ? undefined : '3 3'}
                            />
                            <text
                              x={padL - 6}
                              y={y + 3.5}
                              textAnchor="end"
                              className="font-vazir-fd fill-slate-400 text-[9.5px]"
                            >
                              {toPersianDigits(tickVal)}
                            </text>
                          </g>
                        );
                      })}

                      {/* Bars + Direct On-Chart Numbers */}
                      {gradeChartRows.map((row, idx) => {
                        const centerX = padL + idx * groupW + groupW / 2;
                        const posH = (row.posCount / maxGradeCount) * plotH;
                        const perH = (row.personalCount / maxGradeCount) * plotH;
                        const posX = centerX - barW - 1.5;
                        const perX = centerX + 1.5;
                        const posY = padT + plotH - posH;
                        const perY = padT + plotH - perH;
                        const isHovered = hoveredGrade === row.grade;

                        return (
                          <g
                            key={row.grade}
                            onMouseEnter={() => setHoveredGrade(row.grade)}
                            onMouseLeave={() => setHoveredGrade(null)}
                            className="cursor-pointer"
                          >
                            {isHovered && (
                              <rect
                                x={padL + idx * groupW + 2}
                                y={padT - 18}
                                width={groupW - 4}
                                height={plotH + 22}
                                rx={6}
                                fill="#f8fafc"
                              />
                            )}

                            {/* Position Grade Bar */}
                            <rect
                              x={posX}
                              y={posY}
                              width={barW}
                              height={Math.max(posH, row.posCount > 0 ? 3 : 0)}
                              rx={3}
                              fill={isHovered ? '#1d4ed8' : '#2563eb'}
                            />
                            {row.posCount > 0 && (
                              <text
                                x={posX + barW / 2}
                                y={posY - 5}
                                textAnchor="middle"
                                className="font-vazir-fd fill-blue-700 text-[9.5px] font-bold"
                              >
                                {toPersianDigits(row.posCount)}
                              </text>
                            )}

                            {/* Personal Grade Bar */}
                            <rect
                              x={perX}
                              y={perY}
                              width={barW}
                              height={Math.max(perH, row.personalCount > 0 ? 3 : 0)}
                              rx={3}
                              fill={isHovered ? '#047857' : '#059669'}
                            />
                            {row.personalCount > 0 && (
                              <text
                                x={perX + barW / 2}
                                y={perY - 5}
                                textAnchor="middle"
                                className="font-vazir-fd fill-emerald-700 text-[9.5px] font-bold"
                              >
                                {toPersianDigits(row.personalCount)}
                              </text>
                            )}

                            {/* X-Axis Grade Label */}
                            <text
                              x={centerX}
                              y={padT + plotH + 17}
                              textAnchor="middle"
                              className="font-vazir-fd fill-slate-700 text-[10px] font-bold"
                            >
                              {formatPositionGrade(row.grade)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                );
              })()
            )}
          </div>

          <div className="rounded-xl bg-white border border-blue-100/90 p-3 text-xs leading-6 text-slate-700">
            <span className="font-bold text-blue-900 ml-1">تفسیر مبتنی بر نمودار:</span>
            <span className="font-vazir-fd">{gradeInterpretation}</span>
          </div>
        </div>

        {/* CHART 3: Degree Level Comparison Grouped Column Chart */}
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/30 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h5 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-violet-600" />
              <span>مقایسه سطح تحصیلات مبنای سمت و مدرک شاغلین</span>
            </h5>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-xs bg-violet-600" />
                مبنای سمت
              </span>
              <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-xs bg-teal-600" />
                مدرک شاغلین
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-100 p-3">
            {(() => {
              const svgW = 560;
              const svgH = 235;
              const padL = 36;
              const padR = 16;
              const padT = 30;
              const padB = 40;
              const plotW = svgW - padL - padR;
              const plotH = svgH - padT - padB;
              const groupW = plotW / degreeChartRows.length;
              const barW = 28;

              return (
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  direction="ltr"
                  className="w-full h-56 select-none"
                  role="img"
                  aria-label="نمودار مقایسه سطح تحصیلات سمت و مدرک شاغلین"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                    const y = padT + plotH - ratio * plotH;
                    const tickVal = Math.round(maxDegreeCount * ratio);
                    return (
                      <g key={ratio}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={svgW - padR}
                          y2={y}
                          stroke={ratio === 0 ? '#cbd5e1' : '#f1f5f9'}
                          strokeDasharray={ratio === 0 ? undefined : '3 3'}
                        />
                        <text
                          x={padL - 6}
                          y={y + 3.5}
                          textAnchor="end"
                          className="font-vazir-fd fill-slate-400 text-[9.5px]"
                        >
                          {toPersianDigits(tickVal)}
                        </text>
                      </g>
                    );
                  })}

                  {degreeChartRows.map((row, idx) => {
                    const centerX = padL + idx * groupW + groupW / 2;
                    const posH = (row.posCount / maxDegreeCount) * plotH;
                    const occH = (row.occCount / maxDegreeCount) * plotH;
                    const posX = centerX - barW - 3;
                    const occX = centerX + 3;
                    const posY = padT + plotH - posH;
                    const occY = padT + plotH - occH;
                    const posPct = data.total > 0 ? Math.round((row.posCount / data.total) * 100) : 0;
                    const occPct = data.occupied > 0 ? Math.round((row.occCount / data.occupied) * 100) : 0;
                    const isHovered = hoveredDegree === row.degree;

                    return (
                      <g
                        key={row.degree}
                        onMouseEnter={() => setHoveredDegree(row.degree)}
                        onMouseLeave={() => setHoveredDegree(null)}
                        className="cursor-pointer"
                      >
                        {isHovered && (
                          <rect
                            x={padL + idx * groupW + 4}
                            y={padT - 20}
                            width={groupW - 8}
                            height={plotH + 24}
                            rx={8}
                            fill="#f8fafc"
                          />
                        )}

                        {/* Required Degree Bar */}
                        <rect
                          x={posX}
                          y={posY}
                          width={barW}
                          height={Math.max(posH, row.posCount > 0 ? 3 : 0)}
                          rx={4}
                          fill={isHovered ? '#6d28d9' : '#7c3aed'}
                        />
                        {row.posCount > 0 && (
                          <text
                            x={posX + barW / 2}
                            y={posY - 5}
                            textAnchor="middle"
                            className="font-vazir-fd fill-violet-700 text-[9.5px] font-bold"
                          >
                            {toPersianDigits(row.posCount)}
                          </text>
                        )}
                        {posH >= 22 && (
                          <text
                            x={posX + barW / 2}
                            y={posY + 14}
                            textAnchor="middle"
                            className="font-vazir-fd fill-white text-[9px] font-bold pointer-events-none"
                          >
                            {toPersianDigits(posPct)}٪
                          </text>
                        )}

                        {/* Occupant Degree Bar */}
                        <rect
                          x={occX}
                          y={occY}
                          width={barW}
                          height={Math.max(occH, row.occCount > 0 ? 3 : 0)}
                          rx={4}
                          fill={isHovered ? '#0f766e' : '#0d9488'}
                        />
                        {row.occCount > 0 && (
                          <text
                            x={occX + barW / 2}
                            y={occY - 5}
                            textAnchor="middle"
                            className="font-vazir-fd fill-teal-700 text-[9.5px] font-bold"
                          >
                            {toPersianDigits(row.occCount)}
                          </text>
                        )}
                        {occH >= 22 && (
                          <text
                            x={occX + barW / 2}
                            y={occY + 14}
                            textAnchor="middle"
                            className="font-vazir-fd fill-white text-[9px] font-bold pointer-events-none"
                          >
                            {toPersianDigits(occPct)}٪
                          </text>
                        )}

                        {/* Degree Label */}
                        <text
                          x={centerX}
                          y={padT + plotH + 18}
                          textAnchor="middle"
                          className="font-vazir-fd fill-slate-800 text-[10.5px] font-bold"
                        >
                          {row.degree}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              );
            })()}
          </div>

          <div className="rounded-xl bg-white border border-emerald-100/90 p-3 text-xs leading-6 text-slate-700">
            <span className="font-bold text-emerald-900 ml-1">تفسیر مبتنی بر نمودار:</span>
            <span className="font-vazir-fd">{degreeInterpretation}</span>
          </div>
        </div>

        {/* CHART 4: Stacked Horizontal Bar Chart (Company or Job Family) */}
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/30 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h5 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              {effectiveDistView === 'company' ? (
                <Building2 className="w-3.5 h-3.5 text-slate-700" />
              ) : (
                <GitBranch className="w-3.5 h-3.5 text-amber-600" />
              )}
              <span>
                {effectiveDistView === 'company'
                  ? 'توزیع سمت‌ها و وضعیت تصدی به تفکیک شرکت'
                  : 'توزیع سمت‌ها و وضعیت تصدی در خانواده‌های شغلی'}
              </span>
            </h5>

            <div className="flex items-center gap-2 flex-wrap">
              {canShowCompanyBreakdown && (
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setDistributionView('company')}
                    className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                      effectiveDistView === 'company'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    شرکت‌ها
                  </button>
                  <button
                    type="button"
                    onClick={() => setDistributionView('family')}
                    className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                      effectiveDistView === 'family'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    خانواده‌های شغلی
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-100 p-3 space-y-2.5">
            <div className="flex items-center justify-end gap-3 text-[11px] pb-1 border-b border-slate-100">
              <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
                دارای شاغل
              </span>
              <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />
                بلاتصدی
              </span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pl-1">
              {distributionRows.map(row => {
                const trackMaxW = 240;
                const barTotalW = (row.total / maxDistTotal) * trackMaxW;
                const occW = row.total > 0 ? (row.occupied / row.total) * barTotalW : 0;
                const vacW = Math.max(0, barTotalW - occW);
                const sharePct = data.total > 0 ? Math.round((row.total / data.total) * 100) : 0;

                return (
                  <div key={row.key} className="flex items-center gap-2.5">
                    <div
                      className="w-32 sm:w-36 shrink-0 text-[11px] font-bold text-slate-800 truncate text-right"
                      title={row.fullName}
                    >
                      {row.label}
                    </div>

                    <svg
                      viewBox="0 0 365 24"
                      direction="ltr"
                      className="flex-1 h-6 min-w-[200px]"
                      role="img"
                      aria-label={`${row.fullName}: ${row.total} سمت`}
                    >
                      {/* Background Track */}
                      <rect
                        x={0}
                        y={2}
                        width={trackMaxW}
                        height={20}
                        rx={5}
                        fill="#f8fafc"
                      />

                      {/* Occupied Segment (right-aligned or left-aligned inside LTR track; start from left 0 so label goes cleanly after bar!) */}
                      {occW > 0 && (
                        <rect
                          x={0}
                          y={2}
                          width={occW}
                          height={20}
                          rx={vacW > 0 ? 0 : 5}
                          fill="#059669"
                        />
                      )}
                      {occW >= 24 && (
                        <text
                          x={occW / 2}
                          y={15.5}
                          textAnchor="middle"
                          className="font-vazir-fd fill-white text-[9.5px] font-bold"
                        >
                          {toPersianDigits(row.occupied)}
                        </text>
                      )}

                      {/* Vacant Segment */}
                      {vacW > 0 && (
                        <rect
                          x={occW}
                          y={2}
                          width={vacW}
                          height={20}
                          rx={4}
                          fill="#f43f5e"
                        />
                      )}
                      {vacW >= 22 && (
                        <text
                          x={occW + vacW / 2}
                          y={15.5}
                          textAnchor="middle"
                          className="font-vazir-fd fill-white text-[9.5px] font-bold"
                        >
                          {toPersianDigits(row.vacant)}
                        </text>
                      )}

                      {/* Direct Total + Share Label right next to bar */}
                      <text
                        x={Math.max(barTotalW + 8, 8)}
                        y={15.5}
                        textAnchor="start"
                        className="font-vazir-fd fill-slate-800 text-[10px] font-bold"
                      >
                        {toPersianDigits(row.total)} ({toPersianDigits(sharePct)}٪)
                      </text>
                    </svg>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-amber-100/90 p-3 text-xs leading-6 text-slate-700">
            <span className="font-bold text-amber-900 ml-1">تفسیر مبتنی بر نمودار:</span>
            <span className="font-vazir-fd">{distributionInterpretation}</span>
          </div>
        </div>

        {/* CHART 5: Occupant Age Brackets x Gender Grouped Bar Chart */}
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/30 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h5 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-600" />
              <span>توزیع سنی شاغلین به تفکیک جنسیت</span>
              {data.avgAge !== null && (
                <span className="text-[10.5px] font-vazir-fd tabular-nums font-semibold text-slate-500">
                  (میانگین: {toPersianDigits(data.avgAge)} سال)
                </span>
              )}
            </h5>
            <div className="flex items-center gap-3 text-[11px] font-vazir-fd tabular-nums">
              <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-xs bg-sky-600" />
                مرد ({toPersianDigits(data.genderCounts.male)})
              </span>
              <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                <span className="w-2.5 h-2.5 rounded-xs bg-pink-600" />
                زن ({toPersianDigits(data.genderCounts.female)})
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-100 p-3">
            {ageGenderChartRows.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                داده‌ای برای ترسیم نمودار سن و جنسیت وجود ندارد
              </div>
            ) : (
              (() => {
                const svgW = Math.max(540, ageGenderChartRows.length * 86 + 56);
                const svgH = 235;
                const padL = 36;
                const padR = 16;
                const padT = 30;
                const padB = 42;
                const plotW = svgW - padL - padR;
                const plotH = svgH - padT - padB;
                const groupW = plotW / ageGenderChartRows.length;
                const barW = Math.min(26, Math.max(14, groupW * 0.3));

                return (
                  <div className="overflow-x-auto" dir="ltr">
                    <svg
                      viewBox={`0 0 ${svgW} ${svgH}`}
                      className="w-full min-w-[440px] h-56 select-none"
                      role="img"
                      aria-label="نمودار توزیع سنی شاغلین به تفکیک جنسیت"
                    >
                      {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                        const y = padT + plotH - ratio * plotH;
                        const tickVal = Math.round(maxAgeGenderCount * ratio);
                        return (
                          <g key={ratio}>
                            <line
                              x1={padL}
                              y1={y}
                              x2={svgW - padR}
                              y2={y}
                              stroke={ratio === 0 ? '#cbd5e1' : '#f1f5f9'}
                              strokeDasharray={ratio === 0 ? undefined : '3 3'}
                            />
                            <text
                              x={padL - 6}
                              y={y + 3.5}
                              textAnchor="end"
                              className="font-vazir-fd fill-slate-400 text-[9.5px]"
                            >
                              {toPersianDigits(tickVal)}
                            </text>
                          </g>
                        );
                      })}

                      {ageGenderChartRows.map((row, idx) => {
                        const centerX = padL + idx * groupW + groupW / 2;
                        const maleH = (row.male / maxAgeGenderCount) * plotH;
                        const femaleH = (row.female / maxAgeGenderCount) * plotH;
                        const maleX = centerX - barW - 2.5;
                        const femaleX = centerX + 2.5;
                        const maleY = padT + plotH - maleH;
                        const femaleY = padT + plotH - femaleH;
                        const isHovered = hoveredAgeKey === row.key;

                        return (
                          <g
                            key={row.key}
                            onMouseEnter={() => setHoveredAgeKey(row.key)}
                            onMouseLeave={() => setHoveredAgeKey(null)}
                            className="cursor-pointer"
                          >
                            {isHovered && (
                              <rect
                                x={padL + idx * groupW + 4}
                                y={padT - 20}
                                width={groupW - 8}
                                height={plotH + 24}
                                rx={8}
                                fill="#f8fafc"
                              />
                            )}

                            <rect
                              x={maleX}
                              y={maleY}
                              width={barW}
                              height={Math.max(maleH, row.male > 0 ? 3 : 0)}
                              rx={4}
                              fill={isHovered ? '#0369a1' : '#0284c7'}
                            />
                            {row.male > 0 && (
                              <text
                                x={maleX + barW / 2}
                                y={maleY - 5}
                                textAnchor="middle"
                                className="font-vazir-fd fill-sky-700 text-[9.5px] font-bold"
                              >
                                {toPersianDigits(row.male)}
                              </text>
                            )}

                            <rect
                              x={femaleX}
                              y={femaleY}
                              width={barW}
                              height={Math.max(femaleH, row.female > 0 ? 3 : 0)}
                              rx={4}
                              fill={isHovered ? '#be185d' : '#db2777'}
                            />
                            {row.female > 0 && (
                              <text
                                x={femaleX + barW / 2}
                                y={femaleY - 5}
                                textAnchor="middle"
                                className="font-vazir-fd fill-pink-700 text-[9.5px] font-bold"
                              >
                                {toPersianDigits(row.female)}
                              </text>
                            )}

                            <text
                              x={centerX}
                              y={padT + plotH + 17}
                              textAnchor="middle"
                              className="font-vazir-fd fill-slate-700 text-[10px] font-bold"
                            >
                              {row.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                );
              })()
            )}
          </div>

          <div className="rounded-xl bg-white border border-sky-100/90 p-3 text-xs leading-6 text-slate-700">
            <span className="font-bold text-sky-900 ml-1">تفسیر مبتنی بر نمودار:</span>
            <span className="font-vazir-fd">{ageGenderInterpretation}</span>
          </div>
        </div>

        {/* CHART 6: Occupant Service Tenure Distribution */}
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/30 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h5 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>توزیع سابقه خدمت شاغلین</span>
            </h5>
            <span className="text-[11px] font-vazir-fd tabular-nums text-slate-500 font-semibold">
              {data.avgServiceYears !== null
                ? `میانگین سابقه: ${toPersianDigits(data.avgServiceYears)} سال`
                : `کل شاغلین: ${toPersianDigits(data.occupied)} نفر`}
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-100 p-3">
            {serviceChartRows.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                داده‌ای برای ترسیم نمودار سابقه خدمت وجود ندارد
              </div>
            ) : (
              (() => {
                const svgW = Math.max(540, serviceChartRows.length * 88 + 56);
                const svgH = 235;
                const padL = 36;
                const padR = 16;
                const padT = 30;
                const padB = 42;
                const plotW = svgW - padL - padR;
                const plotH = svgH - padT - padB;
                const groupW = plotW / serviceChartRows.length;
                const barW = Math.min(44, Math.max(24, groupW * 0.5));
                const serviceTotal = serviceChartRows.reduce((s, r) => s + r.count, 0);

                return (
                  <div className="overflow-x-auto" dir="ltr">
                    <svg
                      viewBox={`0 0 ${svgW} ${svgH}`}
                      className="w-full min-w-[440px] h-56 select-none"
                      role="img"
                      aria-label="نمودار توزیع سابقه خدمت شاغلین"
                    >
                      {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                        const y = padT + plotH - ratio * plotH;
                        const tickVal = Math.round(maxServiceCount * ratio);
                        return (
                          <g key={ratio}>
                            <line
                              x1={padL}
                              y1={y}
                              x2={svgW - padR}
                              y2={y}
                              stroke={ratio === 0 ? '#cbd5e1' : '#f1f5f9'}
                              strokeDasharray={ratio === 0 ? undefined : '3 3'}
                            />
                            <text
                              x={padL - 6}
                              y={y + 3.5}
                              textAnchor="end"
                              className="font-vazir-fd fill-slate-400 text-[9.5px]"
                            >
                              {toPersianDigits(tickVal)}
                            </text>
                          </g>
                        );
                      })}

                      {serviceChartRows.map((row, idx) => {
                        const centerX = padL + idx * groupW + groupW / 2;
                        const barH = (row.count / maxServiceCount) * plotH;
                        const barX = centerX - barW / 2;
                        const barY = padT + plotH - barH;
                        const sharePct =
                          serviceTotal > 0 ? Math.round((row.count / serviceTotal) * 100) : 0;
                        const isHovered = hoveredServiceKey === row.key;
                        const barFill =
                          row.key === '30_PLUS'
                            ? isHovered
                              ? '#be123c'
                              : '#e11d48'
                            : row.key === '21_29'
                            ? isHovered
                              ? '#b45309'
                              : '#d97706'
                            : row.key === 'MISSING'
                            ? isHovered
                              ? '#475569'
                              : '#94a3b8'
                            : isHovered
                            ? '#4338ca'
                            : '#4f46e5';

                        return (
                          <g
                            key={row.key}
                            onMouseEnter={() => setHoveredServiceKey(row.key)}
                            onMouseLeave={() => setHoveredServiceKey(null)}
                            className="cursor-pointer"
                          >
                            {isHovered && (
                              <rect
                                x={padL + idx * groupW + 4}
                                y={padT - 20}
                                width={groupW - 8}
                                height={plotH + 24}
                                rx={8}
                                fill="#f8fafc"
                              />
                            )}

                            <rect
                              x={barX}
                              y={barY}
                              width={barW}
                              height={Math.max(barH, row.count > 0 ? 3 : 0)}
                              rx={5}
                              fill={barFill}
                            />

                            {row.count > 0 && (
                              <text
                                x={centerX}
                                y={barY - 6}
                                textAnchor="middle"
                                className="font-vazir-fd fill-slate-800 text-[10px] font-bold"
                              >
                                {toPersianDigits(row.count)} ({toPersianDigits(sharePct)}٪)
                              </text>
                            )}

                            <text
                              x={centerX}
                              y={padT + plotH + 17}
                              textAnchor="middle"
                              className="font-vazir-fd fill-slate-700 text-[10px] font-bold"
                            >
                              {row.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                );
              })()
            )}
          </div>

          <div className="rounded-xl bg-white border border-amber-100/90 p-3 text-xs leading-6 text-slate-700">
            <span className="font-bold text-amber-900 ml-1">تفسیر مبتنی بر نمودار:</span>
            <span className="font-vazir-fd">{serviceInterpretation}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
