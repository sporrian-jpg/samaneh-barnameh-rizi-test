import {
  COMPANIES,
  CompanyCode,
  DEGREE_LEVELS,
  ELITE_CATEGORIES,
  ELITE_TRACK_STATUSES,
  EmploymentType,
  GenderRequirement,
  HIRING_TYPES,
  OIL_JOB_FAMILIES,
  OIL_POSITION_GRADES,
  Position,
  POST_TYPES,
  RECRUITMENT_PLANS,
  RequestPriority,
  RequestStatus,
  User,
  VETERAN_CONVERSION_LICENSES,
  WORKER_PERSONAL_GRADES
} from '../types';
import { ORGANIZATION_HIERARCHY, buildHierarchyBreadcrumb } from './organizationHierarchy';
import { ALL_PREDEFINED_FIELDS_OF_STUDY } from './fieldsOfStudy';
import { POPULAR_OIL_REGIONS } from './regionsData';

export const INITIAL_USERS: User[] = [
  {
    personnelCode: '566412',
    name: 'آقای حسن جوشقانی',
    title: 'مدیر توسعه و تامین نیروی انسانی',
    role: 'manager',
    approvalLevel: 'planning_head',
    company: 'NIOC',
    phone: '۰۹۱۲۱۱۱۰۰۰۱'
  },
  {
    personnelCode: '545036',
    name: 'آقای داود شیخی',
    title: 'مدیر منابع انسانی و تامین نیرو',
    role: 'manager',
    approvalLevel: 'planning_head',
    company: 'NIGC',
    phone: '۰۹۱۲۲۲۲۰۰۰۲'
  },
  {
    personnelCode: '569679',
    name: 'آقای علی نجفی',
    title: 'رئیس تامین و برنامه‌ریزی نیروی انسانی',
    role: 'manager',
    approvalLevel: 'planning_head',
    company: 'NPC',
    phone: '۰۹۱۲۳۳۳۰۰۰۳'
  },
  {
    personnelCode: '670158',
    name: 'آقای حسین توکلی',
    title: 'مدیر منابع انسانی و برنامه‌ریزی تامین نیرو',
    role: 'manager',
    approvalLevel: 'planning_head',
    company: 'NIORDC',
    phone: '۰۹۱۲۴۴۴۰۰۰۴'
  },
  {
    personnelCode: '581800',
    name: 'خانم زهرا فروزنده',
    title: 'مدیرکل امور اداری و تامین سرمایه انسانی ستاد',
    role: 'manager',
    approvalLevel: 'planning_head',
    company: 'HQ',
    phone: '۰۹۱۲۵۵۵۰۰۰۵'
  },
  {
    personnelCode: '615695',
    name: 'آقای محمدرضا امیری فرد',
    title: 'مدیر منابع انسانی شرکت ملی نفت ایران',
    role: 'manager',
    approvalLevel: 'hr_manager',
    company: 'NIOC',
    phone: '۰۹۱۲۶۶۶۰۰۰۶'
  },
  {
    personnelCode: '510846',
    name: 'آقای آرین نصیری',
    title: 'مدیر منابع انسانی شرکت ملی گاز ایران',
    role: 'manager',
    approvalLevel: 'hr_manager',
    company: 'NIGC',
    phone: '۰۹۱۲۷۷۷۰۰۰۷'
  },
  {
    personnelCode: '537730',
    name: 'آقای کامران دهقانی',
    title: 'مدیر منابع انسانی شرکت ملی صنایع پتروشیمی',
    role: 'manager',
    approvalLevel: 'hr_manager',
    company: 'NPC',
    phone: '۰۹۱۲۸۸۸۰۰۰۸'
  },
  {
    personnelCode: '559487',
    name: 'آقای حسین فهیمی تبار',
    title: 'مدیر منابع انسانی شرکت ملی پالایش و پخش فرآورده های نفتی ایران',
    role: 'manager',
    approvalLevel: 'hr_manager',
    company: 'NIORDC',
    phone: '۰۹۱۲۹۹۹۰۰۰۹'
  },
  {
    personnelCode: '593074',
    name: 'آقای علیرضا متقی نیک',
    title: 'مدیر کل منابع انسانی ستاد',
    role: 'manager',
    approvalLevel: 'hr_manager',
    company: 'HQ',
    phone: '۰۹۱۲۱۰۱۰۰۱۰'
  },
  {
    personnelCode: '563254',
    name: 'سمیه قضاوت',
    title: 'معاون طرح و برنامه ریزی نیروی انسانی',
    role: 'admin',
    approvalLevel: 'deputy',
    phone: '۰۹۱۲۰۰۰۰۰۰۰'
  }
];

