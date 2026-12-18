export type CompanyCode = 'HQ' | 'NIOC' | 'NIORDC' | 'NIGC' | 'NPC' | 'INDEP';

export interface CompanyInfo {
  code: CompanyCode;
  orgCode: string;
  name: string;
  shortName: string;
  color: string;
  bgLight: string;
  accentColor: string;
  description: string;
}

export const COMPANIES: Record<CompanyCode, CompanyInfo> = {
  HQ: {
    code: 'HQ',
    orgCode: '0',
    name: 'ستاد وزارت نفت',
    shortName: 'ستاد وزارت نفت',
    color: 'text-purple-700',
    bgLight: 'bg-purple-50 border-purple-200',
    accentColor: '#6d28d9',
    description: 'سیاست‌گذاری، حاکمیت و نظارت عالیه بر صنعت نفت'
  },
  NIOC: {
    code: 'NIOC',
    orgCode: '1',
    name: 'شرکت ملی نفت ایران',
    shortName: 'شرکت ملی نفت',
    color: 'text-amber-700',
    bgLight: 'bg-amber-50 border-amber-200',
    accentColor: '#b45309',
    description: 'اکتشاف، توسعه و تولید نفت خام و گاز طبیعی'
  },
  NIORDC: {
    code: 'NIORDC',
    orgCode: '2',
    name: 'شرکت ملی پالایش و پخش فرآورده‌های نفتی ایران',
    shortName: 'پالایش و پخش',
    color: 'text-red-700',
    bgLight: 'bg-red-50 border-red-200',
    accentColor: '#b91c1c',
    description: 'پالایش نفت خام و تامین و توزیع فرآورده‌های نفتی'
  },
  NIGC: {
    code: 'NIGC',
    orgCode: '3',
    name: 'شرکت ملی گاز ایران',
    shortName: 'شرکت ملی گاز',
    color: 'text-blue-700',
    bgLight: 'bg-blue-50 border-blue-200',
    accentColor: '#1d4ed8',
    description: 'فرآورش، انتقال و توزیع گاز طبیعی کشور'
  },
  NPC: {
    code: 'NPC',
    orgCode: '4',
    name: 'شرکت ملی صنایع پتروشیمی',
    shortName: 'صنایع پتروشیمی',
    color: 'text-emerald-700',
    bgLight: 'bg-emerald-50 border-emerald-200',
    accentColor: '#047857',
    description: 'توسعه زنجیره ارزش، راهبری و هدایت صنایع پتروشیمی'
  },
  INDEP: {
    code: 'INDEP',
    orgCode: '5',
    name: 'واحدهای مستقل وابسته به وزارت نفت',
    shortName: 'واحدهای مستقل',
    color: 'text-teal-700',
    bgLight: 'bg-teal-50 border-teal-200',
    accentColor: '#0f766e',
    description: 'واحدهای مستقل، پژوهشی و آموزشی وابسته به وزارت نفت'
  }
};

export type OccupancyStatus = 'بلاتصدی' | 'دارای شاغل';

export const EMPLOYMENT_TYPES = [
  'رسمی',
  'پیمانی',
  'کارگر (رسمی)',
  'قرارداد مدت موقت',
  'قرارداد مدت معین',
  'پیمانکاری'
] as const;

export type EmploymentType = typeof EMPLOYMENT_TYPES[number];

export const HIRING_TYPES = [
  'آزمون استخدامی',
  'تبدیل وضعیت ایثارگران',
  'سهمیه ایثارگران (ماده ۲۱)',
  'جذب نخبگان و استعدادهای درخشان',
  'انتقال / ماموریت از سایر دستگاه‌ها',
  'بومی و مناطق عملیاتی',
  'قرارداد مدت معین / خرید خدمت'
] as const;

export type HiringType = typeof HIRING_TYPES[number];

export const ELITE_CATEGORIES = [
  'برگزیدگان بنیاد ملی نخبگان',
  'استعدادهای درخشان و رتبه‌های برتر دانشگاهی',
  'نخبگان فناور، پژوهشی و المپیادی'
] as const;

export type EliteCategory = typeof ELITE_CATEGORIES[number];

export const ELITE_TRACK_STATUSES = [
  'شاغل در سمت تخصصی / کلیدی',
  'در حال گذراندن دوره توانمندسازی و منتورینگ',
  'در مسیر طرح جانشینی و ارتقاء',
  'سهمیه / نیاز جذب مصوب نخبگان (بلاتصدی)'
] as const;

export type EliteTrackStatus = typeof ELITE_TRACK_STATUSES[number];

