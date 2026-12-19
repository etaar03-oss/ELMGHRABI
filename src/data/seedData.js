export const SUPER_ADMIN_EMAILS = [
  'etaar03@gmail.com',
  'mostafaz89970@gmail.com',
  'admin@elmghrabi.com',
  'demo@elmghrabi.com',
];

export const CURRENCIES = [
  { code: 'EGP', symbol: 'ج.م', nameAr: 'جنيه مصري', nameEn: 'Egyptian Pound', rateFromUsd: 50 },
  { code: 'SAR', symbol: 'ر.س', nameAr: 'ريال سعودي', nameEn: 'Saudi Riyal', rateFromUsd: 3.75 },
  { code: 'USD', symbol: '$', nameAr: 'دولار أمريكي', nameEn: 'US Dollar', rateFromUsd: 1 },
  { code: 'AED', symbol: 'د.إ', nameAr: 'درهم إماراتي', nameEn: 'UAE Dirham', rateFromUsd: 3.67 },
  { code: 'KWD', symbol: 'د.ك', nameAr: 'دينار كويتي', nameEn: 'Kuwaiti Dinar', rateFromUsd: 0.31 },
  { code: 'QAR', symbol: 'ر.ق', nameAr: 'ريال قطري', nameEn: 'Qatari Riyal', rateFromUsd: 3.64 },
  { code: 'JOD', symbol: 'د.أ', nameAr: 'دينار أردني', nameEn: 'Jordanian Dinar', rateFromUsd: 0.71 },
  { code: 'BHD', symbol: 'د.ب', nameAr: 'دينار بحريني', nameEn: 'Bahraini Dinar', rateFromUsd: 0.38 },
  { code: 'OMR', symbol: 'ر.ع', nameAr: 'ريال عماني', nameEn: 'Omani Rial', rateFromUsd: 0.38 },
  { code: 'IQD', symbol: 'د.ع', nameAr: 'دينار عراقي', nameEn: 'Iraqi Dinar', rateFromUsd: 1310 },
  { code: 'ILS', symbol: '₪', nameAr: 'شيكل', nameEn: 'Shekel', rateFromUsd: 3.7 },
];

export const DEFAULT_SETTINGS = {
  businessName: 'المغربي | ELMGHRABI',
  ownerName: 'مصطفى المغربي',
  email: 'admin@elmghrabi.com',
  phone: '+201124158545',
  country: 'مصر',
  currency: 'EGP',
  vatRate: 14,
  taxNumber: '310-482-915',
  branchName: 'الفرع الرئيسي (BL0001)',
  address: 'القاهرة — جمهورية مصر العربية',
  invoiceFooter: 'شكراً لتعاملكم مع ELMGHRABI — نتطلع لخدمتكم دائماً',
  subscription: {
    planId: 'growth',
    planName: 'باقة النمو (Growth)',
    status: 'active', // 'active' | 'trial' | 'expired' | 'suspended'
    billingCycle: 'annual',
    startDate: '2026-12-01',
    endDate: '2027-12-01',
    maxBranches: 3,
    maxUsers: 5,
    maxPos: 3,
    enabledModules: ['installments', 'zatca'],
  },
};