const BASE_POSITIONS: Position[] = [
  {
    id: 'pos-nioc-03',
    positionNumber: '01101000000001',
    title: 'سرپرست بازرسی فنی خطوط لوله زیردریایی',
    company: 'NIOC',
    companyName: 'شرکت ملی نفت ایران',
    management: 'شرکت نفت فلات قاره',
    organization: 'مدیریت منطقه خارک',
    subOrganization: 'اموراداری',
    layer5: 'امورکارکنان',
    department: 'شرکت نفت فلات قاره › مدیریت منطقه خارک › اموراداری › امورکارکنان',
    province: 'بوشهر',
    regionCode: '611',
    regionName: 'جزیره خارک',
    genderRequirement: 'مرد',
    location: 'جزیره خارگ',
    occupancyStatus: 'دارای شاغل',
    occupantName: 'مهندس رضا شفیعی (در شرف بازنشستگی ۶ ماه آینده)',
    occupantGender: 'مرد',
    occupantBirthDate: '۱۳۴۷/۰۴/۱۲',
    occupantServiceYears: 29,
    employmentType: 'رسمی',
    generalRecruitmentType: 'آزمون استخدامی',
    occupantPersonalGrade: '17',
    occupantDegreeLevel: 'کارشناسی ارشد',
    occupantRetirementDate: '۱۴۰۵/۱۲/۱۵',
    isNearRetirement: true,
    recruitmentPlan: 'طرح جانشینی',
    grade: 'A',
    isRotational: true,
    rotationalSchedule: '۱۴ روز کار / ۱۴ روز استراحت',
    isShiftWork: false,
    shiftPattern: 'اقماری روزکار',
    supervisorTitle: 'رئیس بازرسی فنی و حفاظت فنی فلات قاره',
    degreeLevel: 'کارشناسی ارشد',
    fieldOfStudy1: '1091',
    fieldOfStudy2: '1038',
    fieldOfStudy3: '1098',
    proposedMajorPlanning: 'مهندسی متالورژی گرایش خوردگی فلزات',
    jobGroupingReview: 'تایید شده',
    postType: '03',
    jobFamilyCode: '18',
    jobFamilyName: 'مهندسی',
    jobSubFamilyCode: '28',
    jobSubFamilyName: 'مهندسی بازرسی فنی و حفاظت از خوردگی',
    jobLevelCode: '4',
    jobFullCode: '18284',
    requestStatus: 'در انتظار تایید رئیس برنامه‌ریزی',
    requestPriority: 'عادی',
    requestDate: '۱۴۰۳/۰۸/۱۲',
    requestNotes: 'شاغل فعلی تا ۶ ماه آینده بازنشسته می‌شود. انتقال تجارب از طریق برنامه جانشینی بسیار حیاتی است.',
    requestedByPersonnelCode: '566412',
    requestedByName: 'آقای حسن جوشقانی',
    history: [
      { date: '۱۴۰۳/۰۸/۱۲', userName: 'آقای حسن جوشقانی', action: 'ثبت طرح جانشینی' }
    ]
  },
  {
    id: 'pos-nioc-04',
    positionNumber: '01101000000702',
    title: 'کارشناس ارشد حفاری چاه‌های ژرف و افقی',
    company: 'NIOC',
    companyName: 'شرکت ملی نفت ایران',
    management: 'شرکت ملی حفاری ایران',
    organization: 'معاونت مدیرعامل درعملیات حفاری',
    subOrganization: 'مدیریت عملیات حفاری درخشکی €1',
    layer5: 'اداره کل تعمیرات',
    department: 'شرکت ملی حفاری ایران › معاونت مدیرعامل درعملیات حفاری › مدیریت عملیات حفاری درخشکی €1 › اداره کل تعمیرات',
    province: 'خوزستان',
    regionCode: '435',
    regionName: 'دارخوین',
    genderRequirement: 'مرد',
    location: 'خوزستان - میدان نفتی آزادگان',
    occupancyStatus: 'بلاتصدی',
    vacantDate: '۱۴۰۳/۰۴/۱۰',
    recruitmentPlan: 'جذب نیروی قرارداد مدت معین',
    grade: '15',
    isRotational: true,
    rotationalSchedule: '۱۴ روز کار / ۱۴ روز استراحت',
    isShiftWork: true,
    shiftPattern: 'نوبتکاری ۱۲ ساعته عملیات حفاری',
    supervisorTitle: 'رئیس عملیات حفاری چاه‌های توسعه‌ای',
    degreeLevel: 'کارشناسی',
    fieldOfStudy1: '1108',
    fieldOfStudy2: '1088',
    fieldOfStudy3: '1093',
    proposedMajorPlanning: 'مهندسی نفت - حفاری چاه',
    jobGroupingReview: 'در دست بررسی',
    postType: '02',
    jobFamilyCode: '14',
    jobFamilyName: 'مهندسی نفت',
    jobSubFamilyCode: '14',
    jobSubFamilyName: 'مهندسی حفاری',
    jobLevelCode: '3',
    jobFullCode: '14143',
    isOrgStructureBlocked: true,
    requestStatus: 'بدون درخواست',
    history: []
  },
  {
    id: 'pos-nioc-07',
    positionNumber: '01101000000703',
    title: 'سرپرست کارگاه ابزاردقیق و سیستم‌های کنترل سکوی ابوذر',
    company: 'NIOC',
    companyName: 'شرکت ملی نفت ایران',
    management: 'شرکت نفت فلات قاره',
    organization: 'مدیریت منطقه خارک',
    subOrganization: 'اموراداری',
    layer5: 'امورکارکنان',
    department: 'شرکت نفت فلات قاره › مدیریت منطقه خارک › اموراداری › امورکارکنان',
    province: 'بوشهر',
    regionCode: '611',
    regionName: 'جزیره خارک',
    genderRequirement: 'مرد',
    location: 'سکوی نفتی ابوذر - خلیج فارس',
    occupancyStatus: 'بلاتصدی',
    vacantDate: '۱۴۰۳/۰۵/۱۸',
    recruitmentPlan: 'انتقال/کاریابی در سطح شرکت',
    grade: '16',
    isRotational: true,
    rotationalSchedule: '۱۴ روز کار / ۱۴ روز استراحت',
    isShiftWork: false,
    shiftPattern: 'اقماری روزکار دریایی',
    supervisorTitle: 'رئیس تعمیرات و نگهداری ابزاردقیق دریایی',
    degreeLevel: 'کارشناسی',
    fieldOfStudy1: '1042',
    fieldOfStudy2: '1100',
    fieldOfStudy3: '1036',
    proposedMajorPlanning: 'مهندسی برق کنترل با تجربه سیستم‌های PLC زیمنس',
    jobGroupingReview: 'تایید شده',
    postType: '13',
    jobFamilyCode: '24',
    jobFamilyName: 'نگهداری و تعمیرات',
    jobSubFamilyCode: '20',
    jobSubFamilyName: 'نگهداری و تعمیرات برق و ابزاردقیق',
    jobLevelCode: '4',
    jobFullCode: '24204',
    requestStatus: 'تایید رئیس برنامه‌ریزی',
    requestPriority: 'فوری',
    requestDate: '۱۴۰۳/۰۸/۱۱',
    requestNotes: 'ضرورت استقرار فوری متخصص ابزاردقیق به دلیل ارتقای سیستم کنترل ESD سکو',
    requestedByPersonnelCode: '566412',
    requestedByName: 'آقای حسن جوشقانی',
    history: [
      { date: '۱۴۰۳/۰۸/۱۱', userName: 'آقای حسن جوشقانی', action: 'درخواست انتقال داخلی کارشناس مجرب' }
    ]
  }
];

