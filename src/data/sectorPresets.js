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
      coreGroups: ['group-sales', 'group-products', 'group-expenses', 'group-accounts', 'group-settings'],
      essentialModules: ['emenu', 'bookings', 'multi_printers'],
      summaryAr: 'تم عرض إلزاميات المطاعم والكافيهات فقط: الكاشير والمبيعات، الأصناف، المصاريف، الحسابات، المنيو الإلكتروني، الحجوزات، وطابعات المطبخ والكاشير.',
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

  if (s.includes('صالون') || s.includes('تجميل') || s.includes('كوافير')) {
    return {
      coreGroups: ['group-sales', 'group-contacts', 'group-expenses', 'group-users', 'group-accounts', 'group-settings'],
      essentialModules: ['bookings', 'hr', 'multi_printers'],
      summaryAr: 'تم عرض إلزاميات الصالونات ومراكز التجميل فقط: حجوزات المواعيد والكراسي وطاقم الخدمة، الكاشير والخدمات الإضافية، الموظفين والعمولات، والحسابات.',
    };
  }

  if (s.includes('جيم') || s.includes('نادي') || s.includes('حجز')) {
    return {
      coreGroups: ['group-sales', 'group-contacts', 'group-expenses', 'group-users', 'group-accounts'],
      essentialModules: ['bookings', 'hr', 'installments'],
      summaryAr: 'تم عرض إلزاميات الأندية والاشتراكات فقط: الحجوزات والاشتراكات، المبيعات، العملاء، الموظفين والرواتب، والحسابات.',
    };
  }

  if (s.includes('تصنيع') || s.includes('مصنع') || s.includes('ورش') || s.includes('مقاول') || s.includes('أثاث') || s.includes('اثاث')) {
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