export const SEED_PRODUCTS = [
  { id: 'prod-1', name: 'جهاز كاشير شاشة لمس 15 بوصة', sku: 'POS-1501', category: 'أجهزة الكاشير', costPrice: 8500, salePrice: 11200, stock: 14, minStock: 4, warehouse: 'المخزن الرئيسي' },
  { id: 'prod-2', name: 'طابعة فواتير حرارية 80mm USB+LAN', sku: 'PRT-8022', category: 'ملحقات الكاشير', costPrice: 1450, salePrice: 2100, stock: 26, minStock: 6, warehouse: 'المخزن الرئيسي' },
  { id: 'prod-3', name: 'قارئ باركود لاسلكي 2D', sku: 'SCN-2090', category: 'ملحقات الكاشير', costPrice: 920, salePrice: 1400, stock: 3, minStock: 5, warehouse: 'المخزن الرئيسي' },
  { id: 'prod-4', name: 'درج نقدية معدني 5 خانات', sku: 'DRW-500', category: 'ملحقات الكاشير', costPrice: 1100, salePrice: 1650, stock: 19, minStock: 5, warehouse: 'فرع المعادي' },
  { id: 'prod-5', name: 'رول ورق حراري 80×80 (كرتونة 50 رول)', sku: 'PPR-8050', category: 'مستهلكات', costPrice: 680, salePrice: 950, stock: 42, minStock: 10, warehouse: 'المخزن الرئيسي' },
  { id: 'prod-6', name: 'طابعة باركود حرارية XPrinter', sku: 'BCP-365', category: 'أجهزة الكاشير', costPrice: 1750, salePrice: 2450, stock: 2, minStock: 4, warehouse: 'المخزن الرئيسي' },
  { id: 'prod-7', name: 'اشتراك نظام المغربي كلاود السنوي', sku: 'SUB-YR01', category: 'خدمات برمجية', costPrice: 0, salePrice: 4500, stock: 999, minStock: 0, warehouse: 'سحابي' },
  { id: 'prod-8', name: 'خدمة تركيب وتدريب ميداني', sku: 'SRV-TR01', category: 'خدمات برمجية', costPrice: 400, salePrice: 1200, stock: 999, minStock: 0, warehouse: 'سحابي' },
];

export const SEED_CONTACTS = [
  { id: 'cnt-1', type: 'customer', name: 'سوبر ماركت النور الحديث', phone: '201012345678', email: 'alnour@example.com', taxNumber: '402-119-830', balance: 2400, city: 'القاهرة' },
  { id: 'cnt-2', type: 'customer', name: 'مطعم وكافيه الأصالة', phone: '201122334455', email: 'asala@example.com', taxNumber: '519-204-771', balance: 0, city: 'الجيزة' },
  { id: 'cnt-3', type: 'customer', name: 'صيدليات الشفاء المتحدة', phone: '201298765432', email: 'shifa@example.com', taxNumber: '388-650-112', balance: 5600, city: 'الإسكندرية' },
  { id: 'cnt-4', type: 'supplier', name: 'شركة الدلتا لتقنيات الكاشير', phone: '201099887766', email: 'delta-pos@example.com', taxNumber: '200-918-445', balance: -8500, city: 'القاهرة' },
  { id: 'cnt-5', type: 'supplier', name: 'المتحدة للورق الحراري والمستلزمات', phone: '201555443322', email: 'united-paper@example.com', taxNumber: '611-302-994', balance: 0, city: 'العاشر من رمضان' },
];

export const SEED_INVOICES = [
  {
    id: 'inv-1001', invoiceNumber: 'ELM-2026-1001', date: '2026-12-10', customerId: 'cnt-1', customerName: 'سوبر ماركت النور الحديث',
    items: [{ productId: 'prod-1', name: 'جهاز كاشير شاشة لمس 15 بوصة', qty: 1, price: 11200 }, { productId: 'prod-2', name: 'طابعة فواتير حرارية 80mm USB+LAN', qty: 1, price: 2100 }],
    subtotal: 13300, discount: 300, vatAmount: 1820, total: 14820, paidAmount: 14820, paymentMethod: 'تحويل بنكي', status: 'paid',
  },
  {
    id: 'inv-1002', invoiceNumber: 'ELM-2026-1002', date: '2026-12-12', customerId: 'cnt-2', customerName: 'مطعم وكافيه الأصالة',
    items: [{ productId: 'prod-7', name: 'اشتراك نظام المغربي كلاود السنوي', qty: 1, price: 4500 }, { productId: 'prod-8', name: 'خدمة تركيب وتدريب ميداني', qty: 1, price: 1200 }],
    subtotal: 5700, discount: 0, vatAmount: 798, total: 6498, paidAmount: 6498, paymentMethod: 'نقدي', status: 'paid',
  },
  {
    id: 'inv-1003', invoiceNumber: 'ELM-2026-1003', date: '2026-12-15', customerId: 'cnt-3', customerName: 'صيدليات الشفاء المتحدة',
    items: [{ productId: 'prod-3', name: 'قارئ باركود لاسلكي 2D', qty: 2, price: 1400 }, { productId: 'prod-5', name: 'رول ورق حراري 80×80 (كرتونة 50 رول)', qty: 4, price: 950 }],
    subtotal: 6600, discount: 200, vatAmount: 896, total: 7296, paidAmount: 4000, paymentMethod: 'آجل', status: 'partial',
  },
];