export const RECRUITMENT_PLANS = [
  'فراخوان آزمون استخدامی',
  'انتقال/کاریابی در سطح شرکت',
  'در دست اقدام برنامه ریزی انتصابات',
  'طرح جانشینی',
  'جذب نیروی قرارداد مدت معین',
  'انتقال/کاریابی در سطح صنعت نفت',
  'مامور از سایر سازمان های دولتی',
  'جذب نخبگان',
  'جذب مشمولین ایثارگری',
  'جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور'
] as const;

export type RecruitmentPlan = typeof RECRUITMENT_PLANS[number];

export type DegreeLevel = 'کاردانی' | 'کارشناسی' | 'کارشناسی ارشد' | 'دکتری' | 'دیپلم';
export const DEGREE_LEVELS: DegreeLevel[] = ['کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکتری', 'دیپلم'];

export const ALTERNATIVE_DEGREE_LEVELS = [
  'فاقد جایگزین',
  'کاردانی',
  'کارشناسی',
  'کارشناسی ارشد',
  'دکتری',
  'دیپلم'
] as const;

export type AlternativeDegreeLevel = typeof ALTERNATIVE_DEGREE_LEVELS[number];

export const VETERAN_CONVERSION_LICENSES = [
  'بند (و) ماده ۴۴ قانون برنامه پنجم توسعه کشور',
  'بند (د) تبصره ۲۰ قانون بودجه سال ۱۴۰۰ کل کشور',
  'بند (و) تبصره ۲۰ قانون بودجه سال ۱۴۰۱ کل کشور',
  'رای دیوان مبتنی بر بند (و) ماده ۴۴ قانون برنامه پنجم توسعه کشور',
  'رای دیوان مبتنی بر بند (د) تبصره ۲۰ قانون بودجه سال ۱۴۰۰ کل کشور',
  'رای دیوان مبتنی بر بند (و) تبصره ۲۰ قانون بودجه سال ۱۴۰۱ کل کشور'
] as const;

export type VeteranConversionLicense = typeof VETERAN_CONVERSION_LICENSES[number];

export type JobGroupingStatus = 'تایید شده' | 'در دست بررسی' | 'نیازمند بازنگری ساختار' | 'تایید مشروط کارگروه';

export type ApprovalLevel = 'planning_head' | 'hr_manager' | 'deputy';

export type RequestStatus = 
  | 'بدون درخواست'
  | 'در انتظار تایید رئیس برنامه‌ریزی'
  | 'تایید رئیس برنامه‌ریزی'
  | 'تایید مدیر منابع انسانی'
  | 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی'
  | 'عدم تائید'
  | 'درخواست حذف از نیاز جذب'
  | 'در حال اجرای فرایند جذب'
  | 'تکمیل جذب';

export const REQUEST_STATUSES: RequestStatus[] = [
  'بدون درخواست',
  'در انتظار تایید رئیس برنامه‌ریزی',
  'تایید رئیس برنامه‌ریزی',
  'تایید مدیر منابع انسانی',
  'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی',
  'عدم تائید',
  'درخواست حذف از نیاز جذب',
  'در حال اجرای فرایند جذب',
  'تکمیل جذب'
];

export type RequestPriority = 'عادی' | 'فوری';

export type { SubFamilyDef, JobFamilyDef } from './data/familyStructure';
export { OIL_JOB_FAMILIES, getLevelLabel } from './data/familyStructure';

export const JOB_LEVELS = [
  { code: '0', name: 'سطح ۰: پایه / بدو استخدام / عملیاتی' },
  { code: '1', name: 'سطح ۱: کاردانی / کارشناسی اجرایی' },
  { code: '2', name: 'سطح ۲: کارشناسی تخصصی' },
  { code: '3', name: 'سطح ۳: کارشناسی ارشد تخصصی' },
  { code: '4', name: 'سطح ۴: سرپرست / مهندس ارشد پروژه' },
  { code: '5', name: 'سطح ۵: رئیس اداره / مدیر عملیاتی' },
  { code: '8', name: 'سطح ۸: مشاغل ویژه و طرح‌های خاص' },
  { code: '9', name: 'سطح ۹: مشاغل موقت و عمومی' }
] as const;

export const OIL_POSITION_GRADES = [
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  'A',
  'B',
  'C',
  'D',
  '21',
  '22',
  '23',
  '24',
  '99'
] as const;

export type OilPositionGrade = typeof OIL_POSITION_GRADES[number];

export const WORKER_PERSONAL_GRADES = [
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
  '11',
  '12'
] as const;

export type WorkerPersonalGrade = typeof WORKER_PERSONAL_GRADES[number];