interface HierarchyPath {
  company: CompanyCode;
  management: string;
  organization: string;
  subOrganization: string;
  layer5: string;
}

function collectCompanyPaths(company: CompanyCode): HierarchyPath[] {
  const paths: HierarchyPath[] = [];
  const mgts = ORGANIZATION_HIERARCHY[company] || [];
  for (const m of mgts) {
    for (const o of m.organizations || []) {
      for (const s of o.subOrganizations || []) {
        if (s.layer5 && s.layer5.length > 0) {
          for (const l5 of s.layer5) {
            paths.push({
              company,
              management: m.name,
              organization: o.name,
              subOrganization: s.name,
              layer5: l5
            });
          }
        } else {
          paths.push({
            company,
            management: m.name,
            organization: o.name,
            subOrganization: s.name,
            layer5: ''
          });
        }
      }
    }
  }
  return paths;
}

const REGION_PROVINCE_MAP: Record<string, string> = {
  'تهران': 'تهران',
  'اهواز': 'خوزستان',
  'آبادان': 'خوزستان',
  'ماهشهر': 'خوزستان',
  'بندر امام خمینی': 'خوزستان',
  'امیدیه': 'خوزستان',
  'گچساران': 'کهگیلویه و بویراحمد',
  'آغاجاری': 'خوزستان',
  'مسجدسلیمان': 'خوزستان',
  'بهبهان': 'خوزستان',
  'عسلویه': 'بوشهر',
  'کنگان': 'بوشهر',
  'بوشهر': 'بوشهر',
  'جزیره خارک': 'بوشهر',
  'جزیره لاوان': 'هرمزگان',
  'جزیره سیری': 'هرمزگان',
  'بندرعباس': 'هرمزگان',
  'قشم': 'هرمزگان',
  'اصفهان': 'اصفهان',
  'شیراز': 'فارس',
  'تبریز': 'آذربایجان شرقی',
  'کرمانشاه': 'کرمانشاه',
  'اراک': 'مرکزی',
  'شازند': 'مرکزی',
  'مشهد': 'خراسان رضوی',
  'سرخس': 'خراسان رضوی',
  'کرمان': 'کرمان',
  'یزد': 'یزد',
  'رشت': 'گیلان',
  'ساری': 'مازندران',
  'کرج': 'البرز',
  'قم': 'قم',
  'همدان': 'همدان',
  'زاهدان': 'سیستان و بلوچستان',
  'ایلام': 'ایلام'
};