export const SEED_PURCHASES = [
  { id: 'pur-201', reference: 'PUR-2026-201', date: '2026-12-08', supplierName: 'شركة الدلتا لتقنيات الكاشير', productId: 'prod-1', productName: 'جهاز كاشير شاشة لمس 15 بوصة', qty: 3, unitCost: 8500, total: 25500, paidAmount: 17000, status: 'partial' },
  { id: 'pur-202', reference: 'PUR-2026-202', date: '2026-12-11', supplierName: 'المتحدة للورق الحراري والمستلزمات', productId: 'prod-5', productName: 'رول ورق حراري 80×80 (كرتونة 50 رول)', qty: 10, unitCost: 680, total: 6800, paidAmount: 6800, status: 'paid' },
];

export const SEED_EXPENSES = [
  { id: 'exp-1', date: '2026-12-05', category: 'إيجار ومرافق', description: 'إيجار المكتب الرئيسي لشهر ديسمبر', amount: 4500, paymentMethod: 'تحويل بنكي' },
  { id: 'exp-2', date: '2026-12-09', category: 'تسويق وإعلانات', description: 'حملة إعلانات ممولة لمنصة ELMGHRABI', amount: 1850, paymentMethod: 'بطاقة' },
  { id: 'exp-3', date: '2026-12-15', category: 'شحن وتوصيل', description: 'شحن أجهزة كاشير لعملاء الإسكندرية', amount: 420, paymentMethod: 'نقدي' },
];

export const SEED_CHECKS = [
  { id: 'chk-1', checkNumber: 'CHK-884210', type: 'incoming', partyName: 'صيدليات الشفاء المتحدة', bank: 'البنك التجاري الدولي CIB', dueDate: '2026-12-28', amount: 3296, status: 'pending' },
  { id: 'chk-2', checkNumber: 'CHK-551902', type: 'outgoing', partyName: 'شركة الدلتا لتقنيات الكاشير', bank: 'البنك الأهلي المصري', dueDate: '2026-12-25', amount: 8500, status: 'pending' },
  { id: 'chk-3', checkNumber: 'CHK-771004', type: 'incoming', partyName: 'سوبر ماركت النور الحديث', bank: 'بنك مصر', dueDate: '2026-12-01', amount: 6000, status: 'cleared' },
];