export const ALL_GRADE_ORDER = ['01', ...OIL_POSITION_GRADES] as const;

export function hasPersonalGrade(employmentType?: EmploymentType | string | null): boolean {
  return employmentType === 'رسمی' || employmentType === 'کارگر (رسمی)';
}

export function getAllowedPersonalGrades(employmentType?: EmploymentType | string | null): readonly string[] {
  if (employmentType === 'رسمی') return OIL_POSITION_GRADES;
  if (employmentType === 'کارگر (رسمی)') return WORKER_PERSONAL_GRADES;
  return [];
}


export const IRAN_PROVINCES = [
  'آذربایجان شرقی',
  'آذربایجان غربی',
  'اردبیل',
  'اصفهان',
  'البرز',
  'ایلام',
  'بوشهر',
  'تهران',
  'چهارمحال بختیاری',
  'خراسان جنوبی',
  'خراسان رضوی',
  'خراسان شمالی',
  'خوزستان',
  'زنجان',
  'سمنان',
  'سیستان و بلوچستان',
  'فارس',
  'قزوین',
  'قم',
  'گلستان',
  'گیلان',
  'لرستان',
  'مازندران',
  'مرکزی',
  'هرمزگان',
  'همدان',
  'کردستان',
  'کرمان',
  'کرمانشاه',
  'کهگیلویه بویر احمد',
  'یزد'
] as const;

export type IranProvince = typeof IRAN_PROVINCES[number];

export type GenderRequirement = 'مرد' | 'زن' | 'زن یا مرد';

export interface GenderOptionInfo {
  value: GenderRequirement;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
}

