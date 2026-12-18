import React, { useState, useEffect } from 'react';
import { Printer, X, MessageCircle, ExternalLink } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { QrCodeSvg } from './QrCodeSvg';
import { useApp } from '../context/AppContext';

export function printThermalHtml({
  invoice,
  settings,
  paperWidth = '80mm',
  formatMoney,
  installmentPlan = null,
  portalUrl = '',
  repairInfo = null,
  printedBy = '',
  layoutConfig = null,
}) {
  const lay = layoutConfig || {};
  const is58 = paperWidth === '58mm';
  const isA4 = paperWidth === 'A4';
  const pageCss = isA4
    ? '@page { size: A4 portrait; margin: 12mm; }'
    : `@page { size: ${paperWidth} auto; margin: 0mm; }`;
  const bodyWidth = isA4 ? '100%' : is58 ? '54mm' : '76mm';
  const fontSize = isA4 ? '13px' : is58 ? '10px' : '11.5px';

  const sellerName =
    invoice.cashierName || invoice.createdBy || settings?.ownerName || 'الكاشير';
  const printerName = printedBy || invoice.printedBy || sellerName;

  const totalNum = Number(invoice.total || 0);
  const paidNum = Number(invoice.paidAmount ?? totalNum);
  const remainingNum = Math.max(0, Math.round((totalNum - paidNum) * 100) / 100);
  const isInstallment =
    invoice.paymentMethod === 'بالتقسيط' || Boolean(installmentPlan);
  const isCredit =
    invoice.paymentMethod === 'آجل' ||
    invoice.status === 'unpaid' ||
    invoice.status === 'partial' ||
    remainingNum > 0;
  const paymentStatusLabel = isInstallment
    ? 'بالتقسيط'
    : remainingNum <= 0
    ? lay.invoiceHeadingPaid || 'مدفوعة بالكامل'
    : paidNum > 0
    ? 'آجل (مدفوع جزئياً)'
    : lay.invoiceHeadingNotPaid || 'آجل بالكامل';

  const activeCustomProdCols = [0, 1, 2, 3].filter((i) => lay.productCustomFields?.[i]);
  const showUnitPriceCol = Boolean(lay.showUnitPriceCol);
  const showDiscountCol = Boolean(lay.showDiscountCol);

  const itemsRows = (invoice.items || [])
    .map(
      (line) => `
      <tr>
        <td style="text-align:right;padding:3px 0;font-weight:700;">
          ${line.name}
          ${lay.showSku && line.sku ? `<div style="font-size:9px;color:#555;">${line.sku}</div>` : ''}
          ${lay.showBrand && line.brand ? `<div style="font-size:9px;color:#555;">${line.brand}</div>` : ''}
        </td>
        <td style="text-align:center;padding:3px 2px;">${line.qty}</td>
        ${showUnitPriceCol ? `<td style="text-align:center;padding:3px 2px;">${formatMoney(line.price || 0)}</td>` : ''}
        ${showDiscountCol ? `<td style="text-align:center;padding:3px 2px;">${formatMoney(line.discount || 0)}</td>` : ''}
        ${activeCustomProdCols.map((ci) => `<td style="text-align:center;padding:3px 2px;">${line[`customField${ci + 1}`] || '—'}</td>`).join('')}
        <td style="text-align:left;padding:3px 0;font-weight:700;">${formatMoney(
          Number(line.qty) * Number(line.price)
        )}</td>
      </tr>`
    )
    .join('');

  const qrData = encodeURIComponent(
    portalUrl ||
      `SELLER:${settings.businessName}|VAT:${settings.taxNumber}|INV:${invoice.invoiceNumber}|DATE:${invoice.date}|TOTAL:${invoice.total}|TAX:${invoice.vatAmount}`
  );

  const rep = repairInfo || invoice.repairInfo || null;
  const repCfg = lay.repair || {};
  const repairHtml = rep
    ? `<div style="border:1px solid #000;border-radius:4px;padding:4px 6px;margin:5px 0;">
         <div class="bold center" style="border-bottom:1px dashed #000;padding-bottom:2px;margin-bottom:3px;">بيان الصيانة والإصلاح</div>
         ${rep.jobNumber ? `<div class="row"><span>رقم طلب الصيانة:</span><span class="bold">${rep.jobNumber}</span></div>` : ''}
         ${(rep.device || rep.brand || rep.model) && repCfg.showDevice !== false ? `<div class="row"><span>${repCfg.deviceLabel || 'الجهاز / الموديل:'}</span><span class="bold">${[repCfg.showBrand !== false ? rep.brand : '', rep.device, repCfg.showModel !== false ? rep.model : ''].filter(Boolean).join(' ')}</span></div>` : ''}
         ${rep.serialNumber && repCfg.showSerialNo !== false ? `<div class="row"><span>${repCfg.serialNoLabel || 'الرقم التسلسلي S/N:'}</span><span class="bold">${rep.serialNumber}</span></div>` : ''}
         ${rep.status && repCfg.showRepairStatus !== false ? `<div class="row"><span>${repCfg.repairStatusLabel || 'حالة الصيانة:'}</span><span class="bold">${rep.status}</span></div>` : ''}
         ${rep.technician ? `<div class="row"><span>الفني المسؤول:</span><span>${rep.technician}</span></div>` : ''}
         ${rep.dueDate ? `<div class="row"><span>تاريخ التسليم:</span><span>${rep.dueDate}</span></div>` : ''}
         ${rep.defects && repCfg.showDefects !== false ? `<div style="margin-top:2px;font-size:${is58 ? '9px' : '10px'};"><b>${repCfg.defectsLabel || 'العطل / الملاحظات:'}</b> ${rep.defects}</div>` : ''}
       </div>`
    : '';

  const subHeadingsHtml = [1, 2, 3, 4, 5]
    .slice(0, Number(lay.subHeadingsCount || 0))
    .map((n) => (lay[`subHeading${n}`] ? `<div style="font-size:10px;">${lay[`subHeading${n}`]}</div>` : ''))
    .join('');

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${invoice.invoiceNumber}</title>
  <style>
    ${pageCss}
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Tajawal', 'Segoe UI', Tahoma, Arial, sans-serif;
      width: ${bodyWidth};
      margin: 0 auto;
      padding: ${isA4 ? '8mm' : '3mm 2mm'};
      color: #000;
      background: #fff;
      font-size: ${fontSize};
      line-height: 1.45;
    }
    .center { text-align: center; }
    .bold { font-weight: 800; }
    .divider { border-top: 1px dashed #000; margin: 6px 0; }
    .row { display: flex; justify-content: space-between; margin: 2px 0; }
    table { width: 100%; border-collapse: collapse; margin: 4px 0; }
    th { border-bottom: 1px solid #000; padding: 4px 0; font-size: ${is58 ? '9.5px' : '11px'}; }
    .grand { font-size: ${isA4 ? '16px' : is58 ? '13px' : '15px'}; font-weight: 900; padding: 4px 0; }
    .qr-box { text-align: center; margin-top: 8px; }
  </style>
</head>
<body>
  <div class="center">
    ${lay.showLogo !== false ? `<div class="bold" style="font-size:${isA4 ? '12px' : is58 ? '9.5px' : '10.5px'};margin-bottom:3px;">تم التطوير @ ELMGHRABI</div>` : ''}
    ${lay.showBusinessName !== false ? `<div class="bold" style="font-size:${isA4 ? '20px' : is58 ? '14px' : '16px'};">${settings.businessName || 'تم التطوير @ ELMGHRABI'}</div>` : ''}
    ${lay.headerText ? `<div class="bold" style="margin-top:2px;">${lay.headerText}</div>` : ''}
    ${subHeadingsHtml}
    ${lay.showLandmark !== false && settings.address ? `<div>${settings.address}</div>` : ''}
    ${lay.showMobileNumber !== false && settings.phone ? `<div>هاتف: ${settings.phone}</div>` : ''}
    ${lay.showTax1 !== false && settings.taxNumber ? `<div>الرقم الضريبي: ${settings.taxNumber}</div>` : ''}
  </div>

  <div class="divider"></div>
  ${lay.invoiceHeading ? `<div class="center bold" style="margin-bottom:4px;">${lay.invoiceHeading}</div>` : ''}

  <div class="row"><span>${lay.invoiceNoPrefix || 'رقم الفاتورة'}:</span><span class="bold">${invoice.invoiceNumber}</span></div>
  <div class="row"><span>${lay.dateLabel || 'التاريخ'}:</span><span>${invoice.date}</span></div>
  ${lay.showCustomer !== false ? `<div class="row"><span>${lay.customerLabel || 'العميل'}:</span><span class="bold">${invoice.customerName || 'عميل نقدي'}</span></div>` : ''}
  ${lay.showSalesPerson !== false ? `<div class="row"><span>${lay.salesPersonLabel || 'القائم بالبيع'}:</span><span class="bold">${sellerName}</span></div>` : ''}
  ${lay.showPrinterPerson !== false ? `<div class="row"><span>${lay.printerPersonLabel || 'القائم بالطباعة'}:</span><span class="bold">${printerName}</span></div>` : ''}
  <div class="row"><span>طريقة الدفع:</span><span class="bold">${invoice.paymentMethod || 'نقدي'}</span></div>
  <div class="row"><span>حالة السداد:</span><span class="bold">${paymentStatusLabel}</span></div>

  ${repairHtml}

  <div class="divider"></div>

  <table>
    <thead>
      <tr>
        <th style="text-align:right;">${lay.tableProductLabel || 'الصنف'}</th>
        <th style="text-align:center;">${lay.tableQtyLabel || 'ك'}</th>
        ${showUnitPriceCol ? `<th style="text-align:center;">${lay.tableUnitPriceLabel || 'السعر'}</th>` : ''}
        ${showDiscountCol ? `<th style="text-align:center;">${lay.itemDiscountLabel || 'الخصم'}</th>` : ''}
        ${activeCustomProdCols.map((ci) => `<th style="text-align:center;">${lay.productCustomFieldLabels?.[ci] || `حقل ${ci + 1}`}</th>`).join('')}
        <th style="text-align:left;">${lay.tableSubtotalLabel || 'الإجمالي'}</th>
      </tr>
    </thead>
    <tbody>${itemsRows}</tbody>
  </table>

  <div class="divider"></div>

  <div class="row"><span>${lay.subTotalLabel || 'المجموع الفرعي'}:</span><span>${formatMoney(invoice.subtotal)}</span></div>
  ${Number(invoice.discount) > 0 ? `<div class="row"><span>${lay.discountLabel || 'الخصم'}:</span><span>- ${formatMoney(invoice.discount)}</span></div>` : ''}
  ${Number(invoice.shipping) > 0 ? `<div class="row"><span>الشحن والتوصيل:</span><span>${formatMoney(invoice.shipping)}</span></div>` : ''}
  <div class="row"><span>${lay.taxLabel || 'الضريبة'} (${settings.vatRate || 0}%):</span><span>${formatMoney(invoice.vatAmount)}</span></div>
  <div class="divider"></div>
  <div class="row grand"><span>${lay.totalLabel || 'إجمالي الفاتورة'}:</span><span>${formatMoney(totalNum)}</span></div>
  ${
    lay.showPayments !== false
      ? `<div style="border:1px solid #000;border-radius:4px;padding:4px 6px;margin:4px 0;">
          <div class="row bold"><span>${isInstallment ? 'المقدم المدفوع:' : lay.paidLabel || 'المبلغ المدفوع:'}</span><span>${formatMoney(paidNum)}</span></div>
          ${
            isCredit || isInstallment || remainingNum > 0
              ? `<div class="row bold" style="font-size:${isA4 ? '14px' : is58 ? '11.5px' : '13px'};"><span>${isInstallment ? 'المتبقي للتقسيط:' : lay.totalDueLabel || 'المبلغ المتبقي:'}</span><span>${formatMoney(remainingNum)}</span></div>`
              : ''
          }
          ${
            installmentPlan
              ? `<div class="divider"></div>
                 <div class="row"><span>عدد الأقساط:</span><span class="bold">${installmentPlan.months} شهر</span></div>
                 <div class="row"><span>القسط الشهري:</span><span class="bold">${formatMoney(installmentPlan.monthlyAmount)}</span></div>
                 <div class="row"><span>إجمالي الممول:</span><span class="bold">${formatMoney(installmentPlan.financedAmount)}</span></div>`
              : ''
          }
        </div>`
      : ''
  }

  <div class="divider"></div>
  <div class="qr-box">
    ${lay.showQrCode !== false ? `<img src="https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${qrData}" width="${is58 ? 88 : 112}" height="${is58 ? 88 : 112}" alt="QR" />` : ''}
    ${lay.showQrCode !== false && lay.showQrCodeLabel !== false ? `<div style="margin-top:4px;font-size:${is58 ? '8.5px' : '9.5px'};font-weight:800;">امسح الباركود لفتح كشف حسابك ومعرفة المدفوع والمتبقي</div>` : ''}
    <div style="margin-top:3px;font-size:${is58 ? '9px' : '10px'};font-weight:700;">${lay.footerText || settings.invoiceFooter || 'شكراً لتعاملكم مع المغــــــربي كلاود'}</div>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();

  iframe.onload = () => {
    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 250);
  };
}

