// Automatic Smart Product Image Resolver
// Returns uploaded product image if present; otherwise parses the product name (Arabic/English)
// and generates a tailored, crisp vector Data URL representing the named product.

function normalizeArabic(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

const IMAGE_ARCHETYPES = [
  {
    id: 'phone',
    keywords: ['موبايل', 'هاتف', 'جوال', 'ايفون', 'سامسونج', 'شاومي', 'اوبو', 'ريلمي', 'تابلت', 'ايباد', 'تليفون', 'iphone', 'mobile', 'phone', 'tablet', 'ipad', 'samsung'],
    bg1: '#eff6ff',
    bg2: '#dbeafe',
    accent: '#2563eb',
    dark: '#1e3a8a',
    tag: 'إلكترونيات وهواتف',
    artwork: (a, d) => `
      <rect x="118" y="28" width="84" height="144" rx="16" fill="${d}" stroke="#93c5fd" stroke-width="3"/>
      <rect x="125" y="40" width="70" height="114" rx="10" fill="url(#screenGrad)"/>
      <rect x="148" y="32" width="24" height="4" rx="2" fill="#93c5fd"/>
      <circle cx="160" cy="162" r="4" fill="#60a5fa"/>
      <circle cx="145" cy="78" r="14" fill="#ffffff" opacity="0.28"/>
      <path d="M135 128 L152 108 L166 122 L182 98" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    `,
  },
  {
    id: 'laptop',
    keywords: ['لابتوب', 'لاب توب', 'كمبيوتر', 'حاسوب', 'شاشه', 'ديل', 'اتش بي', 'لينوفو', 'ماك', 'laptop', 'computer', 'pc', 'macbook', 'monitor', 'dell', 'hp'],
    bg1: '#eef2ff',
    bg2: '#e0e7ff',
    accent: '#4f46e5',
    dark: '#1e1b4b',
    tag: 'أجهزة كمبيوتر',
    artwork: (a, d) => `
      <rect x="86" y="42" width="148" height="96" rx="10" fill="${d}" stroke="#a5b4fc" stroke-width="3"/>
      <rect x="94" y="50" width="132" height="80" rx="5" fill="#312e81"/>
      <path d="M108 112 L134 86 L154 102 L188 70" fill="none" stroke="#34d399" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M68 142 L252 142 L240 156 L80 156 Z" fill="#6366f1"/>
      <rect x="140" y="145" width="40" height="5" rx="2.5" fill="#e0e7ff"/>
    `,
  },
  {
    id: 'printer',
    keywords: ['طابعه', 'برنتر', 'اسكانر', 'حراريه', 'كاشير', 'باركود', 'رول', 'بوز', 'printer', 'pos', 'scanner', 'barcode', 'thermal', 'receipt'],
    bg1: '#ecfeff',
    bg2: '#cffafe',
    accent: '#0891b2',
    dark: '#164e63',
    tag: 'نقاط بيع وطابعات',
    artwork: (a, d) => `
      <rect x="108" y="34" width="104" height="44" rx="6" fill="#ffffff" stroke="#0891b2" stroke-width="3"/>
      <line x1="122" y1="48" x2="198" y2="48" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
      <line x1="122" y1="58" x2="178" y2="58" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
      <rect x="78" y="72" width="164" height="68" rx="14" fill="${d}"/>
      <rect x="96" y="114" width="128" height="36" rx="6" fill="#ffffff" stroke="#0891b2" stroke-width="2.5"/>
      <circle cx="220" cy="90" r="6" fill="#22c55e"/>
      <rect x="112" y="124" width="96" height="14" rx="3" fill="#e2e8f0"/>
    `,
  },
  {
    id: 'audio',
    keywords: ['سماعه', 'سماعات', 'ايربودز', 'سبيكر', 'ميكروفون', 'مايك', 'صوت', 'headphone', 'earbuds', 'airpods', 'speaker', 'mic'],
    bg1: '#faf5ff',
    bg2: '#f3e8ff',
    accent: '#9333ea',
    dark: '#3b0764',
    tag: 'صوتيات وسماعات',
    artwork: (a, d) => `
      <path d="M98 118 V96 C98 58 222 58 222 96 V118" fill="none" stroke="${d}" stroke-width="11" stroke-linecap="round"/>
      <rect x="82" y="102" width="28" height="52" rx="12" fill="${a}"/>
      <rect x="210" y="102" width="28" height="52" rx="12" fill="${a}"/>
      <rect x="90" y="110" width="12" height="36" rx="6" fill="#e9d5ff"/>
      <rect x="218" y="110" width="12" height="36" rx="6" fill="#e9d5ff"/>
    `,
  },
  {
    id: 'watch',
    keywords: ['ساعه', 'ساعات', 'ذكي', 'سمارت', 'رولكس', 'ذهب', 'خاتم', 'اسوره', 'سلسله', 'watch', 'smartwatch', 'gold', 'ring', 'jewelry'],
    bg1: '#fefce8',
    bg2: '#fef08a',
    accent: '#ca8a04',
    dark: '#713f12',
    tag: 'ساعات وإكسسوارات',
    artwork: (a, d) => `
      <rect x="138" y="24" width="44" height="36" rx="8" fill="${d}"/>
      <rect x="138" y="140" width="44" height="36" rx="8" fill="${d}"/>
      <circle cx="160" cy="100" r="46" fill="#ffffff" stroke="${a}" stroke-width="7"/>
      <circle cx="160" cy="100" r="35" fill="#fefce8"/>
      <path d="M160 100 V74 M160 100 L180 112" stroke="${d}" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="160" cy="100" r="4" fill="${a}"/>
    `,
  },
  {
    id: 'camera',
    keywords: ['كاميرا', 'تصوير', 'عدسه', 'فيديو', 'كانون', 'نيكون', 'camera', 'lens', 'canon', 'webcam'],
    bg1: '#f0f9ff',
    bg2: '#bae6fd',
    accent: '#0284c7',
    dark: '#0c4a6e',
    tag: 'كاميرات وتصوير',
    artwork: (a, d) => `
      <rect x="128" y="42" width="64" height="22" rx="8" fill="${d}"/>
      <rect x="76" y="56" width="168" height="104" rx="18" fill="${a}"/>
      <circle cx="160" cy="108" r="36" fill="${d}" stroke="#e0f2fe" stroke-width="5"/>
      <circle cx="160" cy="108" r="20" fill="#0369a1"/>
      <circle cx="151" cy="99" r="6" fill="#ffffff" opacity="0.7"/>
      <circle cx="216" cy="76" r="6" fill="#fde047"/>
    `,
  },
  {
    id: 'accessory',
    keywords: ['شاحن', 'كابل', 'وصله', 'بطاريه', 'باور', 'فلاشه', 'ماوس', 'فاره', 'كيبورد', 'لوحه', 'راوتر', 'usb', 'charger', 'cable', 'mouse', 'keyboard', 'router'],
    bg1: '#f1f5f9',
    bg2: '#e2e8f0',
    accent: '#0f766e',
    dark: '#134e4a',
    tag: 'ملحقات وتقنية',
    artwork: (a, d) => `
      <rect x="116" y="54" width="88" height="96" rx="18" fill="${d}"/>
      <rect x="134" y="34" width="16" height="22" rx="3" fill="#94a3b8"/>
      <rect x="170" y="34" width="16" height="22" rx="3" fill="#94a3b8"/>
      <path d="M164 76 L146 104 H162 L154 130 L178 98 H160 Z" fill="#fde047"/>
    `,
  },
  {
    id: 'perfume',
    keywords: ['عطر', 'عطور', 'برفان', 'بيرفيوم', 'مسك', 'عود', 'كريم', 'شامبو', 'بلسم', 'مكياج', 'سيروم', 'لوشن', 'صابون', 'غسول', 'perfume', 'cream', 'shampoo', 'cosmetic'],
    bg1: '#fdf2f8',
    bg2: '#fbcfe8',
    accent: '#db2777',
    dark: '#831843',
    tag: 'عطور وتجميل',
    artwork: (a, d) => `
      <rect x="142" y="30" width="36" height="24" rx="6" fill="${d}"/>
      <rect x="149" y="54" width="22" height="14" fill="#f9a8d4"/>
      <rect x="108" y="68" width="104" height="96" rx="22" fill="${a}" stroke="#ffffff" stroke-width="4"/>
      <rect x="128" y="92" width="64" height="48" rx="10" fill="#ffffff" opacity="0.88"/>
      <circle cx="160" cy="116" r="12" fill="${a}" opacity="0.35"/>
    `,
  },
  {
    id: 'clothing',
    keywords: ['قميص', 'تيشيرت', 'بنطلون', 'فستان', 'عبايه', 'جاكيت', 'هودي', 'سويت', 'شورت', 'ملابس', 'طقم', 'بدله', 'بيجامه', 'حجاب', 'طرحه', 'جلباب', 'shirt', 'tshirt', 'dress', 'jacket', 'jeans'],
    bg1: '#f0fdf4',
    bg2: '#dcfce7',
    accent: '#16a34a',
    dark: '#14532d',
    tag: 'أزياء وملابس',
    artwork: (a, d) => `
      <path d="M124 44 L92 64 L76 94 L104 108 L112 90 V162 H208 V90 L216 108 L244 94 L228 64 L196 44 C188 58 174 64 160 64 C146 64 132 58 124 44 Z" fill="${a}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M138 48 C144 58 176 58 182 48" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    `,
  },
  {
    id: 'shoes',
    keywords: ['حذاء', 'كوتشي', 'جزمه', 'شبشب', 'صندل', 'بوت', 'سنيكرز', 'شنطه', 'حقيبه', 'شنط', 'shoe', 'sneaker', 'bag', 'handbag', 'backpack'],
    bg1: '#fff7ed',
    bg2: '#fed7aa',
    accent: '#ea580c',
    dark: '#7c2d12',
    tag: 'أحذية وحقائب',
    artwork: (a, d) => `
      <path d="M84 126 C84 104 102 82 126 70 L146 96 L194 102 C218 106 236 118 236 136 V148 H84 Z" fill="${a}"/>
      <rect x="82" y="142" width="156" height="16" rx="8" fill="#ffffff" stroke="${d}" stroke-width="3"/>
      <line x1="142" y1="88" x2="156" y2="80" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
      <line x1="154" y1="95" x2="168" y2="87" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
    `,
  },
  {
    id: 'coffee',
    keywords: ['قهوه', 'اسبريسو', 'لاتيه', 'كابتشينو', 'نسكافيه', 'شاي', 'كرك', 'موكا', 'تركي', 'بن', 'coffee', 'espresso', 'latte', 'tea', 'cafe'],
    bg1: '#fef3c7',
    bg2: '#fde68a',
    accent: '#b45309',
    dark: '#451a03',
    tag: 'مشروبات ساخنة وبن',
    artwork: (a, d) => `
      <path d="M134 42 C130 32 140 24 136 18 M160 40 C156 30 166 22 162 16 M186 42 C182 32 192 24 188 18" fill="none" stroke="#d97706" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M104 62 H210 V112 C210 142 186 154 157 154 C128 154 104 142 104 112 Z" fill="${d}"/>
      <path d="M210 74 H226 C238 74 242 106 226 112 H210" fill="none" stroke="${d}" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="157" cy="158" rx="68" ry="10" fill="#b45309" opacity="0.3"/>
      <ellipse cx="157" cy="64" rx="46" ry="8" fill="#d97706"/>
    `,
  },
  {
    id: 'juice',
    keywords: ['عصير', 'مانجو', 'فراوله', 'برتقال', 'ليمون', 'بيبسي', 'كولا', 'سفن', 'مياه', 'ماء', 'لبن', 'حليب', 'سموزي', 'موهيتو', 'مشروب', 'juice', 'soda', 'cola', 'water', 'milk'],
    bg1: '#ecfeff',
    bg2: '#a5f3fc',
    accent: '#0d9488',
    dark: '#134e4a',
    tag: 'عصائر ومشروبات باردة',
    artwork: (a, d) => `
      <path d="M174 26 L192 14" stroke="#f97316" stroke-width="6" stroke-linecap="round"/>
      <line x1="164" y1="68" x2="174" y2="26" stroke="#f97316" stroke-width="6" stroke-linecap="round"/>
      <path d="M116 64 H204 L194 158 H126 Z" fill="#ffffff" stroke="${a}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M122 92 H198 L190 152 H130 Z" fill="#fb923c" opacity="0.9"/>
      <circle cx="148" cy="118" r="7" fill="#ffffff" opacity="0.5"/>
      <circle cx="172" cy="134" r="5" fill="#ffffff" opacity="0.5"/>
    `,
  },
  {
    id: 'burger',
    keywords: ['برجر', 'شاورما', 'ساندوتش', 'ساندويتش', 'كريب', 'زنجر', 'فاهيتا', 'هوت دوج', 'burger', 'sandwich', 'shawarma', 'crepe'],
    bg1: '#fffbeb',
    bg2: '#fed7aa',
    accent: '#d97706',
    dark: '#7c2d12',
    tag: 'وجبات سريعة وساندويتشات',
    artwork: (a, d) => `
      <path d="M92 92 C92 52 228 52 228 92 Z" fill="#f59e0b"/>
      <circle cx="132" cy="70" r="3" fill="#fef3c7"/>
      <circle cx="160" cy="64" r="3" fill="#fef3c7"/>
      <circle cx="188" cy="72" r="3" fill="#fef3c7"/>
      <path d="M88 98 Q108 88 124 98 T160 98 T196 98 T232 98" fill="none" stroke="#22c55e" stroke-width="8" stroke-linecap="round"/>
      <rect x="90" y="106" width="140" height="18" rx="9" fill="${d}"/>
      <polygon points="118,106 160,122 202,106" fill="#facc15"/>
      <rect x="94" y="128" width="132" height="22" rx="10" fill="#d97706"/>
    `,
  },
  {
    id: 'pizza',
    keywords: ['بيتزا', 'فطيره', 'فطير', 'تورته', 'كيك', 'حلويات', 'كنافه', 'بقلاوه', 'دونات', 'كرواسون', 'خبز', 'شوكولاته', 'ايس كريم', 'pizza', 'cake', 'donut', 'bakery', 'chocolate'],
    bg1: '#fef2f2',
    bg2: '#fecaca',
    accent: '#dc2626',
    dark: '#7f1d1d',
    tag: 'بيتزا ومخبوزات وحلويات',
    artwork: (a, d) => `
      <path d="M160 40 L226 144 C186 164 134 164 94 144 Z" fill="#fbbf24" stroke="#b45309" stroke-width="4" stroke-linejoin="round"/>
      <path d="M90 140 C134 166 186 166 230 140" fill="none" stroke="#d97706" stroke-width="12" stroke-linecap="round"/>
      <circle cx="158" cy="92" r="10" fill="${a}"/>
      <circle cx="136" cy="122" r="9" fill="${a}"/>
      <circle cx="182" cy="120" r="10" fill="${a}"/>
    `,
  },
  {
    id: 'food',
    keywords: ['دجاج', 'فراخ', 'لحم', 'مشوي', 'مشويات', 'كباب', 'كفته', 'سمك', 'رز', 'ارز', 'مكرونه', 'وجبه', 'صحن', 'طبق', 'chicken', 'meat', 'grill', 'meal', 'rice', 'pasta'],
    bg1: '#fff1f2',
    bg2: '#ffe4e6',
    accent: '#e11d48',
    dark: '#881337',
    tag: 'مأكولات ووجبات',
    artwork: (a, d) => `
      <ellipse cx="160" cy="130" rx="74" ry="26" fill="#ffffff" stroke="#e11d48" stroke-width="4"/>
      <path d="M104 126 C104 82 216 82 216 126 Z" fill="#f43f5e"/>
      <circle cx="160" cy="76" r="10" fill="${d}"/>
      <path d="M138 56 C135 46 144 40 140 34 M160 52 C157 42 166 36 162 30 M182 56 C179 46 188 40 184 34" fill="none" stroke="#fb7185" stroke-width="3.5" stroke-linecap="round"/>
    `,
  },
  {
    id: 'grocery',
    keywords: ['تفاح', 'موز', 'طماطم', 'بطاطس', 'خضار', 'فاكهه', 'زيت', 'سكر', 'دقيق', 'جبن', 'جبنه', 'زبادي', 'بيض', 'معلبات', 'صلصه', 'سوبرماركت', 'apple', 'oil', 'sugar', 'cheese'],
    bg1: '#f0fdf4',
    bg2: '#bbf7d0',
    accent: '#15803d',
    dark: '#14532d',
    tag: 'مواد غذائية وبقالة',
    artwork: (a, d) => `
      <path d="M158 58 C158 42 174 34 186 42 C180 56 168 62 158 58 Z" fill="#16a34a"/>
      <path d="M160 66 C132 54 102 74 104 108 C106 142 132 162 160 156 C188 162 214 142 216 108 C218 74 188 54 160 66 Z" fill="#ef4444"/>
      <ellipse cx="136" cy="96" rx="8" ry="18" transform="rotate(-20 136 96)" fill="#ffffff" opacity="0.35"/>
    `,
  },
  {
    id: 'medical',
    keywords: ['دواء', 'علاج', 'برشام', 'اقراص', 'كبسول', 'فيتامين', 'صيدليه', 'كمامه', 'مطهر', 'كحول', 'شاش', 'جهاز ضغط', 'طبي', 'medicine', 'vitamin', 'pharmacy', 'medical'],
    bg1: '#ecfdf5',
    bg2: '#a7f3d0',
    accent: '#059669',
    dark: '#064e3b',
    tag: 'صيدلية ومستلزمات طبية',
    artwork: (a, d) => `
      <rect x="116" y="48" width="88" height="114" rx="16" fill="#ffffff" stroke="${a}" stroke-width="4"/>
      <rect x="128" y="30" width="64" height="22" rx="6" fill="${d}"/>
      <rect x="150" y="84" width="20" height="52" rx="4" fill="${a}"/>
      <rect x="134" y="100" width="52" height="20" rx="4" fill="${a}"/>
    `,
  },
  {
    id: 'furniture',
    keywords: ['كرسي', 'كنبه', 'انتريه', 'طاوله', 'ترابيزه', 'مكتب', 'سرير', 'دولاب', 'مرتبه', 'نجفه', 'لمبه', 'اضاءه', 'سجاد', 'ستاره', 'اثاث', 'chair', 'sofa', 'table', 'desk', 'bed', 'lamp'],
    bg1: '#f5f5f4',
    bg2: '#e7e5e4',
    accent: '#78350f',
    dark: '#451a03',
    tag: 'أثاث ومفروشات',
    artwork: (a, d) => `
      <rect x="108" y="46" width="104" height="62" rx="16" fill="${a}"/>
      <rect x="92" y="86" width="24" height="54" rx="10" fill="${d}"/>
      <rect x="204" y="86" width="24" height="54" rx="10" fill="${d}"/>
      <rect x="106" y="104" width="108" height="34" rx="10" fill="#b45309"/>
      <rect x="112" y="138" width="12" height="22" rx="4" fill="${d}"/>
      <rect x="196" y="138" width="12" height="22" rx="4" fill="${d}"/>
    `,
  },
  {
    id: 'auto_tools',
    keywords: ['اطار', 'كاوتش', 'سياره', 'عربيه', 'موتور', 'بوجيه', 'فلتر', 'فرامل', 'مفك', 'شاكوش', 'شنيور', 'مفتاح', 'دهان', 'بويه', 'حديد', 'مسامير', 'tire', 'car', 'oil', 'tool', 'drill', 'paint', 'repair', 'صيانه', 'قطع غيار'],
    bg1: '#f1f5f9',
    bg2: '#cbd5e1',
    accent: '#334155',
    dark: '#0f172a',
    tag: 'سيارات ومعدات وصيانة',
    artwork: (a, d) => `
      <circle cx="160" cy="100" r="52" fill="${d}" stroke="#64748b" stroke-width="6"/>
      <circle cx="160" cy="100" r="24" fill="#e2e8f0"/>
      <circle cx="160" cy="100" r="8" fill="${d}"/>
      <path d="M108 144 L212 56" stroke="#f59e0b" stroke-width="10" stroke-linecap="round"/>
      <circle cx="212" cy="56" r="14" fill="none" stroke="#f59e0b" stroke-width="6"/>
    `,
  },
  {
    id: 'stationery',
    keywords: ['كتاب', 'دفتر', 'كراسه', 'قلم', 'اقلام', 'ورق', 'مكتبه', 'ملف', 'مقلمه', 'الوان', 'مقص', 'book', 'pen', 'notebook', 'paper', 'stationery'],
    bg1: '#eff6ff',
    bg2: '#c7d2fe',
    accent: '#1d4ed8',
    dark: '#1e3a8a',
    tag: 'كتب وأدوات مكتبية',
    artwork: (a, d) => `
      <rect x="96" y="42" width="128" height="116" rx="14" fill="${a}"/>
      <rect x="96" y="42" width="24" height="116" rx="6" fill="${d}"/>
      <rect x="134" y="62" width="72" height="22" rx="6" fill="#ffffff" opacity="0.9"/>
      <line x1="138" y1="104" x2="202" y2="104" stroke="#bfdbfe" stroke-width="5" stroke-linecap="round"/>
      <line x1="138" y1="120" x2="184" y2="120" stroke="#bfdbfe" stroke-width="5" stroke-linecap="round"/>
    `,
  },
];

const FALLBACK_PALETTES = [
  { bg1: '#eff6ff', bg2: '#dbeafe', accent: '#2563eb', dark: '#1e3a8a' },
  { bg1: '#ecfdf5', bg2: '#d1fae5', accent: '#059669', dark: '#064e3b' },
  { bg1: '#f5f3ff', bg2: '#ede9fe', accent: '#7c3aed', dark: '#4c1d95' },
  { bg1: '#fff7ed', bg2: '#ffedd5', accent: '#ea580c', dark: '#7c2d12' },
];

function escapeXml(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function matchProductArchetype(product = {}) {
  const haystack = normalizeArabic(`${product?.name || ''} ${product?.category || ''} ${product?.brand || ''}`);
  for (const arch of IMAGE_ARCHETYPES) {
    if (arch.keywords.some((kw) => haystack.includes(normalizeArabic(kw)))) {
      return arch;
    }
  }
  return null;
}

export function generateAutoProductImage(product = {}) {
  const nameRaw = String(product?.name || 'منتج').trim();
  const catRaw = String(product?.category || '').trim();
  const arch = matchProductArchetype(product);

  const hash = Array.from(nameRaw).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const pal = arch || FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length];
  const badgeText = escapeXml(arch ? arch.tag : catRaw || 'منتج متجر');
  const shortTitle = escapeXml(nameRaw.length > 24 ? `${nameRaw.slice(0, 22)}..` : nameRaw);

  const artworkSvg = arch
    ? arch.artwork(pal.accent, pal.dark)
    : `
      <path d="M160 36 L222 68 V130 L160 162 L98 130 V68 Z" fill="${pal.accent}" opacity="0.9"/>
      <path d="M160 36 L222 68 L160 100 L98 68 Z" fill="${pal.dark}" opacity="0.22"/>
      <path d="M160 100 V162 L222 130 V68 Z" fill="${pal.dark}" opacity="0.32"/>
      <circle cx="160" cy="100" r="22" fill="#ffffff" opacity="0.92"/>
      <text x="160" y="108" text-anchor="middle" font-family="Tajawal, Arial, sans-serif" font-size="20" font-weight="900" fill="${pal.dark}">${escapeXml(nameRaw.slice(0, 2))}</text>
    `;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200">
      <defs>
        <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${pal.bg1}"/>
          <stop offset="100%" stop-color="${pal.bg2}"/>
        </linearGradient>
        <linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3b82f6"/>
          <stop offset="100%" stop-color="#10b981"/>
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#bgGrad)"/>
      <circle cx="280" cy="30" r="46" fill="${pal.accent}" opacity="0.08"/>
      <circle cx="38" cy="172" r="54" fill="${pal.accent}" opacity="0.08"/>
      <g transform="translate(0,-6)">
        ${artworkSvg}
      </g>
      <rect x="14" y="12" width="128" height="22" rx="11" fill="#ffffff" opacity="0.88"/>
      <text x="78" y="27" text-anchor="middle" font-family="Tajawal, Arial, sans-serif" font-size="10.5" font-weight="800" fill="${pal.dark}">${badgeText}</text>
      <rect x="28" y="168" width="264" height="24" rx="12" fill="#ffffff" opacity="0.9"/>
      <text x="160" y="184" text-anchor="middle" font-family="Tajawal, Arial, sans-serif" font-size="12" font-weight="900" fill="#0f172a">${shortTitle}</text>
    </svg>
  `.replace(/\s+/g, ' ').trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function resolveProductImage(product = {}) {
  const custom = String(product?.image || product?.imageUrl || '').trim();
  if (custom) return { src: custom, isAuto: false };
  return { src: generateAutoProductImage(product), isAuto: true };
}
