import { CompanyCode } from '../types';

export type MapCompanyCode = Exclude<CompanyCode, 'HQ' | 'INDEP'>; // NIOC | NIGC | NIORDC | NPC

export interface OilFacilityItem {
  name: string;
  city: string;
  facilityType: string;
}

export interface FacilityWorkforceStats {
  approvedPositions: number;      // تعداد سمت‌های مصوب سازمانی
  vacantPositions: number;        // تعداد سمت‌های بلاتصدی
  occupiedPositions: number;      // تعداد سمت‌های دارای شاغل
  officialAndPeymani: number;     // تعداد شاغلین رسمی و پیمانی
  officialWorker: number;         // تعداد شاغلین کارگری (رسمی)
  fixedTerm: number;              // تعداد نیروهای قرارداد مدت معین
  tempTerm: number;               // تعداد نیروهای قرارداد مدت موقت
  contractor: number;             // تعداد نیروهای پیمانکاری
}

export interface ProvinceOilFacilities {
  mapId: string;
  faName: string;
  appProvinceName: string;
  capital: string;
  labelOffset?: { dx: number; dy: number };
  compactGrid?: boolean;
  facilities: Record<MapCompanyCode, OilFacilityItem[]>;
}

export interface MapCompanyMeta {
  code: MapCompanyCode;
  shortTitle: string;
  fullTitle: string;
  badgeText: string;
  accentHex: string;
  bgHex: string;
  borderHex: string;
  textClass: string;
  bgSoftClass: string;
  borderClass: string;
  description: string;
  philosophy: string;
  responsibilities: string;
  capacityAndScope: string;
}

export const MAP_COMPANIES: Record<MapCompanyCode, MapCompanyMeta> = {
  NIOC: {
    code: 'NIOC',
    shortTitle: 'نفت',
    fullTitle: 'شرکت ملی نفت ایران',
    badgeText: 'نفت',
    accentHex: '#d97706',
    bgHex: '#fef3c7',
    borderHex: '#f59e0b',
    textClass: 'text-amber-800',
    bgSoftClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    description: 'میادین نفت و گاز، شرکت‌های بهره‌برداری، حفاری و پایانه‌های صادراتی',
    philosophy:
      'بازوی راهبری بخش بالادستی صنعت نفت کشور با مأموریت صیانت از مخازن هیدروکربوری، بهره‌برداری پایدار از منابع ملی نفت و گاز و تأمین امنیت انرژی و درآمدهای راهبردی کشور.',
    responsibilities:
      'اکتشاف، حفاری، توسعه و تولید از میادین نفت و گاز خشکی و دریایی (به‌ویژه میادین مشترک)، مدیریت بهره‌برداری، ذخیره‌سازی و راهبری پایانه‌های صادراتی نفت خام و میعانات گازی.',
    capacityAndScope:
      'تولید روزانه حدود ۳.۴ تا ۴ میلیون بشکه نفت خام و بالغ بر ۱ میلیارد مترمکعب گاز غنی؛ با گستره عملیاتی در استان‌های نفت‌خیز جنوب، غرب، شرق، جزایر خلیج فارس و دریای خزر.'
  },
  NIGC: {
    code: 'NIGC',
    shortTitle: 'گاز',
    fullTitle: 'شرکت ملی گاز ایران',
    badgeText: 'گاز',
    accentHex: '#2563eb',
    bgHex: '#dbeafe',
    borderHex: '#3b82f6',
    textClass: 'text-blue-800',
    bgSoftClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    description: 'پالایشگاه‌های گاز، مناطق عملیات انتقال، ذخیره‌سازی و شرکت‌های گاز استانی',
    philosophy:
      'تضمین‌کننده تأمین انرژی پاک، پایدار و اقتصادی در سبد سوخت کشور از طریق فرآورش گاز خام و جایگزینی گاز طبیعی در بخش‌های خانگی، نیروگاهی، تجاری و صنعتی.',
    responsibilities:
      'شیرین‌سازی و پالایش گاز طبیعی در پالایشگاه‌های گازی، انتقال فشارقوی از طریق خطوط لوله سراسری، دیسپچینگ ملی، ذخیره‌سازی زیرزمینی، صادرات و گازرسانی استانی.',
    capacityAndScope:
      'پالایش و انتقال روزانه بیش از ۸۵۰ میلیون مترمکعب گاز طبیعی از طریق حدود ۴۰ هزار کیلومتر خط انتقال فشارقوی و پوشش گازرسانی به بیش از ۹۵ درصد جمعیت در تمامی ۳۱ استان.'
  },
  NIORDC: {
    code: 'NIORDC',
    shortTitle: 'پالایش و پخش',
    fullTitle: 'شرکت ملی پالایش و پخش فرآورده‌های نفتی',
    badgeText: 'پالایش',
    accentHex: '#dc2626',
    bgHex: '#fee2e2',
    borderHex: '#ef4444',
    textClass: 'text-red-800',
    bgSoftClass: 'bg-red-50',
    borderClass: 'border-red-200',
    description: 'پالایشگاه‌های نفت، مناطق پخش فرآورده‌ها و خطوط لوله و مخابرات نفت',
    philosophy:
      'تبدیل نفت خام و میعانات گازی به فرآورده‌های با ارزش افزوده بالا و برقراری زنجیره ایمن و بی‌وقفه انتقال، ذخیره‌سازی و سوخت‌رسانی در سراسر قلمرو جغرافیایی ایران.',
    responsibilities:
      'راهبری و مهندسی ساخت پالایشگاه‌های نفت و میعانات گازی، انتقال نفت خام و فرآورده با خطوط لوله سراسری، مدیریت ذخایر استراتژیک و توزیع بنزین، نفت‌گاز، سوخت هوایی و CNG.',
    capacityAndScope:
      'ظرفیت پالایشی حدود ۲.۲ تا ۲.۴ میلیون بشکه در روز در ۱۰ پالایشگاه اصلی و توزیع روزانه بیش از ۲۵۰ میلیون لیتر سوخت از طریق ۳۷ منطقه پخش و ۱۴ هزار کیلومتر خط لوله سراسری.'
  },
  NPC: {
    code: 'NPC',
    shortTitle: 'پتروشیمی',
    fullTitle: 'شرکت ملی صنایع پتروشیمی',
    badgeText: 'پتروشیمی',
    accentHex: '#059669',
    bgHex: '#d1fae5',
    borderHex: '#10b981',
    textClass: 'text-emerald-800',
    bgSoftClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    description: 'مناطق ویژه اقتصادی پتروشیمی، مجتمع‌ها و مراکز پژوهش و فناوری',
    philosophy:
      'جلوگیری از خام‌فروشی منابع هیدروکربوری و تکمیل زنجیره ارزش نفت و گاز از طریق توسعه صنایع تکمیلی و تبدیل خوراک به محصولات پلیمری، شیمیایی و کشاورزی.',
    responsibilities:
      'سیاست‌گذاری، برنامه‌ریزی توسعه و مدیریت مناطق ویژه اقتصادی پتروشیمی، نظارت بر تأمین خوراک، بومی‌سازی دانش فنی و کاتالیست‌ها و هدایت پژوهش و فناوری صنعت پتروشیمی.',
    capacityAndScope:
      'ظرفیت اسمی تولید سالانه حدود ۹۵ تا ۱۰۰ میلیون تن انواع محصولات پتروشیمی و پلیمری؛ با تمرکز در قطب‌های بزرگ ماهشهر و عسلویه و گستره تولید و طرح‌های توسعه‌ای در بیش از ۱۵ استان.'
  }
};

