// Core sidebar groups controllable per-account by the Super Admin
export const CORE_APP_SECTIONS = [
  { id: 'group-sales', label: 'المبيعات والكاشير (POS)', icon: '🛒' },
  { id: 'group-purchases', label: 'المشتريات', icon: '📦' },
  { id: 'group-expenses', label: 'المصاريف', icon: '💸' },
  { id: 'group-contacts', label: 'الموردين والعملاء', icon: '👥' },
  { id: 'group-products', label: 'الأصناف والمخزون', icon: '🏷️' },
  { id: 'group-users', label: 'الموظفين والأدوار والصلاحيات', icon: '🧑‍💼' },
  { id: 'group-accounts', label: 'إدارة الحسابات والشيكات والشركاء', icon: '💰' },
  { id: 'group-reports', label: 'التقارير الإضافية وسجل النشاط', icon: '📊' },
  { id: 'group-settings', label: 'الإعدادات والفروع والطابعات', icon: '⚙️' },
  { id: 'apps', label: 'سوق الإضافات', icon: '🧩' },
];

// Maps any chosen business sector in "كيف أبدأ؟" to ONLY its essential sidebar groups & modules
export function getSectorEssentials(sectorName = '') {
  const s = String(sectorName || '');

  if (s.includes('مطعم') || s.includes('مطاعم') || s.includes('كافيه') || s.includes('مقاهي') || s.includes('مخبز') || s.includes('حلويات')) {
    return {
      coreGroups: ['group-sales', 'group-purchases', 'group-products', 'group-expenses', 'group-accounts', 'group-settings'],
      essentialModules: ['emenu', 'bookings', 'multi_printers'],
      summaryAr: 'تم عرض إلزاميات المطاعم والكافيهات فقط: الكاشير، شاشة المطبخ، الطاولات والإضافات، المنيو الإلكتروني، الحجوزات، وطابعات المطبخ.',
    };
  }

  if (s.includes('هندس') || s.includes('تصميم داخلي') || s.includes('استشار')) {
    return {
      coreGroups: ['group-sales', 'group-purchases', 'group-expenses', 'group-contacts', 'group-users', 'group-accounts', 'group-settings'],
      essentialModules: ['projects', 'tasks', 'crm', 'assets', 'hr'],
      summaryAr: 'تم عرض إلزاميات المكاتب الهندسية والتصميم الداخلي فقط: إدارة المشاريع (PM)، سجلات الوقت والرسومات والمستخلصات، المهام، العملاء (CRM)، الأصول، والرواتب.',
    };
  }

  if (s.includes('برمج') || s.includes('تسويق') || s.includes('تقني')) {
    return {
      coreGroups: ['group-sales', 'group-expenses', 'group-contacts', 'group-users', 'group-accounts', 'group-reports', 'group-settings'],
      essentialModules: ['crm', 'projects', 'tasks', 'ecommerce', 'hr', 'api'],
      summaryAr: 'تم عرض إلزاميات شركات البرمجيات والتسويق فقط: إدارة العملاء (CRM)، المشاريع وسجلات الوقت، المهام، المبيعات والفوترة، الرواتب، والربط البرمجي API.',
    };
  }

  if (s.includes('بناء') || s.includes('حدائد') || s.includes('حديد') || s.includes('سيراميك')) {
    return {
      coreGroups: ['group-sales', 'group-purchases', 'group-products', 'group-contacts', 'group-expenses', 'group-accounts', 'group-reports', 'group-settings'],
      essentialModules: ['multi_branches', 'installments', 'assets', 'multi_printers'],
      summaryAr: 'تم عرض إلزاميات مواد البناء والحدائد فقط: الكاشير، المخازن والرفوف والوحدات الفرعية، النقل المخزني، الموردين والعملاء، عروض الأسعار، والشيكات والأقساط.',
    };
  }

  if (s.includes('سوبر') || s.includes('بقال') || s.includes('هايبر') || s.includes('ميني')) {
    return {
      coreGroups: ['group-sales', 'group-purchases', 'group-products', 'group-contacts', 'group-accounts', 'group-reports'],
      essentialModules: ['multi_printers', 'multi_branches'],
      summaryAr: 'تم عرض إلزاميات السوبر ماركت والبقالة فقط: الكاشير السريع، المشتريات، المخزون والباركود، الموردين، الحسابات، والتقارير.',
    };
  }

  if (s.includes('صيدلي') || s.includes('طبي') || s.includes('عياد')) {
    return {
      coreGroups: ['group-sales', 'group-purchases', 'group-products', 'group-contacts', 'group-accounts', 'group-reports'],
      essentialModules: ['bookings', 'multi_printers'],
      summaryAr: 'تم عرض إلزاميات الصيدليات والمراكز الطبية فقط: نقاط البيع، المشتريات والمخزون، العملاء والموردين، الحجوزات، والحسابات.',
    };
  }

  if (s.includes('صيان') || s.includes('موبايل') || s.includes('إلكترون') || s.includes('جوال')) {
    return {
      coreGroups: ['group-sales', 'group-purchases', 'group-products', 'group-contacts', 'group-expenses', 'group-accounts'],
      essentialModules: ['maintenance', 'installments'],
      summaryAr: 'تم عرض إلزاميات الموبايلات ومراكز الصيانة فقط: المبيعات والضمان، المخزون والسيريال، العملاء والموردين، الصيانة، والتقسيط.',
    };
  }

  if (s.includes('سياح') || s.includes('سفر')) {
    return {
      coreGroups: ['group-sales', 'group-contacts', 'group-expenses', 'group-users', 'group-accounts', 'group-settings'],
      essentialModules: ['hotels', 'bookings', 'multi-currency', 'hr'],
      summaryAr: 'تم عرض إلزاميات مكاتب السياحة والسفر فقط: إدارة السياحة والفنادق (HMS)، الحجوزات والمواعيد، العملات المتعددة، المبيعات، الموظفين، والحسابات.',
    };
  }

  if (s.includes('فندق') || s.includes('شقق') || s.includes('ضياف')) {
    return {
      coreGroups: ['group-sales', 'group-contacts', 'group-expenses', 'group-users', 'group-accounts', 'group-settings'],
      essentialModules: ['hotels', 'bookings', 'hr', 'multi_printers'],
      summaryAr: 'تم عرض إلزاميات الفنادق والشقق المفروشة فقط: إدارة السياحة والفنادق (HMS)، الحجوزات، الغرف والأسعار، الموظفين، والحسابات.',
    };
  }

  if (s.includes('صالون') || s.includes('تجميل') || s.includes('كوافير') || s.includes('مكياج') || s.includes('حلاق')) {
    return {
      coreGroups: ['group-sales', 'group-products', 'group-contacts', 'group-expenses', 'group-users', 'group-accounts', 'group-settings'],
      essentialModules: ['salons', 'bookings', 'hr', 'treasury', 'multi_printers'],
      summaryAr: 'تم عرض إلزاميات الكوافيرات ومستلزماتها والصالونات: حجوزات الكراسي، كاشير الخدمات والمستلزمات، مخزون الصبغات ومنتجات التجميل، باقات العرائس، وعمولات المتخصصين.',
    };
  }

  if (s.includes('جيم') || s.includes('نادي') || s.includes('رياض') || s.includes('حجز')) {
    return {
      coreGroups: ['group-sales', 'group-contacts', 'group-expenses', 'group-users', 'group-accounts', 'group-settings'],
      essentialModules: ['gym', 'bookings', 'hr'],
      summaryAr: 'تم عرض إلزاميات الأندية الرياضية والجيم فقط: إدارة الجيم والأعضاء والقياسات الصحية والاشتراكات والفصول، الحضور، الحجوزات، والموظفين.',
    };
  }

  if (s.includes('شمس') || s.includes('طاق') || s.includes('كهرب') || s.includes('بطار')) {
    return {
      coreGroups: ['group-sales', 'group-purchases', 'group-products', 'group-expenses', 'group-contacts', 'group-users', 'group-accounts', 'group-reports', 'group-settings'],
      essentialModules: ['solar', 'projects', 'maintenance', 'installments', 'treasury', 'assets', 'hr'],
      summaryAr: 'تم عرض إلزاميات الطاقة الشمسية والتشغيل والصيانة: حاسبة الأحمال، المعاينات وعقود التركيب، الصيانة والضمانات، مراقبة الإنتاجية، المخزون، الأقساط، الخزينة، والمشاريع.',
    };
  }

  if (s.includes('عقار') || s.includes('مقاول') || s.includes('استثمار')) {
    return {
      coreGroups: ['group-sales', 'group-purchases', 'group-expenses', 'group-contacts', 'group-users', 'group-accounts', 'group-reports', 'group-settings'],
      essentialModules: ['realestate', 'projects', 'installments', 'treasury', 'crm', 'assets', 'hr'],
      summaryAr: 'تم عرض إلزاميات الاستثمار العقاري والمقاولات: نظام العقارات الكامل، المشاريع، التقسيط، الخزينة، العملاء، الأصول، والرواتب.',
    };
  }

  if (s.includes('تصنيع') || s.includes('مصنع') || s.includes('ورش') || s.includes('أثاث') || s.includes('اثاث')) {
    return {
      coreGroups: ['group-sales', 'group-purchases', 'group-products', 'group-contacts', 'group-expenses', 'group-accounts', 'group-settings'],
      essentialModules: ['manufacturing', 'assets', 'hr', 'multi_branches'],
      summaryAr: 'تم عرض إلزاميات المصانع وورش التصنيع وخطوط الإنتاج فقط: التصنيع وخطوط الإنتاج (BOM)، المواد الخام والصلاحية والمقاسات، الأصول، الرواتب، والحسابات.',
    };
  }

  if (s.includes('ملابس') || s.includes('أحذية') || s.includes('موض') || s.includes('متجر')) {
    return {
      coreGroups: ['group-sales', 'group-purchases', 'group-products', 'group-contacts', 'group-accounts', 'group-reports'],
      essentialModules: ['ecommerce', 'multi_branches', 'multi_printers'],
      summaryAr: 'تم عرض إلزاميات متاجر الملابس والتجزئة فقط: الكاشير، المتجر الإلكتروني، الأصناف والباركود، المشتريات، والفروع.',
    };
  }

  // Default: Wholesale / Retail / General Commerce
  return {
    coreGroups: ['group-sales', 'group-purchases', 'group-products', 'group-contacts', 'group-expenses', 'group-accounts', 'group-reports'],
    essentialModules: ['installments', 'zatca', 'multi_branches'],
    summaryAr: 'تم عرض إلزاميات نشاطك التجاري: المبيعات، المشتريات، المخزون، العملاء والموردين، المصاريف، الحسابات، والتقارير.',
  };
}
