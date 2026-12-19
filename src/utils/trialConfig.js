export const DEFAULT_TRIAL_SETTINGS = {
  trialDays: 30,
  moduleTrialDays: 7,
  customHeadlineAr: '',
  customHeroBtnAr: '',
};

export function formatArabicDays(days) {
  const d = Math.max(1, Number(days) || 1);
  if (d === 1) return 'يوم واحد';
  if (d === 2) return 'يومان';
  if (d >= 3 && d <= 10) return `${d} أيام`;
  return `${d} يوم`;
}

export function buildTrialLabels(rawSettings = {}) {
  const merged = { ...DEFAULT_TRIAL_SETTINGS, ...(rawSettings || {}) };
  const days = Math.max(1, Math.min(365, Number(merged.trialDays) || 30));
  const modDays = Math.max(1, Math.min(90, Number(merged.moduleTrialDays) || 7));

  const daysTextAr = formatArabicDays(days);
  const modDaysTextAr = formatArabicDays(modDays);

  const periodTitleAr =
    days === 30
      ? 'شهر تجريبي مجاني (30 يوم)'
      : days === 7
        ? 'أسبوع تجريبي مجاني (7 أيام)'
        : days === 14
          ? 'أسبوعين مجاناً (14 يوم)'
          : days === 60
            ? 'شهرين مجاناً (60 يوم)'
            : `فترة تجريبية مجانية (${daysTextAr})`;

  const periodNounAr =
    days === 30
      ? 'الشهر التجريبي المجاني (30 يوم)'
      : days === 7
        ? 'الأسبوع التجريبي المجاني (7 أيام)'
        : `الفترة التجريبية المجانية (${daysTextAr})`;

  const heroBtnAr =
    merged.customHeroBtnAr?.trim() ||
    (days === 30
      ? 'سجل وابدأ شهرك المجاني (30 يوم)'
      : days === 7
        ? 'سجل وابدأ أسبوعك المجاني (7 أيام)'
        : `سجل وابدأ تجربتك المجانية (${daysTextAr})`);

  const headerBtnAr =
    days === 30
      ? 'ابدأ شهرك المجاني'
      : days === 7
        ? 'ابدأ أسبوعك المجاني'
        : `ابدأ تجربتك (${daysTextAr})`;

  const planBtnAr =
    days === 30
      ? 'ابدأ شهرك المجاني (30 يوم) ثم اشترك'
      : `ابدأ تجربتك المجانية (${daysTextAr}) ثم اشترك`;

  const ribbonAr =
    merged.customHeadlineAr?.trim() ||
    `🎁 عرض الإطلاق: ${periodTitleAr} من يوم التسجيل — بدون بطاقة بنكية!`;

  return {
    days,
    moduleDays: modDays,
    daysTextAr,
    modDaysTextAr,
    shortBadgeAr: daysTextAr,
    periodTitleAr,
    periodNounAr,
    planNameAr:
      days === 30
        ? 'فترة تجريبية مجانية (شهر — 30 يوم)'
        : `فترة تجريبية مجانية (${daysTextAr})`,
    ribbonAr,
    ribbonEn: `🎁 Launch Offer: Full ${days}-Day Free Trial from registration day — No Credit Card Required!`,
    headerBtnAr,
    headerBtnEn: `Try ${days} Days Free`,
    heroDescAr: `صُمّم خصيصاً لأصحاب المحلات والشركات والمطاعم ومراكز الصيانة والمشاريع: ابدأ بـ ${periodTitleAr} ببياناتك المعزولة تماماً، وأصدر فواتيرك ومتجرك الإلكتروني خلال دقائق.`,
    heroDescEn: `Built for retail stores, restaurants, repair centers & enterprises. Start your ${days}-day free trial with isolated cloud data in minutes.`,
    heroBtnAr,
    heroBtnEn: `Start Your ${days}-Day Free Trial`,
    planBtnAr,
    planBtnEn: `Start ${days}-Day Trial & Subscribe`,
    registerSubAr: `أنشئ حسابك خلال دقائق واحصل على ${periodTitleAr} من يوم التسجيل`,
    registerSubEn: `Create your account in minutes & get a ${days}-day free trial from registration day`,
    endedBadgeAr: `انتهت مدة ${periodNounAr}`,
    endedBadgeEn: `${days}-Day Trial Ended`,
    endedHeadingAr: `انتهت المدة التجريبية (${daysTextAr}) — اشترك الآن لتفعيل حسابك`,
    endedHeadingEn: `${days}-Day Trial Ended — Subscribe to Activate`,
    socialPostLineAr: `🎁 عرض خاص: احصل على ${periodTitleAr} ببيانات معزولة تماماً!`,
    telegramTextAr: `نظام المغربي كلاود — ${periodTitleAr} لإدارة الكاشير والمبيعات والمخزون والمتجر الإلكتروني!`,
    twitterTextAr: `أدر مشروعك بالكامل مع المغربي كلاود — ${periodTitleAr}!`,
    moduleTrialBtnAr: `جرب مجانًا لمدة ${modDaysTextAr}`,
    moduleTrialBtnEn: `Start ${modDays}-Day Free Trial`,
    moduleTrialBadgeAr: `تجربة مجانية (${modDaysTextAr})`,
    moduleTrialBadgeEn: `Free Trial (${modDays} Days)`,
  };
}