export const MAP_COMPANY_ORDER: MapCompanyCode[] = ['NIOC', 'NIGC', 'NIORDC', 'NPC'];

export const PROVINCE_OIL_FACILITIES: ProvinceOilFacilities[] = [
  {
    mapId: 'khuzestan',
    faName: 'خوزستان',
    appProvinceName: 'خوزستان',
    capital: 'اهواز',
    facilities: {
      NIOC: [
        { name: 'شرکت ملی مناطق نفت‌خیز جنوب', city: 'اهواز', facilityType: 'ستاد بهره‌برداری بالادستی' },
        { name: 'شرکت بهره‌برداری نفت و گاز کارون', city: 'اهواز', facilityType: 'بهره‌برداری و تولید نفت و گاز' },
        { name: 'شرکت بهره‌برداری نفت و گاز مارون', city: 'اهواز / رامشیر', facilityType: 'بهره‌برداری و تولید نفت و گاز' },
        { name: 'شرکت بهره‌برداری نفت و گاز آغاجاری', city: 'آغاجاری / امیدیه', facilityType: 'بهره‌برداری و تولید نفت و گاز' },
        { name: 'شرکت بهره‌برداری نفت و گاز مسجدسلیمان', city: 'مسجدسلیمان', facilityType: 'بهره‌برداری و تولید نفت و گاز' },
        { name: 'شرکت نفت و گاز اروندان (آزادگان، یادآوران، دارخوین)', city: 'خرمشهر / اهواز', facilityType: 'میادین مشترک غرب کارون' },
        { name: 'شرکت ملی حفاری ایران', city: 'اهواز', facilityType: 'عملیات و خدمات حفاری' },
        { name: 'اداره کل صادرات و پایانه نفتی ماهشهر', city: 'بندر ماهشهر', facilityType: 'پایانه صادراتی' }
      ],
      NIGC: [
        { name: 'شرکت پالایش گاز بیدبلند خلیج فارس (بیدبلند ۱ و ۲)', city: 'بهبهان', facilityType: 'پالایشگاه گاز و استحصال اتان' },
        { name: 'منطقه ۶ عملیات انتقال گاز ایران', city: 'اهواز', facilityType: 'انتقال و خطوط لوله گاز' },
        { name: 'شرکت گاز استان خوزستان', city: 'اهواز', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'شرکت پالایش نفت آبادان', city: 'آبادان', facilityType: 'پالایشگاه نفت خام' },
        { name: 'منطقه پخش فرآورده‌های نفتی اهواز و آبادان', city: 'اهواز / آبادان', facilityType: 'توزیع و انبارهای فرآورده' },
        { name: 'منطقه خطوط لوله و مخابرات نفت خوزستان', city: 'اهواز', facilityType: 'انتقال نفت خام و فرآورده' }
      ],
      NPC: [
        { name: 'سازمان منطقه ویژه اقتصادی پتروشیمی', city: 'بندر ماهشهر', facilityType: 'قطب و منطقه ویژه پتروشیمی' },
        { name: 'مجتمع‌های پتروشیمی بندرامام، رازی، مارون، اروند، کارون و بوعلی‌سینا', city: 'بندر ماهشهر', facilityType: 'مجتمع‌های تولیدی پتروشیمی' },
        { name: 'پتروشیمی مسجدسلیمان و پتروشیمی هنگام / لالی', city: 'مسجدسلیمان', facilityType: 'تولید اوره و آمونیاک' }
      ]
    }
  },
  {
    mapId: 'bushehr',
    faName: 'بوشهر',
    appProvinceName: 'بوشهر',
    capital: 'بوشهر',
    labelOffset: { dx: -4, dy: 4 },
    facilities: {
      NIOC: [
        { name: 'شرکت نفت و گاز پارس (میادین پارس جنوبی و شمالی)', city: 'عسلویه / کنگان', facilityType: 'توسعه میادین مشترک گازی' },
        { name: 'منطقه ویژه اقتصادی انرژی پارس', city: 'عسلویه', facilityType: 'منطقه ویژه انرژی' },
        { name: 'پایانه نفتی خارک و میعانات گازی پارس جنوبی', city: 'جزیره خارک / عسلویه', facilityType: 'پایانه صادراتی نفت خام' },
        { name: 'مناطق عملیاتی خارک و بهرگان (نفت فلات قاره)', city: 'جزیره خارک / بندر دیلم', facilityType: 'بهره‌برداری سکوهای دریایی' }
      ],
      NIGC: [
        { name: 'شرکت مجتمع گاز پارس جنوبی (پالایشگاه‌های ۱۳گانه)', city: 'عسلویه / کنگان', facilityType: 'بزرگ‌ترین مجتمع پالایش گاز' },
        { name: 'شرکت پالایش گاز فجر جم', city: 'جم', facilityType: 'پالایشگاه گاز طبیعی' },
        { name: 'شرکت گاز استان بوشهر', city: 'بوشهر', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی بوشهر', city: 'بوشهر', facilityType: 'توزیع و سوخت‌رسانی دریایی' },
        { name: 'انبار نفت بوشهر و تاسیسات سوخت‌رسانی عسلویه', city: 'بوشهر / عسلویه', facilityType: 'انبار و انتقال فرآورده' }
      ],
      NPC: [
        { name: 'قطب پتروشیمی عسلویه (پارس، نوری، جم، زاگرس، آریاساسول، کاوه، مروارید)', city: 'عسلویه / کنگان', facilityType: 'قطب اول پتروشیمی کشور' },
        { name: 'مرکز پژوهش و فناوری پتروشیمی عسلویه', city: 'عسلویه', facilityType: 'پژوهش و فناوری صنعت پتروشیمی' }
      ]
    }
  },
  {
    mapId: 'tehran',
    faName: 'تهران',
    appProvinceName: 'تهران',
    capital: 'تهران',
    labelOffset: { dx: 10, dy: 2 },
    compactGrid: true,
    facilities: {
      NIOC: [
        { name: 'ستاد مرکزی و مدیریت‌های تخصصی شرکت ملی نفت ایران', city: 'تهران', facilityType: 'ستاد راهبری و حاکمیتی' },
        { name: 'شرکت مهندسی و توسعه نفت (متن) و مدیریت اکتشاف', city: 'تهران', facilityType: 'مهندسی، توسعه و اکتشاف' },
        { name: 'پارک فناوری و نوآوری نفت و گاز و پژوهشگاه صنعت نفت', city: 'تهران / ری', facilityType: 'پژوهش، نوآوری و فناوری' }
      ],
      NIGC: [
        { name: 'ستاد مرکزی شرکت ملی گاز ایران و دیسپچینگ ملی گاز', city: 'تهران', facilityType: 'ستاد و مرکز راهبری شبکه گاز' },
        { name: 'شرکت انتقال گاز، بازرگانی گاز و مهندسی و توسعه گاز ایران', city: 'تهران', facilityType: 'شرکت‌های ستادی انتقال و توسعه' },
        { name: 'شرکت گاز استان تهران و منطقه ۹ عملیات انتقال گاز', city: 'تهران / ری', facilityType: 'توزیع و خطوط انتقال' }
      ],
      NIORDC: [
        { name: 'شرکت پالایش نفت شهید تندگویان تهران', city: 'ری', facilityType: 'پالایشگاه نفت خام' },
        { name: 'ستاد شرکت ملی پالایش و پخش و خطوط لوله و مخابرات نفت', city: 'تهران', facilityType: 'ستاد راهبری پالایش و پخش' },
        { name: 'منطقه پخش تهران و انبارهای نفت ری و شهید طاهری', city: 'تهران / ری', facilityType: 'توزیع و ذخیره‌سازی فرآورده' }
      ],
      NPC: [
        { name: 'ستاد مرکزی شرکت ملی صنایع پتروشیمی', city: 'تهران', facilityType: 'ستاد راهبری صنعت پتروشیمی' },
        { name: 'شرکت پژوهش و فناوری پتروشیمی (مرکز تهران)', city: 'تهران', facilityType: 'پژوهش و فناوری پتروشیمی' }
      ]
    }
  },
  {
    mapId: 'hormozgan',
    faName: 'هرمزگان',
    appProvinceName: 'هرمزگان',
    capital: 'بندرعباس',
    labelOffset: { dx: 0, dy: -6 },
    facilities: {
      NIOC: [
        { name: 'مناطق عملیاتی لاوان، سیری، قشم و کیش (نفت فلات قاره)', city: 'جزایر خلیج فارس', facilityType: 'تولید و سکوهای دریایی' },
        { name: 'پایانه نفتی جاسک و سازمان منطقه ویژه اقتصادی لاوان', city: 'بندر جاسک / جزیره لاوان', facilityType: 'پایانه صادراتی و منطقه ویژه' }
      ],
      NIGC: [
        { name: 'شرکت پالایش گاز سرخون و قشم', city: 'بندرعباس / قشم', facilityType: 'پالایشگاه گاز طبیعی' },
        { name: 'شرکت گاز استان هرمزگان', city: 'بندرعباس', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'شرکت پالایش نفت بندرعباس', city: 'بندرعباس', facilityType: 'پالایشگاه نفت خام' },
        { name: 'شرکت پالایش نفت ستاره خلیج فارس', city: 'بندرعباس', facilityType: 'پالایشگاه میعانات گازی' },
        { name: 'منطقه پخش هرمزگان و منطقه خطوط لوله خلیج فارس', city: 'بندرعباس', facilityType: 'توزیع و انتقال فرآورده' }
      ],
      NPC: [
        { name: 'منطقه انرژی‌بر و طرح‌های پتروشیمی پارسیان و قشم (هنگام)', city: 'پارسیان / قشم', facilityType: 'توسعه و تولید پتروشیمی' }
      ]
    }
  },
  {
    mapId: 'fars',
    faName: 'فارس',
    appProvinceName: 'فارس',
    capital: 'شیراز',
    facilities: {
      NIOC: [
        { name: 'شرکت بهره‌برداری نفت و گاز زاگرس جنوبی (میادین آغار، دالان، تابناک، هما)', city: 'شیراز / لامرد / فراشبند', facilityType: 'بهره‌برداری میادین گازی' },
        { name: 'پایگاه پشتیبانی حفاری شیراز', city: 'شیراز', facilityType: 'پشتیبانی عملیات حفاری' }
      ],
      NIGC: [
        { name: 'شرکت پالایش گاز پارسیان و پالایشگاه گاز فراشبند', city: 'مهر / فراشبند', facilityType: 'پالایشگاه گاز طبیعی' },
        { name: 'منطقه ۵ عملیات انتقال گاز و شرکت گاز استان فارس', city: 'شیراز', facilityType: 'انتقال و گازرسانی استانی' }
      ],
      NIORDC: [
        { name: 'شرکت پالایش نفت شیراز', city: 'شیراز', facilityType: 'پالایشگاه نفت خام' },
        { name: 'منطقه پخش فرآورده‌های نفتی فارس و منطقه خطوط لوله فارس', city: 'شیراز', facilityType: 'توزیع و خطوط انتقال' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی شیراز و طرح‌های پتروشیمی فسا، داراب و کازرون', city: 'مرودشت / فسا', facilityType: 'تولید اوره، آمونیاک و پلیمر' }
      ]
    }
  },
  {
    mapId: 'isfahan',
    faName: 'اصفهان',
    appProvinceName: 'اصفهان',
    capital: 'اصفهان',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'منطقه ۲ عملیات انتقال گاز ایران', city: 'اصفهان', facilityType: 'خطوط انتقال سراسری گاز' },
        { name: 'شرکت گاز استان اصفهان', city: 'اصفهان', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'شرکت پالایش نفت اصفهان', city: 'اصفهان', facilityType: 'پالایشگاه نفت خام' },
        { name: 'منطقه پخش فرآورده‌های نفتی اصفهان و منطقه خطوط لوله اصفهان', city: 'اصفهان', facilityType: 'توزیع و انتقال فرآورده' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی اصفهان و مجتمع‌های شیمیایی اصفهان', city: 'اصفهان', facilityType: 'تولید محصولات آروماتیک و شیمیایی' }
      ]
    }
  },
  {
    mapId: 'markazi',
    faName: 'مرکزی',
    appProvinceName: 'مرکزی',
    capital: 'اراک',
    labelOffset: { dx: -8, dy: 6 },
    compactGrid: true,
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان مرکزی و تاسیسات تقویت فشار خط سراسری', city: 'اراک / ساوه', facilityType: 'توزیع و تقویت فشار گاز' }
      ],
      NIORDC: [
        { name: 'شرکت پالایش نفت امام خمینی (ره) شازند', city: 'شازند', facilityType: 'پالایشگاه نفت خام' },
        { name: 'منطقه پخش اراک و منطقه خطوط لوله مرکزی', city: 'اراک', facilityType: 'توزیع و انتقال فرآورده' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی شازند (اراک)', city: 'شازند', facilityType: 'مجتمع الفین و پلیمر' },
        { name: 'مرکز پژوهش و فناوری پتروشیمی اراک', city: 'اراک', facilityType: 'پژوهش و فناوری پتروشیمی' }
      ]
    }
  },
  {
    mapId: 'eastAzerbaijan',
    faName: 'آذربایجان شرقی',
    appProvinceName: 'آذربایجان شرقی',
    capital: 'تبریز',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'منطقه ۸ عملیات انتقال گاز ایران', city: 'تبریز', facilityType: 'انتقال و صادرات گاز شمال غرب' },
        { name: 'شرکت گاز استان آذربایجان شرقی', city: 'تبریز', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'شرکت پالایش نفت تبریز', city: 'تبریز', facilityType: 'پالایشگاه نفت خام' },
        { name: 'منطقه پخش آذربایجان شرقی و منطقه خطوط لوله شمال غرب', city: 'تبریز', facilityType: 'توزیع و انتقال فرآورده' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی تبریز', city: 'تبریز', facilityType: 'مجتمع تولید محصولات پلیمری' }
      ]
    }
  },
  {
    mapId: 'kermanshah',
    faName: 'کرمانشاه',
    appProvinceName: 'کرمانشاه',
    capital: 'کرمانشاه',
    facilities: {
      NIOC: [
        { name: 'شرکت بهره‌برداری نفت و گاز غرب (میدان نفت‌شهر)', city: 'کرمانشاه / قصرشیرین', facilityType: 'بهره‌برداری میادین نفتی غرب' }
      ],
      NIGC: [
        { name: 'منطقه ۴ عملیات انتقال گاز و شرکت گاز استان کرمانشاه', city: 'کرمانشاه', facilityType: 'انتقال و گازرسانی استانی' }
      ],
      NIORDC: [
        { name: 'شرکت پالایش نفت کرمانشاه', city: 'کرمانشاه', facilityType: 'پالایشگاه نفت خام' },
        { name: 'منطقه پخش کرمانشاه و منطقه خطوط لوله غرب', city: 'کرمانشاه', facilityType: 'توزیع و خطوط لوله غرب' }
      ],
      NPC: [
        { name: 'پتروشیمی کرمانشاه، پتروشیمی بیستون و پتروشیمی اسلام‌آباد غرب', city: 'کرمانشاه / بیستون', facilityType: 'مجتمع‌های اوره، آمونیاک و LAB' }
      ]
    }
  },
  {
    mapId: 'ilam',
    faName: 'ایلام',
    appProvinceName: 'ایلام',
    capital: 'ایلام',
    facilities: {
      NIOC: [
        { name: 'تاسیسات بهره‌برداری میادین نفتی دهلران، آذر، چنگوله و دانان', city: 'دهلران / مهران', facilityType: 'بهره‌برداری میادین نفتی غرب' }
      ],
      NIGC: [
        { name: 'شرکت پالایش گاز ایلام', city: 'چوار', facilityType: 'پالایشگاه گاز طبیعی' },
        { name: 'شرکت گاز استان ایلام', city: 'ایلام', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی ایلام', city: 'ایلام / دهلران', facilityType: 'توزیع و انبارهای فرآورده' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی ایلام و طرح پتروشیمی دهلران', city: 'چوار / دهلران', facilityType: 'مجتمع الفین و پلی‌اتیلن' }
      ]
    }
  },
  {
    mapId: 'kohgiluyehAndBoyerAhmad',
    faName: 'کهگیلویه و بویراحمد',
    appProvinceName: 'کهگیلویه بویر احمد',
    capital: 'یاسوج',
    labelOffset: { dx: 2, dy: 8 },
    compactGrid: true,
    facilities: {
      NIOC: [
        { name: 'شرکت بهره‌برداری نفت و گاز گچساران (میادین گچساران، بی‌بی‌حکیمه، پازنان)', city: 'گچساران', facilityType: 'بهره‌برداری و تولید نفت و گاز' }
      ],
      NIGC: [
        { name: 'شرکت گاز استان کهگیلویه و بویراحمد', city: 'یاسوج / گچساران', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی کهگیلویه و بویراحمد', city: 'یاسوج', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی گچساران و پتروشیمی دهدشت', city: 'گچساران / دهدشت', facilityType: 'مجتمع اتیلن و پلی‌اتیلن' }
      ]
    }
  },
  {
    mapId: 'razaviKhorasan',
    faName: 'خراسان رضوی',
    appProvinceName: 'خراسان رضوی',
    capital: 'مشهد',
    facilities: {
      NIOC: [
        { name: 'شرکت بهره‌برداری نفت و گاز شرق (میدان گازی خانگیران)', city: 'مشهد / سرخس', facilityType: 'بهره‌برداری میادین گازی شرق' }
      ],
      NIGC: [
        { name: 'شرکت پالایش گاز شهید هاشمی‌نژاد (خانگیران)', city: 'سرخس', facilityType: 'پالایشگاه گاز طبیعی' },
        { name: 'تاسیسات ذخیره‌سازی گاز طبیعی شوریجه و منطقه ۷ انتقال گاز', city: 'سرخس / مشهد', facilityType: 'ذخیره‌سازی و انتقال گاز' },
        { name: 'شرکت گاز استان خراسان رضوی', city: 'مشهد', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'مناطق پخش فرآورده‌های نفتی مشهد، تربت حیدریه و سبزوار', city: 'مشهد / تربت حیدریه / سبزوار', facilityType: 'توزیع و انبارهای فرآورده' },
        { name: 'منطقه خطوط لوله و مخابرات نفت شمال شرق', city: 'مشهد / شاهرود', facilityType: 'انتقال فرآورده‌های نفتی' }
      ],
      NPC: []
    }
  },
  {
    mapId: 'mazandaran',
    faName: 'مازندران',
    appProvinceName: 'مازندران',
    capital: 'ساری',
    facilities: {
      NIOC: [
        { name: 'شرکت نفت خزر و منطقه عملیاتی مازندران', city: 'ساری / بهشهر', facilityType: 'اکتشاف و عملیات دریای خزر' },
        { name: 'پایانه نفتی شمال (نکا) — شرکت پایانه‌های نفتی ایران', city: 'نکا', facilityType: 'پایانه سوآپ و دریافت نفت خام' }
      ],
      NIGC: [
        { name: 'شرکت گاز استان مازندران', city: 'ساری', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'مناطق پخش فرآورده‌های نفتی ساری و چالوس', city: 'ساری / چالوس', facilityType: 'توزیع فرآورده‌های نفتی' },
        { name: 'منطقه خطوط لوله و مخابرات نفت شمال', city: 'ساری', facilityType: 'خطوط انتقال شمال کشور' }
      ],
      NPC: []
    }
  },
  {
    mapId: 'golestan',
    faName: 'گلستان',
    appProvinceName: 'گلستان',
    capital: 'گرگان',
    facilities: {
      NIOC: [
        { name: 'منطقه عملیاتی گلستان (شرکت نفت خزر)', city: 'گرگان / بندرترکمن', facilityType: 'پشتیبانی و عملیات خزر' }
      ],
      NIGC: [
        { name: 'شرکت گاز استان گلستان و تاسیسات انتقال گاز شرق خزر', city: 'گرگان', facilityType: 'انتقال و توزیع گاز استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی گلستان', city: 'گرگان', facilityType: 'توزیع و انبار نفت' }
      ],
      NPC: [
        { name: 'طرح و مجتمع پتروشیمی گلستان', city: 'گرگان / آق‌قلا', facilityType: 'تولید اوره و آمونیاک' }
      ]
    }
  },
  {
    mapId: 'gilan',
    faName: 'گیلان',
    appProvinceName: 'گیلان',
    capital: 'رشت',
    labelOffset: { dx: -5, dy: -4 },
    compactGrid: true,
    facilities: {
      NIOC: [
        { name: 'منطقه عملیاتی گیلان (شرکت نفت خزر) و پایانه پشتیبانی انزلی', city: 'بندرانزلی / رشت', facilityType: 'عملیات دریای خزر' }
      ],
      NIGC: [
        { name: 'شرکت گاز استان گیلان و خط لوله انتقال رشت-آستارا', city: 'رشت / آستارا', facilityType: 'توزیع و انتقال گاز' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی گیلان', city: 'رشت', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: []
    }
  },
  {
    mapId: 'lorestan',
    faName: 'لرستان',
    appProvinceName: 'لرستان',
    capital: 'خرم‌آباد',
    facilities: {
      NIOC: [
        { name: 'تاسیسات بهره‌برداری گاز و نفت سرکان و مله‌کوه', city: 'پلدختر', facilityType: 'تولید نفت و گاز غرب' }
      ],
      NIGC: [
        { name: 'شرکت گاز استان لرستان و ایستگاه‌های تقویت فشار خط سراسری', city: 'خرم‌آباد / کوهدشت', facilityType: 'توزیع و تقویت فشار گاز' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی لرستان و منطقه خطوط لوله لرستان', city: 'خرم‌آباد', facilityType: 'توزیع و خطوط انتقال' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی لرستان', city: 'خرم‌آباد', facilityType: 'تولید پلی‌اتیلن سنگین و سبک' }
      ]
    }
  },
  {
    mapId: 'westAzerbaijan',
    faName: 'آذربایجان غربی',
    appProvinceName: 'آذربایجان غربی',
    capital: 'ارومیه',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان آذربایجان غربی و ایستگاه اندازه‌گیری صادراتی بازرگان', city: 'ارومیه / بازرگان', facilityType: 'توزیع و صادرات گاز' }
      ],
      NIORDC: [
        { name: 'مناطق پخش فرآورده‌های نفتی ارومیه و میاندوآب', city: 'ارومیه / میاندوآب', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: [
        { name: 'پتروشیمی مهاباد، پتروشیمی ارومیه و پتروشیمی میاندوآب', city: 'مهاباد / ارومیه', facilityType: 'مجتمع‌های پلیمری و اسید سولفوریک' }
      ]
    }
  },
  {
    mapId: 'alborz',
    faName: 'البرز',
    appProvinceName: 'البرز',
    capital: 'کرج',
    labelOffset: { dx: -2, dy: -8 },
    compactGrid: true,
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان البرز', city: 'کرج', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی البرز و انبار نفت شهید بهشتی فردیس', city: 'کرج / فردیس', facilityType: 'توزیع و ذخیره‌سازی فرآورده' }
      ],
      NPC: [
        { name: 'واحدهای پایین‌دستی و پژوهش فرآورده‌های پلیمری البرز', city: 'اشتهارد / کرج', facilityType: 'صنایع شیمیایی و پلیمری' }
      ]
    }
  },
  {
    mapId: 'qom',
    faName: 'قم',
    appProvinceName: 'قم',
    capital: 'قم',
    labelOffset: { dx: 2, dy: 8 },
    compactGrid: true,
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'تاسیسات ذخیره‌سازی گاز طبیعی سراجه و شرکت گاز استان قم', city: 'قم', facilityType: 'ذخیره‌سازی زیرزمینی و توزیع گاز' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی قم و تاسیسات خط لوله ری-اصفهان', city: 'قم', facilityType: 'توزیع و انتقال فرآورده' }
      ],
      NPC: []
    }
  },
  {
    mapId: 'northKhorasan',
    faName: 'خراسان شمالی',
    appProvinceName: 'خراسان شمالی',
    capital: 'بجنورد',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان خراسان شمالی', city: 'بجنورد', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی خراسان شمالی', city: 'بجنورد', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی خراسان', city: 'بجنورد', facilityType: 'تولید اوره، آمونیاک و ملامین' }
      ]
    }
  },
  {
    mapId: 'sistanAndBaluchestan',
    faName: 'سیستان و بلوچستان',
    appProvinceName: 'سیستان و بلوچستان',
    capital: 'زاهدان',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان سیستان و بلوچستان و خط لوله انتقال زاهدان-چابهار', city: 'زاهدان / ایرانشهر', facilityType: 'توسعه شبکه و انتقال گاز' }
      ],
      NIORDC: [
        { name: 'مناطق پخش زاهدان و چابهار و منطقه خطوط لوله جنوب شرق', city: 'زاهدان / چابهار', facilityType: 'توزیع، بانکرینگ و خطوط لوله' }
      ],
      NPC: [
        { name: 'شهرک و هاب توسعه پتروشیمی مکران', city: 'چابهار', facilityType: 'قطب توسعه‌ای پتروشیمی مکران' }
      ]
    }
  },
  {
    mapId: 'hamadan',
    faName: 'همدان',
    appProvinceName: 'همدان',
    capital: 'همدان',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان همدان و تاسیسات انتقال گاز منطقه ۴', city: 'همدان', facilityType: 'انتقال و توزیع گاز' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی همدان', city: 'همدان', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی هگمتانه', city: 'همدان', facilityType: 'تولید گرید دارویی PVC' }
      ]
    }
  },
  {
    mapId: 'kerman',
    faName: 'کرمان',
    appProvinceName: 'کرمان',
    capital: 'کرمان',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'منطقه ۱۰ عملیات انتقال گاز ایران و شرکت گاز استان کرمان', city: 'کرمان / رفسنجان', facilityType: 'انتقال و توزیع گاز جنوب شرق' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی کرمان و انبارهای سیرجان و رفسنجان', city: 'کرمان / سیرجان', facilityType: 'توزیع و ذخیره‌سازی فرآورده' }
      ],
      NPC: []
    }
  },
  {
    mapId: 'yazd',
    faName: 'یزد',
    appProvinceName: 'یزد',
    capital: 'یزد',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان یزد و ایستگاه تقویت فشار خط سراسری', city: 'یزد / اردکان', facilityType: 'انتقال و توزیع گاز' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی یزد', city: 'یزد', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: []
    }
  },
  {
    mapId: 'semnan',
    faName: 'سمنان',
    appProvinceName: 'سمنان',
    capital: 'سمنان',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان سمنان و ایستگاه‌های تقویت فشار مسیر شمال شرق', city: 'سمنان / شاهرود', facilityType: 'انتقال و توزیع گاز' }
      ],
      NIORDC: [
        { name: 'مناطق پخش فرآورده‌های نفتی سمنان و شاهرود', city: 'سمنان / شاهرود', facilityType: 'توزیع و انبار نفت' }
      ],
      NPC: []
    }
  },
  {
    mapId: 'qazvin',
    faName: 'قزوین',
    appProvinceName: 'قزوین',
    capital: 'قزوین',
    labelOffset: { dx: -8, dy: -4 },
    compactGrid: true,
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان قزوین', city: 'قزوین', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی قزوین', city: 'قزوین', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: []
    }
  },
  {
    mapId: 'zanjan',
    faName: 'زنجان',
    appProvinceName: 'زنجان',
    capital: 'زنجان',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان زنجان', city: 'زنجان', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی زنجان', city: 'زنجان', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: []
    }
  },
  {
    mapId: 'ardabil',
    faName: 'اردبیل',
    appProvinceName: 'اردبیل',
    capital: 'اردبیل',
    compactGrid: true,
    facilities: {
      NIOC: [
        { name: 'حوزه مطالعاتی و اکتشافی دشت مغان', city: 'پارس‌آباد مغان', facilityType: 'طرح‌های اکتشافی بالادستی' }
      ],
      NIGC: [
        { name: 'شرکت گاز استان اردبیل', city: 'اردبیل', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی اردبیل', city: 'اردبیل', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: []
    }
  },
  {
    mapId: 'kurdistan',
    faName: 'کردستان',
    appProvinceName: 'کردستان',
    capital: 'سنندج',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان کردستان', city: 'سنندج', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی کردستان', city: 'سنندج', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی کردستان', city: 'سنندج', facilityType: 'تولید پلی‌اتیلن سبک' }
      ]
    }
  },
  {
    mapId: 'chaharmahalandBakhtiari',
    faName: 'چهارمحال و بختیاری',
    appProvinceName: 'چهارمحال بختیاری',
    capital: 'شهرکرد',
    labelOffset: { dx: 0, dy: -5 },
    compactGrid: true,
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان چهارمحال و بختیاری', city: 'شهرکرد', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی چهارمحال و بختیاری', city: 'شهرکرد', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: [
        { name: 'شرکت پتروشیمی لردگان', city: 'لردگان', facilityType: 'تولید اوره و آمونیاک' }
      ]
    }
  },
  {
    mapId: 'southKhorasan',
    faName: 'خراسان جنوبی',
    appProvinceName: 'خراسان جنوبی',
    capital: 'بیرجند',
    facilities: {
      NIOC: [],
      NIGC: [
        { name: 'شرکت گاز استان خراسان جنوبی', city: 'بیرجند', facilityType: 'گازرسانی و توزیع استانی' }
      ],
      NIORDC: [
        { name: 'منطقه پخش فرآورده‌های نفتی خراسان جنوبی', city: 'بیرجند', facilityType: 'توزیع فرآورده‌های نفتی' }
      ],
      NPC: []
    }
  }
];

