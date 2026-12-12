import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  SendHorizontal, 
  AlertCircle, 
  CheckCircle2, 
  Building2, 
  FileText, 
  Sparkles,
  GraduationCap,
  Lock,
  ChevronDown,
  Check,
  MapPin,
  User,
  Users,
  XCircle,
  KeyRound,
  Trash2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { 
  RECRUITMENT_PLANS, 
  RecruitmentPlan, 
  RequestPriority, 
  COMPANIES,
  DEGREE_LEVELS,
  DegreeLevel,
  POST_TYPES,
  GENDER_REQUIREMENTS,
  GenderRequirement,
  MISSING_DATA_LABEL
} from '../types';
import { toPersianDigits, computeJobFullCode, getOccupancyBadgeClass, isKeyNaturePosition, matchesNormalizedSearch } from '../utils/formatters';
import { ALL_PREDEFINED_FIELDS_OF_STUDY, getFieldCode, getFieldTitle, FieldOfStudyDef } from '../data/fieldsOfStudy';
import {
  IranCountyItem,
  findIranCounty,
  resolvePositionCountyOptions
} from '../data/iranCities';
import { REGION_BY_CODE } from '../data/regionsData';
import { getCompetencyProfile } from '../data/competencies';
import { getApprovalStagesForPosition, getUserApprovalLevel } from '../utils/approvalWorkflow';

const TARGET_RECRUITMENT_PLANS: readonly RecruitmentPlan[] = [
  'فراخوان آزمون استخدامی',
  'جذب نیروی قرارداد مدت معین',
  'جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور',
  'جذب نخبگان'
];

const JUSTIFICATION_REASON_OPTIONS: readonly string[] = [
  'بلاتصدی بودن سمت و نیاز مبرم به جایگزینی نیرو',
  'بازنشستگی قریب‌الوقوع یا خروج شاغل فعلی سمت',
  'بهره‌برداری از طرح‌ها و فازهای توسعه‌ای جدید',
  'کمبود نیروی تخصصی در واحدهای عملیاتی و نوبتکاری',
  'الزامات ایمنی (HSE)، حساسیت تولیدی و تداوم عملیات',
  'انتقال، ماموریت یا ارتقای شغلی شاغل قبلی',
  'تامین نیروی متخصص برای سمت‌های کلیدی و مدیریتی',
  'پشتیبانی پروژه‌های راهبردی و اولویت‌دار صنعت نفت',
  'اجرای مصوبات و بازنگری ساختار سازمانی جدید'
];

const findMatchingJustificationReason = (text?: string): string => {
  const trimmed = (text || '').trim();
  if (!trimmed) return '';
  return (
    JUSTIFICATION_REASON_OPTIONS.find(
      (reason) => trimmed === reason || trimmed.startsWith(`${reason}\n`) || trimmed.startsWith(`${reason} — `)
    ) || ''
  );
};

