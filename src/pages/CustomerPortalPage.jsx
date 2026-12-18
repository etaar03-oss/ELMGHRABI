import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  FileText,
  CheckCircle2,
  Clock,
  PhoneCall,
  Building2,
  CalendarClock,
  Receipt,
  AlertCircle,
  MessageCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { db } from '../firebase';
import { BrandLogo } from '../components/BrandLogo';

export function CustomerPortalPage({ portalId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedInv, setExpandedInv] = useState(null);

  useEffect(() => {
    document.title = 'كشف حساب العميل - المغــــــربي كلاود';
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        if (db && portalId) {
          const snap = await getDoc(doc(db, 'publicCustomerPortals', portalId));
          if (mounted) {
            if (snap.exists()) {
              setData(snap.data());
            } else {
              setError('لم يتم العثور على بيانات هذا الحساب أو تم تحديث الرابط.');
            }
          }
        } else {
          if (mounted) setError('رابط كشف الحساب غير صالح.');
        }
      } catch (err) {
        if (mounted) setError('تعذر تحميل كشف الحساب حالياً. يرجى المحاولة بعد لحظات.');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [portalId]);

  const fmt = (val) => {
    const num = Number(val || 0);
    return `${num.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} ${data?.currencySymbol || 'ج.م'}`;
  };

  if (loading) {
    return (
      <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#eef3f9] flex items-center justify-center p-4" dir="rtl">
        <div className="bg-white rounded-3xl p-8 shadow-xl text-center space-y-3 max-w-sm w-full">
          <div className="w-12 h-12 rounded-2xl gradient-brand-rtl mx-auto animate-pulse" />
          <div className="font-black text-slate-800 text-sm">جارٍ تحميل كشف حسابك...</div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#eef3f9] flex items-center justify-center p-4" dir="rtl">
        <div className="bg-white rounded-3xl p-8 shadow-xl text-center space-y-4 max-w-md w-full border border-slate-200">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h1 className="font-black text-lg text-slate-900">كشف حساب العميل</h1>
          <p className="text-xs font-bold text-slate-500">{error || 'لا توجد بيانات متاحة'}</p>
          <a
            href={window.location.origin + window.location.pathname}
            className="inline-block px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold"
          >
            العودة إلى المغــــــربي كلاود
          </a>
        </div>
      </div>
    );
  }

  const invoicesList = data.invoices || [];
  const installmentsList = data.installments || [];
  const storePhoneClean = (data.businessPhone || '201124158545').replace(/[^0-9]/g, '');

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#eef3f9] py-6 px-3 sm:px-6" dir="rtl">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Top Store & Customer Banner */}
        <div className="rounded-3xl gradient-brand-rtl text-white p-6 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/95 flex items-center justify-center shadow-sm">
                <BrandLogo size={34} showText={false} />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-black">{data.businessName || 'المغــــــربي كلاود'}</h1>
                <div className="text-xs text-white/85 flex flex-wrap items-center gap-2">
                  {data.businessAddress && <span>{data.businessAddress}</span>}
                  {data.businessPhone && <span className="font-mono">• {data.businessPhone}</span>}
                </div>
              </div>
            </div>

            <a
              href={`https://wa.me/${storePhoneClean}?text=${encodeURIComponent(
                `مرحباً، أستفسر عن كشف حسابي (${data.customerName}) في ${data.businessName}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-white text-emerald-700 hover:bg-emerald-50 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              تواصل مع المتجر
            </a>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/15 backdrop-blur border border-white/20 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-200" />
              <span className="text-white/85">كشف حساب العميل:</span>
              <span className="font-black text-sm">{data.customerName}</span>
              {data.customerPhone && <span className="font-mono text-white/85">({data.customerPhone})</span>}
            </div>
            <span className="text-[11px] text-white/80 font-mono">
              آخر تحديث: {(data.updatedAt || '').slice(0, 10)}
            </span>
          </div>
        </div>

        {/* 3 Summary KPI Cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs text-center">
            <div className="text-[11px] font-bold text-slate-500">إجمالي الفواتير</div>
            <div className="text-base sm:text-xl font-black text-blue-700 mt-1">{fmt(data.totalAmount)}</div>
            <div className="text-[10px] text-slate-400 font-bold">{invoicesList.length} فاتورة</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs text-center">
            <div className="text-[11px] font-bold text-slate-500">إجمالي المدفوع</div>
            <div className="text-base sm:text-xl font-black text-emerald-700 mt-1">{fmt(data.totalPaid)}</div>
            <div className="text-[10px] text-emerald-600 font-bold">تم السداد</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-rose-200 shadow-xs text-center bg-rose-50/30">
            <div className="text-[11px] font-bold text-rose-700">المتبقي (الآجل)</div>
            <div className="text-base sm:text-xl font-black text-rose-600 mt-1">{fmt(data.totalRemaining)}</div>
            <div className="text-[10px] text-rose-500 font-bold">
              {Number(data.totalRemaining || 0) <= 0 ? 'خالص السداد ✓' : 'رصيد مستحق'}
            </div>
          </div>
        </div>

        {/* Invoices History Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
          <h2 className="font-black text-sm text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <Receipt className="w-4 h-4 text-blue-600" />
            سجل الفواتير والمدفوعات ({invoicesList.length})
          </h2>

          {invoicesList.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400 font-bold">لا توجد فواتير مسجلة</div>
          ) : (
            <div className="space-y-2.5">
              {invoicesList.map((inv, idx) => {
                const due = Math.max(0, Number(inv.total || 0) - Number(inv.paidAmount || 0));
                const isOpen = expandedInv === idx;
                return (
                  <div key={inv.id || idx} className="rounded-2xl border border-slate-200 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpandedInv(isOpen ? null : idx)}
                      className="w-full p-3.5 bg-slate-50/70 hover:bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                        <div className="text-start">
                          <div className="font-black text-slate-900 font-mono">{inv.invoiceNumber}</div>
                          <div className="text-[10px] text-slate-500">
                            {inv.date} • {inv.paymentMethod || 'نقدي'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-end">
                          <div className="font-black text-slate-900">{fmt(inv.total)}</div>
                          <div className="text-[10px] font-bold">
                            <span className="text-emerald-700">مدفوع: {fmt(inv.paidAmount)}</span>
                            {due > 0 && <span className="text-rose-600 ms-2">متبقي: {fmt(due)}</span>}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            due <= 0
                              ? 'bg-emerald-100 text-emerald-700'
                              : Number(inv.paidAmount || 0) > 0
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {due <= 0 ? 'مدفوعة' : Number(inv.paidAmount || 0) > 0 ? 'جزئي' : 'آجل'}
                        </span>
                        {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </div>
                    </button>

                    {isOpen && (inv.items || []).length > 0 && (
                      <div className="p-3.5 bg-white border-t border-slate-100 text-xs">
                        <table className="w-full">
                          <thead className="text-slate-400 border-b border-slate-100">
                            <tr>
                              <th className="py-1.5 text-start">الصنف</th>
                              <th className="py-1.5 text-center">الكمية</th>
                              <th className="py-1.5 text-center">السعر</th>
                              <th className="py-1.5 text-end">المجموع</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {inv.items.map((line, li) => (
                              <tr key={li}>
                                <td className="py-1.5 font-bold text-slate-800">{line.name}</td>
                                <td className="py-1.5 text-center">{line.qty}</td>
                                <td className="py-1.5 text-center">{fmt(line.price)}</td>
                                <td className="py-1.5 text-end font-black text-blue-700">
                                  {fmt(Number(line.qty) * Number(line.price))}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Installments Schedule Card (if customer has installments) */}
        {installmentsList.length > 0 && (
          <div className="bg-white rounded-2xl p-5 border border-indigo-200 shadow-xs space-y-4">
            <h2 className="font-black text-sm text-indigo-950 flex items-center gap-2 border-b border-indigo-100 pb-2.5">
              <CalendarClock className="w-4 h-4 text-indigo-600" />
              جدول الأقساط المستحقة ({installmentsList.length})
            </h2>
            {installmentsList.map((plan, pIdx) => (
              <div key={plan.id || pIdx} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-indigo-900 bg-indigo-50 px-3.5 py-2 rounded-xl">
                  <span>{plan.description || `فاتورة ${plan.invoiceNumber}`}</span>
                  <span>القسط الشهري: {fmt(plan.monthlyAmount)} ({plan.months} شهور)</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  {(plan.schedule || []).map((row) => (
                    <div
                      key={row.no}
                      className={`p-2.5 rounded-xl border flex items-center justify-between ${
                        row.status === 'paid'
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {row.status === 'paid' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Clock className="w-4 h-4 text-amber-500" />
                        )}
                        <div>
                          <div className="font-black">قسط #{row.no}</div>
                          <div className="text-[10px] font-mono text-slate-500">{row.dueDate}</div>
                        </div>
                      </div>
                      <div className="text-end">
                        <div className="font-black">{fmt(row.amount)}</div>
                        <div className="text-[10px] font-extrabold">
                          {row.status === 'paid' ? 'مدفوع ✓' : 'قادم'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="text-center text-[11px] font-bold text-slate-400 pt-2 pb-6">
          كشف حساب إلكتروني مباشر — مدعوم بواسطة المغــــــربي كلاود (ELMGHRABI)
        </div>
      </div>
    </div>
  );
}