export const FACILITIES_BY_MAP_ID = new Map<string, ProvinceOilFacilities>(
  PROVINCE_OIL_FACILITIES.map(item => [item.mapId, item])
);

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getFacilityWorkforceStats(
  facility: OilFacilityItem,
  company: MapCompanyCode,
  provinceMapId: string
): FacilityWorkforceStats {
  const seed = hashString(`${provinceMapId}:${company}:${facility.name}`);
  const name = facility.name;

  // Determine realistic base approved headcount tier by facility scale
  let minApproved = 260;
  let maxApproved = 520;

  if (
    name.includes('پارس جنوبی') ||
    name.includes('مناطق نفت‌خیز جنوب') ||
    name.includes('منطقه ویژه اقتصادی پتروشیمی') ||
    name.includes('قطب پتروشیمی عسلویه') ||
    name.includes('پالایش نفت آبادان') ||
    name.includes('ملی حفاری')
  ) {
    minApproved = 2400;
    maxApproved = 4600;
  } else if (
    name.includes('پالایش نفت') ||
    name.includes('پالایش گاز') ||
    name.includes('بهره‌برداری نفت و گاز') ||
    name.includes('نفت و گاز پارس') ||
    name.includes('نفت و گاز اروندان') ||
    name.includes('ستاره خلیج فارس') ||
    name.includes('منطقه ویژه اقتصادی انرژی')
  ) {
    minApproved = 950;
    maxApproved = 2100;
  } else if (
    name.includes('ستاد مرکزی') ||
    name.includes('پتروشیمی') ||
    name.includes('انتقال گاز') ||
    name.includes('خطوط لوله') ||
    name.includes('پایانه') ||
    name.includes('نفت فلات قاره') ||
    name.includes('نفت خزر')
  ) {
    minApproved = 440;
    maxApproved = 980;
  } else if (
    provinceMapId === 'tehran' ||
    provinceMapId === 'khuzestan' ||
    provinceMapId === 'bushehr' ||
    provinceMapId === 'isfahan' ||
    provinceMapId === 'fars' ||
    provinceMapId === 'razaviKhorasan'
  ) {
    minApproved = 380;
    maxApproved = 760;
  }

  const range = maxApproved - minApproved;
  const approvedPositions = minApproved + (seed % (range + 1));

  // Vacant rate between 9% and 16%
  const vacantPct = 9 + ((seed >> 3) % 8);
  const vacantPositions = Math.max(12, Math.round((approvedPositions * vacantPct) / 100));
  const occupiedPositions = approvedPositions - vacantPositions;

  // Employment type distribution summing exactly to occupiedPositions
  const officialPct = company === 'NPC' ? 35 + ((seed >> 5) % 8) : 40 + ((seed >> 5) % 8);
  const workerPct = 11 + ((seed >> 7) % 6);
  const fixedTermPct = 17 + ((seed >> 9) % 6);
  const tempTermPct = 8 + ((seed >> 11) % 5);

  const officialAndPeymani = Math.round((occupiedPositions * officialPct) / 100);
  const officialWorker = Math.round((occupiedPositions * workerPct) / 100);
  const fixedTerm = Math.round((occupiedPositions * fixedTermPct) / 100);
  const tempTerm = Math.round((occupiedPositions * tempTermPct) / 100);
  const contractor = Math.max(
    0,
    occupiedPositions - officialAndPeymani - officialWorker - fixedTerm - tempTerm
  );

  return {
    approvedPositions,
    vacantPositions,
    occupiedPositions,
    officialAndPeymani,
    officialWorker,
    fixedTerm,
    tempTerm,
    contractor
  };
}