export const PRICING_PLANS = [
  {
    id: 'basic',
    nameAr: 'الخطة الأساسية (Basic)',
    nameEn: 'Basic',
    monthlyUsd: 29,
    annualUsd: 249,
    maxBranches: 1,
    maxUsers: 3,
    maxPos: 1,
    allowedModules: ['zatca', 'emenu', 'assets', 'manufacturing', 'bookings'],
    popular: false,
    featuresAr: [
      'فرع واحد ومخزن واحد',
      'حتى 3 مستخدمين و 1 نقطة بيع (POS)',
      'إدارة الأصول والإهلاك والتصنيع (BOM)',
      'كاتالوج إلكتروني (المنيو) وإدارة الحجوزات',
      'الفاتورة الإلكترونية مع QR Code',
      'إدارة المخزون والباركود والجرد والرفوف',
      'إدارة الشيكات والشركاء والملكية',
      'نسخ احتياطي سحابي فوري على Firebase',
    ],
  },
  {
    id: 'growth',
    nameAr: 'خطة النمو (Growth)',
    nameEn: 'Growth',
    monthlyUsd: 39,
    annualUsd: 349,
    maxBranches: 3,
    maxUsers: 5,
    maxPos: 3,
    allowedModules: ['zatca', 'emenu', 'assets', 'manufacturing', 'bookings', 'hr', 'installments', 'maintenance', 'multi_branches', 'multi_printers', 'tasks'],
    popular: true,
    featuresAr: [
      'حتى 3 فروع ومخازن',
      'حتى 5 مستخدمين و 3 نقاط بيع (POS)',
      'كل مزايا الخطة الأساسية + التصنيع والحجوزات',
      'إدارة الموظفين والرواتب والحضور (HR)',
      'إدارة الصيانة والأقساط والمهام والطابعات المتعددة',
      'دعم فني أولوية على مدار الساعة',
    ],
  },
  {
    id: 'expansion',
    nameAr: 'خطة التوسع (Expansion)',
    nameEn: 'Expansion',
    monthlyUsd: 59,
    annualUsd: 549,
    maxBranches: 7,
    maxUsers: 15,
    maxPos: 7,
    allowedModules: [
      'ecommerce',
      'multi-currency',
      'installments',
      'bookings',
      'emenu',
      'hr',
      'crm',
      'assets',
      'manufacturing',
      'zatca',
      'maintenance',
      'hotels',
      'tasks',
      'projects',
      'api',
      'multi_branches',
      'multi_printers',
      'treasury',
      'realestate',
      'solar',
    ],
    popular: false,
    featuresAr: [
      'حتى 7 فروع ومخازن',
      'حتى 15 مستخدم و 7 نقاط بيع (POS)',
      'تعدد العملات والأقساط والشيكات',
      'إدارة الموارد البشرية والمشاريع و CRM',
      'متجر إلكتروني متزامن مع المخزون',
      'الخزينة وتقرير مستحقات وتصفية الموظفين',
      'إدارة العقارات والاستثمار العقاري وربطها بالخزينة والأرباح',
      'إدارة أنظمة الطاقة الشمسية وحاسبة الأحمال والتركيبات والصيانة',
      'صلاحيات متقدمة ومراجعة شاملة',
    ],
  },
];

