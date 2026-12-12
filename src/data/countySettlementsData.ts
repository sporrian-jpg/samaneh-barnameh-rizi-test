import {
  IRAN_PROVINCE_COUNTY_CITIES,
  normalizeProvinceName
} from './iranCities';
import { MapCompanyCode, OilFacilityItem } from './oilFacilitiesMapData';

export type SettlementType = 'city' | 'village';

export interface CountySettlementItem {
  name: string;
  type: SettlementType;
  isCapital?: boolean;
  ruralDistrict?: string;
}

const normGeo = (val: string): string =>
  val
    .trim()
    .replace(/^شهرستان\s+/, '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * نگاشت نام‌های معادل یا شهرستان‌های تازه تفکیک‌شده در نقشه به تقسیمات شهری iranCities
 */
const COUNTY_ID_CITY_OVERRIDES: Record<string, string[]> = {
  'eastAzerbaijan.maragheh': ['مراغه', 'خداجو(خراجو)'],
  'gilan.talesh': ['هشتپر (تالش)', 'اسالم', 'چوبر', 'حویق', 'لیسار'],
  'golestan.aliabad': ['علی آباد', 'سنگدوین', 'فاضل آباد', 'مزرعه'],
  'khuzestan.dezpart': ['دهدز'],
  'khuzestan.haftkel': ['هفتگل'],
  'mazandaran.fereydunkenar': ['فریدونکنار', 'آستانه سرا'],
  'northKhorasan.manehAndSamalqan': ['آشخانه', 'پیش قلعه', 'آوا', 'قاضی'],
  'razaviKhorasan.torghabehShandiz': ['طرقبه', 'شاندیز'],
  'razaviKhorasan.zeberkhan': ['قدمگاه', 'خرو', 'درود'],
  'southKhorasan.eshqabad': ['عشق آباد'],
  'tehran.eslamshahr': ['اسلامشهر', 'احمد‌آباد مستوفی', 'چهاردانگه']
};

/**
 * فهرست روستاها و آبادی‌های شاخص (به‌ویژه نقاط میزبان تاسیسات نفت، گاز، پالایش و پتروشیمی و مراکز روستایی هر شهرستان)
 * کلید: شناسه شهرستان در نقشه (countyId) یا استان + نام شهرستان نرمال‌شده
 */
export const COUNTY_VILLAGES_BY_ID: Record<
  string,
  Array<{ name: string; ruralDistrict?: string }>
> = {
  // بوشهر
  'bushehr.asaluyeh': [
    { name: 'اخند', ruralDistrict: 'دهستان عسلویه' },
    { name: 'بندو', ruralDistrict: 'دهستان چاه‌مبارک' },
    { name: 'زبار', ruralDistrict: 'دهستان چاه‌مبارک' },
    { name: 'سهمو شمالی', ruralDistrict: 'دهستان چاه‌مبارک' },
    { name: 'سهمو جنوبی', ruralDistrict: 'دهستان چاه‌مبارک' },
    { name: 'هاله', ruralDistrict: 'بخش مرکزی' },
    { name: 'عسکری', ruralDistrict: 'بخش مرکزی' },
    { name: 'خیرآباد', ruralDistrict: 'دهستان چاه‌مبارک' }
  ],
  'bushehr.kangan': [
    { name: 'تمبک', ruralDistrict: 'منطقه تاسیسات پارس جنوبی' },
    { name: 'پرک', ruralDistrict: 'دهستان طاهری' },
    { name: 'برکه چوپان', ruralDistrict: 'دهستان حومه' },
    { name: 'گله‌دار', ruralDistrict: 'بخش مرکزی' },
    { name: 'مغدان', ruralDistrict: 'دهستان حومه' },
    { name: 'لاور ساحلی', ruralDistrict: 'بخش سیراف' }
  ],
  'bushehr.bushehr': [
    { name: 'هلیله', ruralDistrict: 'دهستان حومه بوشهر' },
    { name: 'بندرگاه', ruralDistrict: 'دهستان حومه بوشهر' },
    { name: 'شیف', ruralDistrict: 'جزیره شیف' },
    { name: 'تنگک', ruralDistrict: 'بخش مرکزی' },
    { name: 'چاه‌کوتاه', ruralDistrict: 'بخش چغادک' },
    { name: 'دویره', ruralDistrict: 'دهستان حومه بوشهر' }
  ],
  'bushehr.jam': [
    { name: 'تشون', ruralDistrict: 'دهستان جم' },
    { name: 'بهرباغ', ruralDistrict: 'دهستان جم' },
    { name: 'دره‌بان', ruralDistrict: 'بخش مرکزی' },
    { name: 'حرمیک', ruralDistrict: 'بخش ریز' },
    { name: 'پشتو', ruralDistrict: 'بخش ریز' }
  ],
  'bushehr.deylam': [
    { name: 'بهرگان', ruralDistrict: 'منطقه عملیاتی نفت فلات قاره' },
    { name: 'عامری', ruralDistrict: 'دهستان حومه' },
    { name: 'سیاه‌مکان', ruralDistrict: 'دهستان حومه' },
    { name: 'بیدو', ruralDistrict: 'بخش امام حسن' },
    { name: 'لیراوی', ruralDistrict: 'بخش امام حسن' }
  ],
  'bushehr.ganaveh': [
    { name: 'گوره', ruralDistrict: 'دهستان حیات‌داوود (ایستگاه گوره–جاسک)' },
    { name: 'شول', ruralDistrict: 'بخش مرکزی' },
    { name: 'چهارروستایی', ruralDistrict: 'بخش ریگ' },
    { name: 'مال‌قائد', ruralDistrict: 'دهستان حیات‌داوود' },
    { name: 'محمدصالحی', ruralDistrict: 'دهستان حیات‌داوود' }
  ],
  'bushehr.dashtestan': [
    { name: 'بوشکان', ruralDistrict: 'بخش بوشکان' },
    { name: 'زیارت', ruralDistrict: 'دهستان زیارت' },
    { name: 'چهاربرج', ruralDistrict: 'بخش شبانکاره' },
    { name: 'عیسوند', ruralDistrict: 'دهستان دالکی' },
    { name: 'فاریاب', ruralDistrict: 'بخش بوشکان' }
  ],
  'bushehr.dashti': [
    { name: 'لاور شرقی', ruralDistrict: 'دهستان خورموج' },
    { name: 'چاووشی', ruralDistrict: 'بخش مرکزی' },
    { name: 'درازی', ruralDistrict: 'دهستان خورموج' },
    { name: 'زیارت ساحلی', ruralDistrict: 'بخش کاکی' }
  ],
  'bushehr.tangestan': [
    { name: 'بندرمحمدعامری', ruralDistrict: 'بخش دلوار' },
    { name: 'بندررستمی', ruralDistrict: 'بخش دلوار' },
    { name: 'خاویز', ruralDistrict: 'دهستان اهرم' },
    { name: 'بنه گز', ruralDistrict: 'بخش دلوار' }
  ],
  'bushehr.dayyer': [
    { name: 'جبرانی', ruralDistrict: 'دهستان حومه' },
    { name: 'الی شمالی', ruralDistrict: 'بخش بردخون' },
    { name: 'شهنیا', ruralDistrict: 'بخش بردخون' },
    { name: 'مغدان', ruralDistrict: 'بخش آبدان' }
  ],

  // خوزستان
  'khuzestan.ahvaz': [
    { name: 'غیزانیه', ruralDistrict: 'بخش غیزانیه (تاسیسات مارون و کارون)' },
    { name: 'برومی', ruralDistrict: 'بخش مرکزی' },
    { name: 'صفیره', ruralDistrict: 'دهستان غیزانیه' },
    { name: 'ملاشیه', ruralDistrict: 'حومه اهواز' },
    { name: 'عین دو', ruralDistrict: 'بخش مرکزی' },
    { name: 'شجره', ruralDistrict: 'دهستان اسماعیلیه' }
  ],
  'khuzestan.abadan': [
    { name: 'شلهه', ruralDistrict: 'دهستان بهمنشیر جنوبی' },
    { name: 'منیوحی', ruralDistrict: 'بخش اروندکنار' },
    { name: 'تنگه یک', ruralDistrict: 'دهستان شلاهی' },
    { name: 'سده', ruralDistrict: 'دهستان بهمنشیر شمالی' },
    { name: 'کفیشه', ruralDistrict: 'بخش مرکزی' }
  ],
  'khuzestan.bandarEMahshahr': [
    { name: 'طالقانی (کوره‌ها)', ruralDistrict: 'بخش مرکزی' },
    { name: 'گرگر', ruralDistrict: 'دهستان جراحی' },
    { name: 'سعدی', ruralDistrict: 'دهستان جراحی' },
    { name: 'جراحی', ruralDistrict: 'دهستان جراحی' }
  ],
  'khuzestan.khorramshahr': [
    { name: 'شلمچه', ruralDistrict: 'بخش مرکزی (منطقه غرب کارون)' },
    { name: 'جفیر', ruralDistrict: 'میدان نفتی آزادگان و یادآوران' },
    { name: 'کوشک', ruralDistrict: 'حومه غرب کارون' },
    { name: 'محرزی', ruralDistrict: 'بخش مینو' },
    { name: 'طلائیه', ruralDistrict: 'دهستان حومه غربی' }
  ],
  'khuzestan.behbahan': [
    { name: 'بیدبلند', ruralDistrict: 'بخش تشان (پالایشگاه گاز بیدبلند)' },
    { name: 'دودانگه', ruralDistrict: 'بخش مرکزی' },
    { name: 'شهروئی', ruralDistrict: 'بخش مرکزی' },
    { name: 'کریم‌آباد', ruralDistrict: 'دهستان حومه' },
    { name: 'اسلام‌آباد', ruralDistrict: 'بخش زیدون' }
  ],
  'khuzestan.aghajari': [
    { name: 'میدان آغاجاری', ruralDistrict: 'تاسیسات بهره‌برداری آغاجاری' },
    { name: 'چم‌خلف عیسی', ruralDistrict: 'بخش جولکی' },
    { name: 'پازنان', ruralDistrict: 'حوزه عملیاتی آغاجاری' },
    { name: 'دره نید', ruralDistrict: 'بخش مرکزی' }
  ],
  'khuzestan.omidiyeh': [
    { name: 'چاه‌سالم', ruralDistrict: 'بخش مرکزی' },
    { name: 'آسیاب', ruralDistrict: 'دهستان چاه‌سالم' },
    { name: 'پنج‌بنگی', ruralDistrict: 'بخش جایزان' },
    { name: 'خنگ', ruralDistrict: 'بخش جایزان' }
  ],
  'khuzestan.masjedSoleyman': [
    { name: 'نفتک', ruralDistrict: 'بخش مرکزی (مخزن مسجدسلیمان)' },
    { name: 'تمبی', ruralDistrict: 'بخش مرکزی' },
    { name: 'دره‌اشکفت', ruralDistrict: 'دهستان جهانگیری' },
    { name: 'بتوند', ruralDistrict: 'دهستان جهانگیری' },
    { name: 'بی‌بی‌یان', ruralDistrict: 'حومه مسجدسلیمان' }
  ],
  'khuzestan.ramshir': [
    { name: 'مشراگه', ruralDistrict: 'بخش مشراگه (میدان مارون و رامشیر)' },
    { name: 'چم‌صبی', ruralDistrict: 'دهستان عبدلیه' },
    { name: 'سفید', ruralDistrict: 'دهستان عبدلیه' },
    { name: 'مربچه', ruralDistrict: 'دهستان عبدلیه شرقی' }
  ],
  'khuzestan.shadegan': [
    { name: 'بوزی', ruralDistrict: 'بخش مرکزی' },
    { name: 'صراخیه', ruralDistrict: 'دهستان بوزی' },
    { name: 'نهرجدید', ruralDistrict: 'بخش خنافره' },
    { name: 'صفحه', ruralDistrict: 'بخش دارخوین' }
  ],
  'khuzestan.dashtEAzadegan': [
    { name: 'مچریه', ruralDistrict: 'دهستان حومه غربی' },
    { name: 'ام‌الدبس', ruralDistrict: 'بخش بستان' },
    { name: 'مالکیه', ruralDistrict: 'بخش مرکزی' },
    { name: 'چذابه', ruralDistrict: 'دهستان سعیدیه' }
  ],
  'khuzestan.hoveyzeh': [
    { name: 'نیسان', ruralDistrict: 'بخش نیسان' },
    { name: 'عین خوش', ruralDistrict: 'منطقه مرزی غرب کارون' },
    { name: 'سوسنگر', ruralDistrict: 'بخش مرکزی' }
  ],
  'khuzestan.dezful': [
    { name: 'بنه علی', ruralDistrict: 'بخش مرکزی' },
    { name: 'پادگان و چم‌گلک', ruralDistrict: 'بخش مرکزی' },
    { name: 'سردارآباد', ruralDistrict: 'بخش مرکزی' },
    { name: 'بیشه‌بزان', ruralDistrict: 'بخش شهیون' }
  ],
  'khuzestan.shushtar': [
    { name: 'عقیلی', ruralDistrict: 'بخش عقیلی' },
    { name: 'دره‌خزینه', ruralDistrict: 'دهستان میان‌آب' },
    { name: 'شعیبیه', ruralDistrict: 'بخش شعیبیه' },
    { name: 'سمندی', ruralDistrict: 'دهستان میان‌آب' }
  ],
  'khuzestan.karun': [
    { name: 'کوت نواصر', ruralDistrict: 'بخش مرکزی' },
    { name: 'شریعتی', ruralDistrict: 'دهستان کوت عبدالله' },
    { name: 'قلعه‌چنان', ruralDistrict: 'بخش سویسه' },
    { name: 'موران', ruralDistrict: 'بخش سویسه' }
  ],
  'khuzestan.ramhormoz': [
    { name: 'ابوالفارس', ruralDistrict: 'دهستان ابوالفارس' },
    { name: 'کیمه', ruralDistrict: 'بخش مرکزی' },
    { name: 'چم‌لشان', ruralDistrict: 'دهستان حومه شرقی' }
  ],
  'khuzestan.hendijan': [
    { name: 'بحرکان', ruralDistrict: 'بخش مرکزی (منطقه ساحلی)' },
    { name: 'سجافی', ruralDistrict: 'بخش چم‌خلف عیسی' },
    { name: 'گچ‌بلند', ruralDistrict: 'دهستان سورین' }
  ],

  // تهران
  'tehran.tehran': [
    { name: 'وردآورد', ruralDistrict: 'منطقه ۲۲ / محور غرب تهران' },
    { name: 'کن', ruralDistrict: 'بخش کن' },
    { name: 'سولقان', ruralDistrict: 'دهستان سولقان' },
    { name: 'تلو', ruralDistrict: 'بخش مرکزی' },
    { name: 'امامزاده داوود', ruralDistrict: 'دهستان سولقان' }
  ],
  'tehran.rey': [
    { name: 'تقی‌آباد', ruralDistrict: 'محور پالایشگاه شهید تندگویان و انبار ری' },
    { name: 'شورآباد', ruralDistrict: 'بخش کهریزک' },
    { name: 'دولت‌آباد', ruralDistrict: 'حومه شهرری' },
    { name: 'فیروزآباد', ruralDistrict: 'دهستان قلعه نو' },
    { name: 'شمس‌آباد', ruralDistrict: 'بخش فشافویه' },
    { name: 'فرون‌آباد', ruralDistrict: 'حومه شرق ری' }
  ],
  'tehran.damavand': [
    { name: 'مشاء', ruralDistrict: 'بخش مرکزی' },
    { name: 'گرمابسرد', ruralDistrict: 'دهستان جیلارد' },
    { name: 'مرا', ruralDistrict: 'دهستان ابرشیوه' },
    { name: 'سربندان', ruralDistrict: 'دهستان ابرشیوه' }
  ],
  'tehran.shemiranat': [
    { name: 'افجه', ruralDistrict: 'بخش لواسانات' },
    { name: 'برگ‌جهان', ruralDistrict: 'بخش لواسانات' },
    { name: 'آهار', ruralDistrict: 'بخش رودبار قصران' },
    { name: 'میگون', ruralDistrict: 'بخش رودبار قصران' }
  ],

  // هرمزگان
  'hormozgan.bandarAbbas': [
    { name: 'سرخون', ruralDistrict: 'دهستان سرخون (پالایشگاه گاز سرخون)' },
    { name: 'تازیان بالا', ruralDistrict: 'دهستان تازیان (محور پالایشگاه‌های بندرعباس)' },
    { name: 'گچین', ruralDistrict: 'دهستان گچین' },
    { name: 'ایسین', ruralDistrict: 'دهستان ایسین' },
    { name: 'خون‌سرخ', ruralDistrict: 'دهستان گچین' },
    { name: 'پشتکوه', ruralDistrict: 'بخش مرکزی' }
  ],
  'hormozgan.bandarLengeh': [
    { name: 'مغویه', ruralDistrict: 'دهستان مغویه' },
    { name: 'حسینه', ruralDistrict: 'دهستان مهران' },
    { name: 'دژگان', ruralDistrict: 'دهستان دژگان' },
    { name: 'بستانه', ruralDistrict: 'دهستان مغویه' },
    { name: 'دیوان', ruralDistrict: 'بخش مرکزی' }
  ],
  'hormozgan.qeshm': [
    { name: 'گورزین', ruralDistrict: 'بخش مرکزی (میدان گازی گورزین)' },
    { name: 'سلخ', ruralDistrict: 'بخش حرا (میدان گازی سلخ)' },
    { name: 'هنگام', ruralDistrict: 'جزیره و روستای هنگام' },
    { name: 'لارک', ruralDistrict: 'جزیره لارک' },
    { name: 'توریان', ruralDistrict: 'دهستان حومه' },
    { name: 'باسعیدو', ruralDistrict: 'بخش شهاب' }
  ],
  'hormozgan.jask': [
    { name: 'کوه‌مبارک', ruralDistrict: 'منطقه پایانه صادراتی نفت جاسک' },
    { name: 'گابریک', ruralDistrict: 'دهستان گابریک' },
    { name: 'لشتغان', ruralDistrict: 'بخش مرکزی' },
    { name: 'سورک', ruralDistrict: 'بخش لیردف' }
  ],
  'hormozgan.parsian': [
    { name: 'بهدشت', ruralDistrict: 'بخش مرکزی (منطقه ویژه انرژی‌بر پارسیان)' },
    { name: 'مقام', ruralDistrict: 'بندر و روستای مقام' },
    { name: 'بستانو', ruralDistrict: 'دهستان مهرگان' },
    { name: 'زیارت', ruralDistrict: 'بخش کوشکنار' }
  ],
  'hormozgan.abumusa': [
    { name: 'فارور بزرگ', ruralDistrict: 'حوزه جزایر تنب و فارور' },
    { name: 'تنب کوچک', ruralDistrict: 'حوزه جزایر تنب' }
  ],

  // فارس
  'fars.shiraz': [
    { name: 'باجگاه', ruralDistrict: 'محور شمال شیراز (پالایشگاه شیراز)' },
    { name: 'قلات', ruralDistrict: 'دهستان دراک' },
    { name: 'گویم', ruralDistrict: 'دهستان دراک' },
    { name: 'کفترک', ruralDistrict: 'بخش مرکزی' },
    { name: 'اکبرآباد', ruralDistrict: 'بخش مرکزی' }
  ],
  'fars.zarqan': [
    { name: 'بندامیر', ruralDistrict: 'دهستان بندامیر' },
    { name: 'دودج', ruralDistrict: 'بخش مرکزی' },
    { name: 'چاه‌سرخ', ruralDistrict: 'بخش مرکزی' }
  ],
  'fars.farashband': [
    { name: 'آغار', ruralDistrict: 'دهستان آغار (میدان گازی آغار)' },
    { name: 'دالان', ruralDistrict: 'حوزه میدان گازی دالان' },
    { name: 'پهناپهن', ruralDistrict: 'بخش دهرم' },
    { name: 'خرمایک', ruralDistrict: 'دهستان نوجین' }
  ],
  'fars.mohr': [
    { name: 'صادره', ruralDistrict: 'پالایشگاه گاز پارسیان' },
    { name: 'شانول', ruralDistrict: 'میدان گازی شانول و تابناک' },
    { name: 'بخش اسیر', ruralDistrict: 'بخش اسیر' },
    { name: 'چاه‌شرف', ruralDistrict: 'بخش وراوی' }
  ],
  'fars.lamerd': [
    { name: 'تابناک', ruralDistrict: 'میدان گازی تابناک' },
    { name: 'چاه‌گزی', ruralDistrict: 'بخش اشکنان' },
    { name: 'کمالی', ruralDistrict: 'دهستان حومه' },
    { name: 'پاقلات', ruralDistrict: 'بخش علامرودشت' }
  ],
  'fars.marvdasht': [
    { name: 'نقش رستم', ruralDistrict: 'دهستان نقش رستم' },
    { name: 'تخت جمشید', ruralDistrict: 'حوزه مرودشت' },
    { name: 'خیرآباد', ruralDistrict: 'محور پتروشیمی شیراز–مرودشت' },
    { name: 'کوشک', ruralDistrict: 'بخش مرکزی' }
  ],
  'fars.fasa': [
    { name: 'صحرارود', ruralDistrict: 'دهستان صحرارود' },
    { name: 'جلیان', ruralDistrict: 'بخش مرکزی' },
    { name: 'فدشکویه', ruralDistrict: 'بخش شیبکوه' }
  ],
  'fars.darab': [
    { name: 'حاجی‌آباد', ruralDistrict: 'بخش مرکزی' },
    { name: 'نوایگان', ruralDistrict: 'دهستان فسارود' },
    { name: 'بهمنی', ruralDistrict: 'دهستان قریه الخیر' }
  ],

  // اصفهان
  'isfahan.isfahan': [
    { name: 'زردنجان', ruralDistrict: 'دهستان قهاب جنوبی' },
    { name: 'جیلان', ruralDistrict: 'بخش مرکزی' },
    { name: 'گورت', ruralDistrict: 'دهستان جی' },
    { name: 'کبوترآباد', ruralDistrict: 'بخش مرکزی' }
  ],
  'isfahan.shahinShahrAndMeymeh': [
    { name: 'محمودآباد', ruralDistrict: 'محور پالایشگاه و پتروشیمی اصفهان' },
    { name: 'مورچه‌خورت', ruralDistrict: 'بخش مرکزی (منطقه صنعتی و خط انتقال)' },
    { name: 'سه', ruralDistrict: 'بخش میمه' },
    { name: 'ازان', ruralDistrict: 'بخش میمه' }
  ],
  'isfahan.mobarakeh': [
    { name: 'ده‌سرخ', ruralDistrict: 'بخش مرکزی' },
    { name: 'حوض ماهی', ruralDistrict: 'دهستان کرکوند' },
    { name: 'لنجان سفلی', ruralDistrict: 'بخش گرکن جنوبی' }
  ],

  // مرکزی
  'markazi.shazand': [
    { name: 'کزاز', ruralDistrict: 'دهستان کزاز (محدوده پالایشگاه و پتروشیمی شازند)' },
    { name: 'لنجرود', ruralDistrict: 'دهستان آستانه' },
    { name: 'تخته‌محل', ruralDistrict: 'بخش مرکزی' },
    { name: 'سرچشمه', ruralDistrict: 'بخش زالیان' },
    { name: 'تقدم', ruralDistrict: 'دهستان قره‌کهریز' }
  ],
  'markazi.arak': [
    { name: 'مشهد میقان', ruralDistrict: 'دهستان معصومیه' },
    { name: 'هزاوه', ruralDistrict: 'دهستان سده' },
    { name: 'مرزیجران', ruralDistrict: 'دهستان معصومیه' },
    { name: 'انجدان', ruralDistrict: 'بخش مرکزی' }
  ],
  'markazi.saveh': [
    { name: 'باغ‌شیخ', ruralDistrict: 'بخش مرکزی' },
    { name: 'یل‌آباد', ruralDistrict: 'دهستان قره‌چای' },
    { name: 'چمران', ruralDistrict: 'بخش مرکزی' },
    { name: 'آلوسجرد', ruralDistrict: 'دهستان نورعلی‌بیک' }
  ],

  // آذربایجان شرقی
  'eastAzerbaijan.tabriz': [
    { name: 'خلجان', ruralDistrict: 'محور پالایشگاه و پتروشیمی تبریز' },
    { name: 'خواجه‌دیزج', ruralDistrict: 'دهستان آجی‌چای' },
    { name: 'کجاآباد', ruralDistrict: 'حومه جنوب‌غرب تبریز' },
    { name: 'شادباد مشایخ', ruralDistrict: 'بخش مرکزی' },
    { name: 'الوار سفلی', ruralDistrict: 'دهستان آجی‌چای' }
  ],
  'eastAzerbaijan.osku': [
    { name: 'کندوان', ruralDistrict: 'دهستان سهند' },
    { name: 'عنصرود', ruralDistrict: 'دهستان سهند' },
    { name: 'بایرام', ruralDistrict: 'بخش مرکزی' }
  ],
  'eastAzerbaijan.shabestar': [
    { name: 'آلماجق', ruralDistrict: 'بخش صوفیان' },
    { name: 'بنیس', ruralDistrict: 'بخش مرکزی' },
    { name: 'تیل', ruralDistrict: 'بخش تسوج' }
  ],

  // کرمانشاه
  'kermanshah.kermanshah': [
    { name: 'قزانچی', ruralDistrict: 'دهستان دورود فرامان' },
    { name: 'چقانرگس', ruralDistrict: 'بخش مرکزی' },
    { name: 'میان‌دربند', ruralDistrict: 'دهستان میان‌دربند' },
    { name: 'قره‌بلاغ', ruralDistrict: 'بخش مرکزی' }
  ],
  'kermanshah.harsin': [
    { name: 'چم‌بشیر', ruralDistrict: 'بخش بیستون (منطقه پتروشیمی بیستون)' },
    { name: 'نجوبران', ruralDistrict: 'بخش بیستون' },
    { name: 'سرابدار', ruralDistrict: 'دهستان چشمه کبود' }
  ],
  'kermanshah.qasrEShirin': [
    { name: 'نفت‌شهر', ruralDistrict: 'دهستان سومار (میدان نفتی نفت‌شهر)' },
    { name: 'خسروی', ruralDistrict: 'دهستان الوند' },
    { name: 'فتح‌آباد', ruralDistrict: 'بخش مرکزی' },
    { name: 'تنگاب', ruralDistrict: 'بخش سومار' }
  ],

  // ایلام
  'ilam.chovar': [
    { name: 'تنگ بیجار', ruralDistrict: 'میدان گازی تنگ بیجار و پالایشگاه ایلام' },
    { name: 'مورت', ruralDistrict: 'دهستان ارکوازی' },
    { name: 'بان‌خشک', ruralDistrict: 'دهستان بولی' },
    { name: 'گنجوان', ruralDistrict: 'دهستان بولی' }
  ],
  'ilam.dehloran': [
    { name: 'چشمه خوش', ruralDistrict: 'میدان نفتی چشمه خوش و آب‌تاف' },
    { name: 'دانان', ruralDistrict: 'میدان نفتی دانان' },
    { name: 'پتک', ruralDistrict: 'بخش دشت عباس' },
    { name: 'چم‌هندی', ruralDistrict: 'بخش موسیان' },
    { name: 'نهرعنبر', ruralDistrict: 'بخش موسیان' }
  ],
  'ilam.mehran': [
    { name: 'چنگوله', ruralDistrict: 'میدان نفتی چنگوله' },
    { name: 'آذر', ruralDistrict: 'میدان مشترک نفتی آذر' },
    { name: 'کنجانچم', ruralDistrict: 'بخش مرکزی' },
    { name: 'بهرام‌آباد', ruralDistrict: 'دهستان محسن‌آب' }
  ],
  'ilam.ilam': [
    { name: 'چم‌ژاب', ruralDistrict: 'دهستان ده پایین' },
    { name: 'بان‌قلعه', ruralDistrict: 'بخش مرکزی' },
    { name: 'هفت‌چشمه', ruralDistrict: 'دهستان ده پایین' }
  ],

  // کهگیلویه و بویراحمد
  'kohgiluyehAndBoyerAhmad.gachsaran': [
    { name: 'بی‌بی‌حکیمه', ruralDistrict: 'دهستان بی‌بی‌حکیمه (میدان نفتی بی‌بی‌حکیمه)' },
    { name: 'امامزاده جعفر', ruralDistrict: 'دهستان امامزاده جعفر' },
    { name: 'دیلم‌گون', ruralDistrict: 'دهستان لیشتر' },
    { name: 'نارک', ruralDistrict: 'منطقه نفتی گچساران' },
    { name: 'آب‌شیرین', ruralDistrict: 'دهستان بویراحمد گرمسیری' }
  ],
  'kohgiluyehAndBoyerAhmad.boyerAhmad': [
    { name: 'مادوان', ruralDistrict: 'حومه یاسوج' },
    { name: 'سررود', ruralDistrict: 'دهستان سررود جنوبی' },
    { name: 'تل‌خسرو', ruralDistrict: 'دهستان سررود شمالی' },
    { name: 'کاکان', ruralDistrict: 'دهستان کاکان' }
  ],
  'kohgiluyehAndBoyerAhmad.kohgiluyeh': [
    { name: 'تنگ پیرزال', ruralDistrict: 'دهستان دشمن‌زیاری' },
    { name: 'چنگلوا', ruralDistrict: 'دهستان دهدشت غربی' },
    { name: 'راک', ruralDistrict: 'بخش سوق' }
  ],

  // خراسان رضوی
  'razaviKhorasan.sarakhs': [
    { name: 'خانگیران', ruralDistrict: 'پالایشگاه گاز شهید هاشمی‌نژاد و میدان خانگیران' },
    { name: 'شوریجه', ruralDistrict: 'تاسیسات ذخیره‌سازی گاز طبیعی شوریجه' },
    { name: 'دولت‌آباد', ruralDistrict: 'دهستان خانگیران' },
    { name: 'کندکلی', ruralDistrict: 'بخش مرکزی' },
    { name: 'کچولی', ruralDistrict: 'بخش مرکزی' }
  ],
  'razaviKhorasan.mashhad': [
    { name: 'توس', ruralDistrict: 'دهستان توس' },
    { name: 'رباط طرق', ruralDistrict: 'بخش مرکزی' },
    { name: 'میامی', ruralDistrict: 'بخش رضویه' },
    { name: 'کلاته برفی', ruralDistrict: 'بخش مرکزی' }
  ],
  'razaviKhorasan.sabzevar': [
    { name: 'قصبه شرقی', ruralDistrict: 'دهستان قصبه شرقی' },
    { name: 'استیر', ruralDistrict: 'بخش مرکزی' },
    { name: 'بلاغ‌آباد', ruralDistrict: 'بخش مرکزی' }
  ],
  'razaviKhorasan.torbatHeydarieh': [
    { name: 'بوری‌آباد', ruralDistrict: 'دهستان بالا ولایت' },
    { name: 'نوده', ruralDistrict: 'بخش مرکزی' },
    { name: 'رخ', ruralDistrict: 'بخش جلگه‌رخ' }
  ],

  // مازندران
  'mazandaran.neka': [
    { name: 'زاغمرز', ruralDistrict: 'بخش مرکزی (پایانه نفتی شمال نکا)' },
    { name: 'طوس‌کلا', ruralDistrict: 'دهستان قره‌طغان' },
    { name: 'نوذرآباد', ruralDistrict: 'بخش مرکزی' },
    { name: 'ولاشید', ruralDistrict: 'بخش هزارجریب' }
  ],
  'mazandaran.behshahr': [
    { name: 'امیرآباد', ruralDistrict: 'منطقه بندری امیرآباد' },
    { name: 'قره‌تپه', ruralDistrict: 'دهستان میانکاله' },
    { name: 'حسین‌آباد', ruralDistrict: 'دهستان کوهستان' },
    { name: 'سفیدچاه', ruralDistrict: 'بخش یانه‌سر' }
  ],
  'mazandaran.sari': [
    { name: 'اسرم', ruralDistrict: 'دهستان مذکوره' },
    { name: 'تاکام', ruralDistrict: 'بخش کلیجان‌رستاق' },
    { name: 'ماچک‌پشت', ruralDistrict: 'دهستان میان‌دورود کوچک' },
    { name: 'ولشکلا', ruralDistrict: 'بخش دودانگه' }
  ],
  'mazandaran.chalus': [
    { name: 'رادیو دریا', ruralDistrict: 'حومه ساحلی چالوس' },
    { name: 'الیت', ruralDistrict: 'دهستان کلارستاق شرقی' },
    { name: 'فشکور', ruralDistrict: 'بخش مرزن‌آباد' }
  ],

  // گلستان
  'golestan.gorgan': [
    { name: 'زیارت', ruralDistrict: 'دهستان استرآباد جنوبی' },
    { name: 'توشن', ruralDistrict: 'دهستان روشن‌آباد' },
    { name: 'نصرآباد', ruralDistrict: 'بخش مرکزی' },
    { name: 'شموشک', ruralDistrict: 'بخش مرکزی' }
  ],
  'golestan.aqQala': [
    { name: 'شورحیات', ruralDistrict: 'دهستان آق‌التین' },
    { name: 'عطاآباد', ruralDistrict: 'دهستان گرگان‌بوی' },
    { name: 'چن‌سبلی', ruralDistrict: 'بخش وشمگیر' }
  ],
  'golestan.torkaman': [
    { name: 'آشوراده', ruralDistrict: 'جزیره و روستای آشوراده' },
    { name: 'قره‌سو', ruralDistrict: 'بخش مرکزی' },
    { name: 'نیازآباد', ruralDistrict: 'دهستان قره‌سو غربی' }
  ],

  // گیلان
  'gilan.bandarAnzali': [
    { name: 'غازیان', ruralDistrict: 'بخش مرکزی' },
    { name: 'طالب‌آباد', ruralDistrict: 'دهستان چهارفریضه' },
    { name: 'کپورچال', ruralDistrict: 'دهستان چهارفریضه' },
    { name: 'بشمن', ruralDistrict: 'دهستان لیچارکی حسن‌رود' }
  ],
  'gilan.rasht': [
    { name: 'سراوان', ruralDistrict: 'بخش سنگر' },
    { name: 'امامزاده هاشم', ruralDistrict: 'دهستان سراوان' },
    { name: 'فشتام', ruralDistrict: 'بخش خمام / حومه' },
    { name: 'پسیخان', ruralDistrict: 'دهستان پسیخان' }
  ],
  'gilan.astara': [
    { name: 'ویرمونی', ruralDistrict: 'دهستان ویرمونی' },
    { name: 'حیران', ruralDistrict: 'دهستان حیران' },
    { name: 'عنبران', ruralDistrict: 'بخش مرکزی' }
  ],

  // لرستان
  'lorestan.poldokhtar': [
    { name: 'سرکان', ruralDistrict: 'حوزه بهره‌برداری میدان گازی سرکان' },
    { name: 'مله‌کوه', ruralDistrict: 'حوزه بهره‌برداری میدان گازی مله‌کوه' },
    { name: 'پاعلم', ruralDistrict: 'دهستان جلوگیر' },
    { name: 'بابازید', ruralDistrict: 'دهستان میانکوه غربی' }
  ],
  'lorestan.khorramabad': [
    { name: 'کمالوند', ruralDistrict: 'دهستان رباط (پتروشیمی لرستان)' },
    { name: 'رباط نمکی', ruralDistrict: 'دهستان رباط' },
    { name: 'ده‌محسن', ruralDistrict: 'بخش مرکزی' },
    { name: 'چغلوندی', ruralDistrict: 'بخش بیرانوند' }
  ],
  'lorestan.kuhdasht': [
    { name: 'چم‌قلا', ruralDistrict: 'دهستان گل‌گل' },
    { name: 'تنگ فنی', ruralDistrict: 'بخش طرهان' },
    { name: 'پاپل', ruralDistrict: 'بخش مرکزی' }
  ],

  // آذربایجان غربی
  'westAzerbaijan.urmia': [
    { name: 'بند', ruralDistrict: 'دهستان باراندوزچای جنوبی' },
    { name: 'سیر', ruralDistrict: 'دهستان بکشلوچای' },
    { name: 'گل‌تپه', ruralDistrict: 'دهستان روضه‌چای' },
    { name: 'رشکان', ruralDistrict: 'بخش مرکزی' }
  ],
  'westAzerbaijan.maku': [
    { name: 'باغچه‌جوق', ruralDistrict: 'دهستان چایباسار جنوبی' },
    { name: 'قزل‌داغ', ruralDistrict: 'منطقه مرزی بازرگان' },
    { name: 'ساری‌سو', ruralDistrict: 'بخش بازرگان' }
  ],
  'westAzerbaijan.mahabad': [
    { name: 'سهولان', ruralDistrict: 'دهستان مکریان شرقی' },
    { name: 'قوپی‌باباعلی', ruralDistrict: 'بخش مرکزی' },
    { name: 'دارلک', ruralDistrict: 'دهستان آختاچی غربی' }
  ],
  'westAzerbaijan.miandoab': [
    { name: 'قره‌ورون', ruralDistrict: 'دهستان زرینه‌رود' },
    { name: 'شیرین‌کند', ruralDistrict: 'دهستان مرحمت‌آباد' },
    { name: 'حسین‌آباد', ruralDistrict: 'بخش مرکزی' }
  ],

  // البرز
  'alborz.karaj': [
    { name: 'برغان', ruralDistrict: 'دهستان چندار' },
    { name: 'ورده', ruralDistrict: 'بخش آسارا' },
    { name: 'واریان', ruralDistrict: 'بخش آسارا' },
    { name: 'شهرستانک', ruralDistrict: 'بخش آسارا' }
  ],
  'alborz.eshtehard': [
    { name: 'قوزلو', ruralDistrict: 'دهستان ایپک' },
    { name: 'صحت‌آباد', ruralDistrict: 'بخش مرکزی' },
    { name: 'مختارآباد', ruralDistrict: 'بخش پلنگ‌آباد' }
  ],
  'alborz.fardis': [
    { name: 'شهرک وحدت', ruralDistrict: 'انبار نفت شهید بهشتی فردیس' },
    { name: 'فرخ‌آباد', ruralDistrict: 'دهستان فرخ‌آباد' },
    { name: 'زیبادشت', ruralDistrict: 'بخش مشکین‌دشت' }
  ],

  // قم
  'qom.qom': [
    { name: 'سراجه', ruralDistrict: 'دهستان قنوات (تاسیسات ذخیره‌سازی گاز سراجه)' },
    { name: 'کوه‌سفید', ruralDistrict: 'دهستان قمرود' },
    { name: 'طایقان', ruralDistrict: 'بخش خلجستان' },
    { name: 'جنت‌آباد', ruralDistrict: 'بخش سلفچگان' },
    { name: 'قمرود', ruralDistrict: 'دهستان قمرود' }
  ],

  // خراسان شمالی
  'northKhorasan.bojnord': [
    { name: 'بش‌قارداش', ruralDistrict: 'دهستان آلاداغ (محور پتروشیمی خراسان)' },
    { name: 'اسفیدان', ruralDistrict: 'دهستان بدرانلو' },
    { name: 'باباامان', ruralDistrict: 'دهستان باباامان' },
    { name: 'علی‌آباد', ruralDistrict: 'بخش مرکزی' }
  ],

  // سیستان و بلوچستان
  'sistanAndBaluchestan.chabahar': [
    { name: 'تیس', ruralDistrict: 'دهستان کمبل سلیمان (منطقه مکران)' },
    { name: 'رمین', ruralDistrict: 'دهستان کمبل سلیمان' },
    { name: 'بندر شهید بهشتی', ruralDistrict: 'اسکله و بانکرینگ چابهار' },
    { name: 'کمبل سلیمان', ruralDistrict: 'بخش مرکزی' }
  ],
  'sistanAndBaluchestan.zahedan': [
    { name: 'منزل‌آب', ruralDistrict: 'دهستان حرمک' },
    { name: 'شورو', ruralDistrict: 'بخش کورین' },
    { name: 'کلاته رزاق‌زاده', ruralDistrict: 'بخش مرکزی' }
  ],
  'sistanAndBaluchestan.iranshahr': [
    { name: 'ابتر', ruralDistrict: 'دهستان ابتر' },
    { name: 'دمن', ruralDistrict: 'دهستان دامن' },
    { name: 'پیرسهراب', ruralDistrict: 'حومه ایرانشهر' }
  ],

  // همدان
  'hamadan.hamedan': [
    { name: 'حیدره', ruralDistrict: 'دهستان الوندکوه غربی' },
    { name: 'یکان', ruralDistrict: 'محور پتروشیمی هگمتانه' },
    { name: 'ابرو', ruralDistrict: 'دهستان الوندکوه شرقی' },
    { name: 'ورکانه', ruralDistrict: 'دهستان سنگستان' }
  ],

  // کرمان
  'kerman.kerman': [
    { name: 'سعدی', ruralDistrict: 'دهستان اختیارآباد' },
    { name: 'سکنج', ruralDistrict: 'بخش ماهان' },
    { name: 'ده‌بالا', ruralDistrict: 'دهستان باغین' }
  ],
  'kerman.sirjan': [
    { name: 'شریف‌آباد', ruralDistrict: 'دهستان شریف‌آباد' },
    { name: 'محمودآباد سید', ruralDistrict: 'بخش مرکزی' },
    { name: 'اسحاق‌آباد', ruralDistrict: 'بخش مرکزی' }
  ],
  'kerman.rafsanjan': [
    { name: 'قاسم‌آباد', ruralDistrict: 'دهستان قاسم‌آباد' },
    { name: 'اسماعیل‌آباد نوق', ruralDistrict: 'بخش فردوس' },
    { name: 'داوران', ruralDistrict: 'دهستان سرچشمه' }
  ],

  // یزد
  'yazd.yazd': [
    { name: 'فهرج', ruralDistrict: 'دهستان فهرج' },
    { name: 'مریم‌آباد', ruralDistrict: 'حومه یزد' },
    { name: 'عیش‌آباد', ruralDistrict: 'بخش مرکزی' }
  ],
  'yazd.ardakan': [
    { name: 'ترک‌آباد', ruralDistrict: 'دهستان محمدیه' },
    { name: 'شریف‌آباد', ruralDistrict: 'حومه اردکان' },
    { name: 'چک‌چک', ruralDistrict: 'بخش خرانق' }
  ],

  // سمنان
  'semnan.semnan': [
    { name: 'اعلا', ruralDistrict: 'دهستان حومه' },
    { name: 'خیرآباد', ruralDistrict: 'بخش مرکزی' },
    { name: 'دلازیان', ruralDistrict: 'دهستان حومه' }
  ],
  'semnan.shahrud': [
    { name: 'ابر', ruralDistrict: 'دهستان خرقان' },
    { name: 'قلعه‌نو خرقان', ruralDistrict: 'بخش بسطام' },
    { name: 'چاه‌جام', ruralDistrict: 'بخش بیارجمند' }
  ],

  // قزوین
  'qazvin.qazvin': [
    { name: 'بهرام‌آباد', ruralDistrict: 'بخش مرکزی' },
    { name: 'زرآباد', ruralDistrict: 'بخش رودبار الموت غربی' },
    { name: 'گازرخان', ruralDistrict: 'بخش رودبار الموت شرقی' },
    { name: 'نجم‌آباد', ruralDistrict: 'دهستان اقبال غربی' }
  ],

  // زنجان
  'zanjan.zanjan': [
    { name: 'گاوازنگ', ruralDistrict: 'دهستان زنجانرود بالا' },
    { name: 'تهم', ruralDistrict: 'دهستان تهم' },
    { name: 'سهرین', ruralDistrict: 'دهستان قره پشتلو بالا' },
    { name: 'بناب', ruralDistrict: 'بخش مرکزی' }
  ],

  // اردبیل
  'ardabil.ardabil': [
    { name: 'آلوارس', ruralDistrict: 'دهستان سردابه' },
    { name: 'شام‌اسبی', ruralDistrict: 'دهستان شرقی' },
    { name: 'سردابه', ruralDistrict: 'دهستان سردابه' },
    { name: 'کلخوران', ruralDistrict: 'دهستان کلخوران' }
  ],
  'ardabil.parsabad': [
    { name: 'قشلاق‌های مغان', ruralDistrict: 'حوزه دشت مغان' },
    { name: 'فیروزآباد', ruralDistrict: 'دهستان قشلاق شمالی' },
    { name: 'آق‌قباق', ruralDistrict: 'بخش مرکزی' }
  ],

  // کردستان
  'kurdistan.sanandaj': [
    { name: 'صلوات‌آباد', ruralDistrict: 'دهستان حومه' },
    { name: 'ننله', ruralDistrict: 'دهستان آبیدر' },
    { name: 'حسن‌آباد', ruralDistrict: 'دهستان آبیدر' },
    { name: 'پالنگان', ruralDistrict: 'بخش کلاترزان / حومه' }
  ],

  // چهارمحال و بختیاری
  'chaharmahalandBakhtiari.shahrekord': [
    { name: 'چالشتر', ruralDistrict: 'حومه شهرکرد' },
    { name: 'اشکفتک', ruralDistrict: 'دهستان حومه' },
    { name: 'طاقانک', ruralDistrict: 'بخش مرکزی' },
    { name: 'مرغملک', ruralDistrict: 'بخش لاران' }
  ],
  'chaharmahalandBakhtiari.lordegan': [
    { name: 'پالایش و مجتمع لردگان', ruralDistrict: 'محور پتروشیمی لردگان' },
    { name: 'سندگان', ruralDistrict: 'دهستان ریگ' },
    { name: 'میلاس', ruralDistrict: 'دهستان میلاس' },
    { name: 'بارز', ruralDistrict: 'بخش منج' }
  ],

  // خراسان جنوبی
  'southKhorasan.birjand': [
    { name: 'بجد', ruralDistrict: 'دهستان باقران' },
    { name: 'چهکند', ruralDistrict: 'دهستان باقران' },
    { name: 'امیرآباد', ruralDistrict: 'دهستان القورات' },
    { name: 'شمس‌آباد', ruralDistrict: 'بخش مرکزی' }
  ]
};

/**
 * استخراج فهرست کامل شهرها و روستاهای یک شهرستان
 */
export function getCountySettlements(
  provinceAppName: string,
  countyId: string,
  countyFaName: string
): CountySettlementItem[] {
  const normProv = normalizeProvinceName(provinceAppName);
  const normTargetCounty = normGeo(countyFaName);

  // ۱. شهرهای رسمی شهرستان
  let rawCities: string[] = [];
  if (COUNTY_ID_CITY_OVERRIDES[countyId]) {
    rawCities = COUNTY_ID_CITY_OVERRIDES[countyId];
  } else {
    const countyMap = IRAN_PROVINCE_COUNTY_CITIES[normProv] || {};
    const matchedEntry = Object.entries(countyMap).find(
      ([cName]) => normGeo(cName) === normTargetCounty
    );
    if (matchedEntry) {
      rawCities = matchedEntry[1];
    }
  }

  // Fallback در صورتی که شهرستان جدید فقط نام مرکز خود را داشته باشد
  if (rawCities.length === 0 && countyFaName) {
    rawCities = [countyFaName];
  }

  const seenNames = new Set<string>();
  const settlements: CountySettlementItem[] = [];

  rawCities.forEach((cityName, idx) => {
    const key = normGeo(cityName);
    if (!key || seenNames.has(key)) return;
    seenNames.add(key);
    settlements.push({
      name: cityName,
      type: 'city',
      isCapital: idx === 0
    });
  });

  // ۲. روستاها و نقاط عملیاتی تابعه شهرستان
  const countyVillages = COUNTY_VILLAGES_BY_ID[countyId] || [];
  countyVillages.forEach(v => {
    const key = normGeo(v.name);
    if (!key || seenNames.has(key)) return;
    seenNames.add(key);
    settlements.push({
      name: v.name,
      type: 'village',
      ruralDistrict: v.ruralDistrict
    });
  });

  return settlements;
}

/**
 * کلیدواژه‌های تخصصی برای تطبیق هر تاسیسات با شهرها و روستاهای دقیق همان شهرستان
 */
const SETTLEMENT_FACILITY_KEYWORDS: Array<{
  settlementMatch: string;
  facilityKeywords: string[];
}> = [
  { settlementMatch: 'سراجه', facilityKeywords: ['سراجه'] },
  { settlementMatch: 'خانگیران', facilityKeywords: ['خانگیران'] },
  { settlementMatch: 'شوریجه', facilityKeywords: ['شوریجه'] },
  { settlementMatch: 'بیدبلند', facilityKeywords: ['بیدبلند'] },
  { settlementMatch: 'بیدخون', facilityKeywords: ['پارس جنوبی', 'پتروشیمی عسلویه', 'مروارید'] },
  { settlementMatch: 'اخند', facilityKeywords: ['پارس جنوبی', 'منطقه ویژه اقتصادی انرژی پارس'] },
  { settlementMatch: 'نخل تقی', facilityKeywords: ['پارس جنوبی', 'نفت و گاز پارس', 'میعانات گازی'] },
  { settlementMatch: 'تمبک', facilityKeywords: ['پارس جنوبی', 'نفت و گاز پارس'] },
  { settlementMatch: 'شیرینو', facilityKeywords: ['پارس جنوبی', 'پتروشیمی عسلویه'] },
  { settlementMatch: 'سیراف', facilityKeywords: ['نفت و گاز پارس', 'پارس جنوبی'] },
  { settlementMatch: 'غیزانیه', facilityKeywords: ['مارون', 'کارون'] },
  { settlementMatch: 'کوت نواصر', facilityKeywords: ['کوت عبدالله', 'مناطق نفت‌خیز'] },
  { settlementMatch: 'شلمچه', facilityKeywords: ['اروندان', 'آزادگان', 'یادآوران'] },
  { settlementMatch: 'جفیر', facilityKeywords: ['آزادگان', 'یادآوران', 'اروندان'] },
  { settlementMatch: 'کوشک', facilityKeywords: ['آزادگان', 'یادآوران', 'اروندان'] },
  { settlementMatch: 'بهرگان', facilityKeywords: ['بهرگان', 'فلات قاره'] },
  { settlementMatch: 'گوره', facilityKeywords: ['خطوط لوله', 'انتقال'] },
  { settlementMatch: 'نفتک', facilityKeywords: ['مسجدسلیمان'] },
  { settlementMatch: 'بی‌بی‌حکیمه', facilityKeywords: ['بی‌بی‌حکیمه', 'گچساران'] },
  { settlementMatch: 'پازنان', facilityKeywords: ['پازنان', 'گچساران', 'آغاجاری'] },
  { settlementMatch: 'تازیان بالا', facilityKeywords: ['پالایش نفت بندرعباس', 'ستاره خلیج فارس'] },
  { settlementMatch: 'تازیان پایین', facilityKeywords: ['پالایش نفت بندرعباس', 'ستاره خلیج فارس'] },
  { settlementMatch: 'سرخون', facilityKeywords: ['پالایش گاز سرخون'] },
  { settlementMatch: 'کوه‌مبارک', facilityKeywords: ['پایانه نفتی جاسک'] },
  { settlementMatch: 'گورزین', facilityKeywords: ['قشم', 'پتروشیمی'] },
  { settlementMatch: 'سلخ', facilityKeywords: ['قشم'] },
  { settlementMatch: 'باجگاه', facilityKeywords: ['پالایش نفت شیراز'] },
  { settlementMatch: 'آغار', facilityKeywords: ['آغار', 'زاگرس جنوبی'] },
  { settlementMatch: 'دالان', facilityKeywords: ['دالان', 'زاگرس جنوبی'] },
  { settlementMatch: 'تابناک', facilityKeywords: ['تابناک', 'زاگرس جنوبی'] },
  { settlementMatch: 'صادره', facilityKeywords: ['پارسیان'] },
  { settlementMatch: 'محمودآباد', facilityKeywords: ['پالایش نفت اصفهان', 'پتروشیمی اصفهان'] },
  { settlementMatch: 'کزاز', facilityKeywords: ['شازند'] },
  { settlementMatch: 'مهاجران', facilityKeywords: ['شازند'] },
  { settlementMatch: 'تقی‌آباد', facilityKeywords: ['تندگویان', 'انبارهای نفت ری', 'پژوهشگاه'] },
  { settlementMatch: 'باقرشهر', facilityKeywords: ['تندگویان', 'پالایش نفت'] },
  { settlementMatch: 'کهریزک', facilityKeywords: ['تندگویان', 'ری'] },
  { settlementMatch: 'خلجان', facilityKeywords: ['پالایش نفت تبریز', 'پتروشیمی تبریز'] },
  { settlementMatch: 'چم‌بشیر', facilityKeywords: ['بیستون'] },
  { settlementMatch: 'بیستون', facilityKeywords: ['بیستون'] },
  { settlementMatch: 'نفت‌شهر', facilityKeywords: ['نفت‌شهر', 'نفت و گاز غرب'] },
  { settlementMatch: 'سومار', facilityKeywords: ['نفت‌شهر', 'نفت و گاز غرب'] },
  { settlementMatch: 'تنگ بیجار', facilityKeywords: ['پالایش گاز ایلام', 'پتروشیمی ایلام'] },
  { settlementMatch: 'چشمه خوش', facilityKeywords: ['دهلران', 'دانان'] },
  { settlementMatch: 'دانان', facilityKeywords: ['دانان'] },
  { settlementMatch: 'چنگوله', facilityKeywords: ['چنگوله'] },
  { settlementMatch: 'آذر', facilityKeywords: ['آذر'] },
  { settlementMatch: 'زاغمرز', facilityKeywords: ['پایانه نفتی شمال'] },
  { settlementMatch: 'امیرآباد', facilityKeywords: ['منطقه عملیاتی مازندران', 'بهشهر'] },
  { settlementMatch: 'کمالوند', facilityKeywords: ['پتروشیمی لرستان'] },
  { settlementMatch: 'سرکان', facilityKeywords: ['سرکان'] },
  { settlementMatch: 'مله‌کوه', facilityKeywords: ['مله‌کوه'] },
  { settlementMatch: 'بش‌قارداش', facilityKeywords: ['پتروشیمی خراسان'] },
  { settlementMatch: 'تیس', facilityKeywords: ['پتروشیمی مکران'] },
  { settlementMatch: 'بندر شهید بهشتی', facilityKeywords: ['چابهار', 'بانکرینگ'] },
  { settlementMatch: 'قشلاق‌های مغان', facilityKeywords: ['دشت مغان'] },
  { settlementMatch: 'شهرک وحدت', facilityKeywords: ['فردیس'] },
  { settlementMatch: 'مشراگه', facilityKeywords: ['مارون'] },
  { settlementMatch: 'جزیره خارک', facilityKeywords: ['خارک'] },
  { settlementMatch: 'جزیره لاوان', facilityKeywords: ['لاوان'] },
  { settlementMatch: 'کیش', facilityKeywords: ['کیش', 'جزایر خلیج فارس'] },
  { settlementMatch: 'جزیره سیری', facilityKeywords: ['سیری', 'جزایر خلیج فارس'] }
];

const COUNTY_DIRECT_CITY_ALIASES: Record<string, string[]> = {
  'قصرشیرین': ['قصرشیرین'],
  'قصر شیرین': ['قصرشیرین'],
  'پارس آباد مغان': ['پارس آباد'],
  'بندر ماهشهر': ['بندر ماهشهر'],
  'بندر دیلم': ['بندردیلم'],
  'بندر جاسک': ['بندر جاسک'],
  'بندرعباس': ['بندر عباس'],
  'بندرانزلی': ['بندرانزلی'],
  'بندرترکمن': ['بندرترکمن'],
  'بازرگان': ['بازرگان'],
  'یاسوج': ['یاسوج'],
  'دهدشت': ['دهدشت'],
  'گچساران': ['گچساران'],
  'بیستون': ['بیستون'],
  'شازند': ['شازند', 'مهاجران'],
  'خرمشهر': ['خرمشهر'],
  'آبادان': ['آبادان'],
  'اهواز': ['اهواز'],
  'بهبهان': ['بهبهان'],
  'آغاجاری': ['آغاجاری'],
  'امیدیه': ['امیدیه'],
  'مسجدسلیمان': ['مسجدسلیمان'],
  'رامشیر': ['رامشیر'],
  'بوشهر': ['بوشهر'],
  'عسلویه': ['عسلویه'],
  'کنگان': ['بندرکنگان', 'سیراف'],
  'جم': ['جم'],
  'تهران': ['تهران'],
  'ری': ['ری', 'باقرشهر'],
  'قشم': ['قشم'],
  'پارسیان': ['پارسیان'],
  'شیراز': ['شیراز'],
  'لامرد': ['لامرد'],
  'فراشبند': ['فراشبند'],
  'مهر': ['مهر'],
  'مرودشت': ['مرودشت'],
  'فسا': ['فسا'],
  'اصفهان': ['اصفهان'],
  'اراک': ['اراک'],
  'ساوه': ['ساوه'],
  'تبریز': ['تبریز'],
  'کرمانشاه': ['کرمانشاه'],
  'ایلام': ['ایلام'],
  'چوار': ['چوار'],
  'دهلران': ['دهلران'],
  'مهران': ['مهران'],
  'مشهد': ['مشهد'],
  'سرخس': ['سرخس'],
  'تربت حیدریه': ['تربت حیدریه'],
  'سبزوار': ['سبزوار'],
  'ساری': ['ساری'],
  'بهشهر': ['بهشهر'],
  'نکا': ['نکا'],
  'چالوس': ['چالوس'],
  'گرگان': ['گرگان'],
  'آق قلا': ['آق قلا'],
  'رشت': ['رشت'],
  'آستارا': ['آستارا'],
  'پلدختر': ['پلدختر'],
  'خرم آباد': ['خرم آباد'],
  'کوهدشت': ['کوهدشت'],
  'ارومیه': ['ارومیه'],
  'میاندوآب': ['میاندوآب'],
  'مهاباد': ['مهاباد'],
  'کرج': ['کرج'],
  'فردیس': ['فردیس'],
  'اشتهارد': ['اشتهارد'],
  'قم': ['قم'],
  'بجنورد': ['بجنورد'],
  'زاهدان': ['زاهدان'],
  'ایرانشهر': ['ایرانشهر'],
  'چابهار': ['چاه بهار'],
  'همدان': ['همدان'],
  'کرمان': ['کرمان'],
  'رفسنجان': ['رفسنجان'],
  'سیرجان': ['سیرجان'],
  'یزد': ['یزد'],
  'اردکان': ['اردکان'],
  'سمنان': ['سمنان'],
  'شاهرود': ['شاهرود'],
  'قزوین': ['قزوین'],
  'زنجان': ['زنجان'],
  'اردبیل': ['اردبیل'],
  'سنندج': ['سنندج'],
  'شهرکرد': ['شهرکرد'],
  'لردگان': ['لردگان'],
  'بیرجند': ['بیرجند']
};

/**
 * تطبیق یک تاسیسات مستقر در شهرستان با شهرها و روستاهای دقیق آن شهرستان
 */
export function matchFacilityToCountySettlements(
  facility: OilFacilityItem,
  _companyCode: MapCompanyCode,
  settlements: CountySettlementItem[],
  countyFaName: string
): string[] {
  const matched = new Set<string>();
  const settlementByNorm = new Map<string, string>();
  settlements.forEach(s => {
    settlementByNorm.set(normGeo(s.name), s.name);
  });

  const combinedText = normGeo(`${facility.name} ${facility.city} ${facility.facilityType}`);
  const cityParts = facility.city
    .split('/')
    .map(p => normGeo(p))
    .filter(Boolean);

  // ۱. تطبیق با نام شهرها از فیلد city تاسیسات
  for (const part of cityParts) {
    if (settlementByNorm.has(part)) {
      matched.add(settlementByNorm.get(part)!);
    }
    const stripped = normGeo(
      part.replace(/^بندر\s+/, '').replace(/^جزیره\s+/, '').replace(/^شهر\s+/, '')
    );
    if (settlementByNorm.has(stripped)) {
      matched.add(settlementByNorm.get(stripped)!);
    }
    const aliases = COUNTY_DIRECT_CITY_ALIASES[part] || COUNTY_DIRECT_CITY_ALIASES[stripped] || [];
    for (const al of aliases) {
      const nAl = normGeo(al);
      if (settlementByNorm.has(nAl)) {
        matched.add(settlementByNorm.get(nAl)!);
      }
    }
    for (const s of settlements) {
      const ns = normGeo(s.name);
      if (
        ns.length >= 3 &&
        (ns === part || ns === stripped || (part.includes(ns) && s.type === 'city'))
      ) {
        matched.add(s.name);
      }
    }
  }

  // ۲. تطبیق کلیدواژه‌های تخصصی با روستاها و شهرهای میزبان تاسیسات
  for (const rule of SETTLEMENT_FACILITY_KEYWORDS) {
    const nTarget = normGeo(rule.settlementMatch);
    const actualName = settlementByNorm.get(nTarget);
    if (!actualName) continue;
    if (rule.facilityKeywords.some(kw => combinedText.includes(normGeo(kw)))) {
      matched.add(actualName);
    }
  }

  // ۳. اگر هیچ نقطه خاصی پیدا نشد ولی تاسیسات به همین شهرستان تعلق دارد، به مرکز شهرستان متصل کن
  if (matched.size === 0 && settlements.length > 0) {
    const capital =
      settlements.find(s => s.isCapital) ||
      settlements.find(s => normGeo(s.name) === normGeo(countyFaName)) ||
      settlements[0];
    if (capital) matched.add(capital.name);
  }

  return Array.from(matched);
}