export function buildSocialMediaPost({ promoUrl = '', trialLabels = {} } = {}) {
  const cleanUrl = String(promoUrl || '').trim();
  const labels = trialLabels?.socialPostLineAr ? trialLabels : buildTrialLabels();
  return (
    `✨ ودّع الفوضى الورقية والحسابات المعقدة... وانطلق بمشروعك نحو الاحترافية السحابية مع:\n` +
    `🌟 نظام المغــــــربي كلاود (ELMGHRABI Cloud) 🌟\n` +
    `منصة واحدة متكاملة تعمل بسلاسة من الموبايل والكمبيوتر لإدارة تجارتك وأعمالك في أي وقت ومن أي مكان!\n` +
    (cleanUrl ? `\n🔗 رابط الصفحة الترويجية والتسجيل المباشر:\n${cleanUrl}\n` : '\n') +
    `\n━━━━━━━━━━━━━━━━━━━━\n` +
    `📌 أبرز أقسام وأنظمة التطبيق:\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `🛒 الكاشير ونقاط البيع السريعة (POS) + الفاتورة الإلكترونية (QR)\n` +
    `🛍️ المتجر الإلكتروني المتزامن لحظياً مع المخزون والأسعار\n` +
    `📦 إدارة المخزون والأصناف والفروع المتعددة والجرد المخزني\n` +
    `📅 إدارة الأقساط وسداد الديون + الشيكات والسندات والحسابات\n` +
    `🏦 الخزينة وتوريدات وتصفية الموظفين + قائمة الربح والخسارة الدقيقة\n` +
    `👥 شؤون الموظفين والرواتب والحضور (HR) + الصلاحيات والأدوار\n` +
    `🏘️ نظام إدارة العقارات والاستثمار العقاري (وحدات، بيع، إيجار، عمولات)\n` +
    `☀️ منظومة الطاقة الشمسية (حاسبة الأحمال، التركيبات، الصيانة، العائد)\n` +
    `🏨 السياحة والفنادق (HMS) + الحجوزات والطاولات والمنيو الإلكتروني\n` +
    `⚙️ التصنيع وخطوط الإنتاج (BOM) + الصيانة والورش + الأصول + المشاريع + الجيم + CRM\n\n` +
    `🎁 ${labels.socialPostLineAr}\n` +
    `🚀 لا تؤجل نجاحك — ابدأ تجربتك المجانية وسجّل منشأتك في دقيقتين من هنا:\n` +
    (cleanUrl ? `👇 لينك الصفحة الترويجية:\n${cleanUrl}\n\n` : '\n') +
    `📞 للاستفسار والتواصل المباشر عبر واتساب: 01124158545\n` +
    `#المغربي_كلاود #ELMGHRABI #برنامج_كاشير #محاسبة_سحابية #إدارة_المبيعات #العقارات #الطاقة_الشمسية #التجارة_الإلكترونية`
  );
}

export async function copyTextWithFallback(text) {
  const val = String(text || '');
  if (!val || typeof document === 'undefined') return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(val);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = val;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