export const RecruitmentRequestModal: React.FC = () => {
  const { 
    requestModalPosition, 
    setRequestModalPosition, 
    submitRecruitmentRequest, 
    rejectRecruitmentRequest,
    requestRemovalFromRecruitmentNeed,
    updateRequestStatus,
    currentUser,
    users,
    positions
  } = useApp();

  const [selectedPlans, setSelectedPlans] = useState<RecruitmentPlan[]>(() => {
    if (requestModalPosition?.recruitmentPlans && requestModalPosition.recruitmentPlans.length > 0) {
      return requestModalPosition.recruitmentPlans.filter(p => p !== 'جذب مشمولین ایثارگری').slice(0, 3);
    }
    if (requestModalPosition?.recruitmentPlan && requestModalPosition.recruitmentPlan !== 'جذب مشمولین ایثارگری') {
      return [requestModalPosition.recruitmentPlan];
    }
    return ['فراخوان آزمون استخدامی'];
  });

  const [priority, setPriority] = useState<RequestPriority>(
    requestModalPosition?.requestPriority || 'عادی'
  );

  // مقطع تحصیلی پیشنهادی جذب
  const [proposedDegreeLevel, setProposedDegreeLevel] = useState<DegreeLevel | ''>(
    requestModalPosition?.proposedDegreeLevel || ''
  );

  // حداکثر ۳ رشته و گرایش پیشنهادی
  const [proposedField1, setProposedField1] = useState<string>('');
  const [proposedFieldCode1, setProposedFieldCode1] = useState<string>('');
  const [proposedField2, setProposedField2] = useState<string>('');
  const [proposedFieldCode2, setProposedFieldCode2] = useState<string>('');
  const [proposedField3, setProposedField3] = useState<string>('');
  const [proposedFieldCode3, setProposedFieldCode3] = useState<string>('');

  const [openComboboxKey, setOpenComboboxKey] = useState<string | null>(null);
  const [searchQueries, setSearchQueries] = useState<Record<string, string>>({});
  const comboboxContainerRef = useRef<HTMLDivElement>(null);

  const [notes, setNotes] = useState<string>(
    requestModalPosition?.requestNotes || ''
  );
  const [selectedJustificationReason, setSelectedJustificationReason] = useState<string>(
    () => findMatchingJustificationReason(requestModalPosition?.requestNotes)
  );
  const [serviceCounty, setServiceCounty] = useState<string>(
    requestModalPosition?.serviceCounty ||
      findIranCounty(requestModalPosition?.serviceCity)?.county ||
      ''
  );
  const [desiredGender, setDesiredGender] = useState<GenderRequirement | ''>(
    requestModalPosition?.desiredGender || ''
  );
  const [isCountyComboboxOpen, setIsCountyComboboxOpen] = useState<boolean>(false);
  const [countySearchQuery, setCountySearchQuery] = useState<string>('');
  const countyComboboxRef = useRef<HTMLDivElement>(null);

  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [showRejectConfirm, setShowRejectConfirm] = useState<boolean>(false);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [showRemoveNeedConfirm, setShowRemoveNeedConfirm] = useState<boolean>(false);
  const [removeNeedReason, setRemoveNeedReason] = useState<string>('');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (comboboxContainerRef.current && !comboboxContainerRef.current.contains(e.target as Node)) {
        setOpenComboboxKey(null);
        setSearchQueries({});
      }
      if (countyComboboxRef.current && !countyComboboxRef.current.contains(e.target as Node)) {
        setIsCountyComboboxOpen(false);
        setCountySearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (requestModalPosition) {
      if (requestModalPosition.recruitmentPlans && requestModalPosition.recruitmentPlans.length > 0) {
        setSelectedPlans(requestModalPosition.recruitmentPlans.filter(p => p !== 'جذب مشمولین ایثارگری').slice(0, 3));
      } else if (requestModalPosition.recruitmentPlan && requestModalPosition.recruitmentPlan !== 'جذب مشمولین ایثارگری') {
        setSelectedPlans([requestModalPosition.recruitmentPlan]);
      } else {
        setSelectedPlans(['فراخوان آزمون استخدامی']);
      }

      setProposedDegreeLevel(
        requestModalPosition.proposedDegreeLevel || ''
      );

      const p1 = requestModalPosition.proposedFieldOfStudy1 || requestModalPosition.proposedMajorPlanning || requestModalPosition.fieldOfStudy1 || '';
      const c1 = requestModalPosition.proposedFieldOfStudyCode1 || requestModalPosition.proposedMajorCode || getFieldCode(p1) || '';
      const p2 = requestModalPosition.proposedFieldOfStudy2 || '';
      const c2 = requestModalPosition.proposedFieldOfStudyCode2 || getFieldCode(p2) || '';
      const p3 = requestModalPosition.proposedFieldOfStudy3 || '';
      const c3 = requestModalPosition.proposedFieldOfStudyCode3 || getFieldCode(p3) || '';

      setProposedField1(c1 || p1);
      setProposedFieldCode1(c1);
      setProposedField2(c2 || p2);
      setProposedFieldCode2(c2);
      setProposedField3(c3 || p3);
      setProposedFieldCode3(c3);

      setPriority(requestModalPosition.requestPriority || (requestModalPosition.occupancyStatus === 'بلاتصدی' ? 'فوری' : 'عادی'));
      setNotes(requestModalPosition.requestNotes || '');
      setSelectedJustificationReason(findMatchingJustificationReason(requestModalPosition.requestNotes));
      const regionHint =
        requestModalPosition.regionName ||
        (requestModalPosition.regionCode
          ? REGION_BY_CODE.get(requestModalPosition.regionCode.trim())?.[0]?.name
          : undefined);
      const modalResolution = resolvePositionCountyOptions({
        province: requestModalPosition.province,
        regionName: regionHint,
        location: requestModalPosition.location
      });
      const savedCountyCandidate =
        requestModalPosition.serviceCounty ||
        findIranCounty(requestModalPosition.serviceCity)?.county ||
        '';
      const initialCounty = savedCountyCandidate &&
        modalResolution.countiesInScope.some((c) => c.county === savedCountyCandidate)
          ? savedCountyCandidate
          : '';
      setServiceCounty(initialCounty);
      setDesiredGender(requestModalPosition.desiredGender || '');
      setIsCountyComboboxOpen(false);
      setCountySearchQuery('');
      setValidationErrors([]);
      setShowRejectConfirm(false);
      setRejectReason('');
      setShowRemoveNeedConfirm(false);
      setRemoveNeedReason('');
    }
  }, [requestModalPosition]);

  if (!requestModalPosition) return null;

  const pos = positions.find(p => p.id === requestModalPosition.id) || requestModalPosition;
  const userApprovalLevel = getUserApprovalLevel(currentUser);
  const isPlanningHead = userApprovalLevel === 'planning_head';
  const isDeputy = userApprovalLevel === 'deputy';
  const isRemovalPending = pos.requestStatus === 'درخواست حذف از نیاز جذب';
  const isFinalApproved =
    pos.requestStatus === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی' ||
    pos.requestStatus === 'در حال اجرای فرایند جذب' ||
    pos.requestStatus === 'تکمیل جذب';
  const comp = COMPANIES[pos.company];
  const occupancyBadge = getOccupancyBadgeClass(pos.occupancyStatus);
  const postTypeInfo = POST_TYPES.find(pt => pt.code === pos.postType);
  const competencies = getCompetencyProfile(pos.jobFamilyCode, pos.jobSubFamilyCode, pos.jobSubFamilyName);

  if (requestModalPosition.isOrgStructureBlocked) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full text-right overflow-hidden my-6">
          <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-600 flex items-center justify-center text-white shadow-md">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-rose-400 font-semibold">ثبت درخواست جذب غیرمجاز</span>
                <h3 className="text-base font-bold text-white">سمت بلوکه ساختار سازمانی</h3>
              </div>
            </div>
            <button
              onClick={() => setRequestModalPosition(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 border border-rose-200 mx-auto flex items-center justify-center">
              <Lock className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900 mb-1">
                امکان ثبت درخواست جذب برای این سمت وجود ندارد
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                سمت سازمانی <strong className="text-slate-900 font-bold">«{requestModalPosition.title}»</strong> (شماره سمت: {toPersianDigits(requestModalPosition.positionNumber)}) در ساختار سازمانی به صورت <strong>«بلوکه»</strong> ثبت شده است و طبق ضوابط، هرگونه ثبت درخواست جذب برای آن مسدود می‌باشد.
              </p>
            </div>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs text-slate-600 text-right space-y-1.5">
              <div><strong className="text-slate-800">شرکت:</strong> {comp.name}</div>
              <div><strong className="text-slate-800">واحد سازمانی:</strong> {requestModalPosition.department}</div>
              <div><strong className="text-slate-800">وضعیت سمت:</strong> <span className="text-rose-700 font-bold">بلوکه ساختار سازمانی</span></div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setRequestModalPosition(null)}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
              >
                متوجه شدم و بستن پنجره
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const togglePlan = (plan: RecruitmentPlan) => {
    if (selectedPlans.includes(plan)) {
      setSelectedPlans(prev => prev.filter(p => p !== plan));
    } else {
      if (selectedPlans.length < 3) {
        setSelectedPlans(prev => [...prev, plan]);
      }
    }
  };

  const getFilteredFields = (query: string): FieldOfStudyDef[] => {
    const q = (query || '').trim().toLowerCase();
    const qEn = q.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString());
    if (!q) return ALL_PREDEFINED_FIELDS_OF_STUDY;
    return ALL_PREDEFINED_FIELDS_OF_STUDY.filter(item => 
      item.title.toLowerCase().includes(q) || 
      item.code.includes(qEn) || 
      toPersianDigits(item.code).includes(q)
    );
  };

  const renderProposedCombobox = (
    key: string,
    label: string,
    isFirst: boolean,
    currentCode: string,
    badgeCode: string,
    onSelect: (item: FieldOfStudyDef) => void,
    onClear: () => void
  ) => {
    const isOpen = openComboboxKey === key;
    const query = searchQueries[key] || '';
    const resolvedTitle = getFieldTitle(currentCode);
    const resolvedCode = badgeCode || getFieldCode(currentCode);
    const filtered = getFilteredFields(query);

    const displayValue = isOpen 
      ? query 
      : (currentCode ? `کد ${toPersianDigits(resolvedCode)} — ${resolvedTitle}` : '');

    const placeholderText = isOpen 
      ? 'جستجو بر اساس عنوان یا کد عددی...' 
      : (currentCode ? `کد ${toPersianDigits(resolvedCode)} — ${resolvedTitle}` : 'انتخاب از لیست مصوب...');

    return (
      <div className="relative">
        <div className="flex items-center justify-between mb-1">
          <label className="block text-[11px] font-bold text-amber-950">
            {label}:
          </label>
          {resolvedCode && (
            <span className="font-vazir-fd font-bold text-[10px] bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.2 rounded shadow-2xs">
              کد {toPersianDigits(resolvedCode)}
            </span>
          )}
        </div>

        <input
          type="text"
          value={displayValue}
          onChange={(e) => {
            const val = e.target.value;
            setSearchQueries(prev => ({ ...prev, [key]: val }));
            if (!isOpen) setOpenComboboxKey(key);
          }}
          onFocus={() => {
            setOpenComboboxKey(key);
            setSearchQueries(prev => ({ ...prev, [key]: '' }));
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const first = filtered[0];
              if (first) {
                onSelect(first);
                setOpenComboboxKey(null);
                setSearchQueries(prev => ({ ...prev, [key]: '' }));
              }
            } else if (e.key === 'Escape') {
              setOpenComboboxKey(null);
              setSearchQueries(prev => ({ ...prev, [key]: '' }));
            }
          }}
          placeholder={placeholderText}
          className={`w-full p-2 pl-7 rounded-lg text-xs transition-colors cursor-pointer border ${
            currentCode 
              ? 'bg-amber-50/70 border-amber-300 font-semibold text-amber-950' 
              : 'bg-white border-slate-300 focus:border-amber-500 focus:ring-1 focus:ring-amber-500'
          }`}
          autoComplete="off"
        />

        <button
          type="button"
          onClick={() => {
            if (isOpen) {
              setOpenComboboxKey(null);
              setSearchQueries(prev => ({ ...prev, [key]: '' }));
            } else {
              setOpenComboboxKey(key);
              setSearchQueries(prev => ({ ...prev, [key]: '' }));
            }
          }}
          tabIndex={-1}
          className="absolute left-2 top-[27px] text-slate-400 hover:text-slate-700 p-0.5 rounded transition-transform"
          title="نمایش فهرست رشته‌ها و گرایش‌ها"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180 text-amber-600' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute z-50 right-0 left-0 top-full mt-1 bg-white border border-amber-200 rounded-xl shadow-2xl max-h-60 overflow-y-auto p-2 text-xs text-right">
            <div className="flex items-center justify-between pb-1 mb-1 border-b border-slate-100 px-1 text-[10px] text-slate-500 font-semibold sticky top-0 bg-white z-10">
              <span className="text-amber-800 font-bold">فهرست مصوب نفت (عنوان و کد یکتا)</span>
              {currentCode && (
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setSearchQueries(prev => ({ ...prev, [key]: '' }));
                  }}
                  className="text-rose-500 hover:text-rose-700 hover:underline"
                >
                  پاک کردن
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="p-2.5 text-center bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                موردی یافت نشد. لطفاً از گزینه‌های لیست انتخاب کنید.
              </div>
            ) : (
              <div className="space-y-0.5">
                {filtered.map(item => {
                  const isSelected = currentCode === item.code || currentCode === item.title;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        onSelect(item);
                        setOpenComboboxKey(null);
                        setSearchQueries(prev => ({ ...prev, [key]: '' }));
                      }}
                      className={`w-full text-right px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                        isSelected 
                          ? 'bg-amber-100 text-amber-950 font-bold border border-amber-300' 
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="font-vazir-fd font-bold text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 shrink-0">
                          کد {toPersianDigits(item.code)}
                        </span>
                        <span className="truncate">{item.title}</span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const effectiveRegionName =
    pos.regionName ||
    (pos.regionCode ? REGION_BY_CODE.get(pos.regionCode.trim())?.[0]?.name : undefined) ||
    '';

  const countyResolution = resolvePositionCountyOptions({
    province: pos.province,
    regionName: effectiveRegionName,
    location: pos.location
  });

  const filterCountyList = (list: IranCountyItem[], query: string) => {
    const rawQ = query.trim().replace(/^شهرستان\s+/, '');
    if (!rawQ) return list;
    return list.filter(
      (item) =>
        matchesNormalizedSearch(item.county, rawQ) ||
        matchesNormalizedSearch(item.province, rawQ)
    );
  };

  const filteredMatchedCounties = filterCountyList(countyResolution.matchedCounties, countySearchQuery);
  const filteredOtherCounties = filterCountyList(countyResolution.otherCounties, countySearchQuery);
  const totalFilteredCounties = filteredMatchedCounties.length + filteredOtherCounties.length;

  const selectedCountyInfo =
    countyResolution.countiesInScope.find((c) => c.county === serviceCounty.trim()) ||
    findIranCounty(serviceCounty);

  const isTargetRecruitmentPlanSelected = selectedPlans.some((plan) =>
    TARGET_RECRUITMENT_PLANS.includes(plan)
  );
  const isLocationAndGenderRequired = isTargetRecruitmentPlanSelected;
  const isApprovalWorkflowActive = isTargetRecruitmentPlanSelected;
  const isActionButtonsActive = isTargetRecruitmentPlanSelected;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isActionButtonsActive) {
      return;
    }
    const errors: string[] = [];

    if (!proposedDegreeLevel) {
      errors.push('انتخاب مقطع تحصیلی پیشنهادی الزامی است.');
    }
    if (!(proposedFieldCode1 || proposedField1.trim())) {
      errors.push('انتخاب رشته و گرایش پیشنهادی ۱ الزامی است.');
    }
    if (selectedPlans.length === 0) {
      errors.push('انتخاب حداقل یک شیوه جذب به عنوان اولویت الزامی است.');
    }
    const matchedCounty = countyResolution.countiesInScope.find(
      (item) => item.county === serviceCounty.trim()
    );
    if (!serviceCounty.trim() || !matchedCounty) {
      errors.push(
        countyResolution.effectiveProvince
          ? `انتخاب شهرستان محل خدمت متناسب با استان ${countyResolution.effectiveProvince} الزامی است.`
          : 'انتخاب شهرستان محل خدمت الزامی است.'
      );
    }
    if (isLocationAndGenderRequired && !desiredGender) {
      errors.push('انتخاب جنسیت مورد نظر الزامی است.');
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }
    submitRecruitmentRequest(requestModalPosition.id, {
      recruitmentPlan: selectedPlans[0],
      recruitmentPlans: selectedPlans,
      priority,
      notes,
      serviceProvince: matchedCounty?.province || countyResolution.effectiveProvince || undefined,
      serviceCity: matchedCounty?.county || serviceCounty.trim() || undefined,
      serviceCounty: matchedCounty?.county || serviceCounty.trim() || undefined,
      desiredGender: desiredGender ? (desiredGender as GenderRequirement) : undefined,
      proposedDegreeLevel: (proposedDegreeLevel || undefined) as DegreeLevel | undefined,
      proposedMajor: getFieldTitle(proposedField1),
      proposedFieldOfStudy1: proposedFieldCode1 || getFieldCode(proposedField1) || proposedField1,
      proposedFieldOfStudyCode1: proposedFieldCode1 || getFieldCode(proposedField1),
      proposedFieldOfStudy2: proposedFieldCode2 || getFieldCode(proposedField2) || proposedField2,
      proposedFieldOfStudyCode2: proposedFieldCode2 || getFieldCode(proposedField2),
      proposedFieldOfStudy3: proposedFieldCode3 || getFieldCode(proposedField3) || proposedField3,
      proposedFieldOfStudyCode3: proposedFieldCode3 || getFieldCode(proposedField3)
    });
    setRequestModalPosition(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col text-right overflow-hidden">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold text-lg shrink-0">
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
                  {toPersianDigits(pos.positionNumber)}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mt-1 flex items-center gap-2 flex-wrap">
                <span>{pos.title}</span>
                {isKeyNaturePosition(pos) && (
                  <span
                    title="این سمت دارای ماهیت کلیدی است"
                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/50 shadow-2xs"
                  >
                    <KeyRound className="w-3 h-3 text-amber-300 shrink-0" />
                    <span>سمت کلیدی</span>
                  </span>
                )}
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-600/20 text-emerald-300 border border-emerald-500/40">
                  ثبت درخواست تامین نیرو
                </span>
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
                    .join(' • ')}
                </span>
                {computeJobFullCode(pos.jobFamilyCode, pos.jobSubFamilyCode, pos.jobLevelCode) && (
                  <span className="font-vazir-fd font-medium text-[10px] bg-slate-800 text-amber-300 px-1.5 py-0.2 rounded border border-slate-700">
                    کد {toPersianDigits(computeJobFullCode(pos.jobFamilyCode, pos.jobSubFamilyCode, pos.jobLevelCode))}
                  </span>
                )}
              </span>
            </div>
          </div>
          <button
            onClick={() => setRequestModalPosition(null)}
            className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* کادر یکپارچه مشخصات کلیدی و شرایط ساختاری/عملیاتی سمت */}
          <div className="rounded-xl border border-slate-300 bg-slate-100/60 p-2.5 space-y-2">
            {/* Main Key Attributes Banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="col-span-2 sm:col-span-2 lg:col-span-2">
                <span className="text-slate-500 block text-[11px]">شماره سمت:</span>
                <span className="text-xs sm:text-[13px] font-vazir-fd font-bold text-slate-900 whitespace-nowrap">{toPersianDigits(pos.positionNumber)}</span>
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
                  {pos.occupancyStatus}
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
                  'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}>
                  {pos.genderRequirement || MISSING_DATA_LABEL}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">پایه سمت:</span>
                <span className="text-sm font-vazir-fd font-bold text-slate-900">
                  {pos.grade ? `پایه ${toPersianDigits(pos.grade)}` : MISSING_DATA_LABEL}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">سمت سرپرست:</span>
                <span className="font-bold text-slate-800">{pos.supervisorTitle || MISSING_DATA_LABEL}</span>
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
                    <span className="font-semibold text-slate-900 leading-relaxed">
                      {getFieldTitle(pos.fieldOfStudy1) || '—'}
                      {(pos.fieldOfStudyCode1 || getFieldCode(pos.fieldOfStudy1)) && (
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
                    {pos.alternativeDegreeLevel || 'فاقد جایگزین'}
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

                {/* ۳. موقعیت جغرافیایی / شهرستان / پایگاه */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">موقعیت / شهرستان:</span>
                  <span className="font-medium text-slate-800 text-xs flex items-center gap-1" title={pos.serviceCounty || pos.serviceCity || pos.location}>
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>
                      {pos.serviceCounty
                        ? `${pos.serviceCounty}${pos.location ? ` — ${pos.location}` : ''}`
                        : pos.serviceCity
                        ? `${pos.serviceCity}${pos.location ? ` — ${pos.location}` : ''}`
                        : (pos.location || MISSING_DATA_LABEL)}
                    </span>
                  </span>
                </div>

                {/* ۴. شرایط اقماری */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">شرایط اقماری:</span>
                  <span className="font-bold text-slate-800 text-xs">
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
                  <span className="font-bold text-slate-800 text-xs">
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
                  <span className="font-bold text-slate-800 text-xs">
                    {pos.genderRequirement || MISSING_DATA_LABEL}
                  </span>
                </div>

                {/* ۷. تاریخ خالی شدن سمت (قبل از بررسی جانمایی گروه بندی شغل) */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-500 text-[11px] shrink-0">تاریخ خالی شدن:</span>
                  {pos.occupancyStatus === 'بلاتصدی' ? (
                    <span className="font-vazir-fd font-bold text-amber-800 text-xs">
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
                  <span className="font-bold text-slate-800 text-xs">
                    {pos.jobGroupingReview || MISSING_DATA_LABEL}
                  </span>
                </div>

              </div>

              {/* تفکیک مفهومی: مشخصات و وضعیت شاغل سمت */}
              <div className="mt-2.5 pt-2 border-t border-slate-200/70 -mx-3 -mb-3 px-3 py-1.5 bg-slate-50/80 flex items-center justify-between flex-wrap gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="text-slate-600 font-medium text-[11px] shrink-0">شاغل کنونی سمت:</span>
                  {pos.occupantName ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-900 text-xs">{pos.occupantName}</span>
                      {pos.occupantRetirementDate && (
                        <span className="text-[11px] text-amber-800 font-vazir-fd">
                          (موعد بازنشستگی: {toPersianDigits(pos.occupantRetirementDate)})
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs font-bold text-emerald-800">
                      بلاتصدی (فاقد شاغل فعلی)
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 font-medium hidden sm:inline-block">
                  {pos.occupantName ? 'سمت دارای تصدی' : 'آماده برنامه‌ریزی جذب'}
                </span>
              </div>
            </div>
          </div>

        {/* Request Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">

          {/* مقطع و رشته و گرایش‌های تحصیلی پیشنهادی جذب (حداکثر ۳ رشته و گرایش پیشنهادی) */}
          <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-amber-700" />
                <span>مقطع و رشته و گرایش‌های تحصیلی پیشنهادی جذب (حداکثر ۳ مورد به ترتیب اولویت):</span>
              </label>
              <span className="text-[10px] text-amber-800 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                تعیین شرایط تحصیلی داوطلبان در آگهی جذب / آزمون
              </span>
            </div>

            {/* بخش انتخاب مقطع تحصیلی پیشنهادی */}
            <div className="bg-white/90 p-2.5 rounded-lg border border-amber-200/90 flex items-center">
              <div className="flex items-center gap-2.5">
                <label className="text-xs font-bold text-amber-950 whitespace-nowrap flex items-center gap-1.5 shrink-0">
                  <GraduationCap className="w-3.5 h-3.5 text-amber-700" />
                  <span>مقطع تحصیلی پیشنهادی:</span>
                  <span className="text-rose-500 font-normal">*</span>
                </label>
                <div className="relative min-w-[200px] sm:min-w-[240px]">
                  <select
                    value={proposedDegreeLevel}
                    onChange={(e) => setProposedDegreeLevel(e.target.value as DegreeLevel | '')}
                    className="w-full py-1.5 pr-3 pl-8 text-xs font-bold bg-white text-slate-800 border border-amber-300 rounded-lg shadow-2xs hover:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-colors cursor-pointer appearance-none"
                  >
                    <option value="" className="text-xs py-1 text-slate-400">انتخاب</option>
                    {DEGREE_LEVELS.map((level) => (
                      <option key={level} value={level} className="text-xs py-1">
                        {level}
                      </option>
                    ))}
                  </select>
                  <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-amber-700 flex items-center">
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>

            <div ref={comboboxContainerRef} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {renderProposedCombobox(
                'prop-1',
                'رشته و گرایش پیشنهادی ۱',
                true,
                proposedField1,
                proposedFieldCode1,
                (item) => {
                  setProposedField1(item.code);
                  setProposedFieldCode1(item.code);
                },
                () => {
                  setProposedField1('');
                  setProposedFieldCode1('');
                }
              )}

              {renderProposedCombobox(
                'prop-2',
                'رشته و گرایش پیشنهادی ۲',
                false,
                proposedField2,
                proposedFieldCode2,
                (item) => {
                  setProposedField2(item.code);
                  setProposedFieldCode2(item.code);
                },
                () => {
                  setProposedField2('');
                  setProposedFieldCode2('');
                }
              )}

              {renderProposedCombobox(
                'prop-3',
                'رشته و گرایش پیشنهادی ۳',
                false,
                proposedField3,
                proposedFieldCode3,
                (item) => {
                  setProposedField3(item.code);
                  setProposedFieldCode3(item.code);
                },
                () => {
                  setProposedField3('');
                  setProposedFieldCode3('');
                }
              )}
            </div>
          </div>

          {/* برنامه جذب (Recruitment Plan) - حداکثر ۳ مورد به ترتیب اولویت */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <span>شیوه و برنامه جذب مورد تقاضا (حداکثر ۳ مورد به ترتیب اولویت):</span>
                <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-medium font-vazir-fd">
                  انتخاب: <strong className="text-emerald-700 font-bold">{toPersianDigits(selectedPlans.length)}</strong> از <strong className="font-bold">۳</strong>
                </span>
                {selectedPlans.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedPlans([])}
                    className="text-[10px] text-rose-600 hover:text-rose-700 font-medium"
                  >
                    پاکسازی
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1.5 border border-slate-200 rounded-xl bg-slate-50/50">
              {RECRUITMENT_PLANS.filter((plan) => plan !== 'جذب مشمولین ایثارگری').map((plan) => {
                const priorityIndex = selectedPlans.indexOf(plan);
                const isSelected = priorityIndex !== -1;
                const priorityNumber = priorityIndex + 1;
                const canSelectMore = selectedPlans.length < 3;

                return (
                  <div
                    key={plan}
                    onClick={() => {
                      if (!isSelected && !canSelectMore) return;
                      togglePlan(plan);
                    }}
                    className={`p-2.5 rounded-lg text-right text-xs transition-all flex items-center justify-between border cursor-pointer select-none group ${
                      isSelected
                        ? priorityNumber === 1
                          ? 'bg-emerald-50/90 border-emerald-500 text-emerald-950 font-bold shadow-xs ring-1 ring-emerald-400/40'
                          : priorityNumber === 2
                          ? 'bg-blue-50/90 border-blue-500 text-blue-950 font-medium shadow-xs ring-1 ring-blue-400/40'
                          : 'bg-amber-50/90 border-amber-500 text-amber-950 font-medium shadow-xs ring-1 ring-amber-400/40'
                        : canSelectMore
                        ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/70 hover:border-slate-300'
                        : 'bg-slate-50 border-slate-200/60 text-slate-400 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="truncate">{plan}</span>
                    </div>

                    {isSelected ? (
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs text-white shadow-xs font-vazir-fd shrink-0 mr-1.5 ${
                        priorityNumber === 1
                          ? 'bg-emerald-600'
                          : priorityNumber === 2
                          ? 'bg-blue-600'
                          : 'bg-amber-600'
                      }`}>
                        {toPersianDigits(priorityNumber)}
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full border-2 border-slate-300 bg-white shrink-0 mr-1.5 transition-colors group-hover:border-slate-400" />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500">
              <span>روی هر شیوه کلیک کنید تا با اولویت (۱، ۲ یا ۳) انتخاب شود؛ کلیک مجدد اولویت را لغو می‌کند.</span>
              {selectedPlans.length === 3 && (
                <span className="text-amber-700 font-semibold font-vazir-fd">سقف ۳ اولویت تکمیل شد</span>
              )}
            </div>
          </div>

          {/* شهرستان و جنسیت مورد نظر */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
            {/* شهرستان (متناسب با استان و منطقه جغرافیایی محل خدمت سمت - الزامی) */}
            <div ref={countyComboboxRef} className="p-3.5 bg-slate-50/90 border border-slate-200 rounded-xl space-y-2 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="service-county" className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>شهرستان:</span>
                  <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(selectedCountyInfo?.province || countyResolution.effectiveProvince) && (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                      استان {selectedCountyInfo?.province || countyResolution.effectiveProvince}
                    </span>
                  )}
                  {effectiveRegionName && (
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                      منطقه: {effectiveRegionName}
                    </span>
                  )}
                </div>
              </div>

              <div className="relative">
                <input
                  id="service-county"
                  type="text"
                  aria-required={true}
                  value={isCountyComboboxOpen ? countySearchQuery : serviceCounty}
                  onChange={(e) => {
                    setCountySearchQuery(e.target.value);
                    if (!isCountyComboboxOpen) setIsCountyComboboxOpen(true);
                  }}
                  onFocus={() => {
                    setIsCountyComboboxOpen(true);
                    setCountySearchQuery('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const firstMatch = filteredMatchedCounties[0] || filteredOtherCounties[0];
                      if (firstMatch) {
                        setServiceCounty(firstMatch.county);
                        setIsCountyComboboxOpen(false);
                        setCountySearchQuery('');
                      }
                    } else if (e.key === 'Escape') {
                      setIsCountyComboboxOpen(false);
                      setCountySearchQuery('');
                    }
                  }}
                  placeholder={
                    isCountyComboboxOpen
                      ? countyResolution.effectiveProvince
                        ? `جستجو در شهرستان‌های استان ${countyResolution.effectiveProvince}...`
                        : 'جستجوی نام شهرستان یا استان...'
                      : countyResolution.matchedCounties.length > 0
                      ? `انتخاب شهرستان (پیشنهاد: ${countyResolution.matchedCounties[0].county})...`
                      : countyResolution.effectiveProvince
                      ? `انتخاب شهرستان در استان ${countyResolution.effectiveProvince}...`
                      : 'انتخاب شهرستان محل خدمت...'
                  }
                  autoComplete="off"
                  className={`w-full py-2 pr-3 pl-8 rounded-lg text-xs transition-colors border ${
                    serviceCounty
                      ? 'bg-white border-emerald-400 font-bold text-slate-900 shadow-2xs cursor-pointer'
                      : 'bg-white border-slate-300 text-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 cursor-pointer'
                  }`}
                />

                <button
                  type="button"
                  onClick={() => {
                    setIsCountyComboboxOpen(prev => !prev);
                    setCountySearchQuery('');
                  }}
                  tabIndex={-1}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded transition-transform text-slate-400 hover:text-slate-700"
                  title={
                    countyResolution.effectiveProvince
                      ? `نمایش شهرستان‌های استان ${countyResolution.effectiveProvince}`
                      : 'نمایش فهرست شهرستان‌های کشور'
                  }
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${isCountyComboboxOpen ? 'rotate-180 text-emerald-600' : ''}`} />
                </button>

                {isCountyComboboxOpen && (
                  <div className="absolute z-50 right-0 left-0 top-full mt-1 bg-white border border-emerald-200 rounded-xl shadow-2xl max-h-60 overflow-y-auto p-2 text-xs text-right">
                    <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100 px-1 text-[10px] text-slate-500 font-semibold sticky top-0 bg-white z-10">
                      <span className="text-emerald-800 font-bold font-vazir-fd">
                        {countySearchQuery.trim()
                          ? `نتایج جستجو (${toPersianDigits(totalFilteredCounties)} شهرستان)`
                          : countyResolution.effectiveProvince
                          ? `شهرستان‌های استان ${countyResolution.effectiveProvince} (${toPersianDigits(countyResolution.countiesInScope.length)} شهرستان)`
                          : `فهرست شهرستان‌های کشور (${toPersianDigits(countyResolution.countiesInScope.length)} شهرستان)`}
                      </span>
                      {serviceCounty && (
                        <button
                          type="button"
                          onClick={() => {
                            setServiceCounty('');
                            setCountySearchQuery('');
                          }}
                          className="text-rose-500 hover:text-rose-700 hover:underline"
                        >
                          پاک کردن
                        </button>
                      )}
                    </div>

                    {totalFilteredCounties === 0 ? (
                      <div className="p-2.5 text-center bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                        {countyResolution.effectiveProvince
                          ? `شهرستانی با این نام در استان ${countyResolution.effectiveProvince} یافت نشد.`
                          : 'شهرستانی با این نام یافت نشد.'}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {filteredMatchedCounties.length > 0 && (
                          <>
                            <div className="px-2 py-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-50/90 rounded flex items-center justify-between gap-2">
                              <span>متناسب با منطقه محل خدمت (تقسیمات کشوری)</span>
                              {effectiveRegionName && (
                                <span className="font-normal text-emerald-700 truncate max-w-[140px]">
                                  {effectiveRegionName}
                                </span>
                              )}
                            </div>
                            {filteredMatchedCounties.map((item) => {
                              const isSelected = serviceCounty === item.county;
                              return (
                                <button
                                  key={`matched-${item.province}-${item.county}`}
                                  type="button"
                                  onClick={() => {
                                    setServiceCounty(item.county);
                                    setIsCountyComboboxOpen(false);
                                    setCountySearchQuery('');
                                  }}
                                  className={`w-full text-right px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                                    isSelected
                                      ? 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-300'
                                      : 'bg-emerald-50/40 text-emerald-950 hover:bg-emerald-100/70 font-medium'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="truncate">{item.county}</span>
                                    <span className="text-[10px] text-emerald-700 bg-white/90 border border-emerald-200 px-1.5 py-0.2 rounded shrink-0">
                                      استان {item.province}
                                    </span>
                                  </div>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                                </button>
                              );
                            })}
                          </>
                        )}

                        {filteredOtherCounties.length > 0 && (
                          <>
                            {filteredMatchedCounties.length > 0 && (
                              <div className="px-2 py-0.5 mt-1 text-[10px] font-bold text-slate-600 bg-slate-100 rounded">
                                {countyResolution.effectiveProvince
                                  ? `سایر شهرستان‌های استان ${countyResolution.effectiveProvince}`
                                  : 'سایر شهرستان‌ها'}
                              </div>
                            )}
                            {filteredOtherCounties.map((item) => {
                              const isSelected = serviceCounty === item.county;
                              return (
                                <button
                                  key={`${item.province}-${item.county}`}
                                  type="button"
                                  onClick={() => {
                                    setServiceCounty(item.county);
                                    setIsCountyComboboxOpen(false);
                                    setCountySearchQuery('');
                                  }}
                                  className={`w-full text-right px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                                    isSelected
                                      ? 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-300'
                                      : 'text-slate-700 hover:bg-slate-100'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="truncate">{item.county}</span>
                                    {!countyResolution.effectiveProvince && (
                                      <span className="text-[10px] text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.2 rounded shrink-0">
                                        {item.province}
                                      </span>
                                    )}
                                  </div>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                                </button>
                              );
                            })}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!serviceCounty && countyResolution.matchedCounties.length > 0 && (
                <div className="flex items-center justify-between gap-2 text-[10px] text-slate-600 pt-0.5">
                  <span className="truncate">
                    تطبیق تقسیمات کشوری: <strong className="text-emerald-800">{countyResolution.matchedCounties[0].county}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setServiceCounty(countyResolution.matchedCounties[0].county);
                      setIsCountyComboboxOpen(false);
                      setCountySearchQuery('');
                    }}
                    className="text-emerald-700 hover:text-emerald-800 font-bold hover:underline shrink-0"
                  >
                    انتخاب سریع
                  </button>
                </div>
              )}
            </div>

            {/* جنسیت مورد نظر */}
            <div className="p-3.5 bg-slate-50/90 border border-slate-200 rounded-xl space-y-2 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="desired-gender" className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>جنسیت مورد نظر:</span>
                  {isLocationAndGenderRequired ? (
                    <span className="text-rose-500">*</span>
                  ) : (
                    <span className="text-[10px] font-medium text-slate-400">(اختیاری)</span>
                  )}
                </label>
              </div>

              <div className="relative">
                <select
                  id="desired-gender"
                  aria-required={isLocationAndGenderRequired}
                  value={desiredGender}
                  onChange={(e) => setDesiredGender(e.target.value as GenderRequirement | '')}
                  className={`w-full py-2 pr-3 pl-8 rounded-lg text-xs transition-colors cursor-pointer border appearance-none ${
                    desiredGender
                      ? 'bg-white border-emerald-400 font-bold text-slate-900 shadow-2xs'
                      : 'bg-white border-slate-300 text-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
                  }`}
                >
                  <option value="" className="text-xs py-1 text-slate-400">
                    انتخاب جنسیت مورد نظر...
                  </option>
                  {GENDER_REQUIREMENTS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="text-xs py-1 text-slate-800 font-semibold">
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center">
                  <ChevronDown className={`w-4 h-4 ${desiredGender ? 'text-emerald-600' : 'text-slate-400'}`} />
                </div>
              </div>
            </div>
          </div>

          {/* شرح و دلایل توجیهی و اولویت جذب و فوریت عملیاتی در یک ردیف */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-1.5">
              <label htmlFor="justification-notes" className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-600" />
                <span>شرح دلایل توجیهی و ضرورت تامین نیرو:</span>
              </label>

              {/* اولویت جذب و فوریت عملیاتی به صورت کمبوباکس همتراز با متن */}
              <div className="flex items-center gap-2">
                <label htmlFor="recruitment-priority" className="text-xs font-bold text-slate-700 whitespace-nowrap">
                  اولویت جذب و فوریت عملیاتی:
                </label>
                <div className="relative min-w-[130px]">
                  <select
                    id="recruitment-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as RequestPriority)}
                    className={`w-full py-1.5 pr-3 pl-8 text-xs font-bold bg-white rounded-lg border shadow-2xs hover:border-slate-400 focus:outline-none focus:ring-2 transition-colors cursor-pointer appearance-none ${
                      priority === 'فوری'
                        ? 'border-amber-400 text-amber-900 bg-amber-50/50 focus:ring-amber-500/30 focus:border-amber-500'
                        : 'border-slate-300 text-slate-800 focus:ring-slate-500/30 focus:border-slate-500'
                    }`}
                  >
                    <option value="عادی" className="text-xs py-1">عادی</option>
                    <option value="فوری" className="text-xs py-1">فوری</option>
                  </select>
                  <div className={`absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center ${
                    priority === 'فوری' ? 'text-amber-700' : 'text-slate-500'
                  }`}>
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-2 flex flex-col sm:flex-row sm:items-center gap-2">
              <label
                htmlFor="justification-reason-select"
                className="text-[11px] font-semibold text-slate-600 whitespace-nowrap shrink-0"
              >
                انتخاب دلیل از فهرست کشویی:
              </label>
              <div className="relative flex-1">
                <select
                  id="justification-reason-select"
                  value={selectedJustificationReason}
                  onChange={(e) => {
                    const nextReason = e.target.value;
                    const prevReason = selectedJustificationReason;
                    const trimmedNotes = notes.trim();

                    setSelectedJustificationReason(nextReason);

                    if (!nextReason) {
                      if (prevReason && trimmedNotes === prevReason) {
                        setNotes('');
                      } else if (prevReason && trimmedNotes.startsWith(`${prevReason}\n`)) {
                        setNotes(trimmedNotes.slice(prevReason.length + 1).trimStart());
                      } else if (prevReason && trimmedNotes.startsWith(`${prevReason} — `)) {
                        setNotes(trimmedNotes.slice(prevReason.length + 3).trimStart());
                      }
                      return;
                    }

                    if (!trimmedNotes || (prevReason && trimmedNotes === prevReason)) {
                      setNotes(nextReason);
                    } else if (prevReason && trimmedNotes.startsWith(`${prevReason}\n`)) {
                      setNotes(`${nextReason}\n${trimmedNotes.slice(prevReason.length + 1).trimStart()}`);
                    } else if (prevReason && trimmedNotes.startsWith(`${prevReason} — `)) {
                      setNotes(`${nextReason} — ${trimmedNotes.slice(prevReason.length + 3).trimStart()}`);
                    } else if (!trimmedNotes.includes(nextReason)) {
                      setNotes(`${nextReason}\n${trimmedNotes}`);
                    }
                  }}
                  className={`w-full py-1.5 pr-3 pl-8 text-xs rounded-lg border shadow-2xs focus:outline-none focus:ring-2 transition-colors cursor-pointer appearance-none ${
                    selectedJustificationReason
                      ? 'bg-emerald-50/40 border-emerald-400 font-bold text-slate-900 focus:ring-emerald-500/25 focus:border-emerald-500'
                      : 'bg-white border-slate-300 font-medium text-slate-600 hover:border-slate-400 focus:ring-emerald-500/25 focus:border-emerald-500'
                  }`}
                >
                  <option value="" className="text-xs text-slate-400">
                    انتخاب دلیل استاندارد (یا نگارش دستی در کادر زیر)...
                  </option>
                  {JUSTIFICATION_REASON_OPTIONS.map((reason) => (
                    <option key={reason} value={reason} className="text-xs text-slate-800 font-medium">
                      {reason}
                    </option>
                  ))}
                </select>
                <div
                  className={`absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center ${
                    selectedJustificationReason ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>

            <textarea
              id="justification-notes"
              rows={3}
              value={notes}
              onChange={(e) => {
                const nextValue = e.target.value;
                setNotes(nextValue);
                setSelectedJustificationReason(findMatchingJustificationReason(nextValue));
              }}
              placeholder="می‌توانید دلیل را از فهرست کشویی بالا انتخاب کنید و در صورت نیاز توضیحات تکمیلی را اینجا بنویسید..."
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
            />
          </div>

          {/* روند سه‌مرحله‌ای تائید درخواست در شرکت و ستاد (فقط برای ۴ شیوه مشخص‌شده فعال است) */}
          <div
            aria-disabled={!isApprovalWorkflowActive}
            className={`p-3.5 rounded-xl border space-y-2.5 text-[11px] transition-all ${
              isApprovalWorkflowActive
                ? 'bg-slate-50 border-slate-200 text-slate-900'
                : 'bg-slate-100/70 border-slate-200/80 text-slate-400'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className={`flex items-center gap-1.5 font-bold ${isApprovalWorkflowActive ? 'text-slate-800' : 'text-slate-500'}`}>
                <CheckCircle2 className={`w-4 h-4 shrink-0 ${isApprovalWorkflowActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>روند تائید درخواست جذب ({comp.name}):</span>
              </div>
              {!isApprovalWorkflowActive ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 border border-slate-300 text-[10px] font-bold">
                  <Lock className="w-3 h-3 text-slate-500" />
                  <span>غیرفعال برای شیوه انتخاب‌شده</span>
                </span>
              ) : (
                <>
                  {pos.requestStatus === 'عدم تائید' && (
                    <div className="flex items-center gap-2 flex-wrap text-slate-600">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-bold">
                        <XCircle className="w-3 h-3 text-rose-600" />
                        <span>عدم تائید شده</span>
                      </span>
                    </div>
                  )}
                  {pos.requestStatus === 'درخواست حذف از نیاز جذب' && (
                    <div className="flex items-center gap-2 flex-wrap text-slate-600">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200 text-[10px] font-bold">
                        <Trash2 className="w-3 h-3 text-orange-600" />
                        <span>درخواست حذف از نیاز جذب ثبت شده</span>
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>

            {!isApprovalWorkflowActive && (
              <div className="text-[11px] text-slate-600 bg-white/80 border border-slate-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  این بخش فقط زمانی فعال است که شیوه و برنامه جذب یکی از موارد «فراخوان آزمون استخدامی»، «جذب نیروی قرارداد مدت معین»، «جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور» یا «جذب نخبگان» باشد.
                </span>
              </div>
            )}

            <div className={isApprovalWorkflowActive ? 'space-y-2.5' : 'space-y-2.5 opacity-45 grayscale pointer-events-none select-none'}>
              <div className="text-[10px] text-slate-600 bg-white/80 border border-slate-200/80 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-slate-700">ترتیب تائید:</span>
                <span className="font-semibold text-amber-800">۱. رئیس برنامه‌ریزی هر شرکت</span>
                <span className="text-slate-400">←</span>
                <span className="font-semibold text-sky-800">۲. مدیر منابع انسانی هر شرکت</span>
                <span className="text-slate-400">←</span>
                <span className="font-semibold text-emerald-800">۳. معاون طرح و برنامه‌ریزی وزارت نفت</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {getApprovalStagesForPosition(
                  pos.company,
                  pos.requestStatus === 'بدون درخواست' || pos.requestStatus === 'عدم تائید'
                    ? 'در انتظار تایید رئیس برنامه‌ریزی'
                    : pos.requestStatus === 'درخواست حذف از نیاز جذب'
                    ? (pos.preRemovalRequestStatus || 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی')
                    : pos.requestStatus,
                  users
                ).map((stage) => {
                  const isCompleted = isApprovalWorkflowActive && stage.status === 'completed';
                  const isCurrent = isApprovalWorkflowActive && stage.status === 'current';

                  return (
                    <div
                      key={stage.stageNumber}
                      className={`p-2.5 rounded-xl flex flex-col gap-1 transition-all ${
                        isCompleted
                          ? 'bg-emerald-50/60 border border-emerald-200 text-emerald-900 shadow-2xs ring-1 ring-emerald-200/50'
                          : isCurrent
                          ? 'bg-amber-50/45 border border-amber-200/90 text-amber-900 shadow-2xs ring-1 ring-amber-200/40'
                          : 'bg-white/60 border border-dashed border-slate-200 text-slate-400 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-vazir-fd ${
                          isCompleted
                            ? 'bg-emerald-100/70 text-emerald-700 border border-emerald-200/70'
                            : isCurrent
                            ? 'bg-amber-100/70 text-amber-800'
                            : 'bg-slate-100/80 text-slate-400'
                        }`}>
                          {stage.title}
                        </span>

                        {!isApprovalWorkflowActive ? (
                          <span className="text-[10px] font-medium text-slate-400">
                            غیرفعال
                          </span>
                        ) : isCompleted ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100/60 text-emerald-700 border border-emerald-200/70">
                            <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span>تائید شده</span>
                          </span>
                        ) : isCurrent ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50/80 text-amber-700 border border-amber-200/80">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                            <span>{pos.requestStatus === 'بدون درخواست' ? 'نقطه شروع تائید' : 'در انتظار تائید'}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-slate-400">
                            در صف تائید
                          </span>
                        )}
                      </div>

                      <span className={`font-bold text-[11px] mt-0.5 ${
                        isCompleted ? 'text-emerald-900' : isCurrent ? 'text-slate-800' : 'text-slate-400'
                      }`}>
                        تائید {stage.roleTitle}
                      </span>

                      {stage.approverName && (
                        <span
                          className={`text-[10px] truncate ${
                            isCompleted ? 'text-emerald-700/80' : isCurrent ? 'text-slate-500' : 'text-slate-400'
                          }`}
                          title={stage.approverName}
                        >
                          {stage.approverName}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {isApprovalWorkflowActive && isFinalApproved && (
              <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow-2xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>شروع فرایند جذب</span>
              </div>
            )}

            {isApprovalWorkflowActive && isRemovalPending && (
              <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 space-y-2.5 text-right">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-orange-950 flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4 text-orange-600 shrink-0" />
                    <span>درخواست حذف از نیاز جذب در انتظار تائید معاون طرح و برنامه‌ریزی وزارت نفت</span>
                  </span>
                </div>
                {pos.removalRequestNotes && (
                  <p className="text-[11px] text-orange-900 bg-white/80 border border-orange-200/80 rounded-lg px-2.5 py-1.5 leading-relaxed">
                    <strong className="font-bold">دلیل درخواست حذف از نیاز جذب:</strong> {pos.removalRequestNotes}
                  </p>
                )}
                {isDeputy ? (
                  <div className="flex items-center justify-end gap-2 flex-wrap pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const restoreStatus =
                          pos.preRemovalRequestStatus || 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی';
                        updateRequestStatus(
                          pos.id,
                          restoreStatus,
                          `درخواست حذف از نیاز جذب توسط ${currentUser.name} تائید نشد و سمت در برنامه جذب باقی ماند.`
                        );
                        setRequestModalPosition(null);
                      }}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 shadow-2xs transition-colors flex items-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>عدم تائید حذف (ابقا در نیاز جذب)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateRequestStatus(
                          pos.id,
                          'بدون درخواست',
                          `درخواست حذف از نیاز جذب توسط ${currentUser.name} تائید شد؛ سمت از نیاز جذب خارج و به مرحله اول بازگردانده شد.`
                        );
                        setRequestModalPosition(null);
                      }}
                      className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-orange-600 hover:bg-orange-500 shadow-xs transition-colors flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>تائید خروج از نیاز جذب و بازگشت به مرحله اول</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-orange-800 font-medium">
                    خروج این سمت از نیاز جذب و بازگشت به مرحله اول منوط به تائید معاون طرح و برنامه‌ریزی وزارت نفت است؛ در غیر این صورت امکان حذف سمت از نیاز وجود ندارد.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* کادر ثبت دلیل عدم تائید */}
          {isActionButtonsActive && showRejectConfirm && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-2.5 animate-in fade-in duration-150">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>ثبت عدم تائید درخواست جذب</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowRejectConfirm(false)}
                  className="text-[11px] text-rose-700 hover:underline font-medium"
                >
                  بستن
                </button>
              </div>
              <textarea
                rows={2}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="توضیح دلیل عدم تائید را بنویسید..."
                className="w-full py-2 px-3 bg-white border border-rose-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-500 text-xs text-slate-800"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRejectConfirm(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
                >
                  بازگشت
                </button>
                <button
                  type="button"
                  onClick={() => {
                    rejectRecruitmentRequest(pos.id, rejectReason);
                    setShowRejectConfirm(false);
                    setRequestModalPosition(null);
                  }}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>تائید و ثبت عدم تائید</span>
                </button>
              </div>
            </div>
          )}

          {/* کادر ثبت درخواست حذف از نیاز جذب (ویژه روسای برنامه‌ریزی) */}
          {isActionButtonsActive && isPlanningHead && isFinalApproved && showRemoveNeedConfirm && (
            <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 space-y-2.5 animate-in fade-in duration-150">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-orange-950 flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>ثبت درخواست حذف از نیاز جذب (ویژه رئیس برنامه‌ریزی)</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowRemoveNeedConfirm(false)}
                  className="text-[11px] text-orange-700 hover:underline font-medium"
                >
                  بستن
                </button>
              </div>
              <textarea
                rows={2}
                value={removeNeedReason}
                onChange={(e) => setRemoveNeedReason(e.target.value)}
                placeholder="دلیل و توجیه درخواست حذف این سمت از نیاز جذب را بنویسید..."
                className="w-full py-2 px-3 bg-white border border-orange-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs text-slate-800"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRemoveNeedConfirm(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
                >
                  بازگشت
                </button>
                <button
                  type="button"
                  onClick={() => {
                    requestRemovalFromRecruitmentNeed(pos.id, removeNeedReason);
                    setShowRemoveNeedConfirm(false);
                    setRequestModalPosition(null);
                  }}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-orange-600 hover:bg-orange-500 shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>تائید و ثبت درخواست حذف از نیاز جذب</span>
                </button>
              </div>
            </div>
          )}

          {/* Buttons */}
          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
            {isPlanningHead && (
              <button
                type="button"
                disabled={!(isFinalApproved && isActionButtonsActive)}
                title={
                  !isActionButtonsActive
                    ? 'این بخش فقط برای شیوه‌های فراخوان آزمون استخدامی، جذب نیروی قرارداد مدت معین، جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور و جذب نخبگان فعال است'
                    : isFinalApproved
                    ? 'ثبت درخواست حذف این سمت از نیاز جذب جهت تائید معاون طرح و برنامه‌ریزی وزارت نفت'
                    : 'امکان درخواست حذف از نیاز جذب فقط پس از تائید سمت در هر سه مرحله وجود دارد'
                }
                onClick={() => {
                  if (!(isFinalApproved && isActionButtonsActive)) return;
                  setShowRejectConfirm(false);
                  setShowRemoveNeedConfirm((prev) => !prev);
                }}
                className={`ml-auto px-4 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                  isFinalApproved && isActionButtonsActive
                    ? 'text-orange-950 bg-orange-100 hover:bg-orange-200 border-orange-300 shadow-xs cursor-pointer'
                    : 'text-slate-400 bg-slate-100 border-slate-200 cursor-not-allowed opacity-70'
                }`}
              >
                <Trash2 className={`w-4 h-4 ${isFinalApproved && isActionButtonsActive ? 'text-orange-700' : 'text-slate-400'}`} />
                <span>درخواست حذف از نیاز جذب</span>
              </button>
            )}
            <button
              type="button"
              disabled={!isActionButtonsActive}
              title={
                isActionButtonsActive
                  ? 'بستن و انصراف'
                  : 'این دکمه فقط برای شیوه‌های فراخوان آزمون استخدامی، جذب نیروی قرارداد مدت معین، جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور و جذب نخبگان فعال است'
              }
              onClick={() => {
                if (!isActionButtonsActive) return;
                setRequestModalPosition(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
                isActionButtonsActive
                  ? 'text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer'
                  : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed opacity-60'
              }`}
            >
              انصراف
            </button>
            <button
              type="button"
              disabled={!isActionButtonsActive}
              title={
                isActionButtonsActive
                  ? 'ثبت عدم تائید درخواست جذب'
                  : 'این دکمه فقط برای شیوه‌های فراخوان آزمون استخدامی، جذب نیروی قرارداد مدت معین، جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور و جذب نخبگان فعال است'
              }
              onClick={() => {
                if (!isActionButtonsActive) return;
                setShowRemoveNeedConfirm(false);
                setShowRejectConfirm((prev) => !prev);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                isActionButtonsActive
                  ? 'text-white bg-rose-600 hover:bg-rose-500 shadow-sm cursor-pointer'
                  : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed opacity-60'
              }`}
            >
              <XCircle className="w-4 h-4" />
              <span>عدم تائید</span>
            </button>
            {!isFinalApproved && (
              <button
                type="submit"
                disabled={!isActionButtonsActive}
                title={
                  isActionButtonsActive
                    ? 'تایید و ارسال درخواست جذب'
                    : 'این دکمه فقط برای شیوه‌های فراخوان آزمون استخدامی، جذب نیروی قرارداد مدت معین، جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور و جذب نخبگان فعال است'
                }
                className={`px-5 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                  isActionButtonsActive
                    ? 'text-white bg-emerald-700 hover:bg-emerald-600 shadow-sm cursor-pointer'
                    : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed opacity-60'
                }`}
              >
                <SendHorizontal className="w-4 h-4" />
                <span>تایید و ارسال درخواست جذب</span>
              </button>
            )}
          </div>

        </form>
        </div>

      </div>

      {/* Validation Modal */}
      {validationErrors.length > 0 && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setValidationErrors([])}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-rose-200 max-w-md w-full text-right overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-rose-700 text-white p-4 flex items-center justify-between border-b border-rose-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-800/80 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-rose-100" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">خطای اعتبارسنجی فرم درخواست</h4>
                  <p className="text-[11px] text-rose-100">لطفاً موارد زیر را پیش از ارسال درخواست تکمیل نمایید</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setValidationErrors([])}
                className="text-rose-100 hover:text-white p-1 rounded-lg hover:bg-rose-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5">
              <ul className="space-y-2">
                {validationErrors.map((err, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-900"
                  >
                    <span className="w-5 h-5 rounded-full bg-rose-200 text-rose-800 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      {toPersianDigits(idx + 1)}
                    </span>
                    <span className="leading-relaxed">{err}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setValidationErrors([])}
                className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-rose-700 hover:bg-rose-600 transition-colors shadow-xs"
              >
                متوجه شدم و اصلاح می‌کنم
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
