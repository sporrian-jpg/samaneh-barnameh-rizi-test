import React, { useState, useEffect, useMemo, useRef } from 'react';
import { X, Save, Building2, PlusCircle, AlertCircle, Layers, Network, Lock, ChevronDown, Check, Calendar, Info } from 'lucide-react';
import { 
  ALL_PREDEFINED_FIELDS_OF_STUDY, 
  FieldOfStudyDef, 
  getFieldCodeByTitle, 
  getFieldTitleByCode,
  getFieldByCodeOrTitle,
  getFieldTitle,
  getFieldCode
} from '../data/fieldsOfStudy';
import { useApp } from '../context/AppContext';
import { 
  Position, 
  CompanyCode, 
  COMPANIES, 
  RECRUITMENT_PLANS, 
  RecruitmentPlan, 
  OccupancyStatus, 
  EMPLOYMENT_TYPES,
  EmploymentType,
  DegreeLevel, 
  DEGREE_LEVELS,
  ALTERNATIVE_DEGREE_LEVELS,
  JobGroupingStatus,
  OIL_JOB_FAMILIES,
  JOB_LEVELS,
  getLevelLabel,
  IRAN_PROVINCES,
  GenderRequirement,
  POST_TYPES,
  OIL_POSITION_GRADES,
  WORKER_PERSONAL_GRADES,
  hasPersonalGrade,
  getAllowedPersonalGrades
} from '../types';
import { OIL_REGIONS, POPULAR_OIL_REGIONS } from '../data/regionsData';
import { 
  toPersianDigits, 
  computeJobFullCode, 
  PERSIAN_MONTHS, 
  PERSIAN_YEARS, 
  parsePersianDateParts, 
  formatPersianDateDetailed,
  normalizePositionGrade,
  normalizePersonalGradeForEmployment,
  formatPositionGrade,
  formatPositionNumber14,
  isValidPositionNumber14,
  toEnglishDigits
} from '../utils/formatters';
import {
  getManagementsForCompany,
  getOrganizationsForManagement,
  getSubOrganizationsForOrg,
  getLayer5ForSubOrg,
  buildHierarchyBreadcrumb
} from '../data/organizationHierarchy';
import { PersianDatePicker } from './PersianDatePicker';