export const MARKETPLACE_MODULES = [
  { id: 'ecommerce', nameAr: 'المتجر الإلكتروني (متجر المغربي)', priceUsd: 15, category: 'مبيعات', desc: 'متجر إلكتروني متكامل ومتزامن لحظياً مع المخزون ونقطة البيع.', icon: '🛍️' },
  { id: 'multi-currency', nameAr: 'العملات المتعددة', priceUsd: 10, category: 'مالية', desc: 'إصدار فواتير وتحصيل دفعات بأكثر من عملة مع تحديث أسعار الصرف.', icon: '💱' },
  { id: 'installments', nameAr: 'إدارة التقسيط والأقساط', priceUsd: 12, category: 'مالية', desc: 'جدولة الأقساط الشهرية وتنبيهات الاستحقاق التلقائية للعملاء.', icon: '📅' },
  { id: 'emenu', nameAr: 'المنيو الإلكتروني (QR Menu)', priceUsd: 10, category: 'مطاعم', desc: 'منيو QR تفاعلي للمطاعم والكافيهات واستقبال الطلبات مباشرة.', icon: '📱' },
  { id: 'hr', nameAr: 'شؤون الموظفين والرواتب والقبض والسلف والحضور (HR)', priceUsd: 15, category: 'إدارة', desc: 'إدارة الموظفين، الرواتب، القبض، السلف، الحوافز والخصومات، الحضور والانصراف، الغياب والإجازات.', icon: '👥' },
  { id: 'bookings', nameAr: 'إدارة الحجوزات والتقويم والطلبيات', priceUsd: 12, category: 'تشغيل', desc: 'نظام الحجوزات الكامل (5 تبويبات، 8 مؤشرات، تقويم تفاعلي، طلبيات وفواتير الحجوزات).', icon: '📆' },
  { id: 'gym', nameAr: 'إدارة الجيم والاشتراكات (Gym)', priceUsd: 12, category: 'خدمات', desc: 'إدارة أعضاء الجيم، قياسات الصحة والأنظمة الغذائية، الباقات والاشتراكات، الفصول، وتسجيل الحضور اليومي.', icon: '🏋️' },
  { id: 'crm', nameAr: 'إدارة علاقات العملاء (CRM)', priceUsd: 12, category: 'مبيعات', desc: 'متابعة العملاء المحتملين، الحملات التسويقية، وسجل المكالمات.', icon: '🤝' },
  { id: 'assets', nameAr: 'إدارة الأصول والإهلاك', priceUsd: 10, category: 'مالية', desc: 'تتبع الأصول الثابتة للشركة وحساب الإهلاك السنوي تلقائياً.', icon: '🏢' },
  { id: 'manufacturing', nameAr: 'إدارة التصنيع وخطوط الإنتاج (BOM)', priceUsd: 10, category: 'مخزون', desc: 'إدارة المواد الخام ووصفات التصنيع، أوامر الإنتاج، مراحل الورشة، وتكلفة المنتج النهائي.', icon: '⚙️' },
  { id: 'zatca', nameAr: 'الربط مع الفاتورة الإلكترونية (ZATCA)', priceUsd: 15, category: 'ضرائب', desc: 'توليد رموز QR مشفرة ومتوافقة مع متطلبات المرحلة الثانية.', icon: '🧾' },
  { id: 'maintenance', nameAr: 'إدارة قسم الصيانة والخدمات (Repair)', priceUsd: 10, category: 'خدمات', desc: 'إدارة طلبات الصيانة، السيريال نمبر، حالات الاستلام والتسليم، وربطها بفواتير العملاء.', icon: '🔧' },
  { id: 'hotels', nameAr: 'إدارة السياحة والفنادق (HMS)', priceUsd: 15, category: 'سياحة', desc: 'إدارة الغرف والأجنحة، الحجوزات والتقويم، النزلاء، الإضافات، القسائم، وتقارير الإشغال.', icon: '🏨' },
  { id: 'tasks', nameAr: 'إدارة المهام والأرشيف والتذكير (TM)', priceUsd: 10, category: 'إدارة', desc: 'إدارة المهام اليومية، تعيين الموظفين والأولويات، الأرشيف، الملاحظات، والتذكيرات.', icon: '✅' },
  { id: 'projects', nameAr: 'إدارة المشاريع وفرق العمل (PM)', priceUsd: 15, category: 'إدارة', desc: 'تنظيم المشاريع، عرض القائمة والتقدم (Kanban)، مهام الفريق، فئات المشاريع، والتقارير.', icon: '📁' },
  { id: 'api', nameAr: 'الربط البرمجي (API Integration)', priceUsd: 15, category: 'تقني', desc: 'ربط ELMGHRABI مع متاجرك وتطبيقاتك الخارجية عبر REST API.', icon: '🔌' },
  { id: 'multi_branches', nameAr: 'إضافة وإدارة الفروع والمخازن المتعددة', priceUsd: 10, category: 'نظام', desc: 'إضافة فروع ومخازن متعددة مع إعدادات الفاتورة وطرق الدفع والحسابات لكل فرع.', icon: '🏢' },
  { id: 'multi_printers', nameAr: 'إدارة الطابعات المتعددة (كاشير / مطبخ / شبكة)', priceUsd: 10, category: 'نظام', desc: 'توصيل وإدارة عدة طابعات إيصالات حرارية (Network / Windows / Linux) مع اختيار الطابعة عند الطباعة.', icon: '🖨️' },
  { id: 'treasury', nameAr: 'الخزينة وتوريدات وتصفية الموظفين', priceUsd: 15, category: 'مالية', desc: 'صفحة الخزينة، ربط التوريدات، تقرير المبالغ المستحق توريدها لكل موظف حسب الفرع، وتصفية عهدة وتوريدات الموظفين.', icon: '🏦' },
  { id: 'realestate', nameAr: 'إدارة العقارات والاستثمار العقاري (Real Estate)', priceUsd: 20, category: 'عقارات', desc: 'إدارة المشاريع والوحدات العقارية، عقود البيع والإيجار، التحصيل والأقساط، الوسطاء والعمولات، الصيانة، والربط الكامل مع الخزينة والربح والخسارة.', icon: '🏘️' },
  { id: 'solar', nameAr: 'إدارة أنظمة الطاقة الشمسية (Solar Energy Pro)', priceUsd: 22, category: 'طاقة', desc: 'حاسبة الأحمال الشمسية الهندسية، المعاينات الفنية، عقود التوريد والتركيب وسحب المخزون، الضمانات والسيريال، مراقبة الإنتاجية (kWh/ROI)، والربط الكامل مع الخزينة والأقساط والربح والخسارة.', icon: '☀️' },
];

