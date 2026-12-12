// فهرست پیش‌تعریف‌شده و رسمی رشته‌ها و گرایش‌های تحصیلی وزارت نفت با کدهای عددی یکتا (Unique)
export interface FieldOfStudyDef {
  code: string;   // کد عددی یکتا (۴ رقمی)
  title: string;  // عنوان رسمی رشته و گرایش
}

export const ALL_PREDEFINED_FIELDS_OF_STUDY: FieldOfStudyDef[] = [
  { code: '1001', title: 'اقتصاد - گرایش نفت و انرژی' },
  { code: '1002', title: 'اقتصاد بین‌الملل' },
  { code: '1003', title: 'اقتصاد نفت و گاز' },
  { code: '1004', title: 'اقتصاد نفت و گاز - اقتصاد بین‌الملل انرژی' },
  { code: '1005', title: 'پتروفیزیک و ارزیابی سازند' },
  { code: '1006', title: 'حقوق اداری' },
  { code: '1007', title: 'حقوق اداری و کار' },
  { code: '1008', title: 'حقوق بین‌الملل - حقوق نفت و گاز' },
  { code: '1009', title: 'حقوق تجارت بین‌الملل' },
  { code: '1010', title: 'حقوق جزا و جرم‌شناسی' },
  { code: '1011', title: 'حقوق عمومی و اداری' },
  { code: '1012', title: 'حقوق عمومی و قراردادها' },
  { code: '1013', title: 'زمین‌شناسی نفت' },
  { code: '1014', title: 'ژئوفیزیک' },
  { code: '1015', title: 'ژئوفیزیک - لرزه‌شناسی' },
  { code: '1016', title: 'ژئوفیزیک - گرایش مغناطیس و گرانی سنجی' },
  { code: '1017', title: 'شیمی تجزیه' },
  { code: '1018', title: 'شیمی تجزیه - دستگاهی' },
  { code: '1019', title: 'شیمی محض' },
  { code: '1020', title: 'شیمی محیط زیست' },
  { code: '1021', title: 'شیمی معدنی' },
  { code: '1022', title: 'شیمی کاربردی' },
  { code: '1023', title: 'علوم تربیتی و روانشناسی صنعتی' },
  { code: '1024', title: 'فقه و مبانی حقوق اسلامی' },
  { code: '1025', title: 'فیزیک زمین' },
  { code: '1026', title: 'مدیریت امور فرهنگی و اجتماعی' },
  { code: '1027', title: 'مدیریت انرژی و محیط زیست' },
  { code: '1028', title: 'مدیریت بازرگانی - تجارت بین‌الملل' },
  { code: '1029', title: 'مدیریت بحران و سوانح' },
  { code: '1030', title: 'مدیریت دولتی - مدیریت منابع انسانی' },
  { code: '1031', title: 'مدیریت رفتار سازمانی' },
  { code: '1032', title: 'مدیریت سوانح و حوادث' },
  { code: '1033', title: 'مدیریت قراردادهای بین‌المللی انرژی' },
  { code: '1034', title: 'مدیریت مالی - بودجه‌ریزی دولتی' },
  { code: '1035', title: 'مهندسی ابزار دقیق و میترینگ' },
  { code: '1036', title: 'مهندسی الکترونیک' },
  { code: '1037', title: 'مهندسی انرژی' },
  { code: '1038', title: 'مهندسی بازرسی فنی' },
  { code: '1039', title: 'مهندسی برق - مخابرات امن' },
  { code: '1040', title: 'مهندسی برق - مخابرات سیستم و فیبر نوری' },
  { code: '1041', title: 'مهندسی برق - کنترل' },
  { code: '1042', title: 'مهندسی برق - کنترل و ابزاردقیق' },
  { code: '1043', title: 'مهندسی برق قدرت' },
  { code: '1044', title: 'مهندسی بهداشت حرفه‌ای' },
  { code: '1045', title: 'مهندسی بهداشت محیط' },
  { code: '1046', title: 'مهندسی بهداشت، ایمنی و محیط زیست (HSE)' },
  { code: '1047', title: 'مهندسی تاسیسات برودتی' },
  { code: '1048', title: 'مهندسی خطوط انتقال' },
  { code: '1049', title: 'مهندسی سازه‌های دریایی' },
  { code: '1050', title: 'مهندسی سیستم‌های انرژی' },
  { code: '1051', title: 'مهندسی شیمی' },
  { code: '1052', title: 'مهندسی شیمی - ترمودینامیک' },
  { code: '1053', title: 'مهندسی شیمی - ترمودینامیک پیشرفته' },
  { code: '1054', title: 'مهندسی شیمی - جداسازی و فرآیندهای گازی' },
  { code: '1055', title: 'مهندسی شیمی - صنایع شیمیایی' },
  { code: '1056', title: 'مهندسی شیمی - صنایع نفت' },
  { code: '1057', title: 'مهندسی شیمی - صنایع پالایش' },
  { code: '1058', title: 'مهندسی شیمی - صنایع پتروشیمی' },
  { code: '1059', title: 'مهندسی شیمی - صنایع گاز' },
  { code: '1060', title: 'مهندسی شیمی - طراحی فرآیند' },
  { code: '1061', title: 'مهندسی شیمی - طراحی فرآیندها' },
  { code: '1062', title: 'مهندسی شیمی - فرآوری و انتقال گاز' },
  { code: '1063', title: 'مهندسی شیمی - فرآیند' },
  { code: '1064', title: 'مهندسی شیمی - محیط زیست و بهینه‌سازی انرژی' },
  { code: '1065', title: 'مهندسی شیمی - پتروشیمی' },
  { code: '1066', title: 'مهندسی شیمی - کاتالیست' },
  { code: '1067', title: 'مهندسی شیمی - کاتالیست و سینتیک' },
  { code: '1068', title: 'مهندسی شیمی - کاتالیست و هیدروپروسس' },
  { code: '1069', title: 'مهندسی شیمی - کلیه گرایش‌ها' },
  { code: '1070', title: 'مهندسی صنایع' },
  { code: '1071', title: 'مهندسی صنایع - ایمنی صنعتی' },
  { code: '1072', title: 'مهندسی صنایع - بهینه‌سازی سیستم‌ها' },
  { code: '1073', title: 'مهندسی صنایع - تحلیل سیستم‌ها' },
  { code: '1074', title: 'مهندسی صنایع - تحلیل مالی و اقتصادی' },
  { code: '1075', title: 'مهندسی صنایع - مدیریت سیستم‌ها' },
  { code: '1076', title: 'مهندسی صنایع - مدیریت پروژه' },
  { code: '1077', title: 'مهندسی صنایع - کلیه گرایش‌ها' },
  { code: '1078', title: 'مهندسی عمران' },
  { code: '1079', title: 'مهندسی عمران - سازه' },
  { code: '1080', title: 'مهندسی عمران - سازه‌های فلزی صنعتی' },
  { code: '1081', title: 'مهندسی عمران - نقشه‌برداری و راهسازی' },
  { code: '1082', title: 'مهندسی فناوری اطلاعات - امنیت اطلاعات و رمزنگاری' },
  { code: '1083', title: 'مهندسی فناوری اطلاعات و شبکه' },
  { code: '1084', title: 'مهندسی متالورژی' },
  { code: '1085', title: 'مهندسی متالورژی و مواد - خوردگی' },
  { code: '1086', title: 'مهندسی محیط زیست' },
  { code: '1087', title: 'مهندسی محیط زیست - آب و فاضلاب صنعتی' },
  { code: '1088', title: 'مهندسی معدن - استخراج' },
  { code: '1089', title: 'مهندسی معماری کشتی و اقیانوس' },
  { code: '1090', title: 'مهندسی مواد - شناسایی و انتخاب مواد' },
  { code: '1091', title: 'مهندسی مواد و متالورژی - خوردگی و حفاظت' },
  { code: '1092', title: 'مهندسی مکاترونیک' },
  { code: '1093', title: 'مهندسی مکانیک' },
  { code: '1094', title: 'مهندسی مکانیک - تاسیسات سیالاتی' },
  { code: '1095', title: 'مهندسی مکانیک - تبدیل انرژی' },
  { code: '1096', title: 'مهندسی مکانیک - جامدات و ساخت' },
  { code: '1097', title: 'مهندسی مکانیک - حرارت و سیالات' },
  { code: '1098', title: 'مهندسی مکانیک - ساخت و تولید' },
  { code: '1099', title: 'مهندسی مکانیک - طراحی کاربردی' },
  { code: '1100', title: 'مهندسی مکانیک - مکاترونیک' },
  { code: '1101', title: 'مهندسی مکانیک - کلیه گرایش‌ها' },
  { code: '1102', title: 'مهندسی نانوفناوری' },
  { code: '1103', title: 'مهندسی نفت' },
  { code: '1104', title: 'مهندسی نفت - اکتشاف' },
  { code: '1105', title: 'مهندسی نفت - بهره‌برداری از منابع نفت' },
  { code: '1106', title: 'مهندسی نفت - مدیریت مخازن هیدروکربوری' },
  { code: '1107', title: 'مهندسی نفت - مهندسی مخازن هیدروکربوری' },
  { code: '1108', title: 'مهندسی نفت - گرایش حفاری' },
  { code: '1109', title: 'مهندسی نفت - کلیه گرایش‌ها' },
  { code: '1110', title: 'مهندسی نقشه‌برداری - ژئودزی' },
  { code: '1111', title: 'مهندسی هوافضا - پیشرانش' },
  { code: '1112', title: 'مهندسی پلیمر' },
  { code: '1113', title: 'مهندسی پلیمر - خواص فیزیکی و مکانیکی' },
  { code: '1114', title: 'مهندسی پلیمر - فرآیند' },
  { code: '1115', title: 'مهندسی کامپیوتر - سخت‌افزار' },
  { code: '1116', title: 'مهندسی کامپیوتر - شبکه‌های امن و دفاع سایبری' },
  { code: '1117', title: 'مهندسی کامپیوتر - نرم‌افزار' }
];