const TITLE_PREFIXES = [
  'کارشناس',
  'کارشناس ارشد',
  'مهندس',
  'مهندس ارشد',
  'سرپرست',
  'رئیس اداره',
  'مسئول فنی',
  'تحلیل‌گر'
];

const OCCUPANT_NAMES = [
  'مهندس علی اکبری (در شرف بازنشستگی)',
  'دکتر سارا محمدی (انتقالی آتی)',
  'مهندس حسین کریمی (بازنشستگی ۱۴۰۴)',
  'خانم مریم حسینی (مامور به ستاد)',
  'مهندس رضا قاسمی (شاغل رسمی)'
];

const REQUEST_STATUSES: RequestStatus[] = [
  'بدون درخواست',
  'در انتظار تایید رئیس برنامه‌ریزی',
  'تایید رئیس برنامه‌ریزی',
  'تایید مدیر منابع انسانی',
  'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی',
  'در حال اجرای فرایند جذب',
  'تکمیل جذب'
];

const GENDERS: GenderRequirement[] = ['مرد', 'زن', 'زن یا مرد'];
const GRADES = OIL_POSITION_GRADES;
const TO_FA = (n: number) => n.toString().replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const ELITE_UNIVERSITIES = [
  'دانشگاه صنعتی شریف',
  'دانشگاه تهران',
  'دانشگاه صنعت نفت',
  'دانشگاه صنعتی امیرکبیر',
  'دانشگاه علم و صنعت ایران',
  'دانشگاه شیراز',
  'دانشگاه صنعتی اصفهان'
] as const;
const ELITE_AWARD_YEARS = ['۱۳۹۹', '۱۴۰۰', '۱۴۰۱', '۱۴۰۲', '۱۴۰۳', '۱۴۰۴'] as const;

const WEIGHTED_EMPLOYMENT_TYPES: EmploymentType[] = [
  'رسمی',
  'رسمی',
  'رسمی',
  'پیمانی',
  'کارگر (رسمی)',
  'قرارداد مدت معین',
  'قرارداد مدت معین',
  'قرارداد مدت موقت',
  'پیمانکاری'
];