export const SEED_TENANTS = [
  {
    id: 'tenant-1',
    businessName: 'المغربي للتجارة والأنظمة',
    ownerName: 'مصطفى المغربي',
    email: 'etaar03@gmail.com',
    phone: '+201000000000',
    country: 'مصر',
    currency: 'EGP',
    subscription: {
      planId: 'expansion',
      planName: 'خطة التوسع (Expansion)',
      status: 'active',
      billingCycle: 'annual',
      startDate: '2026-12-01',
      endDate: '2027-12-01',
      maxBranches: 7,
      maxUsers: 15,
      maxPos: 7,
      enabledModules: ['ecommerce', 'zatca', 'hr', 'crm'],
    },
  },
  {
    id: 'tenant-2',
    businessName: 'سوبر ماركت النور الحديث',
    ownerName: 'أحمد محمود',
    email: 'alnour.market@example.com',
    phone: '+201012345678',
    country: 'مصر',
    currency: 'EGP',
    subscription: {
      planId: 'growth',
      planName: 'خطة النمو (Growth)',
      status: 'active',
      billingCycle: 'monthly',
      startDate: '2026-12-01',
      endDate: '2027-01-01',
      maxBranches: 3,
      maxUsers: 5,
      maxPos: 3,
      enabledModules: ['zatca'],
    },
  },
  {
    id: 'tenant-3',
    businessName: 'مطعم وكافيه الأصالة',
    ownerName: 'خالد العتيبي',
    email: 'asala.cafe@example.com',
    phone: '+966551234567',
    country: 'السعودية',
    currency: 'SAR',
    subscription: {
      planId: 'basic',
      planName: 'الخطة الأساسية (Basic)',
      status: 'trial',
      billingCycle: 'monthly',
      startDate: '2026-12-10',
      endDate: '2026-12-24',
      maxBranches: 1,
      maxUsers: 3,
      maxPos: 1,
      enabledModules: ['emenu'],
    },
  },
];

export const SEED_SUBSCRIPTION_REQUESTS = [
  {
    id: 'req-101',
    tenantId: 'tenant-3',
    businessName: 'مطعم وكافيه الأصالة',
    email: 'asala.cafe@example.com',
    requestedPlanId: 'growth',
    requestedPlanName: 'خطة النمو (Growth)',
    billingCycle: 'annual',
    amountUsd: 349,
    paymentNote: 'تحويل بنكي — مرجع #88412',
    date: '2026-12-15',
    status: 'pending',
  },
];