export const GENDER_REQUIREMENTS: GenderOptionInfo[] = [
  {
    value: 'مرد',
    label: 'مرد',
    shortLabel: 'مرد',
    description: 'فقط داوطلبان آقا می‌توانند این سمت را تصدی نمایند.',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  {
    value: 'زن',
    label: 'زن',
    shortLabel: 'زن',
    description: 'فقط داوطلبان بانو می‌توانند این سمت را تصدی نمایند.',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200'
  },
  {
    value: 'زن یا مرد',
    label: 'زن یا مرد',
    shortLabel: 'زن یا مرد',
    description: 'داوطلبان آقا و بانو هر دو مجاز به تصدی این سمت می‌باشند.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  }
];

export interface OilRegion {
  code: string;
  name: string;
}

export interface PostTypeInfo {
  code: string;
  name: string;
}

export const POST_TYPES: PostTypeInfo[] = [
  { code: '02', name: 'كارآموز' },
  { code: '03', name: 'ستاره دارـ مشاور' },
  { code: '04', name: 'ستاره دارـ كارشناس شناور' },
  { code: '07', name: 'ستاره دار- ویژه شهدا' },
  { code: '08', name: 'ستاره دار ـ ویژه جانباز ۶۶ درصد وبالاتر يا از كارافتاده كلي' },
  { code: '13', name: 'ستاره دار- بنا به ضرورت اقماري' },
  { code: '18', name: 'ستاره دار- ویژه جانبازان پايين تر از ۶۶ درصد' },
  { code: '20', name: 'ستاره دار- ویژه شاغل مشخص' },
  { code: '22', name: 'ستاره دار- ویژه جانبازان اعاده بخدمت' },
  { code: '25', name: 'ستاره دار- مامورین به دفتر مقام معظم رهبری' },
  { code: '26', name: 'قائم به شخص- متقاضيان انتقال از تهران' },
  { code: '28', name: 'ستاره دار- ویژه ورزشکاران ملی' },
  { code: '29', name: '' },
  { code: '30', name: '' },
  { code: '31', name: 'سمت هاي ايجاد شده براي ايثارگران' }
];

export const MISSING_DATA_LABEL = 'فاقد اطلاعات لازم';

export interface PositionHistory {
  date: string;
  userName: string;
  action: string;
  note?: string;
}

export interface Position {
  id: string;
  positionNumber: string;               // شماره سمت
  title: string;                        // عنوان سمت
  company: CompanyCode;                 // شرکت / ستاد
  companyName?: string;                 // نام شرکت (از سلسله مراتب)
  management?: string;                  // کد مدیریت / شرکت فرعی
  organization?: string;                // کد سازمان
  subOrganization?: string;             // کد سازمان فرعی
  layer5?: string;                      // لایه پنجم (در صورت وجود)
  department: string;                   // واحد سازمانی / مسیر ساختار سلسله مراتبی
  province?: string;                    // استان محل خدمت
  regionCode?: string;                  // کد منطقه محل خدمت (از فایل mantagheh.json)
  regionName?: string;                  // نام منطقه محل خدمت (از فایل mantagheh.json)
  genderRequirement: GenderRequirement | ''; // جنسیت مجاز: مرد، زن، زن یا مرد
  desiredGender?: GenderRequirement;    // جنسیت مورد نظر (انتخاب‌شده در فرم درخواست جذب)
  location: string;                     // موقعیت جغرافیایی (سکوی دریایی، عسلویه، پالایشگاه، ستاد و...)
  serviceProvince?: string;             // استان محل خدمت (انتخاب‌شده در فرم درخواست جذب)
  serviceCity?: string;                 // شهر محل خدمت (انتخاب‌شده از کمبوباکس در درخواست جذب)
  serviceCounty?: string;               // شهرستان محل خدمت (انتخاب‌شده در فرم درخواست جذب)
  occupancyStatus: OccupancyStatus | ''; // وضعیت تصدی: بلاتصدی یا دارای شاغل
  occupantName?: string;                // در صورت دارای شاغل
  occupantPersonnelCode?: string;       // شماره کارمندی شاغل (در داده‌های واقعی)
  employmentType?: EmploymentType;      // رابطه استخدامی شاغل (رسمی، پیمانی، کارگر (رسمی)، قرارداد مدت موقت، قرارداد مدت معین، پیمانکاری)
  occupantPersonalGrade?: string;       // پایه شخصی شاغل (بر مبنای پایه‌های سازمانی صنعت نفت)
  occupantDegreeLevel?: DegreeLevel;    // سطح تحصیلات شاغل
  occupantFieldOfStudy?: string;        // رشته و گرایش تحصیلی شاغل
  occupantFieldOfStudyCode?: string;    // کد رشته تحصیلی شاغل
  occupantGender?: 'مرد' | 'زن';        // جنسیت شاغل فعلی
  occupantBirthDate?: string;           // تاریخ تولد شاغل
  occupantHireDate?: string;            // تاریخ استخدام / شروع به کار شاغل
  occupantServiceYears?: number;        // سابقه خدمت شاغل (به سال)
  occupantRetirementDate?: string;      // تاریخ تقریبی بازنشستگی شاغل (موعد بازنشستگی عادی)
  hasRetirementDeferral?: boolean;      // دارای مجوز تعویق بازنشستگی
  retirementDeferralDuration?: string;  // مدت زمان تعویق بازنشستگی
  retirementDeferralCount?: number;     // تعداد دفعات تعویق بازنشستگی
  deferredRetirementDate?: string;      // موعد بازنشستگی شاغل با احتساب مجوز تعویق بازنشستگی
  veteranConversionLicense?: VeteranConversionLicense; // نوع مجوز استخدام شاغل تبدیل وضعیت یافته با شرایط ایثارگری
  vacantDate?: string;                  // تاریخ خالی شدن / بلاتصدی شدن سمت (برای سمت‌های بلاتصدی)
  vacantReason?: string;                // علت بلاسمتی (در خروجی واقعی کارگزینی)
  permitNumber?: string;                // شماره / ردیف مجوز
  generalRecruitmentType?: string;      // نوع استخدام / نوع جذب کلی ثبت‌شده در پرونده کارگزینی
  isElite?: boolean;                    // مشمول طرح نخبگان و استعدادهای درخشان
  eliteCategory?: EliteCategory;        // گروه و رده نخبگی
  eliteStatus?: EliteTrackStatus;       // وضعیت مسیر شغلی و نگهداشت نخبه
  eliteUniversity?: string;             // دانشگاه محل تحصیل / معرفی نخبه
  eliteAwardYear?: string;              // سال تاییدیه / جذب نخبگان
  recruitmentPlan: RecruitmentPlan | null; // برنامه جذب (اولویت اول)
  recruitmentPlans?: RecruitmentPlan[];   // شیوه‌های جذب تا ۳ اولویت
  grade: string;                        // پایه سمت سازمانی در صنعت نفت (02 تا 17، A تا D، 99)
  isRotational: boolean | null;         // اقماری (بله/خیر یا نامشخص در داده ناقص)
  rotationalSchedule?: string;          // جدول اقماری (مثلا ۱۴ روز کار / ۱۴ روز استراحت)
  isShiftWork: boolean | null;          // نوبتکاری (بله/خیر یا نامشخص در داده ناقص)
  shiftPattern?: string;                // نوع شیفت (روزکار اداری، ۲۴/۴۸، اقماری ۳ نوبته)
  supervisorTitle: string;              // عنوان سمت سرپرست
  // شرایط تحصیلی مبنا
  degreeLevel: DegreeLevel | '';        // مقطع تحصیلی مبنا
  fieldOfStudy1: string;                // رشته و گرایش تحصیلی مبنا ۱ (کد عددی)
  fieldOfStudyCode1?: string;           // کد عددی یکتای رشته مبنا ۱
  fieldOfStudy2?: string;               // رشته و گرایش تحصیلی مبنا ۲ (کد عددی)
  fieldOfStudyCode2?: string;           // کد عددی یکتای رشته مبنا ۲
  fieldOfStudy3?: string;               // رشته و گرایش تحصیلی مبنا ۳ (کد عددی)
  fieldOfStudyCode3?: string;           // کد عددی یکتای رشته مبنا ۳

  // شرایط تحصیلی جایگزین (معادل / شرایط احراز)
  alternativeDegreeLevel?: string;      // مقطع تحصیلی جایگزین
  altFieldOfStudy1?: string;            // رشته و گرایش تحصیلی جایگزین ۱ (کد عددی)
  altFieldOfStudyCode1?: string;        // کد عددی یکتای رشته جایگزین ۱
  altFieldOfStudy2?: string;            // رشته و گرایش تحصیلی جایگزین ۲ (کد عددی)
  altFieldOfStudyCode2?: string;        // کد عددی یکتای رشته جایگزین ۲
  altFieldOfStudy3?: string;            // رشته و گرایش تحصیلی جایگزین ۳ (کد عددی)
  altFieldOfStudyCode3?: string;        // کد عددی یکتای رشته جایگزین ۳

  // رشته و گرایش‌های تحصیلی پیشنهادی در فرایند جذب (حداکثر ۳ رشته)
  proposedDegreeLevel?: DegreeLevel;    // مقطع تحصیلی پیشنهادی جذب
  proposedMajorPlanning?: string;       // رشته و گرایش پیشنهادی اصلی (سازگاری)
  proposedMajorCode?: string;           // کد عددی رشته پیشنهادی اصلی
  proposedFieldOfStudy1?: string;       // رشته و گرایش پیشنهادی ۱
  proposedFieldOfStudyCode1?: string;   // کد عددی رشته پیشنهادی ۱
  proposedFieldOfStudy2?: string;       // رشته و گرایش پیشنهادی ۲
  proposedFieldOfStudyCode2?: string;   // کد عددی رشته پیشنهادی ۲
  proposedFieldOfStudy3?: string;       // رشته و گرایش پیشنهادی ۳
  proposedFieldOfStudyCode3?: string;   // کد عددی رشته پیشنهادی ۳
  jobGroupingReview: JobGroupingStatus | ''; // بررسی جانمایی گروه بندی شغل
  
  // کد سمت (Post Type)
  postType?: string;                    // کد نوع سمت (مثلاً 02, 03, 04, ... یا خالی برای فاقد کد)

  // گروه‌بندی خانواده‌های شغلی
  jobFamilyCode: string;                // کد خانواده ۲ رقم (مثلا 10)
  jobFamilyName: string;                // نام خانواده (مثلا مهندسی نفت و بالادستی)
  jobSubFamilyCode: string;             // کد زیرخانواده ۲ رقم (مثلا 02)
  jobSubFamilyName: string;             // نام زیرخانواده (مثلا مهندسی مخازن)
  jobLevelCode: string;                 // کد سطح ۱ رقم (مثلا 3)
  jobFullCode: string;                  // کد کلی ۵ رقمی: خانواده(۲) + زیرخانواده(۲) + سطح(۱) => مثلا 10023
  
  // وضعیت بلوکه بودن در ساختار سازمانی
  isOrgStructureBlocked?: boolean;      // بلوکه ساختار سازمانی (در صورت فعال بودن، سمت بلوکه بوده و امکان ثبت درخواست جذب ندارد)
  isKeyPosition?: boolean;              // ماهیت کلیدی سمت
  isNearRetirement?: boolean;           // در آستانه بازنشستگی (تا ۲ سال آینده)
  
  // فیلدهای فرایند درخواست جذب
  requestStatus: RequestStatus;
  preRemovalRequestStatus?: RequestStatus;
  removalRequestNotes?: string;
  requestPriority?: RequestPriority;
  requestDate?: string;
  requestNotes?: string;
  requestedByPersonnelCode?: string;
  requestedByName?: string;
  history: PositionHistory[];
}

export interface User {
  personnelCode: string;                // کد پرسنلی
  name: string;
  title: string;
  role: 'admin' | 'manager';
  approvalLevel?: ApprovalLevel;        // سطح تایید در روند سه‌مرحله‌ای
  company?: CompanyCode;                // برای مدیران شرکت‌ها و ستاد
  email?: string;
  phone?: string;
}