function generateTestPositions(): Position[] {
  const quotas: { company: CompanyCode; count: number }[] = [
    { company: 'NIOC', count: 17 },
    { company: 'NIGC', count: 20 },
    { company: 'NPC', count: 20 },
    { company: 'NIORDC', count: 20 },
    { company: 'HQ', count: 20 },
    { company: 'INDEP', count: 6 }
  ];

  const generated: Position[] = [];
  let globalIdx = 0;
  let occupiedIdx = 0;

  for (const { company, count } of quotas) {
    const allPaths = collectCompanyPaths(company);
    const managerUser = INITIAL_USERS.find(u => u.company === company) || INITIAL_USERS[0];
    const companyInfo = COMPANIES[company];

    for (let i = 0; i < count; i++) {
      globalIdx++;
      // Spread evenly across all hierarchy paths of the company
      const pathIdx = Math.floor((i * allPaths.length) / count) % allPaths.length;
      const path = allPaths[pathIdx];

      const fam = OIL_JOB_FAMILIES[(globalIdx * 3 + i) % OIL_JOB_FAMILIES.length];
      const subFam = fam.subFamilies[(globalIdx + i) % fam.subFamilies.length];
      const lvlNum = subFam.levels[(globalIdx + i) % subFam.levels.length];
      const lvlCode = lvlNum.toString();

      const isVacant = globalIdx % 4 !== 0; // 75% vacant, 25% occupied
      const occupancyStatus = isVacant ? 'بلاتصدی' : 'دارای شاغل';

      const region = company === 'HQ'
        ? { code: '101', name: 'تهران' }
        : POPULAR_OIL_REGIONS[(globalIdx * 5 + i) % POPULAR_OIL_REGIONS.length];
      const province = REGION_PROVINCE_MAP[region.name] || 'تهران';

      const degree = DEGREE_LEVELS[(globalIdx + i) % (DEGREE_LEVELS.length - 1)]; // exclude دیپلم mostly
      const field1 = ALL_PREDEFINED_FIELDS_OF_STUDY[(globalIdx * 7) % ALL_PREDEFINED_FIELDS_OF_STUDY.length];
      const field2 = ALL_PREDEFINED_FIELDS_OF_STUDY[(globalIdx * 7 + 3) % ALL_PREDEFINED_FIELDS_OF_STUDY.length];
      const field3 = ALL_PREDEFINED_FIELDS_OF_STUDY[(globalIdx * 7 + 9) % ALL_PREDEFINED_FIELDS_OF_STUDY.length];

      const postTypeObj = globalIdx % 3 === 0 ? null : POST_TYPES[(globalIdx * 2) % POST_TYPES.length];
      const reqStatus = isVacant
        ? REQUEST_STATUSES[(globalIdx % (REQUEST_STATUSES.length - 1)) + 1]
        : (globalIdx % 8 === 0 ? 'در انتظار تایید رئیس برنامه‌ریزی' : 'بدون درخواست');

      const recruitmentPlan = reqStatus === 'بدون درخواست'
        ? null
        : RECRUITMENT_PLANS[(globalIdx + i) % RECRUITMENT_PLANS.length];

      const priority: RequestPriority = globalIdx % 3 === 0 ? 'فوری' : 'عادی';
      const isRotational = company !== 'HQ' && globalIdx % 4 === 1;
      const isShiftWork = company !== 'HQ' && globalIdx % 5 === 2;
      const isBlocked = globalIdx % 11 === 0;

      const prefix = TITLE_PREFIXES[(globalIdx + i) % TITLE_PREFIXES.length];
      const unitFocus = path.layer5 || path.subOrganization || path.organization;
      const title = `${prefix} ${subFam.subFamilyName} (${unitFocus})`;

      const companySerialBase: Record<CompanyCode, number> = {
        NIOC: 851,
        NIGC: 10101,
        NPC: 20101,
        NIORDC: 30101,
        HQ: 90101,
        INDEP: 50101
      };
      const posNum = `01101000${String(companySerialBase[company] + i).padStart(6, '0')}`;
      const id = `pos-gen-${company.toLowerCase()}-${String(i + 1).padStart(2, '0')}`;
      const hasRequest = reqStatus !== 'بدون درخواست';

      const hasEliteVacantPlan = isVacant && recruitmentPlan === 'جذب نخبگان';
      const eliteVacantFields = hasEliteVacantPlan
        ? {
            isElite: true,
            eliteCategory: ELITE_CATEGORIES[(globalIdx + i) % ELITE_CATEGORIES.length],
            eliteStatus: ELITE_TRACK_STATUSES[3],
            eliteUniversity: ELITE_UNIVERSITIES[(globalIdx + i) % ELITE_UNIVERSITIES.length],
            eliteAwardYear: '۱۴۰۴'
          }
        : {};

      generated.push({
        id,
        positionNumber: posNum,
        title,
        company,
        companyName: companyInfo.name,
        management: path.management,
        organization: path.organization,
        subOrganization: path.subOrganization,
        layer5: path.layer5 || undefined,
        department: buildHierarchyBreadcrumb({
          management: path.management,
          organization: path.organization,
          subOrganization: path.subOrganization,
          layer5: path.layer5 || undefined
        }),
        province,
        regionCode: region.code,
        regionName: region.name,
        genderRequirement: GENDERS[(globalIdx + i) % GENDERS.length],
        location: `${region.name} - ${path.management}`,
        occupancyStatus,
        ...(isVacant
          ? {
              vacantDate: `۱۴۰۳/۰${(globalIdx % 8) + 1}/${String((globalIdx % 25) + 1).padStart(2, '0').replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])}`,
              ...eliteVacantFields
            }
          : (() => {
              const empType = WEIGHTED_EMPLOYMENT_TYPES[occupiedIdx % WEIGHTED_EMPLOYMENT_TYPES.length];
              const posGradeIdx = (globalIdx + i) % GRADES.length;
              const personalShift = (occupiedIdx % 3) - 1; // -1, 0, +1
              const personalGradeIdx = Math.max(0, Math.min(GRADES.length - 1, posGradeIdx + personalShift));
              const isNearRet = occupiedIdx % 6 === 0;
              const hasDeferral = occupiedIdx % 4 === 1;
              const DEFERRAL_PRESETS = [
                { normalDate: '۱۴۰۳/۱۱/۱۰', duration: '۱ سال', deferredDate: '۱۴۰۴/۱۱/۱۰', count: 1 },
                { normalDate: '۱۴۰۳/۰۹/۲۰', duration: '۶ ماه', deferredDate: '۱۴۰۴/۰۳/۲۰', count: 1 },
                { normalDate: '۱۴۰۲/۱۲/۰۱', duration: '۲ سال', deferredDate: '۱۴۰۴/۱۲/۰۱', count: 2 },
                { normalDate: '۱۴۰۳/۰۷/۱۵', duration: '۱ سال و ۶ ماه', deferredDate: '۱۴۰۵/۰۱/۱۵', count: 2 },
                { normalDate: '۱۴۰۳/۰۵/۰۱', duration: '۱ سال', deferredDate: '۱۴۰۴/۰۵/۰۱', count: 1 },
                { normalDate: '۱۴۰۲/۱۰/۲۰', duration: '۳ سال', deferredDate: '۱۴۰۵/۱۰/۲۰', count: 3 }
              ];
              const deferralPreset = DEFERRAL_PRESETS[Math.floor(occupiedIdx / 4) % DEFERRAL_PRESETS.length];
              const ORDERED_DEGREES = ['دیپلم', 'کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکتری'] as const;
              const baseDegIdx = Math.max(0, ORDERED_DEGREES.indexOf(degree));
              const degShift = [0, 0, 1, 0, -1, 0, 1][occupiedIdx % 7];
              const occDegree = ORDERED_DEGREES[Math.max(0, Math.min(ORDERED_DEGREES.length - 1, baseDegIdx + degShift))];
              const isVeteranConverted = occupiedIdx % 5 !== 4;
              const vetLicense = isVeteranConverted
                ? VETERAN_CONVERSION_LICENSES[occupiedIdx % VETERAN_CONVERSION_LICENSES.length]
                : undefined;
              occupiedIdx++;
              const personalGrade =
                empType === 'رسمی'
                  ? GRADES[personalGradeIdx]
                  : empType === 'کارگر (رسمی)'
                  ? WORKER_PERSONAL_GRADES[Math.max(0, (posGradeIdx + personalShift) % WORKER_PERSONAL_GRADES.length)]
                  : undefined;
              const RETIREMENT_3Y_DATES = ['۱۴۰۵/۱۱/۱۰', '۱۴۰۶/۰۴/۱۵', '۱۴۰۷/۰۲/۲۰'];
              const RETIREMENT_FUTURE_DATES = [
                '۱۴۰۸/۰۳/۱۵', // سال ۴ (در بازه تا ۵ سال)
                '۱۴۰۸/۱۰/۲۰', // سال ۴ (در بازه تا ۵ سال)
                '۱۴۰۹/۰۵/۱۰', // سال ۵ (در بازه تا ۵ سال)
                '۱۴۰۹/۱۱/۱۵', // سال ۵ (در بازه تا ۵ سال)
                '۱۴۱۰/۰۷/۱۵', // سال ۶ (در بازه تا ۱۰ سال)
                '۱۴۱۱/۰۴/۲۰', // سال ۷ (در بازه تا ۱۰ سال)
                '۱۴۱۲/۰۹/۰۵', // سال ۸ (در بازه تا ۱۰ سال)
                '۱۴۱۳/۰۶/۲۵', // سال ۹ (در بازه تا ۱۰ سال)
                '۱۴۱۴/۰۸/۱۰', // سال ۱۰ (در بازه تا ۱۰ سال)
                '۱۴۱۷/۰۵/۱۵', // >10 years
                '۱۴۲۰/۰۳/۲۰'  // >10 years
              ];
              const assignedRetirementDate = hasDeferral
                ? deferralPreset.normalDate
                : isNearRet
                ? RETIREMENT_3Y_DATES[occupiedIdx % RETIREMENT_3Y_DATES.length]
                : RETIREMENT_FUTURE_DATES[occupiedIdx % RETIREMENT_FUTURE_DATES.length];
              const occName = OCCUPANT_NAMES[globalIdx % OCCUPANT_NAMES.length];
              const occGender: 'مرد' | 'زن' =
                occName.includes('سارا') || occName.includes('مریم') || occName.includes('خانم')
                  ? 'زن'
                  : 'مرد';
              const retYearEng = parseInt(
                assignedRetirementDate
                  .slice(0, 4)
                  .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))),
                10
              );
              let birthYearNum = 1360;
              let serviceYearsNum = 15;
              if (hasDeferral) {
                birthYearNum = 1342 + (occupiedIdx % 3);
                serviceYearsNum = 30 + (occupiedIdx % 4);
              } else if (isNearRet) {
                birthYearNum = 1347 + (occupiedIdx % 4);
                serviceYearsNum = 27 + (occupiedIdx % 3);
              } else if (retYearEng <= 1410) {
                birthYearNum = 1351 + (occupiedIdx % 4);
                serviceYearsNum = 22 + (occupiedIdx % 5);
              } else if (retYearEng <= 1414) {
                birthYearNum = 1357 + (occupiedIdx % 6);
                serviceYearsNum = 14 + (occupiedIdx % 6);
              } else if (retYearEng <= 1417) {
                birthYearNum = 1366 + (occupiedIdx % 5);
                serviceYearsNum = 6 + (occupiedIdx % 5);
              } else {
                birthYearNum = 1375 + (occupiedIdx % 4);
                serviceYearsNum = 1 + (occupiedIdx % 4);
              }
              const birthMonth = String(((globalIdx + occupiedIdx) % 12) + 1).padStart(2, '0');
              const birthDay = String(((globalIdx * 3 + occupiedIdx) % 27) + 1).padStart(2, '0');
              const occBirthDate = `${TO_FA(birthYearNum)}/${TO_FA(Number(birthMonth)).padStart(2, '۰')}/${TO_FA(Number(birthDay)).padStart(2, '۰')}`;
              const nonVetHiringPool = [
                'آزمون استخدامی',
                'جذب نخبگان و استعدادهای درخشان',
                'انتقال / ماموریت از سایر دستگاه‌ها',
                'بومی و مناطق عملیاتی',
                'سهمیه ایثارگران (ماده ۲۱)',
                'قرارداد مدت معین / خرید خدمت'
              ] as const;
              const hiringTypeValue = vetLicense
                ? (occupiedIdx % 4 === 0 ? 'سهمیه ایثارگران (ماده ۲۱)' : 'تبدیل وضعیت ایثارگران')
                : empType === 'قرارداد مدت معین' || empType === 'قرارداد مدت موقت'
                ? (occupiedIdx % 2 === 0 ? 'قرارداد مدت معین / خرید خدمت' : 'بومی و مناطق عملیاتی')
                : nonVetHiringPool[(globalIdx + occupiedIdx) % nonVetHiringPool.length] || HIRING_TYPES[0];
              const isOccElite =
                hiringTypeValue === 'جذب نخبگان و استعدادهای درخشان' ||
                recruitmentPlan === 'جذب نخبگان';
              const effectiveOccDegree = isOccElite && (occDegree === 'دیپلم' || occDegree === 'کاردانی')
                ? (occupiedIdx % 2 === 0 ? 'کارشناسی ارشد' : 'دکتری')
                : occDegree;
              const eliteTrackStatus =
                lvlNum >= 3 || occupiedIdx % 3 === 0
                  ? ELITE_TRACK_STATUSES[2]
                  : serviceYearsNum <= 6
                  ? ELITE_TRACK_STATUSES[1]
                  : ELITE_TRACK_STATUSES[0];
              return {
                occupantName: occName,
                occupantGender: occGender,
                occupantBirthDate: occBirthDate,
                occupantServiceYears: serviceYearsNum,
                employmentType: empType,
                generalRecruitmentType: hiringTypeValue,
                ...(personalGrade ? { occupantPersonalGrade: personalGrade } : {}),
                occupantDegreeLevel: effectiveOccDegree,
                occupantRetirementDate: assignedRetirementDate,
                isNearRetirement: isNearRet,
                ...(vetLicense ? { veteranConversionLicense: vetLicense } : {}),
                ...(isOccElite
                  ? {
                      isElite: true,
                      eliteCategory: ELITE_CATEGORIES[(globalIdx + occupiedIdx) % ELITE_CATEGORIES.length],
                      eliteStatus: eliteTrackStatus,
                      eliteUniversity: ELITE_UNIVERSITIES[(globalIdx + occupiedIdx) % ELITE_UNIVERSITIES.length],
                      eliteAwardYear: ELITE_AWARD_YEARS[(globalIdx + occupiedIdx) % ELITE_AWARD_YEARS.length]
                    }
                  : {}),
                ...(hasDeferral
                  ? {
                      hasRetirementDeferral: true,
                      retirementDeferralDuration: deferralPreset.duration,
                      retirementDeferralCount: deferralPreset.count,
                      deferredRetirementDate: deferralPreset.deferredDate
                    }
                  : {})
              };
            })()),
        recruitmentPlan,
        grade: GRADES[(globalIdx + i) % GRADES.length],
        isRotational,
        ...(isRotational ? { rotationalSchedule: '۱۴ روز کار / ۱۴ روز استراحت' } : {}),
        isShiftWork,
        shiftPattern: isShiftWork ? 'نوبتکاری ۱۲ ساعته عملیاتی' : 'روزکار اداری',
        supervisorTitle: `رئیس ${path.subOrganization || path.organization}`,
        degreeLevel: degree,
        fieldOfStudy1: field1.code,
        fieldOfStudyCode1: field1.code,
        fieldOfStudy2: field2.code,
        fieldOfStudyCode2: field2.code,
        fieldOfStudy3: field3.code,
        fieldOfStudyCode3: field3.code,
        proposedMajorPlanning: `${field1.title} یا ${field2.title}`,
        jobGroupingReview: globalIdx % 7 === 0 ? 'در دست بررسی' : 'تایید شده',
        postType: !isVacant && (occupiedIdx - 1) % 5 !== 4 && (occupiedIdx - 1) % 2 === 0
          ? '31'
          : postTypeObj
          ? postTypeObj.code
          : '',
        jobFamilyCode: fam.familyCode,
        jobFamilyName: fam.familyName,
        jobSubFamilyCode: subFam.subFamilyCode,
        jobSubFamilyName: subFam.subFamilyName,
        jobLevelCode: lvlCode,
        jobFullCode: `${fam.familyCode}${subFam.subFamilyCode}${lvlCode}`,
        isOrgStructureBlocked: isBlocked,
        requestStatus: reqStatus,
        ...(hasRequest
          ? {
              requestPriority: priority,
              requestDate: '۱۴۰۳/۰۸/۱۵',
              requestNotes: `نیازسنجی و درخواست تامین نیرو برای واحد ${unitFocus} در ${companyInfo.shortName}`,
              requestedByPersonnelCode: managerUser.personnelCode,
              requestedByName: managerUser.name,
              history: [
                {
                  date: '۱۴۰۳/۰۸/۱۵',
                  userName: managerUser.name,
                  action: 'ثبت درخواست تامین نیرو',
                  note: `اولویت ${priority}`
                }
              ]
            }
          : { history: [] })
      });
    }
  }

  return generated;
}