export const SECTORS_DATA = [
  { name: 'تجارة الجملة والتجزئة', cat: 'commercial', icon: '🏪' },
  { name: 'السوبر ماركت والبقالة', cat: 'commercial', icon: '🛒' },
  { name: 'الصيدليات والمستلزمات الطبية', cat: 'commercial', icon: '💊' },
  { name: 'الأجهزة الكهربائية والمنزلية', cat: 'commercial', icon: '📺' },
  { name: 'الموبايلات والإلكترونيات (سيريال وضمان)', cat: 'commercial', icon: '📱' },
  { name: 'الملابس والأحذية والموضة', cat: 'commercial', icon: '👕' },
  { name: 'قطع غيار السيارات', cat: 'commercial', icon: '🚗' },
  { name: 'مواد البناء والحدائد', cat: 'commercial', icon: '🧱' },
  { name: 'المطاعم والكافيهات', cat: 'hospitality', icon: '☕' },
  { name: 'الوجبات السريعة والمخابز', cat: 'hospitality', icon: '🥐' },
  { name: 'الفنادق والشقق المفروشة', cat: 'hospitality', icon: '🏨' },
  { name: 'مكاتب السياحة والسفر', cat: 'hospitality', icon: '✈️' },
  { name: 'مراكز الصيانة والدعم الفني', cat: 'services', icon: '🔧' },
  { name: 'الأندية الرياضية (الجيم)', cat: 'services', icon: '🏋️' },
  { name: 'الصالونات ومراكز التجميل', cat: 'services', icon: '💇' },
  { name: 'مراكز التدريب والتعليم', cat: 'services', icon: '🎓' },
  { name: 'شركات البرمجيات والتسويق', cat: 'services', icon: '💻' },
  { name: 'مصانع الأغذية والملابس والأثاث', cat: 'industrial', icon: '🏭' },
  { name: 'ورش التصنيع وخطوط الإنتاج (BOM)', cat: 'industrial', icon: '⚙️' },
  { name: 'المقاولات والاستثمار العقاري', cat: 'projects', icon: '🏗️' },
  { name: 'المكاتب الهندسية والتصميم الداخلي', cat: 'projects', icon: '📐' },
  { name: 'الطاقة الشمسية والتشغيل والصيانة', cat: 'projects', icon: '☀️' },
];

export const FAQ_ITEMS = [
  {
    q: 'هل نظام ELMGHRABI متوافق مع الفاتورة الإلكترونية والضرائب؟',
    a: 'نعم، يدعم النظام حساب ضريبة القيمة المضافة بشكل مرن مع توليد رمز QR فوري على كل فاتورة مبيعات وطباعة حرارية أو A4.',
  },
  {
    q: 'هل أحتاج إلى خبرة محاسبية مسبقة للعمل على النظام؟',
    a: 'لا على الإطلاق؛ صُمم ELMGHRABI بواجهة عربية سهلة وواضحة ("هتفهمه من أول نظرة") بحيث يمكن لأي موظف مبيعات أو صاحب مشروع العمل عليه خلال دقائق.',
  },
  {
    q: 'أين تُحفظ بياناتي وهل هي آمنة ومستقلة تماماً؟',
    a: 'تُحفظ بياناتك في قاعدة بيانات Firebase Cloud Firestore الخاصة بك مع قواعد أمان معزولة لكل مستخدم، ولوحة تحكم شاملة للمدير العام لإدارة الاشتراكات.',
  },
  {
    q: 'هل يمكنني تجربة النظام قبل الاشتراك؟',
    a: 'نعم! يمكنك الدخول فوراً عبر زر "الدخول التجريبي" واستكشاف نقطة البيع والمخزون والتقارير ببيانات جاهزة، أو إنشاء حسابك الخاص مباشرة.',
  },
];
