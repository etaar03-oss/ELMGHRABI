import React, { useEffect, useMemo, useState } from 'react';
import { Tag, X, CheckCircle2, Search, Percent, DollarSign, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function applyPriceRounding(value, rounding = 'none') {
  const n = Math.max(0, Number(value || 0));
  if (rounding === 'ceil_1') return Math.ceil(n);
  if (rounding === 'round_1') return Math.round(n);
  if (rounding === 'nearest_5') return Math.round(n / 5) * 5;
  if (rounding === 'nearest_10') return Math.round(n / 10) * 10;
  return Math.round(n * 100) / 100;
}

export function computeAdjustedPrice({
  currentVal = 0,
  costVal = 0,
  mode = 'pct_up',
  amount = 0,
  rounding = 'none',
}) {
  const cur = Math.max(0, Number(currentVal || 0));
  const cost = Math.max(0, Number(costVal || 0));
  const val = Number(amount || 0);
  if (Number.isNaN(val)) return cur;

  let next = cur;
  if (mode === 'pct_up') next = cur * (1 + val / 100);
  else if (mode === 'pct_down') next = cur * Math.max(0, 1 - val / 100);
  else if (mode === 'fixed_up') next = cur + val;
  else if (mode === 'fixed_down') next = Math.max(0, cur - val);
  else if (mode === 'set_fixed') next = Math.max(0, val);
  else if (mode === 'markup_cost') next = cost * (1 + val / 100);

  return applyPriceRounding(next, rounding);
}

/**
 * Reusable 1-Click Bulk Pricing Modal for Products, Services, Supplies, Units, Rooms & Fees
 */
export function BulkPricingModal({
  open = false,
  onClose,
  titleAr = 'التسعير الجماعي السريع',
  titleEn = 'Bulk Price Update',
  items = [],
  priceFields = [{ key: 'salePrice', labelAr: 'سعر البيع', labelEn: 'Sale Price', baseCostKey: 'costPrice' }],
  initialSelectedIds = null,
  getName = (it) => it?.name || it?.title || it?.typeName || '',
  getCategory = (it) => it?.category || it?.type || 'عام',
  onApplyBatch,
}) {
  const { formatMoney, showToast, t } = useApp();

  const [targetFieldKey, setTargetFieldKey] = useState(priceFields[0]?.key || 'salePrice');
  const [pricingMode, setPricingMode] = useState('pct_up'); // pct_up | pct_down | fixed_up | fixed_down | set_fixed | markup_cost
  const [amountInput, setAmountInput] = useState('10');
  const [rounding, setRounding] = useState('none');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [checkedIds, setCheckedIds] = useState(() => new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTargetFieldKey(priceFields[0]?.key || 'salePrice');
    setSearch('');
    setCatFilter('all');
    if (Array.isArray(initialSelectedIds) && initialSelectedIds.length > 0) {
      setCheckedIds(new Set(initialSelectedIds));
    } else {
      setCheckedIds(new Set((items || []).map((x) => x.id).filter(Boolean)));
    }
  }, [open, items, initialSelectedIds, priceFields]);

  const categories = useMemo(() => {
    const s = new Set();
    (items || []).forEach((it) => {
      const c = String(getCategory(it) || '').trim();
      if (c) s.add(c);
    });
    return Array.from(s);
  }, [items, getCategory]);

  const activeFieldObj = useMemo(
    () => priceFields.find((f) => f.key === targetFieldKey) || priceFields[0],
    [priceFields, targetFieldKey]
  );

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items || []).filter((it) => {
      if (catFilter !== 'all' && String(getCategory(it) || '').trim() !== catFilter) return false;
      if (!q) return true;
      return (
        String(getName(it) || '').toLowerCase().includes(q) ||
        String(getCategory(it) || '').toLowerCase().includes(q) ||
        String(it.sku || it.code || '').toLowerCase().includes(q)
      );
    });
  }, [items, search, catFilter, getName, getCategory]);

  if (!open) return null;

  const isTargetAllFields = targetFieldKey === '__ALL__';

  const previewRows = visibleItems.map((it) => {
    const isChecked = checkedIds.has(it.id);
    const primaryKey = activeFieldObj?.key || priceFields[0]?.key;
    const baseCostKey = activeFieldObj?.baseCostKey || 'costPrice';
    const curVal = Number(it?.[primaryKey] || 0);
    const nextVal = isChecked
      ? computeAdjustedPrice({
          currentVal: curVal,
          costVal: it?.[baseCostKey],
          mode: pricingMode,
          amount: amountInput,
          rounding,
        })
      : curVal;
    return { item: it, isChecked, curVal, nextVal };
  });

  const selectedCount = previewRows.filter((r) => r.isChecked).length;

  const toggleAllVisible = () => {
    const allChecked = visibleItems.length > 0 && visibleItems.every((it) => checkedIds.has(it.id));
    setCheckedIds((prev) => {
      const next = new Set(prev);
      visibleItems.forEach((it) => {
        if (allChecked) next.delete(it.id);
        else next.add(it.id);
      });
      return next;
    });
  };

  const handleApply = async () => {
    const targets = (items || []).filter((it) => checkedIds.has(it.id));
    if (targets.length === 0) {
      return showToast(t('حدد عنصراً واحداً على الأقل لتطبيق التسعير الجماعي', 'Select at least one item'), 'error');
    }
    setSaving(true);
    try {
      const updatedItems = targets.map((it) => {
        if (isTargetAllFields) {
          const patch = {};
          priceFields.forEach((pf) => {
            if (pricingMode === 'markup_cost' && !pf.baseCostKey) return;
            patch[pf.key] = computeAdjustedPrice({
              currentVal: it?.[pf.key],
              costVal: it?.[pf.baseCostKey || 'costPrice'],
              mode: pricingMode,
              amount: amountInput,
              rounding,
            });
          });
          return { ...it, ...patch };
        }
        const pf = activeFieldObj;
        return {
          ...it,
          [pf.key]: computeAdjustedPrice({
            currentVal: it?.[pf.key],
            costVal: it?.[pf.baseCostKey || 'costPrice'],
            mode: pricingMode,
            amount: amountInput,
            rounding,
          }),
        };
      });

      const count = await onApplyBatch(updatedItems);
      showToast(
        t(
          `تم تحديث التسعير الجماعي لـ ${count ?? updatedItems.length} عنصر بنجاح!`,
          `Updated prices for ${count ?? updatedItems.length} items!`
        )
      );
      onClose?.();
    } finally {
      setSaving(false);
    }
  };

  const quickPresets =
    pricingMode === 'pct_up' || pricingMode === 'pct_down' || pricingMode === 'markup_cost'
      ? [5, 10, 15, 20, 25, 30]
      : [10, 25, 50, 100, 250, 500];

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 no-print">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden text-xs">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-l from-indigo-900 via-blue-900 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Tag className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base">{t(titleAr, titleEn)}</h3>
              <p className="text-[11px] text-blue-100">
                {t('تعديل أسعار عدة عناصر أو مجموعة كاملة بضغطة زر مع معاينة فورية قبل الحفظ', 'Update multiple prices in one click with live preview')}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {/* Controls Card */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
            <div>
              <label className="block font-black text-slate-700 mb-1">{t('الحقل المستهدف:', 'Target Price Field:')}</label>
              <select
                value={targetFieldKey}
                onChange={(e) => setTargetFieldKey(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-extrabold text-slate-900"
              >
                {priceFields.map((pf) => (
                  <option key={pf.key} value={pf.key}>
                    {t(pf.labelAr, pf.labelEn || pf.labelAr)}
                  </option>
                ))}
                {priceFields.length > 1 && (
                  <option value="__ALL__">{t('جميع حقول الأسعار معاً', 'All Price Fields Together')}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block font-black text-slate-700 mb-1">{t('طريقة التعديل:', 'Adjustment Method:')}</label>
              <select
                value={pricingMode}
                onChange={(e) => setPricingMode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-extrabold text-indigo-800"
              >
                <option value="pct_up">{t('زيادة بنسبة مئوية (+%)', 'Increase by %')}</option>
                <option value="pct_down">{t('تخفيض بنسبة مئوية (-%)', 'Decrease by %')}</option>
                <option value="fixed_up">{t('زيادة بمبلغ ثابت (+)', 'Increase by Amount')}</option>
                <option value="fixed_down">{t('تخفيض بمبلغ ثابت (-)', 'Decrease by Amount')}</option>
                <option value="set_fixed">{t('تعيين سعر ثابت موحد (=)', 'Set Fixed Price')}</option>
                {(activeFieldObj?.baseCostKey || isTargetAllFields) && (
                  <option value="markup_cost">{t('تسعير بهامش ربح % على التكلفة', 'Markup % over Cost')}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block font-black text-slate-700 mb-1">
                {pricingMode.includes('pct') || pricingMode === 'markup_cost'
                  ? t('النسبة المئوية (%):', 'Percentage (%):')
                  : t('المبلغ / السعر:', 'Amount / Price:')}
              </label>
              <div className="relative">
                {pricingMode.includes('pct') || pricingMode === 'markup_cost' ? (
                  <Percent className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                ) : (
                  <DollarSign className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                )}
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full ps-8 pe-3 py-2 rounded-xl border-2 border-indigo-200 focus:border-indigo-500 bg-white font-black text-slate-900 outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {quickPresets.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmountInput(String(v))}
                    className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                      Number(amountInput) === v ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {v}{pricingMode.includes('pct') || pricingMode === 'markup_cost' ? '%' : ''}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-black text-slate-700 mb-1">{t('تقريب السعر الجديد:', 'Price Rounding:')}</label>
              <select
                value={rounding}
                onChange={(e) => setRounding(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-700"
              >
                <option value="none">{t('بدون تقريب (دقيق)', 'Exact (2 decimals)')}</option>
                <option value="round_1">{t('تقريب لأقرب رقم صحيح', 'Round to Whole Number')}</option>
                <option value="ceil_1">{t('جبر الكسور لأعلى رقم صحيح', 'Ceil to Whole Number')}</option>
                <option value="nearest_5">{t('تقريب لأقرب مضاعفات 5', 'Nearest 5')}</option>
                <option value="nearest_10">{t('تقريب لأقرب مضاعفات 10', 'Nearest 10')}</option>
              </select>
            </div>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('تصفية بالاسم أو الكود...', 'Filter items by name or code...')}
                  className="w-full ps-8 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:border-indigo-500"
                />
              </div>
              {categories.length > 1 && (
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                >
                  <option value="all">{t('كل المجموعات / التصنيفات', 'All Categories')}</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleAllVisible}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-black text-slate-700 cursor-pointer"
              >
                {visibleItems.length > 0 && visibleItems.every((it) => checkedIds.has(it.id))
                  ? t('إلغاء تحديد الظاهر', 'Unselect Visible')
                  : t('تحديد كل الظاهر', 'Select All Visible')}
              </button>
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-black">
                {selectedCount} {t('عنصر محدد', 'selected')}
              </span>
            </div>
          </div>

          {/* Preview Table */}
          <div className="border border-slate-200 rounded-2xl overflow-x-auto max-h-72">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 text-center w-10">
                    <input
                      type="checkbox"
                      checked={visibleItems.length > 0 && visibleItems.every((it) => checkedIds.has(it.id))}
                      onChange={toggleAllVisible}
                      className="accent-indigo-600"
                    />
                  </th>
                  <th className="px-3 py-2.5 text-start">{t('العنصر / الصنف', 'Item')}</th>
                  <th className="px-3 py-2.5 text-start">{t('الفئة', 'Category')}</th>
                  <th className="px-3 py-2.5 text-end">{t('السعر الحالي', 'Current')}</th>
                  <th className="px-3 py-2.5 text-end">{t('السعر الجديد (معاينة)', 'New Preview')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400 font-bold">
                      {t('لا توجد عناصر مطابقة للبحث.', 'No matching items.')}
                    </td>
                  </tr>
                ) : (
                  previewRows.map(({ item, isChecked, curVal, nextVal }) => {
                    const diff = Math.round((nextVal - curVal) * 100) / 100;
                    return (
                      <tr key={item.id} className={isChecked ? 'bg-indigo-50/20 hover:bg-indigo-50/40' : 'opacity-60 hover:opacity-90'}>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() =>
                              setCheckedIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(item.id)) next.delete(item.id);
                                else next.add(item.id);
                                return next;
                              })
                            }
                            className="accent-indigo-600"
                          />
                        </td>
                        <td className="px-3 py-2 font-black text-slate-900">{getName(item)}</td>
                        <td className="px-3 py-2 text-slate-500">{getCategory(item)}</td>
                        <td className="px-3 py-2 text-end font-bold text-slate-600">{formatMoney(curVal)}</td>
                        <td className="px-3 py-2 text-end">
                          <span className={`font-black ${diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-rose-700' : 'text-slate-700'}`}>
                            {formatMoney(nextVal)}
                          </span>
                          {isChecked && diff !== 0 && (
                            <span className={`ms-1.5 text-[10px] font-bold ${diff > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                              ({diff > 0 ? '+' : ''}{diff})
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>
              {t('سيتم تحديث الأسعار وحفظها مباشرة في قاعدة البيانات.', 'Prices will be saved immediately to database.')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              {t('إلغاء', 'Cancel')}
            </button>
            <button
              type="button"
              disabled={saving || selectedCount === 0}
              onClick={handleApply}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black inline-flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving
                ? t('جاري تطبيق التسعير...', 'Applying...')
                : t(`تطبيق التسعير الجماعي (${selectedCount})`, `Apply Bulk Pricing (${selectedCount})`)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