export const INITIAL_POSITIONS: Position[] = [
  ...BASE_POSITIONS,
  ...generateTestPositions()
];

export interface PastRetirementRecord {
  company: CompanyCode;
  management: string;
  jobFamilyCode: string;
  jobFamilyName: string;
  retirementYear: number;
  count: number;
}

export const PAST_RETIREMENT_YEARS = [
  1394, 1395, 1396, 1397, 1398, 1399, 1400, 1401, 1402, 1403, 1404
] as const;

function generatePastRetirementRecords(): PastRetirementRecord[] {
  const companies: CompanyCode[] = ['NIOC', 'NIGC', 'NPC', 'NIORDC', 'HQ'];
  const records: PastRetirementRecord[] = [];

  companies.forEach((company, compIdx) => {
    const managements = (ORGANIZATION_HIERARCHY[company] || []).map(m => m.name);
    const activeManagements = managements.length > 0 ? managements : ['واحدهای ستادی / سایر'];

    activeManagements.forEach((management, mgtIdx) => {
      OIL_JOB_FAMILIES.forEach((fam, famIdx) => {
        PAST_RETIREMENT_YEARS.forEach((year, yearIdx) => {
          const seed =
            (compIdx + 1) * 31 +
            (mgtIdx + 1) * 17 +
            (famIdx + 1) * 13 +
            (yearIdx + 1) * 7;

          // Distribute realistic counts with natural sparsity across smaller units/families
          if (seed % 5 === 0 || (famIdx + yearIdx + mgtIdx) % 3 === 1) {
            const count = (seed % 3) + 1;
            records.push({
              company,
              management,
              jobFamilyCode: fam.familyCode,
              jobFamilyName: fam.familyName,
              retirementYear: year,
              count
            });
          }
        });
      });
    });
  });

  return records;
}

export const PAST_RETIREMENT_RECORDS: PastRetirementRecord[] = generatePastRetirementRecords();

