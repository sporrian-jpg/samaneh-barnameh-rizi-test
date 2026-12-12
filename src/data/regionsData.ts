import rawRegions from '../../mantagheh.json';
import { OilRegion } from '../types';

export interface RawRegionItem {
  'کد منطقه'?: string;
  'منطقه'?: string;
}

// Clean and deduplicate regions list
const cleanedList: OilRegion[] = (rawRegions as RawRegionItem[])
  .map(item => {
    const code = (item['کد منطقه'] || '').trim();
    let name = (item['منطقه'] || '').replace(/€/g, ' - ').replace(/\s+/g, ' ').trim();
    return { code, name };
  })
  .filter(item => item.code && item.name);

// Map of unique key "code - name" and lookup maps
export const OIL_REGIONS: OilRegion[] = cleanedList;

// Quick lookup maps
export const REGION_BY_CODE = new Map<string, OilRegion[]>();
OIL_REGIONS.forEach(r => {
  const existing = REGION_BY_CODE.get(r.code) || [];
  existing.push(r);
  REGION_BY_CODE.set(r.code, existing);
});

// Top / Common Petroleum Hubs in Iran for quick access
export const POPULAR_OIL_REGIONS = [
  { code: '862', name: 'عسلویه' },
  { code: '220', name: 'شهرستان عسلویه' },
  { code: '611', name: 'جزیره خارک' },
  { code: '603', name: 'بندرخارک' },
  { code: '401', name: 'اهواز' },
  { code: '402', name: 'آبادان' },
  { code: '404', name: 'بندرماهشهر' },
  { code: '454', name: 'ماهشهر' },
  { code: '101', name: 'تهران' },
  { code: '601', name: 'بندرعباس' },
  { code: '627', name: 'تازیان پالایشگاه بندرعباس' },
  { code: '251', name: 'گچساران' },
  { code: '413', name: 'آغاجاری' },
  { code: '409', name: 'مسجدسلیمان' },
  { code: '435', name: 'دارخوین' },
  { code: '459', name: 'میدان نفتی آزادگان' },
  { code: '400', name: 'یادآوران' },
  { code: '398', name: 'پالایشگاه خانگیران' },
  { code: '341', name: 'مشهد' },
  { code: '501', name: 'شیراز' },
  { code: '466', name: 'بیدبلند' },
  { code: '234', name: 'شهرستان کنگان' },
  { code: '237', name: 'شهربندرسیراف / تاسیسات بندرسیراف' }
];

export function findRegion(codeOrName: string): OilRegion | undefined {
  if (!codeOrName) return undefined;
  const q = codeOrName.trim();
  return (
    OIL_REGIONS.find(r => r.code === q) ||
    OIL_REGIONS.find(r => r.name === q) ||
    OIL_REGIONS.find(r => r.name.includes(q))
  );
}

// شهرهای پرکاربرد و قطب‌های اصلی صنعت نفت
export const PRIORITY_SERVICE_CITIES: string[] = [
  'تهران',
  'اهواز',
  'آبادان',
  'ماهشهر',
  'بندرماهشهر',
  'بندر امام خمینی',
  'عسلویه',
  'کنگان',
  'جزیره خارک',
  'بوشهر',
  'بندرعباس',
  'اصفهان',
  'شیراز',
  'تبریز',
  'مشهد',
  'کرمانشاه',
  'اراک',
  'شازند',
  'گچساران',
  'آغاجاری',
  'مسجدسلیمان',
  'امیدیه',
  'بهبهان',
  'خرمشهر',
  'دزفول',
  'ایلام',
  'دهلران',
  'سرخس',
  'جزیره لاوان',
  'جزیره سیری',
  'قشم',
  'کرج',
  'قم',
  'رشت',
  'ساری',
  'کرمان',
  'یزد',
  'همدان',
  'زاهدان',
  'چابهار',
  'اردبیل',
  'قزوین',
  'زنجان',
  'سنندج',
  'خرم‌آباد',
  'یاسوج',
  'شهرکرد',
  'گرگان',
  'سمنان',
  'ارومیه',
  'بجنورد',
  'بیرجند'
];

// فهرست کامل و یکتای شهرها و مناطق محل خدمت برگرفته از سامانه وزارت نفت (mantagheh.json)
export const OIL_SERVICE_CITIES: string[] = (() => {
  const seen = new Set<string>(PRIORITY_SERVICE_CITIES);
  const additional: string[] = [];

  for (const reg of OIL_REGIONS) {
    const cleaned = reg.name
      .replace(/^شهرستان\s+/, '')
      .replace(/\s+مرکزی$/, '')
      .replace(/\s*-\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      additional.push(cleaned);
    }

    if (reg.name && !seen.has(reg.name)) {
      seen.add(reg.name);
      additional.push(reg.name);
    }
  }

  additional.sort((a, b) => a.localeCompare(b, 'fa'));
  return [...PRIORITY_SERVICE_CITIES, ...additional];
})();