// ================= Neighboring Countries & Energy Export/Import Corridors =================

export interface NeighborCountryItem {
  id: string;
  faName: string;
  labelX: number;
  labelY: number;
  energyRelation: string;
}

export const NEIGHBOR_COUNTRIES: NeighborCountryItem[] = [
  {
    id: 'turkey',
    faName: 'ترکیه',
    labelX: -48,
    labelY: 118,
    energyRelation: 'مقصد اصلی صادرات گاز طبیعی ایران (خط لوله تبریز–آنکارا) و مبادلات فرآورده و پتروشیمی'
  },
  {
    id: 'armenia',
    faName: 'ارمنستان',
    labelX: 112,
    labelY: -28,
    energyRelation: 'صادرات گاز طبیعی در قالب قرارداد تهاتر گاز و برق از مرز نوردوز'
  },
  {
    id: 'azerbaijan',
    faName: 'جمهوری آذربایجان',
    labelX: 215,
    labelY: -28,
    energyRelation: 'مبادلات مرزی، سوآپ و انتقال گاز طبیعی از طریق پایانه آستارا و پارس‌آباد'
  },
  {
    id: 'caspian_north',
    faName: 'روسیه و قزاقستان (حاشیه خزر)',
    labelX: 374,
    labelY: -44,
    energyRelation: 'همکاری‌های نفتی و گازی دریای خزر، سوآپ نفت خام و واردات فرآورده به بنادر شمالی'
  },
  {
    id: 'turkmenistan',
    faName: 'ترکمنستان',
    labelX: 695,
    labelY: 36,
    energyRelation: 'واردات و سوآپ گاز طبیعی به مناطق شمال شرق کشور (سرخس و لطف‌آباد)'
  },
  {
    id: 'afghanistan',
    faName: 'افغانستان',
    labelX: 985,
    labelY: 345,
    energyRelation: 'مقصد صادرات بنزین، نفت‌گاز و گاز مایع از طریق مبادی شرقی (دوغارون و ماهیرود)'
  },
  {
    id: 'pakistan',
    faName: 'پاکستان',
    labelX: 1030,
    labelY: 615,
    energyRelation: 'صادرات فرآورده‌های نفتی و گاز مایع و مسیر خط لوله صادرات گاز (خط لوله صلح)'
  },
  {
    id: 'iraq',
    faName: 'عراق',
    labelX: -22,
    labelY: 365,
    energyRelation: 'مقصد بزرگ صادرات گاز طبیعی (بغداد و بصره)، صادرات فرآورده و سوآپ نفت خام'
  },
  {
    id: 'kuwait',
    faName: 'کویت',
    labelX: 142,
    labelY: 548,
    energyRelation: 'همسایه آبی شمال غرب خلیج فارس و حوزه میادین مشترک دریایی'
  },
  {
    id: 'saudi',
    faName: 'عربستان سعودی',
    labelX: 225,
    labelY: 758,
    energyRelation: 'حاشیه غربی خلیج فارس و هم‌جواری با میادین دریایی فلات قاره'
  },
  {
    id: 'qatar_bahrain',
    faName: 'قطر و بحرین',
    labelX: 465,
    labelY: 832,
    energyRelation: 'حوزه میدان گازی مشترک پارس جنوبی (گنبد شمالی) در مرکز خلیج فارس'
  },
  {
    id: 'uae',
    faName: 'امارات متحده عربی',
    labelX: 645,
    labelY: 832,
    energyRelation: 'قطب بانکرینگ و مبادلات دریایی فرآورده‌های نفتی و پتروشیمی در تنگه هرمز'
  },
  {
    id: 'oman',
    faName: 'عمان',
    labelX: 830,
    labelY: 852,
    energyRelation: 'همکاری‌های انرژی و طرح خط لوله صادرات گاز ایران–عمان در دریای عمان'
  }
];

