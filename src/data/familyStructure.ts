// ساختار رسمی خانواده‌های شغلی وزارت نفت استخراج شده از family_structure.json
export interface SubFamilyDef {
  subFamilyCode: string; // ۲ رقم
  subFamilyName: string; // شرح
  levels: number[];      // سطوح تعریف شده برای این زیرخانواده
}

export interface JobFamilyDef {
  familyCode: string;    // ۲ رقم
  familyName: string;    // خانواده شغلی
  subFamilies: SubFamilyDef[];
}

export const OIL_JOB_FAMILIES: JobFamilyDef[] = [
  {
    "familyCode": "10",
    "familyName": "مدیریت",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "اجرایی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "فنی و مهندسی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "عملیات",
        "levels": [
          1,
          2,
          3
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "پژوهش و فناوری",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "22",
        "subFamilyName": "توسعه مدیریت و سرمایه انسانی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "24",
        "subFamilyName": "پشتیبانی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "26",
        "subFamilyName": "بهداشت، ایمنی و محیط زیست",
        "levels": [
          1,
          2,
          3
        ]
      },
      {
        "subFamilyCode": "28",
        "subFamilyName": "برنامه ریزی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "32",
        "subFamilyName": "مالی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "34",
        "subFamilyName": "بازرگانی و بازاریابی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "36",
        "subFamilyName": "حقوقی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "38",
        "subFamilyName": "فناوری اطلاعات",
        "levels": [
          1,
          2,
          3
        ]
      },
      {
        "subFamilyCode": "42",
        "subFamilyName": "پروژه",
        "levels": [
          1,
          2,
          3
        ]
      },
      {
        "subFamilyCode": "44",
        "subFamilyName": "بهداشت و درمان",
        "levels": [
          1,
          2,
          3
        ]
      }
    ]
  },
  {
    "familyCode": "12",
    "familyName": "علوم زمین",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "زمین شناسی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "ژئوفیزیک",
        "levels": [
          1,
          2,
          3,
          4
        ]
      }
    ]
  },
  {
    "familyCode": "14",
    "familyName": "مهندسی نفت",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "مهندسی مخزن",
        "levels": [
          1,
          2,
          3
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "مهندسی حفاری",
        "levels": [
          1,
          2,
          3
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "مهندسی بهره برداری",
        "levels": [
          1,
          2,
          3
        ]
      }
    ]
  },
  {
    "familyCode": "16",
    "familyName": "حفاری",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "عملیات حفاری",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "عملیات چاه",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "خدمات حفاری",
        "levels": [
          0,
          1,
          2,
          3,
          4
        ]
      }
    ]
  },
  {
    "familyCode": "18",
    "familyName": "مهندسی",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "مهندسی عمران",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "مهندسی برق",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "مهندسی ابزاردقیق",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "مهندسی مخابرات",
        "levels": [
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "22",
        "subFamilyName": "مهندسی مکانیک",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "24",
        "subFamilyName": "مهندسی فرایند",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "26",
        "subFamilyName": "مهندسی انرژی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "28",
        "subFamilyName": "مهندسی بازرسی فنی و حفاظت از خوردگی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      }
    ]
  },
  {
    "familyCode": "22",
    "familyName": "عملیات (بهره برداری)",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "عملیات بهره برداری نفت",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "عملیات بهره برداری گاز و گاز مایع",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "عملیات پالایش نفت",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "عملیات پالایش گاز",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "22",
        "subFamilyName": "عملیات انتقال",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5,
          8
        ]
      },
      {
        "subFamilyCode": "24",
        "subFamilyName": "عملیات توزیع",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "26",
        "subFamilyName": "عملیات ذخیره سازی گاز",
        "levels": [
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "28",
        "subFamilyName": "عملیات شیمیایی/آزمایشگاه",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "32",
        "subFamilyName": "عملیات ذخیره سازی و بارگیری نفت",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "34",
        "subFamilyName": "عملیات دریایی",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "36",
        "subFamilyName": "ترابری سنگین",
        "levels": [
          0,
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "38",
        "subFamilyName": "برنامه ریزی و نظارت بر عملیات تولید، انتقال و توزیع",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "42",
        "subFamilyName": "عملیات سرویس‌های جانبی (آب، برق و بخار)",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      }
    ]
  },
  {
    "familyCode": "24",
    "familyName": "نگهداری و تعمیرات",
    "subFamilies": [
      {
        "subFamilyCode": "10",
        "subFamilyName": "سرپرستی تعمیرات صنعتی",
        "levels": [
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "12",
        "subFamilyName": "نگهداری و تعمیرات برق",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "نگهداری و تعمیرات ابزار دقیق",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "نگهداری و تعمیرات مخابرات",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "نگهداری و تعمیرات مکانیک",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "22",
        "subFamilyName": "نگهداری و تعمیرات سیویل و سازه",
        "levels": [
          0,
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "24",
        "subFamilyName": "برنامه ریزی نگهداری و تعمیرات",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "26",
        "subFamilyName": "عملیات بازرسی فنی، حفاظت فنی و خوردگی فلزات",
        "levels": [
          0,
          1,
          2,
          3,
          4
        ]
      }
    ]
  },
  {
    "familyCode": "26",
    "familyName": "بهداشت، ایمنی و محیط زیست",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "بهداشت",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "ایمنی و آتش نشانی",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "محیط زیست",
        "levels": [
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "مدیریت بحران و پدافند غیرعامل",
        "levels": [
          2,
          3,
          4,
          5
        ]
      }
    ]
  },
  {
    "familyCode": "28",
    "familyName": "برنامه ریزی",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "برنامه ریزی کسب و کار",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "برنامه ریزی اقتصادی و مالی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "برنامه ریزی و کنترل طرحها و پروژه ها",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "مدیریت انرژی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      }
    ]
  },
  {
    "familyCode": "32",
    "familyName": "مهندسی ساختار و بهره برداری",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "مهندسی ساختار",
        "levels": [
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "طبقه بندی و ارزیابی مشاغل",
        "levels": [
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "بهره وری و ارزیابی عملکرد",
        "levels": [
          1,
          2,
          3,
          4
        ]
      }
    ]
  },
  {
    "familyCode": "34",
    "familyName": "دیپلماسی انرژی و بازاریابی و تجارت",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "دیپلماسی انرژی و روابط بین الملل",
        "levels": [
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "بازاریابی فروش (نفت، گاز و پتروشیمی و محصولات جانبی)",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "عملیات فروش (نفت، گاز و پتروشیمی و محصولات جانبی)",
        "levels": [
          0,
          1,
          2,
          3,
          4
        ]
      }
    ]
  },
  {
    "familyCode": "36",
    "familyName": "پژوهش و فناوری",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "پژوهش",
        "levels": [
          1,
          2,
          3
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "فناوری، تجاری سازی و ساخت داخل",
        "levels": [
          1,
          2,
          3
        ]
      }
    ]
  },
  {
    "familyCode": "38",
    "familyName": "منابع انسانی",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "برنامه ریزی نیروی انسانی",
        "levels": [
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "تامین نیروی انسانی",
        "levels": [
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "آموزش و توسعه",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "مقررات و روشهای اداری استخدامی",
        "levels": [
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "22",
        "subFamilyName": "امور کارکنان",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "24",
        "subFamilyName": "روابط کار و مددکاری اجتماعی",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      }
    ]
  },
  {
    "familyCode": "42",
    "familyName": "مالی",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "حسابداری مدیریت",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "حسابداری",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "حسابرسی",
        "levels": [
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "امور مجامع و سهام",
        "levels": [
          3,
          4,
          5
        ]
      }
    ]
  },
  {
    "familyCode": "44",
    "familyName": "حقوقی",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "امور حقوقی",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "امور قراردادها و پیمانها",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "بازرسی و رسیدگی به شکایات",
        "levels": [
          1,
          2,
          3,
          4
        ]
      }
    ]
  },
  {
    "familyCode": "46",
    "familyName": "تدارکات و امور کالا",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "سفارشات و کنترل موجودی، بررسی منابع و خرید کالا",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "روشها و سیستم‌های بازرگانی",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "عملیات کالا",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "کمیسیون مناقصات",
        "levels": [
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "22",
        "subFamilyName": "خدمات فنی تخصصی کالا",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      }
    ]
  },
  {
    "familyCode": "48",
    "familyName": "فناوری اطلاعات",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "طراحی، توسعه و پشتیبانی سیستم‌های سخت‌افزاری",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "طراحی، توسعه و پشتیبانی سیستم‌های نرم‌افزاری",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "امنیت و حفاظت فاوا",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "آمار و سیستم‌های اطلاعات مدیریت",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      }
    ]
  },
  {
    "familyCode": "52",
    "familyName": "پشتیبانی",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "حراست",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "بیمه",
        "levels": [
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "کتابداری و اسناد فنی",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "خدمات (اداری، عمومی و رفاهی)",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "22",
        "subFamilyName": "امور دفتری",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "24",
        "subFamilyName": "امور ورزش و تربیت بدنی",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "26",
        "subFamilyName": "روابط عمومی و امور فرهنگی",
        "levels": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "28",
        "subFamilyName": "ترابری سبک",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "subFamilyCode": "32",
        "subFamilyName": "فضای سبز و بهسازی محیط",
        "levels": [
          0,
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "34",
        "subFamilyName": "عملیات فرودگاهی و مراقبت پرواز",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "36",
        "subFamilyName": "خدمات فنی غیرصنعتی",
        "levels": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      }
    ]
  },
  {
    "familyCode": "54",
    "familyName": "بهداشت و درمان",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "پزشکی عمومی (دکتری درمانی، داروسازی، دندانپزشکی)",
        "levels": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "پزشکی تخصصی",
        "levels": [
          2,
          3,
          4
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "پیراپزشکی",
        "levels": [
          0,
          1,
          2,
          3,
          4
        ]
      }
    ]
  },
  {
    "familyCode": "56",
    "familyName": "مشاغل ویژه",
    "subFamilies": [
      {
        "subFamilyCode": "12",
        "subFamilyName": "مشاوران، کارشناسان رسمی",
        "levels": [
          9
        ]
      },
      {
        "subFamilyCode": "14",
        "subFamilyName": "قائم به شخص",
        "levels": [
          3,
          9
        ]
      },
      {
        "subFamilyCode": "16",
        "subFamilyName": "غیرفعال",
        "levels": [
          9
        ]
      },
      {
        "subFamilyCode": "18",
        "subFamilyName": "موقت",
        "levels": [
          9
        ]
      }
    ]
  }
];

export function getLevelLabel(level: number | string): string {
  const l = Number(level);
  if (l === 0) return 'سطح ۰ (پایه / بدو استخدام)';
  return 'سطح ' + l;
}