// نگاشت سریع عنوان به کد یکتا
export const FIELD_TITLE_TO_CODE_MAP: Record<string, string> = Object.fromEntries(
  ALL_PREDEFINED_FIELDS_OF_STUDY.map(f => [f.title, f.code])
);

// نگاشت سریع کد یکتا به عنوان
export const FIELD_CODE_TO_TITLE_MAP: Record<string, string> = Object.fromEntries(
  ALL_PREDEFINED_FIELDS_OF_STUDY.map(f => [f.code, f.title])
);

// دریافت کد عددی بر اساس عنوان
export const getFieldCodeByTitle = (title?: string): string => {
  if (!title) return '';
  return FIELD_TITLE_TO_CODE_MAP[title.trim()] || '';
};

// دریافت عنوان بر اساس کد عددی
export const getFieldTitleByCode = (code?: string): string => {
  if (!code) return '';
  return FIELD_CODE_TO_TITLE_MAP[code.trim()] || '';
};

// دریافت مشخصات کامل بر اساس کد یا عنوان
export const getFieldByCodeOrTitle = (val?: string): FieldOfStudyDef | undefined => {
  if (!val) return undefined;
  const clean = val.trim();
  return ALL_PREDEFINED_FIELDS_OF_STUDY.find(f => f.code === clean || f.title === clean);
};