// Dashed international border dividers radiating from Iran's border tri-points
export const INTERNATIONAL_BORDER_DIVIDERS: string[] = [
  'M 31 36 L 60 -68',           // Turkey / Nakhchivan-Armenia
  'M 168 54 L 168 -68',         // Armenia / Azerbaijan
  'M 241 80 L 241 -68',         // Azerbaijan / Caspian Sea west edge
  'M 507 150 L 507 -68',        // Caspian Sea east edge / Turkmenistan
  'M 864 247 L 1110 175',       // Turkmenistan / Afghanistan
  'M 905 515 L 1110 495',       // Afghanistan / Pakistan
  'M 890 770 L 965 890',        // Pakistan coast / Sea of Oman
  'M 70 227 L -110 205',        // Turkey / Iraq
  'M 218 525 L 95 595',         // Iraq / Kuwait
  'M 192 590 L 65 655',         // Kuwait / Saudi Arabia
  'M 390 765 L 345 890',        // Saudi Arabia / Qatar-Bahrain
  'M 560 775 L 555 890',        // Qatar / UAE
  'M 730 795 L 745 890'         // UAE / Oman
];

export type EnergyCommodityCode = 'crude' | 'gasoline' | 'gas' | 'petrochemical';
export type EnergyTradeDirection = 'export' | 'import' | 'swap';