export function InvoiceReceiptModal({ invoice, onClose }) {
  const {
    settings,
    user,
    installments,
    contacts,
    addonData,
    formatMoney,
    getCustomerPortalUrl,
    syncPublicCustomerPortal,
    t,
  } = useApp();
  const savedPrinters = addonData?.printers || [];
  const savedLayouts = Array.isArray(addonData?.invoice_layouts) ? addonData.invoice_layouts : [];
  const [selectedLayoutId, setSelectedLayoutId] = useState(
    () => (savedLayouts.find((l) => l.isDefault) || savedLayouts[0])?.id || 'layout-elmghrabi-default'
  );
  const activeLayout =
    savedLayouts.find((l) => l.id === selectedLayoutId) ||
    savedLayouts.find((l) => l.isDefault) ||
    savedLayouts[0] ||
    null;
  const lay = activeLayout || {};
  const activeCustomProdCols = [0, 1, 2, 3].filter((i) => lay.productCustomFields?.[i]);

  const [selectedPrinterId, setSelectedPrinterId] = useState(
    () => savedPrinters.find((p) => p.isDefault)?.id || savedPrinters[0]?.id || ''
  );
  const [paperWidth, setPaperWidth] = useState(
    () => localStorage.getItem('elmghrabi_paper_width') || settings.thermalPaperWidth || '80mm'
  );

  useEffect(() => {
    if (invoice) {
      syncPublicCustomerPortal(invoice);
    }
  }, [invoice, syncPublicCustomerPortal]);

  if (!invoice) return null;

  const totalNum = Number(invoice.total || 0);
  const paidNum = Number(invoice.paidAmount ?? totalNum);
  const remainingNum = Math.max(0, Math.round((totalNum - paidNum) * 100) / 100);
  const matchedPlan = (installments || []).find(
    (p) => p.invoiceNumber && p.invoiceNumber === invoice.invoiceNumber
  );
  const matchedRepairJob = (addonData?.repair_jobs || []).find(
    (j) => j.invoiceNumber && j.invoiceNumber === invoice.invoiceNumber
  );
  const repairInfo = invoice.repairInfo || (matchedRepairJob
    ? {
        jobNumber: matchedRepairJob.jobNumber,
        serviceType: matchedRepairJob.serviceType,
        brand: matchedRepairJob.brand,
        device: matchedRepairJob.device,
        model: matchedRepairJob.model,
        serialNumber: matchedRepairJob.serialNumber,
        status: matchedRepairJob.status,
        dueDate: matchedRepairJob.dueDate,
        technician: matchedRepairJob.technician,
        defects: matchedRepairJob.problemReported,
      }
    : null);
  const matchedContact = (contacts || []).find((c) => c.id === invoice.customerId);
  const customerPhoneClean = (matchedContact?.phone || invoice.customerPhone || '').replace(/[^0-9]/g, '');
  const isInstallment = invoice.paymentMethod === 'بالتقسيط' || Boolean(matchedPlan);
  const isCredit =
    invoice.paymentMethod === 'آجل' ||
    invoice.status === 'unpaid' ||
    invoice.status === 'partial' ||
    remainingNum > 0;
  const paymentStatusLabel = isInstallment
    ? t('بالتقسيط', 'Installments')
    : remainingNum <= 0
    ? t('مدفوعة بالكامل', 'Fully Paid')
    : paidNum > 0
    ? t('آجل (مدفوع جزئياً)', 'Partial Credit')
    : t('آجل بالكامل', 'Full Credit');

  const sellerName =
    invoice.cashierName || invoice.createdBy || settings?.ownerName || t('الكاشير', 'Cashier');
  const printerName =
    user?.displayName ||
    user?.username ||
    user?.email ||
    invoice.printedBy ||
    settings?.ownerName ||
    sellerName;

  const portalUrl = getCustomerPortalUrl(invoice);
  const qrPayload = portalUrl;

  const handleSelectPaper = (w) => {
    setPaperWidth(w);
    localStorage.setItem('elmghrabi_paper_width', w);
  };

  const handleThermalPrint = () => {
    printThermalHtml({
      invoice,
      settings,
      paperWidth,
      formatMoney,
      installmentPlan: matchedPlan || null,
      portalUrl,
      repairInfo,
      printedBy: printerName,
      layoutConfig: activeLayout,
    });
  };

  const handleShareWhatsApp = async () => {
    await syncPublicCustomerPortal(invoice);
    const repairText = repairInfo
      ? `🔧 بيان الصيانة (${repairInfo.jobNumber || 'صيانة'}): ${[repairInfo.brand, repairInfo.device, repairInfo.model].filter(Boolean).join(' ')}${repairInfo.serialNumber ? ` | S/N: ${repairInfo.serialNumber}` : ''} | الحالة: ${repairInfo.status || '—'}\n`
      : '';
    const msg = encodeURIComponent(
      `مرحباً ${invoice.customerName || 'عميلنا العزيز'} 👋\n` +
        `فاتورة رقم: ${invoice.invoiceNumber}\n` +
        `من: ${settings.businessName || 'المغــــــربي كلاود'}\n` +
        repairText +
        `━━━━━━━━━━━━━━\n` +
        `إجمالي الفاتورة: ${formatMoney(totalNum)}\n` +
        `المدفوع: ${formatMoney(paidNum)}\n` +
        `المتبقي: ${formatMoney(remainingNum)}\n` +
        `━━━━━━━━━━━━━━\n` +
        `اضغط على الرابط التالي لفتح كشف حسابك بالكامل والاطلاع على الفواتير والمدفوع والمتبقي:\n` +
        `${portalUrl}`
    );
    const target = customerPhoneClean ? `https://wa.me/${customerPhoneClean}?text=${msg}` : `https://wa.me/?text=${msg}`;
    window.open(target, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-auto">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
              {['80mm', '58mm', 'A4'].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => handleSelectPaper(w)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                    paperWidth === w ? 'gradient-brand-rtl text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {w === 'A4' ? 'A4' : `${t('حراري', 'Thermal')} ${w}`}
                </button>
              ))}
            </div>
            {savedPrinters.length > 0 && (
              <select
                value={selectedPrinterId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedPrinterId(id);
                  const pr = savedPrinters.find((x) => x.id === id);
                  if (pr?.paperWidth) handleSelectPaper(pr.paperWidth);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-extrabold text-blue-700"
                title={t('اختر طابعة الإيصالات', 'Select Receipt Printer')}
              >
                {savedPrinters.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    🖨️ {pr.name} ({pr.roleLabel || pr.connectionType})
                  </option>
                ))}
              </select>
            )}
            {savedLayouts.length > 0 && (
              <select
                value={selectedLayoutId}
                onChange={(e) => setSelectedLayoutId(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-extrabold text-indigo-700"
                title={t('اختر شكل الفاتورة', 'Select Invoice Layout')}
              >
                {savedLayouts.map((l) => (
                  <option key={l.id} value={l.id}>
                    📄 {l.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm cursor-pointer"
              title={t('مشاركة رابط وباركود حساب العميل على واتساب', 'Share Customer Portal via WhatsApp')}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {t('مشاركة حساب العميل واتساب', 'WhatsApp Account')}
            </button>
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold"
              title={t('معاينة صفحة حساب العميل', 'Open Customer Portal')}
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
            </a>
            <button
              type="button"
              onClick={handleThermalPrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {t(`طباعة (${paperWidth})`, `Print (${paperWidth})`)}
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Visual Preview Scaled to Chosen Thermal Width */}
        <div className="p-5 bg-slate-100/80 flex justify-center">
          <div
            className={`bg-white text-slate-900 p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5 transition-all ${
              paperWidth === '58mm'
                ? 'w-[250px] text-[11px]'
                : paperWidth === '80mm'
                ? 'w-[320px] text-xs'
                : 'w-full text-xs'
            }`}
          >
            <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-1">
              {lay.showLogo !== false && (
                <div className="flex justify-center">
                  <BrandLogo size={32} titleText="تم التطوير @ ELMGHRABI" />
                </div>
              )}
              {lay.showBusinessName !== false && <div className="font-bold text-slate-700">{settings.businessName}</div>}
              {lay.headerText && <div className="text-[11px] font-extrabold text-blue-700">{lay.headerText}</div>}
              {[1, 2, 3, 4, 5].slice(0, Number(lay.subHeadingsCount || 0)).map((num) =>
                lay[`subHeading${num}`] ? <div key={num} className="text-[10px] text-slate-500">{lay[`subHeading${num}`]}</div> : null
              )}
              {lay.showLandmark !== false && <div className="text-[11px] text-slate-500">{settings.address}</div>}
              {lay.showTax1 !== false && (
                <div className="text-[11px] text-slate-500">
                  {t('الرقم الضريبي:', 'Tax ID:')} {settings.taxNumber}
                </div>
              )}
            </div>

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">{lay.invoiceNoPrefix || t('الفاتورة:', 'Invoice:')}</span>
                <span className="font-mono font-black text-blue-700">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{lay.dateLabel || t('التاريخ:', 'Date:')}</span>
                <span className="font-mono">{invoice.date}</span>
              </div>
              {lay.showCustomer !== false && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{lay.customerLabel || t('العميل:', 'Customer:')}</span>
                  <span className="font-extrabold">{invoice.customerName}</span>
                </div>
              )}
              {lay.showSalesPerson !== false && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{lay.salesPersonLabel || t('القائم بالبيع:', 'Sold By:')}</span>
                  <span className="font-extrabold text-slate-900">{sellerName}</span>
                </div>
              )}
              {lay.showPrinterPerson !== false && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{lay.printerPersonLabel || t('القائم بالطباعة:', 'Printed By:')}</span>
                  <span className="font-extrabold text-blue-700">{printerName}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">{t('الدفع:', 'Method:')}</span>
                <span className="font-bold">{invoice.paymentMethod}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">{t('حالة السداد:', 'Status:')}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                    isInstallment
                      ? 'bg-indigo-100 text-indigo-700'
                      : remainingNum > 0
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {paymentStatusLabel}
                </span>
              </div>
            </div>

            {/* Repair Statement Box inside Invoice Preview */}
            {repairInfo && (
              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1 text-[11px]">
                <div className="font-black text-blue-800 border-b border-blue-200 pb-1 text-center">
                  {t('بيان الصيانة والإصلاح', 'Repair Statement')}
                </div>
                {repairInfo.jobNumber && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('رقم طلب الصيانة:', 'Job Sheet #:')}</span>
                    <span className="font-mono font-black text-blue-700">{repairInfo.jobNumber}</span>
                  </div>
                )}
                {(repairInfo.brand || repairInfo.device || repairInfo.model) && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('الجهاز / الموديل:', 'Device / Model:')}</span>
                    <span className="font-extrabold text-slate-900">
                      {[repairInfo.brand, repairInfo.device, repairInfo.model].filter(Boolean).join(' ')}
                    </span>
                  </div>
                )}
                {repairInfo.serialNumber && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('الرقم التسلسلي S/N:', 'Serial #:')}</span>
                    <span className="font-mono font-bold text-slate-800">{repairInfo.serialNumber}</span>
                  </div>
                )}
                {repairInfo.status && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('حالة الصيانة:', 'Repair Status:')}</span>
                    <span className="font-black text-emerald-700">{repairInfo.status}</span>
                  </div>
                )}
                {repairInfo.technician && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('الفني المسؤول:', 'Technician:')}</span>
                    <span className="font-bold">{repairInfo.technician}</span>
                  </div>
                )}
                {repairInfo.dueDate && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('تاريخ التسليم:', 'Due Date:')}</span>
                    <span className="font-mono">{repairInfo.dueDate}</span>
                  </div>
                )}
                {repairInfo.defects && (
                  <div className="pt-1 border-t border-blue-200/70 text-[10px] text-slate-700">
                    <b>{t('العطل / الملاحظات:', 'Defects:')}</b> {repairInfo.defects}
                  </div>
                )}
              </div>
            )}

            <table className="w-full text-[11px] border-t border-dashed border-slate-300">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1.5 text-start">{lay.tableProductLabel || t('الصنف', 'Item')}</th>
                  <th className="py-1.5 text-center">{lay.tableQtyLabel || t('ك', 'Q')}</th>
                  {lay.showUnitPriceCol && <th className="py-1.5 text-center">{lay.tableUnitPriceLabel || 'السعر'}</th>}
                  {activeCustomProdCols.map((ci) => (
                    <th key={ci} className="py-1.5 text-center">{lay.productCustomFieldLabels?.[ci] || `حقل ${ci + 1}`}</th>
                  ))}
                  <th className="py-1.5 text-end">{lay.tableSubtotalLabel || t('الإجمالي', 'Total')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(invoice.items || []).map((line, i) => (
                  <tr key={i}>
                    <td className="py-1.5 font-bold text-slate-800">
                      {line.name}
                      {lay.showSku && line.sku && <span className="block text-[9px] text-slate-400 font-mono">{line.sku}</span>}
                    </td>
                    <td className="py-1.5 text-center">{line.qty}</td>
                    {lay.showUnitPriceCol && <td className="py-1.5 text-center">{formatMoney(line.price)}</td>}
                    {activeCustomProdCols.map((ci) => (
                      <td key={ci} className="py-1.5 text-center text-slate-500">{line[`customField${ci + 1}`] || '—'}</td>
                    ))}
                    <td className="py-1.5 text-end font-bold">{formatMoney(line.qty * line.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-dashed border-slate-300 pt-2.5 space-y-1 text-[11px]">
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
              {Number(invoice.shipping) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>{t('الشحن والتوصيل', 'Shipping')}</span>
                  <span>{formatMoney(invoice.shipping)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>{t('الضريبة', 'VAT')} ({settings.vatRate}%)</span>
                <span>{formatMoney(invoice.vatAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-slate-900 pt-1.5 border-t border-slate-200">
                <span>{t('إجمالي الفاتورة', 'Invoice Total')}</span>
                <span className="text-blue-600">{formatMoney(totalNum)}</span>
              </div>

              {/* Detailed Payment Breakdown Box (Always shows Paid & Remaining for Credit / Installment) */}
              <div
                className={`mt-2 p-2.5 rounded-xl border space-y-1 ${
                  isCredit || isInstallment
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-emerald-50/60 border-emerald-200'
                }`}
              >
                <div className="flex justify-between font-extrabold text-emerald-700">
                  <span>{isInstallment ? t('المقدم المدفوع:', 'Down Payment:') : t('المبلغ المدفوع:', 'Paid Amount:')}</span>
                  <span>{formatMoney(paidNum)}</span>
                </div>
                {(isCredit || isInstallment || remainingNum > 0) && (
                  <div className="flex justify-between font-black text-rose-600 text-xs pt-1 border-t border-amber-200/70">
                    <span>
                      {isInstallment ? t('المتبقي للتقسيط:', 'Remaining (Installments):') : t('المبلغ المتبقي (آجل):', 'Remaining (Credit):')}
                    </span>
                    <span>{formatMoney(remainingNum)}</span>
                  </div>
                )}
                {matchedPlan && (
                  <div className="pt-1.5 mt-1 border-t border-dashed border-amber-300 space-y-0.5 text-[10px] text-indigo-900 font-bold">
                    <div className="flex justify-between">
                      <span>{t('عدد الأقساط:', 'Months:')}</span>
                      <span>{matchedPlan.months} {t('شهور', 'mo')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('قيمة القسط الشهري:', 'Monthly Installment:')}</span>
                      <span className="font-black">{formatMoney(matchedPlan.monthlyAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('الإجمالي المموّل:', 'Total Financed:')}</span>
                      <span className="font-black">{formatMoney(matchedPlan.financedAmount)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-dashed border-slate-300 flex flex-col items-center gap-1.5 text-center">
              {lay.showQrCode !== false && (
                <>
                  <QrCodeSvg value={qrPayload} size={paperWidth === '58mm' ? 84 : 100} />
                  {lay.showQrCodeLabel !== false && (
                    <div className="text-[10px] font-extrabold text-blue-700">
                      {t('امسح الباركود لفتح كشف حساب العميل', 'Scan QR to open Customer Account')}
                    </div>
                  )}
                </>
              )}
              <div className="text-[10px] font-bold text-slate-600">{lay.footerText || settings.invoiceFooter}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