// فهرست اسامی رشته‌ها و گرایش‌ها
export const ALL_PREDEFINED_FIELD_TITLES: string[] = ALL_PREDEFINED_FIELDS_OF_STUDY.map(f => f.title);

// دریافت عنوان رشته بدون در نظر گرفتن اینکه ورودی کد است یا عنوان
export const getFieldTitle = (val?: string): string => {
  if (!val) return '';
  const clean = val.trim();
  if (FIELD_CODE_TO_TITLE_MAP[clean]) {
    return FIELD_CODE_TO_TITLE_MAP[clean];
  }
  if (FIELD_TITLE_TO_CODE_MAP[clean]) {
    return clean;
  }
  const match = ALL_PREDEFINED_FIELDS_OF_STUDY.find(f => f.code === clean || f.title === clean);
  return match ? match.title : clean;
};

// دریافت کد عددی رشته بدون در نظر گرفتن اینکه ورودی کد است یا عنوان
export const getFieldCode = (val?: string): string => {
  if (!val) return '';
  const clean = val.trim();
  if (FIELD_CODE_TO_TITLE_MAP[clean]) {
    return clean;
  }
  if (FIELD_TITLE_TO_CODE_MAP[clean]) {
    return FIELD_TITLE_TO_CODE_MAP[clean];
  }
  const match = ALL_PREDEFINED_FIELDS_OF_STUDY.find(f => f.code === clean || f.title === clean);
  return match ? match.code : '';
};
