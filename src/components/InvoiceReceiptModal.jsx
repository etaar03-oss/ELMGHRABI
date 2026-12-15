import React from 'react';
import { Printer, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { QrCodeSvg } from './QrCodeSvg';
import { useApp } from '../context/AppContext';

export function InvoiceReceiptModal({ invoice, onClose }) {
  const { settings, formatMoney, t } = useApp();
  if (!invoice) return null;

  const qrPayload = `SELLER:${settings.businessName}|VAT:${settings.taxNumber}|INV:${invoice.invoiceNumber}|DATE:${invoice.date}|TOTAL:${invoice.total}|TAX:${invoice.vatAmount}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-auto">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between no-print">
          <span className="font-extrabold text-sm text-slate-800">
            {t('معاينة وطباعة الفاتورة الضريبية', 'Tax Invoice Receipt Preview')}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl gradient-brand text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {t('طباعة', 'Print')}
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 text-slate-900 space-y-4">
          <div className="flex items-start justify-between gap-4 border-b border-dashed border-slate-300 pb-4">
            <div>
              <BrandLogo size={36} />
              <div className="text-xs text-slate-500 mt-2 space-y-0.5">
                <div className="font-bold text-slate-700">{settings.businessName}</div>
                <div>{settings.address}</div>
                <div>
                  {t('الرقم الضريبي:', 'Tax ID:')} {settings.taxNumber}
                </div>
              </div>
            </div>
            <div className="text-end text-xs space-y-1">
              <div className="inline-block px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-black">
                {invoice.invoiceNumber}
              </div>
              <div className="text-slate-500">{invoice.date}</div>
              <div className="font-bold text-slate-700">{invoice.paymentMethod}</div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 text-xs flex justify-between">
            <span className="text-slate-500">{t('العميل:', 'Customer:')}</span>
            <span className="font-extrabold text-slate-800">{invoice.customerName}</span>
          </div>

          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 text-start">{t('الصنف', 'Item')}</th>
                <th className="py-2 text-center">{t('الكمية', 'Qty')}</th>
                <th className="py-2 text-end">{t('السعر', 'Price')}</th>
                <th className="py-2 text-end">{t('الإجمالي', 'Total')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(invoice.items || []).map((line, i) => (
                <tr key={i}>
                  <td className="py-2 font-bold text-slate-800">{line.name}</td>
                  <td className="py-2 text-center">{line.qty}</td>
                  <td className="py-2 text-end">{formatMoney(line.price)}</td>
                  <td className="py-2 text-end font-bold">{formatMoney(line.qty * line.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-dashed border-slate-300 pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>{t('المجموع الفرعي', 'Subtotal')}</span>
              <span>{formatMoney(invoice.subtotal)}</span>
            </div>
            {Number(invoice.discount) > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>{t('الخصم', 'Discount')}</span>
                <span>- {formatMoney(invoice.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>
                {t('ضريبة القيمة المضافة', 'VAT')} ({settings.vatRate}%)
              </span>
              <span>{formatMoney(invoice.vatAmount)}</span>
            </div>
            <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
              <span>{t('الإجمالي النهائي', 'Grand Total')}</span>
              <span className="text-blue-600">{formatMoney(invoice.total)}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
            <div className="text-[11px] text-slate-500 leading-relaxed">
              <div className="font-bold text-slate-700">{settings.invoiceFooter}</div>
              <div className="mt-1">ELMGHRABI Cloud E-Invoice QR</div>
            </div>
            <QrCodeSvg value={qrPayload} size={86} />
          </div>
        </div>
      </div>
    </div>
  );
}