export interface EnergyCommodityMeta {
  code: EnergyCommodityCode;
  faName: string;
  colorHex: string;
  softBgHex: string;
}

export const ENERGY_COMMODITY_ORDER: EnergyCommodityCode[] = [
  'crude',
  'gasoline',
  'gas',
  'petrochemical'
];

export const ENERGY_COMMODITY_META: Record<EnergyCommodityCode, EnergyCommodityMeta> = {
  crude: {
    code: 'crude',
    faName: 'نفت خام',
    colorHex: '#d97706',
    softBgHex: '#fffbeb'
  },
  gasoline: {
    code: 'gasoline',
    faName: 'بنزین و فرآورده‌ها',
    colorHex: '#dc2626',
    softBgHex: '#fef2f2'
  },
  gas: {
    code: 'gas',
    faName: 'گاز طبیعی',
    colorHex: '#2563eb',
    softBgHex: '#eff6ff'
  },
  petrochemical: {
    code: 'petrochemical',
    faName: 'پتروشیمی و میعانات',
    colorHex: '#059669',
    softBgHex: '#ecfdf5'
  }
};

export interface EnergyTradeCorridor {
  id: string;
  commodity: EnergyCommodityCode;
  direction: EnergyTradeDirection;
  directionFa: string;
  shortLabel: string;
  title: string;
  originFa: string;
  destinationFa: string;
  pathD: string;
  labelX: number;
  labelY: number;
  details: string;
}