export const PositionFormModal: React.FC = () => {
  const { 
    editModalPosition, 
    setEditModalPosition, 
    updatePosition, 
    addPosition, 
    deletePosition,
    currentUser,
    positions
  } = useApp();

  const isNew = editModalPosition === 'NEW';
  const editingPos = typeof editModalPosition === 'object' && editModalPosition !== null ? editModalPosition : null;

  const defaultCompany: CompanyCode = currentUser.company || 'NIOC';

  const [formData, setFormData] = useState({
    positionNumber: '',
    title: '',
    company: defaultCompany,
    companyName: COMPANIES[defaultCompany]?.name || '',
    management: '',
    organization: '',
    subOrganization: '',
    layer5: '',
    department: '',
    province: 'تهران',
    regionCode: '101',
    regionName: 'تهران',
    location: '',
    genderRequirement: 'زن یا مرد' as GenderRequirement,
    occupancyStatus: 'بلاتصدی' as OccupancyStatus,
    occupantName: '',
    employmentType: 'رسمی' as EmploymentType,
    occupantPersonalGrade: '14',
    vacantDate: '۱۴۰۳/۰۴/۱۵',
    recruitmentPlan: 'فراخوان آزمون استخدامی' as RecruitmentPlan | null,
    grade: '14',
    isRotational: false,
    rotationalSchedule: '۱۴ روز کار / ۱۴ روز استراحت',
    isShiftWork: false,
    shiftPattern: 'روزکار اداری',
    supervisorTitle: '',
    degreeLevel: 'کارشناسی' as DegreeLevel,
    fieldOfStudy1: '',
    fieldOfStudyCode1: '',
    fieldOfStudy2: '',
    fieldOfStudyCode2: '',
    fieldOfStudy3: '',
    fieldOfStudyCode3: '',
    alternativeDegreeLevel: 'فاقد جایگزین',
    altFieldOfStudy1: '',
    altFieldOfStudyCode1: '',
    altFieldOfStudy2: '',
    altFieldOfStudyCode2: '',
    altFieldOfStudy3: '',
    altFieldOfStudyCode3: '',
    proposedMajorPlanning: '',
    proposedMajorCode: '',
    jobGroupingReview: 'تایید شده' as JobGroupingStatus,
    postType: '',
    isOrgStructureBlocked: false,
    
    // خانواده‌های شغلی
    jobFamilyCode: '10',
    jobFamilyName: 'مدیریت',
    jobSubFamilyCode: '12',
    jobSubFamilyName: 'اجرایی',
    jobLevelCode: '1',
    jobFullCode: '10121'
  });

  const [error, setError] = useState<string | null>(null);
  const [titleMode, setTitleMode] = useState<'matched' | 'auto' | 'manual'>('auto');
  const [openComboboxKey, setOpenComboboxKey] = useState<string | null>(null);
  const [searchQueries, setSearchQueries] = useState<Record<string, string>>({});
  const comboboxContainerRef = useRef<HTMLDivElement>(null);

  const resolveAutoPositionTitle = (
    posNumberRaw: string,
    context: {
      jobSubFamilyName: string;
      jobFamilyName: string;
      jobLevelCode: string;
      layer5: string;
      subOrganization: string;
      organization: string;
    }
  ): { title: string; source: 'matched' | 'auto' } => {
    const digits = toEnglishDigits(posNumberRaw).replace(/\D/g, '');
    if (!digits) {
      return { title: '', source: 'auto' };
    }

    if (digits.length === 14) {
      const matched = positions.find(
        p => toEnglishDigits(p.positionNumber).replace(/\D/g, '') === digits
      );
      if (matched?.title) {
        return { title: matched.title, source: 'matched' };
      }
    }

    const prefixesByLevel: Record<string, string[]> = {
      '0': ['کارور', 'متصدی عملیات', 'اپراتور'],
      '1': ['کارشناس', 'متخصص اجرایی', 'کاردان فنی'],
      '2': ['کارشناس تخصصی', 'مهندس', 'تحلیل‌گر'],
      '3': ['کارشناس ارشد', 'مهندس ارشد', 'مسئول فنی'],
      '4': ['سرپرست', 'مهندس ارشد پروژه', 'مسئول واحد'],
      '5': ['رئیس اداره', 'رئیس', 'مدیر عملیاتی'],
      '8': ['مشاور تخصصی', 'مسئول طرح ویژه'],
      '9': ['مسئول اجرایی', 'متصدی امور عمومی']
    };

    const seed = parseInt(digits.slice(-6), 10) || 0;
    const prefixes = prefixesByLevel[context.jobLevelCode] || [
      'کارشناس',
      'کارشناس ارشد',
      'مهندس',
      'سرپرست'
    ];
    const prefix = prefixes[seed % prefixes.length];
    const subject = context.jobSubFamilyName || context.jobFamilyName || 'امور تخصصی';
    const unit = context.layer5 || context.subOrganization || context.organization || '';

    return {
      title: unit ? `${prefix} ${subject} (${unit})` : `${prefix} ${subject}`,
      source: 'auto'
    };
  };


  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (comboboxContainerRef.current && !comboboxContainerRef.current.contains(e.target as Node)) {
        setOpenComboboxKey(null);
        setSearchQueries({});
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const renderFieldCombobox = (
    key: string,
    label: string,
    isRequired: boolean,
    currentCode: string,
    badgeCode: string | undefined,
    colorTheme: 'emerald' | 'indigo',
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
      : (currentCode ? `کد ${toPersianDigits(resolvedCode)} — ${resolvedTitle}` : 'کلیک و انتخاب از لیست مصوب...');

    const themeClasses = colorTheme === 'emerald'
      ? {
          borderFocus: 'focus:border-emerald-500 focus:ring-emerald-500',
          badge: 'bg-emerald-100/90 text-emerald-800 border-emerald-300',
          headerText: 'text-emerald-800',
          activeBtn: 'bg-emerald-50 text-emerald-950 font-bold border-emerald-300',
          chevronActive: 'text-emerald-600',
          selectedInput: 'bg-emerald-50/40 border-emerald-300 font-semibold text-emerald-950'
        }
      : {
          borderFocus: 'focus:border-indigo-500 focus:ring-indigo-500',
          badge: 'bg-indigo-100/90 text-indigo-800 border-indigo-300',
          headerText: 'text-indigo-800',
          activeBtn: 'bg-indigo-50 text-indigo-950 font-bold border-indigo-300',
          chevronActive: 'text-indigo-600',
          selectedInput: 'bg-indigo-50/40 border-indigo-300 font-semibold text-indigo-950'
        };

    return (
      <div className="relative">
        <div className="flex items-center justify-between mb-1">
          <label className="block text-[11px] font-bold text-slate-700">
            {label} {isRequired && <span className="text-rose-500">*</span>}:
          </label>
        </div>

        <input
          type="text"
          required={isRequired}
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
            currentCode ? themeClasses.selectedInput : `bg-white border-slate-300 ${themeClasses.borderFocus}`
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
          className="absolute left-2.5 top-[27px] text-slate-400 hover:text-slate-700 p-0.5 rounded transition-transform"
          title="نمایش فهرست رشته‌ها و گرایش‌ها"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? `rotate-180 ${themeClasses.chevronActive}` : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute z-50 right-0 left-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-64 overflow-y-auto p-2 text-xs text-right">
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100 px-1 text-[10px] text-slate-500 font-semibold sticky top-0 bg-white z-10">
              <span className={`font-bold ${themeClasses.headerText}`}>فهرست مصوب نفت (عنوان و کد یکتا)</span>
              {currentCode && (
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setSearchQueries(prev => ({ ...prev, [key]: '' }));
                  }}
                  className="text-rose-500 hover:text-rose-700 hover:underline"
                >
                  پاک کردن انتخاب
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="p-3 text-center bg-rose-50/80 border border-rose-200 rounded-lg text-xs text-rose-700">
                <div className="font-bold mb-0.5">هیچ موردی با این عنوان یا کد در لیست مصوب یافت نشد</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  تایپ دستی پذیرفته نمی‌شود؛ لطفاً تنها از گزینه‌های موجود در فهرست انتخاب فرمایید.
                </div>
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
                          ? `${themeClasses.activeBtn} border` 
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="font-vazir-fd font-bold text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 shrink-0">
                          کد {toPersianDigits(item.code)}
                        </span>
                        <span className="truncate">{item.title}</span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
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

  // Cascading options derived from organization_hierarchy_no_code.json
  const currentManagements = useMemo(() => {
    return getManagementsForCompany(formData.company);
  }, [formData.company]);

  const currentOrganizations = useMemo(() => {
    return getOrganizationsForManagement(formData.company, formData.management);
  }, [formData.company, formData.management]);

  const currentSubOrgs = useMemo(() => {
    return getSubOrganizationsForOrg(formData.company, formData.management, formData.organization);
  }, [formData.company, formData.management, formData.organization]);

  const currentLayer5Options = useMemo(() => {
    return getLayer5ForSubOrg(formData.company, formData.management, formData.organization, formData.subOrganization);
  }, [formData.company, formData.management, formData.organization, formData.subOrganization]);

  useEffect(() => {
    if (editingPos) {
      const famCode = editingPos.jobFamilyCode || '10';
      const fam = OIL_JOB_FAMILIES.find(f => f.familyCode === famCode) || OIL_JOB_FAMILIES[0];
      const famName = editingPos.jobFamilyName || fam.familyName;

      const subCode = editingPos.jobSubFamilyCode || fam.subFamilies[0]?.subFamilyCode || '12';
      const sub = fam.subFamilies.find(s => s.subFamilyCode === subCode) || fam.subFamilies[0];
      const subName = editingPos.jobSubFamilyName || sub?.subFamilyName || '';

      const lvlCode = editingPos.jobLevelCode || (sub?.levels && sub.levels.length > 0 ? String(sub.levels[0]) : '1');
      const fullCode = editingPos.jobFullCode || `${fam.familyCode}${sub?.subFamilyCode || '12'}${lvlCode}`;

      const posCompany: CompanyCode = editingPos.company || defaultCompany;
      const mgts = getManagementsForCompany(posCompany);
      const posMgt = editingPos.management || mgts[0] || '';
      const orgs = getOrganizationsForManagement(posCompany, posMgt);
      const posOrg = editingPos.organization || orgs[0] || '';
      const subOrgs = getSubOrganizationsForOrg(posCompany, posMgt, posOrg);
      const posSubOrg = editingPos.subOrganization || subOrgs[0] || '';
      const l5List = getLayer5ForSubOrg(posCompany, posMgt, posOrg, posSubOrg);
      const posL5 = editingPos.layer5 || (l5List.length > 0 ? l5List[0] : '');
      const breadcrumb = editingPos.department || buildHierarchyBreadcrumb({
        management: posMgt,
        organization: posOrg,
        subOrganization: posSubOrg,
        layer5: posL5
      });

      setTitleMode('matched');
      setFormData({
        positionNumber: editingPos.positionNumber || '',
        title: editingPos.title || '',
        company: posCompany,
        companyName: editingPos.companyName || COMPANIES[posCompany]?.name || '',
        management: posMgt,
        organization: posOrg,
        subOrganization: posSubOrg,
        layer5: posL5,
        department: breadcrumb,
        province: editingPos.province || 'تهران',
        regionCode: editingPos.regionCode || '101',
        regionName: editingPos.regionName || 'تهران',
        location: editingPos.location || '',
        genderRequirement: editingPos.genderRequirement || 'زن یا مرد',
        occupancyStatus: editingPos.occupancyStatus || 'بلاتصدی',
        occupantName: editingPos.occupantName || '',
        employmentType: editingPos.employmentType || ('رسمی' as EmploymentType),
        occupantPersonalGrade: hasPersonalGrade(editingPos.employmentType || 'رسمی')
          ? (
              normalizePersonalGradeForEmployment(editingPos.occupantPersonalGrade, editingPos.employmentType || 'رسمی') ||
              normalizePersonalGradeForEmployment(editingPos.grade, editingPos.employmentType || 'رسمی') ||
              getAllowedPersonalGrades(editingPos.employmentType || 'رسمی')[0]
            )
          : '',
        vacantDate: editingPos.vacantDate || '',
        recruitmentPlan: editingPos.recruitmentPlan || null,
        grade: normalizePositionGrade(editingPos.grade) || '14',
        isRotational: editingPos.isRotational ?? false,
        rotationalSchedule: editingPos.rotationalSchedule || '۱۴ روز کار / ۱۴ روز استراحت',
        isShiftWork: editingPos.isShiftWork ?? false,
        shiftPattern: editingPos.shiftPattern || 'روزکار اداری',
        supervisorTitle: editingPos.supervisorTitle || '',
        degreeLevel: editingPos.degreeLevel || 'کارشناسی',
        fieldOfStudy1: getFieldCode(editingPos.fieldOfStudy1) || editingPos.fieldOfStudyCode1 || '',
        fieldOfStudyCode1: getFieldCode(editingPos.fieldOfStudy1) || editingPos.fieldOfStudyCode1 || '',
        fieldOfStudy2: getFieldCode(editingPos.fieldOfStudy2) || editingPos.fieldOfStudyCode2 || '',
        fieldOfStudyCode2: getFieldCode(editingPos.fieldOfStudy2) || editingPos.fieldOfStudyCode2 || '',
        fieldOfStudy3: getFieldCode(editingPos.fieldOfStudy3) || editingPos.fieldOfStudyCode3 || '',
        fieldOfStudyCode3: getFieldCode(editingPos.fieldOfStudy3) || editingPos.fieldOfStudyCode3 || '',
        alternativeDegreeLevel: editingPos.alternativeDegreeLevel || 'فاقد جایگزین',
        altFieldOfStudy1: getFieldCode(editingPos.altFieldOfStudy1) || editingPos.altFieldOfStudyCode1 || '',
        altFieldOfStudyCode1: getFieldCode(editingPos.altFieldOfStudy1) || editingPos.altFieldOfStudyCode1 || '',
        altFieldOfStudy2: getFieldCode(editingPos.altFieldOfStudy2) || editingPos.altFieldOfStudyCode2 || '',
        altFieldOfStudyCode2: getFieldCode(editingPos.altFieldOfStudy2) || editingPos.altFieldOfStudyCode2 || '',
        altFieldOfStudy3: getFieldCode(editingPos.altFieldOfStudy3) || editingPos.altFieldOfStudyCode3 || '',
        altFieldOfStudyCode3: getFieldCode(editingPos.altFieldOfStudy3) || editingPos.altFieldOfStudyCode3 || '',
        proposedMajorPlanning: editingPos.proposedMajorPlanning || '',
        proposedMajorCode: editingPos.proposedMajorCode || getFieldCode(editingPos.proposedMajorPlanning),
        jobGroupingReview: editingPos.jobGroupingReview || 'تایید شده',
        postType: editingPos.postType || '',
        isOrgStructureBlocked: Boolean(editingPos.isOrgStructureBlocked),
        jobFamilyCode: fam.familyCode,
        jobFamilyName: famName,
        jobSubFamilyCode: sub?.subFamilyCode || subCode,
        jobSubFamilyName: subName,
        jobLevelCode: lvlCode,
        jobFullCode: fullCode
      });
    } else if (isNew) {
      const defaultFam = OIL_JOB_FAMILIES[0];
      const defaultSub = defaultFam.subFamilies[0];
      const defaultLvl = defaultSub.levels[0] ?? 1;

      const initCompany: CompanyCode = currentUser.company || 'NIOC';
      const mgts = getManagementsForCompany(initCompany);
      const initMgt = mgts[0] || '';
      const orgs = getOrganizationsForManagement(initCompany, initMgt);
      const initOrg = orgs[0] || '';
      const subOrgs = getSubOrganizationsForOrg(initCompany, initMgt, initOrg);
      const initSubOrg = subOrgs[0] || '';
      const l5List = getLayer5ForSubOrg(initCompany, initMgt, initOrg, initSubOrg);
      const initL5 = l5List[0] || '';
      const initialDept = buildHierarchyBreadcrumb({
        management: initMgt,
        organization: initOrg,
        subOrganization: initSubOrg,
        layer5: initL5
      });

      const generatedPosNumber = formatPositionNumber14(String(Math.floor(1000 + Math.random() * 900000)));
      const autoResolved = resolveAutoPositionTitle(generatedPosNumber, {
        jobSubFamilyName: defaultSub.subFamilyName,
        jobFamilyName: defaultFam.familyName,
        jobLevelCode: String(defaultLvl),
        layer5: initL5,
        subOrganization: initSubOrg,
        organization: initOrg
      });

      setTitleMode(autoResolved.source);
      setFormData({
        positionNumber: generatedPosNumber,
        title: autoResolved.title,
        company: initCompany,
        companyName: COMPANIES[initCompany]?.name || '',
        management: initMgt,
        organization: initOrg,
        subOrganization: initSubOrg,
        layer5: initL5,
        department: initialDept,
        province: 'تهران',
        regionCode: '101',
        regionName: 'تهران',
        location: '',
        genderRequirement: 'زن یا مرد' as GenderRequirement,
        occupancyStatus: 'بلاتصدی',
        occupantName: '',
        employmentType: 'رسمی' as EmploymentType,
        occupantPersonalGrade: '14',
        vacantDate: '۱۴۰۳/۰۴/۱۵',
        recruitmentPlan: 'فراخوان آزمون استخدامی',
        grade: '14',
        isRotational: false,
        rotationalSchedule: '۱۴ روز کار / ۱۴ روز استراحت',
        isShiftWork: false,
        shiftPattern: 'روزکار اداری',
        supervisorTitle: '',
        degreeLevel: 'کارشناسی',
        fieldOfStudy1: '',
        fieldOfStudyCode1: '',
        fieldOfStudy2: '',
        fieldOfStudyCode2: '',
        fieldOfStudy3: '',
        fieldOfStudyCode3: '',
        alternativeDegreeLevel: 'فاقد جایگزین',
        altFieldOfStudy1: '',
        altFieldOfStudyCode1: '',
        altFieldOfStudy2: '',
        altFieldOfStudyCode2: '',
        altFieldOfStudy3: '',
        altFieldOfStudyCode3: '',
        proposedMajorPlanning: '',
        proposedMajorCode: '',
        jobGroupingReview: 'تایید شده',
        postType: '',
        isOrgStructureBlocked: false,
        jobFamilyCode: defaultFam.familyCode,
        jobFamilyName: defaultFam.familyName,
        jobSubFamilyCode: defaultSub.subFamilyCode,
        jobSubFamilyName: defaultSub.subFamilyName,
        jobLevelCode: String(defaultLvl),
        jobFullCode: `${defaultFam.familyCode}${defaultSub.subFamilyCode}${defaultLvl}`
      });
    }
  }, [editingPos, isNew, currentUser]);

  useEffect(() => {
    if (titleMode !== 'auto') return;
    const digits = toEnglishDigits(formData.positionNumber).replace(/\D/g, '');
    if (digits.length !== 14) return;
    const resolved = resolveAutoPositionTitle(formData.positionNumber, {
      jobSubFamilyName: formData.jobSubFamilyName,
      jobFamilyName: formData.jobFamilyName,
      jobLevelCode: formData.jobLevelCode,
      layer5: formData.layer5,
      subOrganization: formData.subOrganization,
      organization: formData.organization
    });
    if (resolved.title && resolved.title !== formData.title) {
      setFormData(prev => ({ ...prev, title: resolved.title }));
    }
  }, [
    titleMode,
    formData.positionNumber,
    formData.jobSubFamilyName,
    formData.jobFamilyName,
    formData.jobLevelCode,
    formData.layer5,
    formData.subOrganization,
    formData.organization
  ]);

  if (!editModalPosition) return null;

  // Hierarchical cascading handlers
  const handleCompanyChange = (newCompany: CompanyCode) => {
    const mgts = getManagementsForCompany(newCompany);
    const mgt = mgts[0] || '';
    const orgs = getOrganizationsForManagement(newCompany, mgt);
    const org = orgs[0] || '';
    const subOrgs = getSubOrganizationsForOrg(newCompany, mgt, org);
    const subOrg = subOrgs[0] || '';
    const l5s = getLayer5ForSubOrg(newCompany, mgt, org, subOrg);
    const l5 = l5s[0] || '';
    const dept = buildHierarchyBreadcrumb({ management: mgt, organization: org, subOrganization: subOrg, layer5: l5 });

    setFormData(prev => ({
      ...prev,
      company: newCompany,
      companyName: COMPANIES[newCompany]?.name || '',
      management: mgt,
      organization: org,
      subOrganization: subOrg,
      layer5: l5,
      department: dept
    }));
  };

  const handleManagementChange = (newMgt: string) => {
    const orgs = getOrganizationsForManagement(formData.company, newMgt);
    const org = orgs[0] || '';
    const subOrgs = getSubOrganizationsForOrg(formData.company, newMgt, org);
    const subOrg = subOrgs[0] || '';
    const l5s = getLayer5ForSubOrg(formData.company, newMgt, org, subOrg);
    const l5 = l5s[0] || '';
    const dept = buildHierarchyBreadcrumb({ management: newMgt, organization: org, subOrganization: subOrg, layer5: l5 });

    setFormData(prev => ({
      ...prev,
      management: newMgt,
      organization: org,
      subOrganization: subOrg,
      layer5: l5,
      department: dept
    }));
  };

  const handleOrganizationChange = (newOrg: string) => {
    const subOrgs = getSubOrganizationsForOrg(formData.company, formData.management, newOrg);
    const subOrg = subOrgs[0] || '';
    const l5s = getLayer5ForSubOrg(formData.company, formData.management, newOrg, subOrg);
    const l5 = l5s[0] || '';
    const dept = buildHierarchyBreadcrumb({ management: formData.management, organization: newOrg, subOrganization: subOrg, layer5: l5 });

    setFormData(prev => ({
      ...prev,
      organization: newOrg,
      subOrganization: subOrg,
      layer5: l5,
      department: dept
    }));
  };

  const handleSubOrgChange = (newSubOrg: string) => {
    const l5s = getLayer5ForSubOrg(formData.company, formData.management, formData.organization, newSubOrg);
    const l5 = l5s[0] || '';
    const dept = buildHierarchyBreadcrumb({ management: formData.management, organization: formData.organization, subOrganization: newSubOrg, layer5: l5 });

    setFormData(prev => ({
      ...prev,
      subOrganization: newSubOrg,
      layer5: l5,
      department: dept
    }));
  };

  const handleLayer5Change = (newL5: string) => {
    const dept = buildHierarchyBreadcrumb({
      management: formData.management,
      organization: formData.organization,
      subOrganization: formData.subOrganization,
      layer5: newL5
    });

    setFormData(prev => ({
      ...prev,
      layer5: newL5,
      department: dept
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedPosNum = toEnglishDigits(formData.positionNumber).replace(/\D/g, '');
    if (!formData.positionNumber.trim()) {
      setError('لطفاً شماره سمت را وارد کنید.');
      return;
    }
    if (!isValidPositionNumber14(formData.positionNumber)) {
      setError('شماره سمت سازمانی باید دقیقاً ۱۴ رقم باشد (مثال: ۰۱۱۰۱۰۰۰۰۰۰۰۰۱).');
      return;
    }
    if (!formData.title.trim()) {
      setError('لطفاً عنوان سمت را وارد کنید.');
      return;
    }
    if (!formData.fieldOfStudy1.trim()) {
      setError('حداقل رشته و گرایش تحصیلی ۱ الزامی است.');
      return;
    }
    const match1 = ALL_PREDEFINED_FIELDS_OF_STUDY.find(
      f => f.title === formData.fieldOfStudy1.trim() || f.code === formData.fieldOfStudyCode1
    );
    if (!match1) {
      setError('رشته و گرایش تحصیلی ۱ باید حتماً از فهرست گزینه‌های مصوب وزارت نفت انتخاب شود.');
      return;
    }
    if (formData.fieldOfStudy2 && formData.fieldOfStudy2.trim()) {
      const match2 = ALL_PREDEFINED_FIELDS_OF_STUDY.find(
        f => f.title === formData.fieldOfStudy2.trim() || f.code === formData.fieldOfStudyCode2
      );
      if (!match2) {
        setError('رشته و گرایش تحصیلی ۲ باید حتماً از فهرست گزینه‌های مصوب وزارت نفت انتخاب شود.');
        return;
      }
    }
    if (formData.fieldOfStudy3 && formData.fieldOfStudy3.trim()) {
      const match3 = ALL_PREDEFINED_FIELDS_OF_STUDY.find(
        f => f.title === formData.fieldOfStudy3.trim() || f.code === formData.fieldOfStudyCode3
      );
      if (!match3) {
        setError('رشته و گرایش تحصیلی ۳ باید حتماً از فهرست گزینه‌های مصوب وزارت نفت انتخاب شود.');
        return;
      }
    }

    const code1 = formData.fieldOfStudyCode1 || match1.code;
    const code2 = formData.fieldOfStudy2 ? (formData.fieldOfStudyCode2 || getFieldCode(formData.fieldOfStudy2)) : '';
    const code3 = formData.fieldOfStudy3 ? (formData.fieldOfStudyCode3 || getFieldCode(formData.fieldOfStudy3)) : '';

    const altCode1 = formData.altFieldOfStudy1 ? (formData.altFieldOfStudyCode1 || getFieldCode(formData.altFieldOfStudy1)) : '';
    const altCode2 = formData.altFieldOfStudy2 ? (formData.altFieldOfStudyCode2 || getFieldCode(formData.altFieldOfStudy2)) : '';
    const altCode3 = formData.altFieldOfStudy3 ? (formData.altFieldOfStudyCode3 || getFieldCode(formData.altFieldOfStudy3)) : '';

    const propCode = formData.proposedMajorPlanning ? (formData.proposedMajorCode || getFieldCode(formData.proposedMajorPlanning)) : '';

    const finalFullCode = computeJobFullCode(formData.jobFamilyCode, formData.jobSubFamilyCode, formData.jobLevelCode);
    const finalDepartment = formData.department || buildHierarchyBreadcrumb({
      management: formData.management,
      organization: formData.organization,
      subOrganization: formData.subOrganization,
      layer5: formData.layer5
    });

    const dataToSave = {
      ...formData,
      positionNumber: normalizedPosNum,
      fieldOfStudy1: code1,
      fieldOfStudyCode1: code1,
      fieldOfStudy2: code2,
      fieldOfStudyCode2: code2,
      fieldOfStudy3: code3,
      fieldOfStudyCode3: code3,
      altFieldOfStudy1: altCode1,
      altFieldOfStudyCode1: altCode1,
      altFieldOfStudy2: altCode2,
      altFieldOfStudyCode2: altCode2,
      altFieldOfStudy3: altCode3,
      altFieldOfStudyCode3: altCode3,
      proposedMajorCode: propCode,
      department: finalDepartment,
      jobFullCode: finalFullCode,
      employmentType: formData.occupancyStatus === 'دارای شاغل' ? formData.employmentType : undefined,
      occupantPersonalGrade: formData.occupancyStatus === 'دارای شاغل' && hasPersonalGrade(formData.employmentType)
        ? (
            normalizePersonalGradeForEmployment(formData.occupantPersonalGrade, formData.employmentType) ||
            normalizePersonalGradeForEmployment(formData.grade, formData.employmentType) ||
            getAllowedPersonalGrades(formData.employmentType)[0]
          )
        : undefined
    };

    if (isNew) {
      addPosition({
        ...dataToSave,
        requestStatus: 'بدون درخواست'
      });
    } else if (editingPos) {
      updatePosition(editingPos.id, dataToSave);
    }

    setEditModalPosition(null);
  };

  const handleDelete = () => {
    if (editingPos && confirm('آیا از حذف این سمت از سامانه اطمینان دارید؟')) {
      deletePosition(editingPos.id);
      setEditModalPosition(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full text-right overflow-hidden my-6">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 flex items-center justify-center text-white">
              {isNew ? <PlusCircle className="w-5 h-5" /> : <Save className="w-5 h-5" />}
            </div>
            <div>
              <span className="text-xs text-emerald-400 font-semibold">
                {isNew ? 'تعریف سمت سازمانی جدید' : 'ویرایش مشخصات سمت سازمانی'}
              </span>
              <h3 className="text-base sm:text-lg font-bold text-white">
                {isNew ? 'افزودن سمت به ساختار تفصیلی صنعت نفت' : formData.title || 'ویرایش سمت'}
              </h3>
            </div>
          </div>
          <button
            onClick={() => setEditModalPosition(null)}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="m-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* شماره سمت */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                شماره سمت سازمانی <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={14}
                value={formData.positionNumber}
                onChange={(e) => {
                  const nextPosNum = e.target.value;
                  const digits = toEnglishDigits(nextPosNum).replace(/\D/g, '');
                  if (digits.length === 14) {
                    const resolved = resolveAutoPositionTitle(nextPosNum, {
                      jobSubFamilyName: formData.jobSubFamilyName,
                      jobFamilyName: formData.jobFamilyName,
                      jobLevelCode: formData.jobLevelCode,
                      layer5: formData.layer5,
                      subOrganization: formData.subOrganization,
                      organization: formData.organization
                    });
                    setTitleMode(resolved.source);
                    setFormData(prev => ({
                      ...prev,
                      positionNumber: nextPosNum,
                      title: resolved.title
                    }));
                  } else {
                    setFormData(prev => ({
                      ...prev,
                      positionNumber: nextPosNum,
                      title: digits.length === 0 && titleMode !== 'manual' ? '' : prev.title
                    }));
                  }
                }}
                placeholder="مثلاً: ۰۱۱۰۱۰۰۰۰۰۰۰۰۱"
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-vazir-fd text-xs tracking-wide"
              />
            </div>

            {/* عنوان سمت */}
            <div className="sm:col-span-2">
              <label className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-700 mb-1">
                <span>
                  عنوان سمت سازمانی <span className="text-rose-500">*</span>
                </span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                  titleMode === 'matched'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : titleMode === 'auto'
                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}>
                  {titleMode === 'matched'
                    ? 'تکمیل خودکار از شماره سمت'
                    : titleMode === 'auto'
                    ? 'تکمیل خودکار متناسب با شماره سمت'
                    : 'ویرایش دستی'}
                </span>
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => {
                  setTitleMode('manual');
                  setFormData(prev => ({ ...prev, title: e.target.value }));
                }}
                placeholder="پس از ورود شماره سمت ۱۴ رقمی به‌صورت خودکار تکمیل می‌شود"
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
              />
            </div>
          </div>

          {/* نوع سمت / کد سمت (Post Type) */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              کد سمت / نوع سمت (Post Type)
            </label>
            <select
              value={formData.postType}
              onChange={(e) => setFormData({ ...formData, postType: e.target.value })}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 text-xs font-medium text-slate-800"
            >
              <option value="">(فاقد کد / عادی)</option>
              {POST_TYPES.map(pt => (
                <option key={pt.code} value={pt.code}>
                  کد {toPersianDigits(pt.code)}{pt.name ? ` — ${pt.name}` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* سلسله مراتب سازمانی و شرکتی سمت (جایگزین شده از فایل ساختار سازمانی تفصیلی صنعت نفت) */}
          <div className="bg-slate-50/90 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex items-center gap-2">
                <Network className="w-4 h-4 text-emerald-700" />
                <span className="font-bold text-slate-900 text-xs">
                  سلسله مراتب سازمانی و شرکتی سمت (چارت مصوب صنعت نفت):
                </span>
              </div>
              <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                سلسله مراتب ۵ سطحی رسمی
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* سطح ۱: شرکت اصلی / ستاد */}
              <div className="flex flex-col gap-1.5 bg-white p-2.5 rounded-lg border border-slate-200">
                <label className="block text-[11px] font-bold text-slate-700">
                  سطح ۱: شرکت اصلی / ستاد <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.company}
                  onChange={(e) => handleCompanyChange(e.target.value as CompanyCode)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-semibold cursor-pointer hover:border-slate-300 transition-colors truncate"
                >
                  {Object.values(COMPANIES).map(c => (
                    <option key={c.code} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* سطح ۲: مدیریت / شرکت فرعی */}
              <div className="flex flex-col gap-1.5 bg-white p-2.5 rounded-lg border border-slate-200">
                <label className="block text-[11px] font-bold text-slate-700">
                  سطح ۲: مدیریت / شرکت فرعی <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.management}
                  onChange={(e) => handleManagementChange(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-medium truncate"
                >
                  {currentManagements.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* سطح ۳: کد سازمان */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  سطح ۳: سازمان / منطقه عملیاتی / پالایشگاه <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.organization}
                  onChange={(e) => handleOrganizationChange(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-medium"
                >
                  {currentOrganizations.map(o => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>

              {/* سطح ۴: کد سازمان فرعی */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  سطح ۴: سازمان فرعی / اداره / قسمت <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.subOrganization}
                  onChange={(e) => handleSubOrgChange(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-medium"
                >
                  {currentSubOrgs.map(so => (
                    <option key={so} value={so}>{so}</option>
                  ))}
                </select>
              </div>

              {/* سطح ۵: لایه پنجم (در صورت وجود) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  سطح ۵: لایه پنجم (واحد / دفتر / دایره تخصصی)
                </label>
                {currentLayer5Options.length > 0 ? (
                  <select
                    value={formData.layer5}
                    onChange={(e) => handleLayer5Change(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-medium"
                  >
                    <option value="">(انتخاب لایه پنجم ساختار)</option>
                    {currentLayer5Options.map(l5 => (
                      <option key={l5} value={l5}>{l5}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={formData.layer5}
                    onChange={(e) => handleLayer5Change(e.target.value)}
                    placeholder="(فاقد لایه پنجم در ساختار مصوب، یا درج اختیاری)"
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
                  />
                )}
              </div>

              {/* استان محل خدمت */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  استان محل خدمت <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.province}
                  onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-medium cursor-pointer"
                >
                  {IRAN_PROVINCES.map(prv => (
                    <option key={prv} value={prv}>{prv}</option>
                  ))}
                </select>
              </div>

              {/* محل خدمت */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  موقعیت جغرافیایی <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="مثلاً: عسلویه، جزیره خارگ، اهواز، تهران..."
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
                />
              </div>

              {/* منطقه محل خدمت بر اساس کدینگ مصوب وزارت نفت (فایل mantagheh.json) */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    منطقه محل خدمت (کدینگ مصوب وزارت نفت از سامانه) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-emerald-700 font-mono font-semibold">
                    کد منطقه فعال: {toPersianDigits(formData.regionCode || '۱۰۱')} — {formData.regionName || 'تهران'}
                  </span>
                </div>
                <select
                  value={`${formData.regionCode}|${formData.regionName}`}
                  onChange={(e) => {
                    const [code, name] = e.target.value.split('|');
                    if (code && name) {
                      setFormData(prev => ({
                        ...prev,
                        regionCode: code,
                        regionName: name,
                        location: prev.location || name
                      }));
                    }
                  }}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-medium cursor-pointer"
                >
                  <optgroup label="مناطق پرکاربرد و قطب‌های اصلی صنعت نفت">
                    {POPULAR_OIL_REGIONS.map(reg => (
                      <option key={`pop-${reg.code}-${reg.name}`} value={`${reg.code}|${reg.name}`}>
                        کد {reg.code} - {reg.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="کلیه مناطق و نواحی مصوب سامانه">
                    {OIL_REGIONS.map(reg => (
                      <option key={`all-${reg.code}-${reg.name}`} value={`${reg.code}|${reg.name}`}>
                        کد {reg.code} - {reg.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>

            {/* مسیر کامل سلسله مراتب سازمانی */}
            <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
                <span className="font-bold text-slate-800">مسیر سلسله مراتب سازمانی سمت:</span>
                <span className="text-emerald-800 font-bold break-all">
                  {formData.department || buildHierarchyBreadcrumb({
                    management: formData.management,
                    organization: formData.organization,
                    subOrganization: formData.subOrganization,
                    layer5: formData.layer5
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* فیلد بلوکه ساختار سازمانی */}
          <div className={`p-4 rounded-xl border transition-all ${
            formData.isOrgStructureBlocked 
              ? 'bg-rose-50/90 border-rose-300 ring-1 ring-rose-400/40' 
              : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className={`p-2 rounded-lg mt-0.5 shrink-0 ${
                  formData.isOrgStructureBlocked ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-600'
                }`}>
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <label htmlFor="isOrgStructureBlocked" className="font-bold text-xs cursor-pointer flex items-center gap-2 text-slate-900">
                    <span>بلوکه ساختار سازمانی</span>
                    {formData.isOrgStructureBlocked ? (
                      <span className="text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded-full font-medium">
                        سمت بلوکه است (غیرمجاز برای جذب)
                      </span>
                    ) : (
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
                        غیر بلوکه (فعال)
                      </span>
                    )}
                  </label>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                    با تیک زدن این گزینه، سمت به عنوان <strong>«بلوکه ساختار سازمانی»</strong> تعیین گردیده و امکان ثبت درخواست جذب برای آن در سامانه قفل می‌شود.
                  </p>
                </div>
              </div>
              
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input
                  type="checkbox"
                  id="isOrgStructureBlocked"
                  checked={formData.isOrgStructureBlocked}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    isOrgStructureBlocked: e.target.checked,
                    recruitmentPlan: e.target.checked ? null : formData.recruitmentPlan
                  })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
              </label>
            </div>
            
            {formData.isOrgStructureBlocked && (
              <div className="mt-3 pt-2.5 border-t border-rose-200/80 flex items-center gap-2 text-[11px] text-rose-800 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                <span>توجه: این سمت بلوکه شده است و پس از ذخیره، امکان ثبت هیچ‌گونه درخواست جذبی برای آن وجود نخواهد داشت.</span>
              </div>
            )}
          </div>

          {/* وضعیت تصدی، شاغل و تاریخ خالی شدن سمت */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <label className="text-xs font-bold text-slate-800 whitespace-nowrap">
                  وضعیت تصدی سمت <span className="text-rose-500">*</span>:
                </label>
                <select
                  value={formData.occupancyStatus}
                  onChange={(e) => {
                    const newStatus = e.target.value as OccupancyStatus;
                    if (newStatus === 'دارای شاغل') {
                      setFormData(prev => ({
                        ...prev,
                        occupancyStatus: 'دارای شاغل',
                        vacantDate: ''
                      }));
                    } else {
                      setFormData(prev => ({
                        ...prev,
                        occupancyStatus: 'بلاتصدی',
                        occupantName: '',
                        vacantDate: prev.vacantDate || '1403/04/15'
                      }));
                    }
                  }}
                  className={`p-2 bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold ${
                    formData.occupancyStatus === 'بلاتصدی'
                      ? 'border-amber-300 text-amber-900 bg-amber-50/50'
                      : 'border-slate-300 text-slate-800'
                  }`}
                >
                  <option value="بلاتصدی">بلاتصدی (خالی و آماده جذب)</option>
                  <option value="دارای شاغل">دارای شاغل</option>
                </select>
              </div>

              <div className="text-[11px] text-slate-500 font-medium">
                {formData.occupancyStatus === 'بلاتصدی' ? (
                  <span className="inline-flex items-center gap-1.5 text-amber-800 bg-amber-100/70 border border-amber-200 px-2.5 py-1 rounded-md">
                    <Calendar className="w-3.5 h-3.5 text-amber-700" />
                    <span>تاریخ خالی شدن سمت صرفاً برای سمت‌های بلاتصدی فعال است</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-slate-600 bg-slate-200/70 px-2.5 py-1 rounded-md">
                    <Info className="w-3.5 h-3.5 text-slate-500" />
                    <span>سمت دارای شاغل - تاریخ خالی شدن فاقد موضوعیت است</span>
                  </span>
                )}
              </div>
            </div>

            {/* در حالت دارای شاغل: ورودی نام شاغل + رابطه استخدامی + پایه شخصی شاغل */}
            {formData.occupancyStatus === 'دارای شاغل' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      نام و مشخصات شاغل فعلی:
                    </label>
                    <input
                      type="text"
                      value={formData.occupantName}
                      onChange={(e) => setFormData({ ...formData, occupantName: e.target.value })}
                      placeholder="مثلاً: مهندس رضایی (بازنشستگی شهریور ۱۴۰۴)"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      رابطه استخدامی شاغل:
                    </label>
                    <select
                      value={formData.employmentType}
                      onChange={(e) => {
                        const nextEmp = e.target.value as EmploymentType;
                        const nextAllowed = getAllowedPersonalGrades(nextEmp);
                        setFormData({
                          ...formData,
                          employmentType: nextEmp,
                          occupantPersonalGrade: hasPersonalGrade(nextEmp)
                            ? (
                                normalizePersonalGradeForEmployment(formData.occupantPersonalGrade, nextEmp) ||
                                normalizePersonalGradeForEmployment(formData.grade, nextEmp) ||
                                nextAllowed[0] ||
                                ''
                              )
                            : ''
                        });
                      }}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-semibold text-slate-800"
                    >
                      {EMPLOYMENT_TYPES.map(emp => (
                        <option key={emp} value={emp}>{emp}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      پایه شخصی شاغل:
                    </label>
                    {hasPersonalGrade(formData.employmentType) ? (
                      <select
                        value={
                          normalizePersonalGradeForEmployment(formData.occupantPersonalGrade, formData.employmentType) ||
                          normalizePersonalGradeForEmployment(formData.grade, formData.employmentType) ||
                          getAllowedPersonalGrades(formData.employmentType)[0]
                        }
                        onChange={(e) => setFormData({ ...formData, occupantPersonalGrade: e.target.value })}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-semibold text-slate-800 font-vazir-fd"
                      >
                        {(formData.employmentType === 'کارگر (رسمی)' ? WORKER_PERSONAL_GRADES : OIL_POSITION_GRADES).map(g => (
                          <option key={g} value={g}>پایه {formatPositionGrade(g)}</option>
                        ))}
                      </select>
                    ) : (
                      <div className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-500 flex items-center">
                        بدون پایه شخصی (مختص رسمی و کارگر رسمی)
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-slate-100 rounded-lg border border-slate-200 text-slate-600 text-xs flex items-center gap-2">
                  <Info className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>
                    <strong>فاقد موضوعیت:</strong> از آنجا که این سمت در وضعیت «دارای شاغل» قرار دارد، ثبت «تاریخ خالی شدن سمت» برای آن موضوعیت نداشته و غیرفعال است.
                  </span>
                </div>
              </div>
            )}

            {/* در حالت بلاتصدی: فیلد متنی خلاصه که با کلیک روی آن تقویم شمسی باز می‌شود */}
            {formData.occupancyStatus === 'بلاتصدی' && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2.5 bg-amber-50/50 rounded-xl border border-amber-200">
                <div className="flex items-center gap-2 shrink-0">
                  <label className="text-xs font-bold text-slate-800 whitespace-nowrap flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-amber-600" />
                    <span>تاریخ خالی شدن سمت:</span>
                  </label>
                  <span className="text-[10px] text-amber-800 bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded font-medium">
                    (صرفاً بلاتصدی)
                  </span>
                </div>

                <div className="flex-1 max-w-xs">
                  <PersianDatePicker
                    value={formData.vacantDate}
                    onChange={(newDate) => setFormData(prev => ({ ...prev, vacantDate: newDate }))}
                    placeholder="۱۴۰۳/۰۴/۱۵"
                  />
                </div>
              </div>
            )}
          </div>

          {/* شرایط جنسیتی تصدی سمت */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center gap-2.5">
            <label className="text-[11px] font-bold text-slate-700 whitespace-nowrap shrink-0">
              شرایط جنسیتی تصدی سمت <span className="text-rose-500">*</span>:
            </label>
            <select
              value={formData.genderRequirement}
              onChange={(e) => setFormData({ ...formData, genderRequirement: e.target.value as GenderRequirement })}
              className="p-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold text-slate-800 cursor-pointer shadow-2xs"
            >
              <option value="زن یا مرد">زن یا مرد</option>
              <option value="مرد">مرد</option>
              <option value="زن">زن</option>
            </select>
          </div>

          {/* گروه‌بندی خانواده‌های شغلی (ساختار ۵ رقمی: ۲ رقم خانواده + ۲ رقم زیرخانواده + ۱ رقم سطح) */}
          <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div>
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <span className="text-base">🏷️</span>
                  <span>گروه‌بندی خانواده‌های شغلی (ساختار ۵ رقمی مصوب):</span>
                </span>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  فرمت ساختار: ۲ رقم کد خانواده + ۲ رقم کد زیرخانواده + ۱ رقم سطح شغلی
                </p>
              </div>
              <div className="flex items-center gap-2.5 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 shadow-inner">
                <div className="flex flex-col text-left">
                  <span className="text-[10px] text-amber-300 font-medium">فیلد محاسباتی خودکار:</span>
                  <span className="text-[10px] text-slate-300 font-vazir-fd">
                    {toPersianDigits(formData.jobFamilyCode)} + {toPersianDigits(formData.jobSubFamilyCode)} + {toPersianDigits(formData.jobLevelCode)}
                  </span>
                </div>
                <div className="border-r border-slate-700 pr-2.5 mr-1 flex items-center gap-1.5">
                  <span className="text-xs text-slate-300">کد ۵ رقمی:</span>
                  <span className="font-vazir-fd font-bold text-lg text-amber-400 tracking-wider">
                    {toPersianDigits(computeJobFullCode(formData.jobFamilyCode, formData.jobSubFamilyCode, formData.jobLevelCode))}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* ۱. خانواده شغلی (۲ رقم) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  ۱. خانواده شغلی (کد ۲ رقم): <span className="text-rose-400">*</span>
                </label>
                <select
                  value={formData.jobFamilyCode}
                  onChange={(e) => {
                    const fam = OIL_JOB_FAMILIES.find(f => f.familyCode === e.target.value) || OIL_JOB_FAMILIES[0];
                    const firstSub = fam.subFamilies[0];
                    const newSubCode = firstSub?.subFamilyCode || '12';
                    const newSubName = firstSub?.subFamilyName || '';
                    const newLvl = firstSub?.levels && firstSub.levels.length > 0 ? firstSub.levels[0] : 1;
                    const newLvlCode = String(newLvl);
                    const newFull = `${fam.familyCode}${newSubCode}${newLvlCode}`;
                    setFormData(prev => ({
                      ...prev,
                      jobFamilyCode: fam.familyCode,
                      jobFamilyName: fam.familyName,
                      jobSubFamilyCode: newSubCode,
                      jobSubFamilyName: newSubName,
                      jobLevelCode: newLvlCode,
                      jobFullCode: newFull
                    }));
                  }}
                  className="w-full p-2 bg-slate-800 text-white border border-slate-700 rounded-lg text-xs focus:ring-1 focus:ring-amber-400 cursor-pointer"
                >
                  {OIL_JOB_FAMILIES.map(fam => (
                    <option key={fam.familyCode} value={fam.familyCode}>
                      کد {fam.familyCode} - {fam.familyName}
                    </option>
                  ))}
                </select>
              </div>

              {/* ۲. زیرخانواده شغلی (۲ رقم) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  ۲. زیرخانواده شغلی (کد ۲ رقم): <span className="text-rose-400">*</span>
                </label>
                <select
                  value={formData.jobSubFamilyCode}
                  onChange={(e) => {
                    const currentFam = OIL_JOB_FAMILIES.find(f => f.familyCode === formData.jobFamilyCode) || OIL_JOB_FAMILIES[0];
                    const sub = currentFam.subFamilies.find(s => s.subFamilyCode === e.target.value) || currentFam.subFamilies[0];
                    const subCode = sub.subFamilyCode;
                    const subName = sub.subFamilyName;
                    const validLvl = sub.levels && sub.levels.length > 0
                      ? (sub.levels.includes(Number(formData.jobLevelCode)) ? formData.jobLevelCode : String(sub.levels[0]))
                      : formData.jobLevelCode;
                    const newFull = `${formData.jobFamilyCode}${subCode}${validLvl}`;
                    setFormData(prev => ({
                      ...prev,
                      jobSubFamilyCode: subCode,
                      jobSubFamilyName: subName,
                      jobLevelCode: validLvl,
                      jobFullCode: newFull
                    }));
                  }}
                  className="w-full p-2 bg-slate-800 text-white border border-slate-700 rounded-lg text-xs focus:ring-1 focus:ring-amber-400 cursor-pointer"
                >
                  {(OIL_JOB_FAMILIES.find(f => f.familyCode === formData.jobFamilyCode) || OIL_JOB_FAMILIES[0]).subFamilies.map(sub => (
                    <option key={sub.subFamilyCode} value={sub.subFamilyCode}>
                      کد {sub.subFamilyCode} - {sub.subFamilyName}
                    </option>
                  ))}
                </select>
              </div>

              {/* ۳. سطح شغلی (۱ رقم) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  ۳. سطح شغلی (کد ۱ رقم): <span className="text-rose-400">*</span>
                </label>
                <select
                  value={formData.jobLevelCode}
                  onChange={(e) => {
                    const lvlCode = e.target.value;
                    const newFull = `${formData.jobFamilyCode}${formData.jobSubFamilyCode}${lvlCode}`;
                    setFormData(prev => ({
                      ...prev,
                      jobLevelCode: lvlCode,
                      jobFullCode: newFull
                    }));
                  }}
                  className="w-full p-2 bg-slate-800 text-white border border-slate-700 rounded-lg text-xs focus:ring-1 focus:ring-amber-400 cursor-pointer"
                >
                  {((OIL_JOB_FAMILIES.find(f => f.familyCode === formData.jobFamilyCode) || OIL_JOB_FAMILIES[0])
                    .subFamilies.find(s => s.subFamilyCode === formData.jobSubFamilyCode)?.levels || [1, 2, 3, 4, 5]
                  ).map(lvl => (
                    <option key={lvl} value={String(lvl)}>
                      {getLevelLabel(lvl)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* برنامه جذب و پایه سازمانی */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                برنامه جذب (۱۰ روش مصوب):
              </label>
              <select
                value={formData.isOrgStructureBlocked ? '' : (formData.recruitmentPlan || '')}
                disabled={formData.isOrgStructureBlocked}
                onChange={(e) => setFormData({ ...formData, recruitmentPlan: (e.target.value as RecruitmentPlan) || null })}
                className={`w-full p-2 rounded-lg text-xs ${
                  formData.isOrgStructureBlocked 
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed border border-slate-300' 
                    : 'bg-slate-50 border border-slate-200'
                }`}
              >
                <option value="">{formData.isOrgStructureBlocked ? 'غیرقابل انتخاب (سمت بلوکه است)' : '(بدون برنامه یا تعیین نشده)'}</option>
                {!formData.isOrgStructureBlocked && RECRUITMENT_PLANS.map(rp => (
                  <option key={rp} value={rp}>{rp}</option>
                ))}
              </select>
              {formData.isOrgStructureBlocked && (
                <p className="text-[10px] text-rose-600 font-medium mt-1">
                  به دلیل بلوکه بودن ساختار سازمانی، تعیین شیوه و برنامه جذب غیرفعال است.
                </p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                پایه سازمانی سمت (گرید):
              </label>
              <select
                value={normalizePositionGrade(formData.grade) || '14'}
                onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-vazir-fd"
              >
                {OIL_POSITION_GRADES.map(g => (
                  <option key={g} value={g}>پایه {formatPositionGrade(g)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                عنوان سمت سازمانی سرپرست:
              </label>
              <input
                type="text"
                value={formData.supervisorTitle}
                onChange={(e) => setFormData({ ...formData, supervisorTitle: e.target.value })}
                placeholder="مثلاً رئیس اداره عملیات"
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          {/* شرایط کاری و عملیاتی: اقماری و نوبتکاری */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 mb-1">
                <input
                  type="checkbox"
                  checked={formData.isRotational}
                  onChange={(e) => setFormData({ ...formData, isRotational: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>شامل شرایط اقماری (Rotational)</span>
              </label>
              {formData.isRotational && (
                <input
                  type="text"
                  value={formData.rotationalSchedule}
                  onChange={(e) => setFormData({ ...formData, rotationalSchedule: e.target.value })}
                  placeholder="مثلاً ۱۴ روز کار / ۱۴ روز استراحت"
                  className="w-full p-1.5 bg-white border border-slate-200 rounded text-xs mt-1"
                />
              )}
            </div>

            <div>
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 mb-1">
                <input
                  type="checkbox"
                  checked={formData.isShiftWork}
                  onChange={(e) => setFormData({ ...formData, isShiftWork: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>شامل نوبتکاری (شیفتی / غیر اداری)</span>
              </label>
              {formData.isShiftWork && (
                <input
                  type="text"
                  value={formData.shiftPattern}
                  onChange={(e) => setFormData({ ...formData, shiftPattern: e.target.value })}
                  placeholder="مثلاً ۴ گروهی ۳ شیفت یا ۱۲ ساعته"
                  className="w-full p-1.5 bg-white border border-slate-200 rounded text-xs mt-1"
                />
              )}
            </div>
          </div>

          {/* الزامات تحصیلی */}
          <div className="border border-slate-200 rounded-xl p-3.5 space-y-3 bg-white">
            <div className="font-bold text-slate-800 text-xs flex items-center justify-between">
              <span>الزامات تحصیلی سمت (مقاطع، رشته‌ها و گرایش‌ها):</span>
              <span className="text-[10px] text-slate-500 font-normal">تعیین حداقل مدرک مبنا و امکان تصدی با مدرک جایگزین</span>
            </div>

            <div ref={comboboxContainerRef} className="space-y-4">
              {/* باکس ۱: شرایط تحصیلی مبنا (پایه) */}
              <div className="bg-emerald-50/25 p-4 rounded-xl border border-emerald-200 shadow-2xs space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                    <h4 className="text-xs font-bold text-emerald-950">
                      شرایط تحصیلی مبنا (پایه و مصوب شناسنامه سمت)
                    </h4>
                  </div>
                  <span className="text-[10px] text-emerald-800 bg-emerald-100/80 border border-emerald-300 px-2 py-0.5 rounded font-medium">
                    مقطع تحصیلی مبنا + حداکثر ۳ رشته و گرایش مبنا
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-start">
                  {/* مقطع تحصیلی مبنا */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-800 mb-1">
                      مقطع تحصیلی مبنا <span className="text-rose-500">*</span>:
                    </label>
                    <select
                      value={formData.degreeLevel}
                      onChange={(e) => setFormData({ ...formData, degreeLevel: e.target.value as DegreeLevel })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer shadow-2xs"
                    >
                      {DEGREE_LEVELS.map(deg => (
                        <option key={deg} value={deg}>{deg}</option>
                      ))}
                    </select>
                    <span className="text-[10px] text-slate-500 block mt-1">مقطع پایه مصوب</span>
                  </div>

                  {/* رشته مبنا ۱ */}
                  {renderFieldCombobox(
                    'base-1',
                    'رشته و گرایش مبنا ۱',
                    true,
                    formData.fieldOfStudy1,
                    formData.fieldOfStudyCode1,
                    'emerald',
                    (item) => setFormData(prev => ({ ...prev, fieldOfStudy1: item.code, fieldOfStudyCode1: item.code })),
                    () => setFormData(prev => ({ ...prev, fieldOfStudy1: '', fieldOfStudyCode1: '' }))
                  )}

                  {/* رشته مبنا ۲ */}
                  {renderFieldCombobox(
                    'base-2',
                    'رشته و گرایش مبنا ۲',
                    false,
                    formData.fieldOfStudy2 || '',
                    formData.fieldOfStudyCode2,
                    'emerald',
                    (item) => setFormData(prev => ({ ...prev, fieldOfStudy2: item.code, fieldOfStudyCode2: item.code })),
                    () => setFormData(prev => ({ ...prev, fieldOfStudy2: '', fieldOfStudyCode2: '' }))
                  )}

                  {/* رشته مبنا ۳ */}
                  {renderFieldCombobox(
                    'base-3',
                    'رشته و گرایش مبنا ۳',
                    false,
                    formData.fieldOfStudy3 || '',
                    formData.fieldOfStudyCode3,
                    'emerald',
                    (item) => setFormData(prev => ({ ...prev, fieldOfStudy3: item.code, fieldOfStudyCode3: item.code })),
                    () => setFormData(prev => ({ ...prev, fieldOfStudy3: '', fieldOfStudyCode3: '' }))
                  )}
                </div>
              </div>

              {/* باکس ۲: شرایط تحصیلی جایگزین (معادل / ضوابط احراز) */}
              <div className="bg-indigo-50/25 p-4 rounded-xl border border-indigo-200 shadow-2xs space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-indigo-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
                    <h4 className="text-xs font-bold text-indigo-950">
                      شرایط تحصیلی جایگزین (معادل / ضوابط احراز)
                    </h4>
                  </div>
                  <span className="text-[10px] text-indigo-800 bg-indigo-100/80 border border-indigo-300 px-2 py-0.5 rounded font-medium">
                    مقطع تحصیلی جایگزین + حداکثر ۳ رشته و گرایش جایگزین
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-start">
                  {/* مقطع تحصیلی جایگزین */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-800 mb-1">
                      مقطع تحصیلی جایگزین:
                    </label>
                    <select
                      value={formData.alternativeDegreeLevel || 'فاقد جایگزین'}
                      onChange={(e) => setFormData({ ...formData, alternativeDegreeLevel: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                    >
                      {ALTERNATIVE_DEGREE_LEVELS.map(alt => (
                        <option key={alt} value={alt}>{alt}</option>
                      ))}
                    </select>
                    <span className="text-[10px] text-slate-500 block mt-1">مقطع پذیرش با سوابق</span>
                  </div>

                  {/* رشته جایگزین ۱ */}
                  {renderFieldCombobox(
                    'alt-1',
                    'رشته و گرایش جایگزین ۱',
                    false,
                    formData.altFieldOfStudy1 || '',
                    formData.altFieldOfStudyCode1,
                    'indigo',
                    (item) => setFormData(prev => ({ ...prev, altFieldOfStudy1: item.code, altFieldOfStudyCode1: item.code })),
                    () => setFormData(prev => ({ ...prev, altFieldOfStudy1: '', altFieldOfStudyCode1: '' }))
                  )}

                  {/* رشته جایگزین ۲ */}
                  {renderFieldCombobox(
                    'alt-2',
                    'رشته و گرایش جایگزین ۲',
                    false,
                    formData.altFieldOfStudy2 || '',
                    formData.altFieldOfStudyCode2,
                    'indigo',
                    (item) => setFormData(prev => ({ ...prev, altFieldOfStudy2: item.code, altFieldOfStudyCode2: item.code })),
                    () => setFormData(prev => ({ ...prev, altFieldOfStudy2: '', altFieldOfStudyCode2: '' }))
                  )}

                  {/* رشته جایگزین ۳ */}
                  {renderFieldCombobox(
                    'alt-3',
                    'رشته و گرایش جایگزین ۳',
                    false,
                    formData.altFieldOfStudy3 || '',
                    formData.altFieldOfStudyCode3,
                    'indigo',
                    (item) => setFormData(prev => ({ ...prev, altFieldOfStudy3: item.code, altFieldOfStudyCode3: item.code })),
                    () => setFormData(prev => ({ ...prev, altFieldOfStudy3: '', altFieldOfStudyCode3: '' }))
                  )}
                </div>
              </div>
            </div>

          </div>

          {/* Footer buttons */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
            {!isNew && (
              <button
                type="button"
                onClick={handleDelete}
                className="px-3 py-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors text-xs font-semibold"
              >
                حذف سمت از ساختار
              </button>
            )}
            <div className="flex items-center gap-2 mr-auto">
              <button
                type="button"
                onClick={() => setEditModalPosition(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-600 rounded-lg transition-colors shadow-sm flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>{isNew ? 'ثبت نهایی سمت' : 'ذخیره تغییرات سمت'}</span>
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