export const ENERGY_TRADE_CORRIDORS: EnergyTradeCorridor[] = [
  // 1. Crude Oil Export (Maritime Gulf -> International)
  {
    id: 'crude-export-gulf',
    commodity: 'crude',
    direction: 'export',
    directionFa: 'صادرات',
    shortLabel: 'صادرات نفت خام',
    title: 'صادرات دریایی نفت خام (پایانه‌های خارک و جاسک)',
    originFa: 'جزیره خارک (بوشهر) و بندر جاسک (هرمزگان)',
    destinationFa: 'بازارهای بین‌المللی (از طریق تنگه هرمز و دریای عمان)',
    pathD: 'M 318 566 Q 485 695 795 772',
    labelX: 482,
    labelY: 678,
    details: 'محور اصلی صادرات نفت خام کشور از پایانه نفتی خارک و خط لوله گوره–جاسک به مقاصد آسیایی و بین‌المللی.'
  },
  // 2. Crude Oil Swap / Import (Caspian Sea -> Neka)
  {
    id: 'crude-swap-caspian',
    commodity: 'crude',
    direction: 'swap',
    directionFa: 'واردات / سوآپ',
    shortLabel: 'سوآپ نفت خام',
    title: 'واردات و سوآپ نفت خام از حاشیه دریای خزر',
    originFa: 'کشورهای حاشیه خزر (قزاقستان، ترکمنستان و روسیه)',
    destinationFa: 'پایانه نفتی شمال (نکا) — پالایشگاه‌های تهران و تبریز',
    pathD: 'M 430 -12 Q 442 95 432 192',
    labelX: 446,
    labelY: 38,
    details: 'دریافت نفت خام کشورهای حاشیه خزر در پایانه نکا و تحویل معادل آن در پایانه‌های جنوبی (سوآپ نفتی).'
  },
  // 3. Natural Gas Export -> Turkey
  {
    id: 'gas-export-turkey',
    commodity: 'gas',
    direction: 'export',
    directionFa: 'صادرات',
    shortLabel: 'صادرات گاز',
    title: 'صادرات گاز طبیعی به ترکیه',
    originFa: 'شبکه سراسری گاز ایران (ایستگاه بازرگان)',
    destinationFa: 'ترکیه (خط لوله تبریز–آنکارا)',
    pathD: 'M 42 84 Q -5 120 -42 162',
    labelX: -40,
    labelY: 168,
    details: 'صادرات پایدار گاز طبیعی از طریق ایستگاه اندازه‌گیری بازرگان به شبکه انتقال گاز ترکیه.'
  },
  // 4. Natural Gas Export -> Armenia
  {
    id: 'gas-export-armenia',
    commodity: 'gas',
    direction: 'export',
    directionFa: 'صادرات',
    shortLabel: 'صادرات گاز',
    title: 'صادرات گاز طبیعی به ارمنستان',
    originFa: 'آذربایجان شرقی (نوردوز)',
    destinationFa: 'ارمنستان (تهاتر گاز و برق)',
    pathD: 'M 122 60 Q 116 32 112 6',
    labelX: 112,
    labelY: 22,
    details: 'انتقال گاز طبیعی از خط لوله مرزی نوردوز در چارچوب قرارداد بلندمدت تهاتر گاز با برق.'
  },
  // 5. Natural Gas Export / Swap -> Azerbaijan
  {
    id: 'gas-export-azerbaijan',
    commodity: 'gas',
    direction: 'export',
    directionFa: 'صادرات / سوآپ',
    shortLabel: 'صادرات / سوآپ گاز',
    title: 'مبادلات و سوآپ گاز با جمهوری آذربایجان',
    originFa: 'آستارا و دشت مغان (گیلان و اردبیل)',
    destinationFa: 'جمهوری آذربایجان و نخجوان',
    pathD: 'M 225 96 Q 218 48 215 6',
    labelX: 220,
    labelY: 22,
    details: 'مسیر انتقال، سوآپ و تأمین گاز زمستانی از طریق ایستگاه مرزی آستارا و پارس‌آباد.'
  },
  // 6. Natural Gas Import / Swap <- Turkmenistan
  {
    id: 'gas-import-turkmenistan',
    commodity: 'gas',
    direction: 'import',
    directionFa: 'واردات / سوآپ',
    shortLabel: 'واردات / سوآپ گاز',
    title: 'واردات و سوآپ گاز طبیعی از ترکمنستان',
    originFa: 'ترکمنستان',
    destinationFa: 'پالایشگاه خانگیران (سرخس) و شبکه شمال شرق',
    pathD: 'M 738 68 Q 775 120 806 184',
    labelX: 778,
    labelY: 110,
    details: 'دریافت و سوآپ گاز طبیعی در مرز سرخس و لطف‌آباد برای پایداری شبکه گاز استان‌های شمال شرقی.'
  },
  // 7. Natural Gas Export -> Iraq
  {
    id: 'gas-export-iraq',
    commodity: 'gas',
    direction: 'export',
    directionFa: 'صادرات',
    shortLabel: 'صادرات گاز',
    title: 'صادرات گاز طبیعی به عراق (بغداد و بصره)',
    originFa: 'ایلام / کرمانشاه و خوزستان (شلمچه)',
    destinationFa: 'نیروگاه‌های بغداد و بصره (عراق)',
    pathD: 'M 102 336 Q 48 322 12 316',
    labelX: 25,
    labelY: 300,
    details: 'صادرات روزانه گاز طبیعی از طریق دو مسیر غربی (نفت‌شهر–بغداد) و جنوبی (شلمچه–بصره) برای تأمین سوخت نیروگاه‌های عراق.'
  },
  // 8. Natural Gas Export Corridor -> Pakistan
  {
    id: 'gas-export-pakistan',
    commodity: 'gas',
    direction: 'export',
    directionFa: 'صادرات (طرح)',
    shortLabel: 'مسیر صادرات گاز',
    title: 'مسیر خط لوله صادرات گاز به پاکستان (خط لوله صلح)',
    originFa: 'عسلویه / ایرانشهر (سیستان و بلوچستان)',
    destinationFa: 'پاکستان',
    pathD: 'M 885 675 Q 945 680 998 682',
    labelX: 1002,
    labelY: 682,
    details: 'مسیر خط لوله انتقال گاز طبیعی از پارس جنوبی و ایرانشهر به مرز پاکستان.'
  },
  // 9. Gasoline & Refined Products Export -> Afghanistan
  {
    id: 'gasoline-export-afghanistan',
    commodity: 'gasoline',
    direction: 'export',
    directionFa: 'صادرات',
    shortLabel: 'صادرات بنزین و گازوئیل',
    title: 'صادرات بنزین و فرآورده‌های نفتی به افغانستان',
    originFa: 'انبارها و مبادی شرق کشور (دوغارون و ماهیرود)',
    destinationFa: 'افغانستان',
    pathD: 'M 838 282 Q 898 282 952 290',
    labelX: 952,
    labelY: 282,
    details: 'صادرات مستمر بنزین، نفت‌گاز، سوخت جت و گاز مایع از طریق پایانه‌های مرزی دوغارون و ماهیرود.'
  },
  // 10. Gasoline & Refined Products Export -> Pakistan
  {
    id: 'gasoline-export-pakistan',
    commodity: 'gasoline',
    direction: 'export',
    directionFa: 'صادرات',
    shortLabel: 'صادرات بنزین و فرآورده‌ها',
    title: 'صادرات فرآورده‌های نفتی و بنزین به پاکستان',
    originFa: 'پالایشگاه‌های جنوب و مبادی میرجاوه / ریمدان',
    destinationFa: 'پاکستان',
    pathD: 'M 898 552 Q 948 554 996 556',
    labelX: 1000,
    labelY: 552,
    details: 'تأمین و صادرات فرآورده‌های نفتی، گازوئیل، بنزین و LPG از گذرگاه‌های مرزی شرق و جنوب شرق.'
  },
  // 11. Refined Products Export -> Iraq
  {
    id: 'gasoline-export-iraq',
    commodity: 'gasoline',
    direction: 'export',
    directionFa: 'صادرات',
    shortLabel: 'صادرات فرآورده‌های نفتی',
    title: 'صادرات فرآورده‌های نفتی به عراق',
    originFa: 'پالایشگاه آبادان و مناطق پخش غرب و جنوب غرب',
    destinationFa: 'عراق',
    pathD: 'M 198 486 Q 130 462 72 454',
    labelX: 92,
    labelY: 468,
    details: 'تبادل و صادرات فرآورده‌های پالایشگاهی و سوخت از مبادی مرزی خوزستان، ایلام و کرمانشاه.'
  },
  // 12. Gasoline Import (Maritime Gulf -> Bandar Abbas & Mahshahr)
  {
    id: 'gasoline-import-gulf',
    commodity: 'gasoline',
    direction: 'import',
    directionFa: 'واردات',
    shortLabel: 'واردات بنزین',
    title: 'واردات دریایی بنزین و مشتقات نفتی (بنادر جنوب)',
    originFa: 'بازارهای منطقه‌ای خلیج فارس و دریای عمان',
    destinationFa: 'بندر شهید رجایی (بندرعباس) و بندر ماهشهر',
    pathD: 'M 758 796 Q 685 752 612 688',
    labelX: 722,
    labelY: 750,
    details: 'مسیر دریایی تأمین و واردات بنزین سوپر، افزودنی‌های سوخت و محموله‌های تکمیلی در مقاطع اوج مصرف.'
  },
  // 13. Gasoline & Products Import / Swap <- Caspian Sea
  {
    id: 'gasoline-import-caspian',
    commodity: 'gasoline',
    direction: 'import',
    directionFa: 'واردات',
    shortLabel: 'واردات بنزین و فرآورده‌ها',
    title: 'واردات دریایی بنزین و فرآورده‌ها (دریای خزر)',
    originFa: 'روسیه و قزاقستان (بنادر شمالی خزر)',
    destinationFa: 'بنادر انزلی، نوشهر و امیرآباد (شمال کشور)',
    pathD: 'M 332 -12 Q 305 62 288 128',
    labelX: 292,
    labelY: 72,
    details: 'واردات و تأمین فرآورده‌های نفتی و بنزین از طریق کشتیرانی خزر به مبادی بندری استان‌های شمالی.'
  },
  // 14. Petrochemicals & Gas Condensate Export (Maritime Gulf -> Global)
  {
    id: 'petchem-export-gulf',
    commodity: 'petrochemical',
    direction: 'export',
    directionFa: 'صادرات',
    shortLabel: 'صادرات پتروشیمی و میعانات',
    title: 'صادرات محصولات پتروشیمی و میعانات گازی (عسلویه و ماهشهر)',
    originFa: 'بنادر ماهشهر و عسلویه (قطب‌های پتروشیمی)',
    destinationFa: 'بازارهای آسیایی، خلیج فارس و بین‌المللی',
    pathD: 'M 418 648 Q 545 765 718 815',
    labelX: 545,
    labelY: 766,
    details: 'صادرات انواع محصولات پلیمری، شیمیایی، اوره، متانول و میعانات گازی از پایانه‌های تخصصی پتروشیمی.'
  },
  // 15. Petrochemicals Export -> Turkey & West
  {
    id: 'petchem-export-west',
    commodity: 'petrochemical',
    direction: 'export',
    directionFa: 'صادرات',
    shortLabel: 'صادرات پتروشیمی',
    title: 'صادرات محصولات پتروشیمی به غرب و ترکیه',
    originFa: 'مجتمع‌های پتروشیمی تبریز، ارومیه و غرب کشور',
    destinationFa: 'ترکیه و عراق',
    pathD: 'M 75 232 Q 15 234 -38 238',
    labelX: -36,
    labelY: 242,
    details: 'صادرات زمینی محصولات پلیمری و شیمیایی از طریق مسیرهای ریلی و جاده‌ای شمال غرب و غرب.'
  }
];


