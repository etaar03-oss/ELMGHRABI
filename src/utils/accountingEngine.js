import { sameBranchName } from './branchAccess.js';

// Unified Live Accounting Engine for ELMGHRABI Cloud
// Connects Chart of Accounts, Account Book, Profit & Loss, Trading Report,
// Trial Balance, Cash Flow, Balance Sheet, Vouchers, Account Movements, Checks & Equity Partners.

export const DEFAULT_ACCOUNT_TYPES = [
  { id: 'at-assets', name: 'الأصول', primaryType: 'debit', parentId: null, isSystem: true },
  { id: 'at-curr-assets', name: 'الأصول المتداولة', primaryType: 'debit', parentId: 'at-assets', isSystem: true },
  { id: 'at-fixed-assets', name: 'الأصول الثابتة', primaryType: 'debit', parentId: 'at-assets', isSystem: true },
  { id: 'at-liabilities', name: 'الالتزامات', primaryType: 'credit', parentId: null, isSystem: true },
  { id: 'at-curr-liab', name: 'الالتزامات المتداولة', primaryType: 'credit', parentId: 'at-liabilities', isSystem: true },
  { id: 'at-noncurr-liab', name: 'الالتزامات غير المتداولة', primaryType: 'credit', parentId: 'at-liabilities', isSystem: true },
  { id: 'at-equity', name: 'حقوق الملكية', primaryType: 'credit', parentId: null, isSystem: true },
];

export const DEFAULT_ACCOUNTS = [
  {
    id: 'acc-cash-main',
    name: 'الصندوق الرئيسي',
    accountNumber: '1001',
    accountTypeId: 'at-curr-assets',
    openingBalance: 0,
    note: 'الصندوق النقدي الرئيسي للفرع',
    status: 'active',
    createdBy: 'النظام',
    createdAt: '2026-01-01',
    isSystem: true,
  },
  {
    id: 'acc-bank-main',
    name: 'حساب البنك',
    accountNumber: '1002',
    accountTypeId: 'at-curr-assets',
    openingBalance: 0,
    note: 'حساب التحويلات والبطاقات البنكية',
    status: 'active',
    createdBy: 'النظام',
    createdAt: '2026-01-01',
    isSystem: true,
  },
  {
    id: 'acc-cheques-main',
    name: 'حساب شيكات تحت التحصيل',
    accountNumber: '1003',
    accountTypeId: 'at-curr-assets',
    openingBalance: 0,
    note: 'حساب الشيكات الواردة قيد التحصيل',
    status: 'active',
    createdBy: 'النظام',
    createdAt: '2026-01-01',
    isSystem: true,
  },
];

export function resolveAccountTypeMeta(accountTypeId, accountTypes) {
  const list = accountTypes?.length ? accountTypes : DEFAULT_ACCOUNT_TYPES;
  const found = list.find((t) => t.id === accountTypeId) || list[1] || DEFAULT_ACCOUNT_TYPES[1];
  const parent = found?.parentId ? list.find((t) => t.id === found.parentId) : null;
  return {
    typeId: found?.id || 'at-curr-assets',
    parentName: parent ? parent.name : found?.name || 'الأصول',
    subName: parent ? found.name : '—',
    primaryType: found?.primaryType || 'debit',
  };
}

export function guessAccountIdFromMethod(method, accounts) {
  const m = String(method || '').toLowerCase();
  const bankAcc = accounts.find((a) => a.id === 'acc-bank-main' || String(a.name).includes('بنك') || String(a.name).includes('محفظ'));
  const chqAcc = accounts.find((a) => a.id === 'acc-cheques-main' || String(a.name).includes('شيك'));
  const cashAcc = accounts.find((a) => a.id === 'acc-cash-main' || String(a.name).includes('صندوق') || String(a.name).includes('خزين')) || accounts[0];
  if (m.includes('شيك') || m.includes('cheque') || m.includes('check')) return chqAcc?.id || cashAcc?.id || 'acc-cheques-main';
  if (m.includes('بطاق') || m.includes('بنك') || m.includes('تحويل') || m.includes('محفظ') || m.includes('card') || m.includes('bank')) {
    return bankAcc?.id || cashAcc?.id || 'acc-bank-main';
  }
  return cashAcc?.id || 'acc-cash-main';
}

export function buildAccountingSnapshot({
  addonData = {},
  invoices = [],
  purchases = [],
  expenses = [],
  products = [],
  contacts = [],
  checks = [],
  settings = {},
  branchFilter = 'all',
}) {
  const fallbackBr = settings?.branchName || 'الفرع الرئيسي';
  const matchBr = (b) => !branchFilter || branchFilter === 'all' || sameBranchName(b, branchFilter, fallbackBr);
  const fInvoicesIn = (invoices || []).filter((i) => matchBr(i.branch || i.branchName));
  const fPurchasesIn = (purchases || []).filter((p) => matchBr(p.branch));
  const fExpensesIn = (expenses || []).filter((e) => matchBr(e.branch));
  const savedTypes = addonData.account_types || [];
  const accountTypes = savedTypes.length > 0 ? savedTypes : DEFAULT_ACCOUNT_TYPES;

  const savedAccounts = (Array.isArray(addonData.accounts) ? addonData.accounts : []).filter(
    (acc) => !branchFilter || branchFilter === 'all' || !acc.branch || sameBranchName(acc.branch, branchFilter, fallbackBr)
  );
  const accounts = savedAccounts;

  const manualTxns = addonData.account_txns || [];
  const vouchers = addonData.vouchers || [];
  const accountOverrides = addonData.payment_account_links || [];
  const overrideMap = {};
  accountOverrides.forEach((o) => {
    if (o?.refKey && o?.accountId) overrideMap[o.refKey] = o.accountId;
  });

  const accById = {};
  accounts.forEach((a) => {
    accById[a.id] = a;
  });

  const getAccName = (id) => accById[id]?.name || 'غير مرتبط';

  const unifiedTxns = [];

  // 1. Opening balances of accounts
  accounts.forEach((acc) => {
    const ob = Number(acc.openingBalance || 0);
    if (ob !== 0) {
      const meta = resolveAccountTypeMeta(acc.accountTypeId, accountTypes);
      unifiedTxns.push({
        id: `ob-${acc.id}`,
        refKey: `ob-${acc.id}`,
        date: acc.createdAt || '2026-01-01',
        accountId: acc.id,
        accountName: acc.name,
        sourceType: 'opening_balance',
        description: `رصيد افتتاحي — ${acc.name}`,
        paymentMethod: 'رصيد افتتاحي',
        paymentDetails: acc.accountNumber || '—',
        refNo: `OB-${acc.accountNumber || acc.id}`,
        invoiceRef: '—',
        note: acc.note || '',
        createdBy: acc.createdBy || 'النظام',
        debit: meta.primaryType === 'debit' ? Math.max(0, ob) : Math.max(0, -ob),
        credit: meta.primaryType === 'credit' ? Math.max(0, ob) : Math.max(0, -ob),
        amount: Math.abs(ob),
        branch: settings.branchName || 'الفرع الرئيسي',
        isManual: false,
      });
    }
  });

  // 2. Manual account transactions (deposits, fund transfers)
  manualTxns.forEach((tx) => {
    const amt = Number(tx.amount || 0);
    if (amt <= 0) return;
    if (tx.kind === 'deposit') {
      unifiedTxns.push({
        id: tx.id,
        refKey: tx.id,
        date: tx.date || new Date().toISOString().slice(0, 10),
        accountId: tx.accountId,
        accountName: getAccName(tx.accountId),
        sourceType: 'deposit',
        description: `إيداع افتتاحي / نقدي — ${getAccName(tx.accountId)}`,
        paymentMethod: 'إيداع مباشر',
        paymentDetails: tx.refNo || tx.id,
        refNo: tx.refNo || `DEP-${String(tx.id).slice(-4)}`,
        invoiceRef: '—',
        note: tx.note || '',
        createdBy: tx.createdBy || 'النظام',
        debit: amt,
        credit: 0,
        amount: amt,
        branch: tx.branch || settings.branchName || 'الفرع الرئيسي',
        isManual: true,
        raw: tx,
      });
    } else if (tx.kind === 'transfer') {
      // Outgoing from source account (credit)
      unifiedTxns.push({
        id: `${tx.id}-out`,
        refKey: `${tx.id}-out`,
        date: tx.date || new Date().toISOString().slice(0, 10),
        accountId: tx.fromAccountId,
        accountName: getAccName(tx.fromAccountId),
        sourceType: 'transfer_out',
        description: `تحويل صادر إلى: ${getAccName(tx.toAccountId)}`,
        paymentMethod: 'تحويل بين الحسابات',
        paymentDetails: tx.refNo || tx.id,
        refNo: tx.refNo || `TRF-${String(tx.id).slice(-4)}`,
        invoiceRef: '—',
        note: tx.note || '',
        createdBy: tx.createdBy || 'النظام',
        debit: 0,
        credit: amt,
        amount: amt,
        branch: tx.branch || settings.branchName || 'الفرع الرئيسي',
        isManual: true,
        raw: tx,
      });
      // Incoming to destination account (debit)
      unifiedTxns.push({
        id: `${tx.id}-in`,
        refKey: `${tx.id}-in`,
        date: tx.date || new Date().toISOString().slice(0, 10),
        accountId: tx.toAccountId,
        accountName: getAccName(tx.toAccountId),
        sourceType: 'transfer_in',
        description: `تحويل وارد من: ${getAccName(tx.fromAccountId)}`,
        paymentMethod: 'تحويل بين الحسابات',
        paymentDetails: tx.refNo || tx.id,
        refNo: tx.refNo || `TRF-${String(tx.id).slice(-4)}`,
        invoiceRef: '—',
        note: tx.note || '',
        createdBy: tx.createdBy || 'النظام',
        debit: amt,
        credit: 0,
        amount: amt,
        branch: tx.branch || settings.branchName || 'الفرع الرئيسي',
        isManual: true,
        raw: tx,
      });
    }
  });

  // 3. Invoices (Sales collections -> Debit to cash/bank account)
  fInvoicesIn.forEach((inv) => {
    const paid = Number(inv.paidAmount || 0);
    if (paid <= 0) return;
    const refKey = `inv-${inv.id}`;
    const accountId = overrideMap[refKey] || inv.accountId || guessAccountIdFromMethod(inv.paymentMethod, accounts);
    unifiedTxns.push({
      id: refKey,
      refKey,
      date: inv.date || new Date().toISOString().slice(0, 10),
      accountId,
      accountName: getAccName(accountId),
      sourceType: 'sale',
      description: `بيع — العميل: ${inv.customerName || 'عميل نقدي'} | فاتورة: ${inv.invoiceNumber || inv.id}`,
      paymentMethod: inv.paymentMethod || 'نقدي',
      paymentDetails: `دفعة مبيعات (${inv.status === 'paid' ? 'مسدد' : 'جزئي'})`,
      refNo: `SP-${inv.invoiceNumber || String(inv.id).slice(-4)}`,
      invoiceRef: inv.invoiceNumber || inv.id,
      note: inv.notes || '',
      createdBy: inv.cashier || inv.createdBy || 'الكاشير',
      debit: paid,
      credit: 0,
      amount: paid,
      branch: inv.branch || settings.branchName || 'الفرع الرئيسي',
      isManual: false,
    });
  });

  // 4. Purchases (Supplier payments -> Credit from cash/bank account)
  fPurchasesIn.forEach((pur) => {
    const paid = Number(pur.paidAmount ?? pur.total ?? 0);
    if (paid <= 0) return;
    const refKey = `pur-${pur.id}`;
    const accountId = overrideMap[refKey] || pur.accountId || guessAccountIdFromMethod(pur.paymentMethod, accounts);
    unifiedTxns.push({
      id: refKey,
      refKey,
      date: pur.date || new Date().toISOString().slice(0, 10),
      accountId,
      accountName: getAccName(accountId),
      sourceType: 'purchase',
      description: `مشتريات — المورد: ${pur.supplierName || 'مورد'} | مرجع: ${pur.refNumber || pur.id}`,
      paymentMethod: pur.paymentMethod || 'نقدي',
      paymentDetails: 'دفعة مشتريات',
      refNo: `PP-${pur.refNumber || String(pur.id).slice(-4)}`,
      invoiceRef: pur.refNumber || pur.id,
      note: pur.notes || '',
      createdBy: pur.createdBy || 'المشتريات',
      debit: 0,
      credit: paid,
      amount: paid,
      branch: pur.branch || settings.branchName || 'الفرع الرئيسي',
      isManual: false,
    });
  });

  // 5. Expenses (-> Credit from cash/bank account)
  fExpensesIn.forEach((exp) => {
    const amt = Number(exp.amount || 0);
    if (amt <= 0) return;
    const refKey = `exp-${exp.id}`;
    const accountId = overrideMap[refKey] || exp.accountId || guessAccountIdFromMethod(exp.paymentMethod, accounts);
    unifiedTxns.push({
      id: refKey,
      refKey,
      date: exp.date || new Date().toISOString().slice(0, 10),
      accountId,
      accountName: getAccName(accountId),
      sourceType: 'expense',
      description: `مصروف — ${exp.category || 'عام'}: ${exp.title || exp.description || ''}`,
      paymentMethod: exp.paymentMethod || 'نقدي',
      paymentDetails: exp.category || 'مصروف تشغيلي',
      refNo: `EP-${String(exp.id).slice(-4)}`,
      invoiceRef: exp.refNo || '—',
      note: exp.notes || '',
      createdBy: exp.createdBy || 'الإدارة',
      debit: 0,
      credit: amt,
      amount: amt,
      branch: exp.branch || settings.branchName || 'الفرع الرئيسي',
      isManual: false,
    });
  });

  // 6. Vouchers (Customer receipts = Debit, Supplier/Expense payments = Credit)
  vouchers.forEach((v) => {
    const amt = Number(v.amount || 0);
    if (amt <= 0) return;
    const refKey = `vch-${v.id}`;
    const accountId = overrideMap[refKey] || v.accountId || guessAccountIdFromMethod(v.paymentMethod, accounts);
    const isReceipt = v.kind === 'receipt';
    unifiedTxns.push({
      id: refKey,
      refKey,
      date: v.date || new Date().toISOString().slice(0, 10),
      accountId,
      accountName: getAccName(accountId),
      sourceType: isReceipt ? 'voucher_receipt' : v.kind === 'supplier' ? 'voucher_supplier' : 'voucher_expense',
      description: `${isReceipt ? 'سند قبض عميل' : v.kind === 'supplier' ? 'سند صرف مورد' : 'سند صرف مصروف'} — ${v.partyName || v.beneficiary || ''}`,
      paymentMethod: v.paymentMethod || 'نقدي',
      paymentDetails: v.category || (isReceipt ? 'دفعات عملاء' : 'سند صرف'),
      refNo: v.voucherNo || v.id,
      invoiceRef: v.invoiceRef || '—',
      note: v.note || '',
      createdBy: v.createdBy || 'الإدارة',
      debit: isReceipt ? amt : 0,
      credit: isReceipt ? 0 : amt,
      amount: amt,
      branch: v.branch || settings.branchName || 'الفرع الرئيسي',
      isManual: false,
    });
  });

  // 6b. Real Estate Collections (Rent, Deposits & Sale Payments -> Debit to cash/bank account)
  const reCollections = (Array.isArray(addonData.realestate_collections) ? addonData.realestate_collections : []).filter((rc) => matchBr(rc.branch));
  reCollections.forEach((rc) => {
    const amt = Number(rc.amount || 0);
    if (amt <= 0) return;
    const refKey = `recol-${rc.id}`;
    const accountId = overrideMap[refKey] || guessAccountIdFromMethod(rc.paymentMethod, accounts);
    unifiedTxns.push({
      id: refKey,
      refKey,
      date: rc.date || new Date().toISOString().slice(0, 10),
      accountId,
      accountName: getAccName(accountId),
      sourceType: 'realestate_collection',
      description: `تحصيل عقاري — ${rc.customerName || 'عميل'} | ${rc.unitTitle || ''}`,
      paymentMethod: rc.paymentMethod || 'نقدي',
      paymentDetails: rc.contractNo || 'عقد عقاري',
      refNo: rc.receiptNo || `RE-${String(rc.id).slice(-4)}`,
      invoiceRef: rc.contractNo || '—',
      note: rc.notes || '',
      createdBy: rc.collectorName || 'الإدارة',
      debit: amt,
      credit: 0,
      amount: amt,
      branch: rc.branch || settings.branchName || 'الفرع الرئيسي',
      isManual: false,
    });
  });

  // 6c. Solar Energy Collections (Contracts & Periodic Maintenance -> Debit to cash/bank)
  const solarCollections = (Array.isArray(addonData.solar_collections) ? addonData.solar_collections : []).filter((sc) => matchBr(sc.branch));
  solarCollections.forEach((sc) => {
    const amt = Number(sc.amount || 0);
    if (amt <= 0) return;
    const refKey = `solcol-${sc.id}`;
    const accountId = overrideMap[refKey] || guessAccountIdFromMethod(sc.paymentMethod, accounts);
    unifiedTxns.push({
      id: refKey,
      refKey,
      date: sc.date || new Date().toISOString().slice(0, 10),
      accountId,
      accountName: getAccName(accountId),
      sourceType: 'solar_collection',
      description: `طاقة شمسية — ${sc.customerName || 'عميل'} | ${sc.projectTitle || ''}`,
      paymentMethod: sc.paymentMethod || 'نقدي',
      paymentDetails: sc.contractNo || 'منظومة شمسية',
      refNo: sc.receiptNo || `SOL-${String(sc.id).slice(-4)}`,
      invoiceRef: sc.contractNo || '—',
      note: sc.notes || '',
      createdBy: sc.collectorName || 'الإدارة',
      debit: amt,
      credit: 0,
      amount: amt,
      branch: sc.branch || settings.branchName || 'الفرع الرئيسي',
      isManual: false,
    });
  });

  // 6d. Salons & Beauty Supplies Collections (Services POS, Bridal Packages & Deposits -> Debit to cash/bank)
  const salonCollections = (Array.isArray(addonData.salon_collections) ? addonData.salon_collections : []).filter((sc) => matchBr(sc.branch));
  salonCollections.forEach((sc) => {
    const amt = Number(sc.amount || 0);
    if (amt <= 0) return;
    const refKey = `salcol-${sc.id}`;
    const accountId = overrideMap[refKey] || guessAccountIdFromMethod(sc.paymentMethod, accounts);
    unifiedTxns.push({
      id: refKey,
      refKey,
      date: sc.date || new Date().toISOString().slice(0, 10),
      accountId,
      accountName: getAccName(accountId),
      sourceType: 'salon_collection',
      description: `كوافير ومستلزمات — ${sc.customerName || 'عميل'} | ${sc.title || ''}`,
      paymentMethod: sc.paymentMethod || 'نقدي',
      paymentDetails: sc.receiptNo || 'إيصال كوافير',
      refNo: sc.receiptNo || `SAL-${String(sc.id).slice(-4)}`,
      invoiceRef: sc.receiptNo || '—',
      note: sc.notes || '',
      createdBy: sc.cashierName || 'الإدارة',
      debit: amt,
      credit: 0,
      amount: amt,
      branch: sc.branch || settings.branchName || 'الفرع الرئيسي',
      isManual: false,
    });
  });

  // Sort chronologically
  unifiedTxns.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

  // Compute live balance per account
  const balanceMap = {};
  accounts.forEach((a) => {
    balanceMap[a.id] = 0;
  });
  unifiedTxns.forEach((tx) => {
    if (!tx.accountId) return;
    const acc = accById[tx.accountId];
    if (!acc) return;
    const meta = resolveAccountTypeMeta(acc.accountTypeId, accountTypes);
    if (meta.primaryType === 'credit') {
      balanceMap[tx.accountId] = (balanceMap[tx.accountId] || 0) + Number(tx.credit || 0) - Number(tx.debit || 0);
    } else {
      balanceMap[tx.accountId] = (balanceMap[tx.accountId] || 0) + Number(tx.debit || 0) - Number(tx.credit || 0);
    }
  });

  const enrichedAccounts = accounts.map((acc) => {
    const meta = resolveAccountTypeMeta(acc.accountTypeId, accountTypes);
    return {
      ...acc,
      parentTypeName: meta.parentName,
      subTypeName: meta.subName,
      primaryType: meta.primaryType,
      balance: Number((balanceMap[acc.id] || 0).toFixed(2)),
    };
  });

  // Aggregate core financial metrics (exclude returned, quotation, draft & proforma; respect taxExempt/0% setting)
  const isTaxExempt = Boolean(settings?.taxExempt) || Number(settings?.vatRate ?? 0) === 0;
  const activeInvoices = fInvoicesIn.filter(
    (i) => i.status !== 'returned' && i.status !== 'quotation' && i.status !== 'draft' && i.status !== 'proforma'
  );
  const totalSales = activeInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const totalSalesDiscount = activeInvoices.reduce((s, i) => s + Number(i.discount || 0), 0);
  const totalSalesShipping = activeInvoices.reduce((s, i) => s + Number(i.shipping || 0), 0);
  const totalSalesVat = isTaxExempt ? 0 : activeInvoices.reduce((s, i) => s + Number(i.vatAmount || 0), 0);
  const totalSalesExtra = activeInvoices.reduce(
    (s, i) => s + Number(i.serviceFee || i.extraCharges || i.extraService || 0),
    0
  );
  const netSalesExTaxShip = Math.max(0, totalSales - totalSalesVat - totalSalesShipping - totalSalesExtra);
  const totalSalesCollected = activeInvoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const totalCustomerDue = Math.max(0, totalSales - totalSalesCollected);

  const totalPurchases = fPurchasesIn.reduce((s, p) => s + Number(p.total || 0), 0);
  const totalPurchasesPaid = fPurchasesIn.reduce((s, p) => s + Number(p.paidAmount ?? p.total ?? 0), 0);
  const totalSupplierDue = Math.max(0, totalPurchases - totalPurchasesPaid);

  const totalExpenses = fExpensesIn.reduce((s, e) => s + Number(e.amount || 0), 0);
  const stockValue = products
    .filter((p) => !p.warehouse || branchFilter === 'all' || matchBr(p.warehouse))
    .reduce(
      (s, p) => s + (Number(p.stock || 0) < 9000 ? Number(p.stock || 0) * Number(p.costPrice || 0) : 0),
      0
    );

  // Compute COGS from actual product/purchase costPrice matched by id, sku, or name (never invent 62% fake cost)
  let computedCogs = 0;
  const prodCostById = {};
  const prodCostBySku = {};
  const prodCostByName = {};
  products.forEach((p) => {
    const cp = Number(p.costPrice || 0);
    prodCostById[p.id] = cp;
    if (p.sku) prodCostBySku[String(p.sku).trim()] = cp;
    if (p.name) prodCostByName[String(p.name).trim().toLowerCase()] = cp;
  });
  const purchCostById = {};
  const purchCostByName = {};
  purchases.forEach((pur) => {
    if (pur.status === 'returned') return;
    if (Array.isArray(pur.items) && pur.items.length) {
      pur.items.forEach((pi) => {
        const c = Number(pi.cost ?? pi.costPrice ?? pi.unitCost ?? 0);
        if (c > 0) {
          if (pi.productId) purchCostById[pi.productId] = c;
          if (pi.name) purchCostByName[String(pi.name).trim().toLowerCase()] = c;
        }
      });
    } else {
      const c = Number(pur.unitCost ?? pur.costPrice ?? 0);
      if (c > 0) {
        if (pur.productId) purchCostById[pur.productId] = c;
        if (pur.productName) purchCostByName[String(pur.productName).trim().toLowerCase()] = c;
      }
    }
  });
  activeInvoices.forEach((inv) => {
    if (Array.isArray(inv.items) && inv.items.length > 0) {
      inv.items.forEach((it) => {
        const itemCost = Number(it.costPrice || 0);
        const prodCost = Number(
          prodCostById[it.productId] ||
            prodCostBySku[String(it.sku || '').trim()] ||
            prodCostByName[String(it.name || '').trim().toLowerCase()] ||
            0
        );
        const purCost = Number(
          purchCostById[it.productId] ||
            purchCostByName[String(it.name || '').trim().toLowerCase()] ||
            0
        );
        const unitCost = itemCost > 0 ? itemCost : prodCost > 0 ? prodCost : purCost;
        computedCogs += unitCost * Number(it.qty || 1);
      });
    }
  });
  computedCogs = Math.round(computedCogs * 100) / 100;

  const reContracts = (Array.isArray(addonData.realestate_contracts) ? addonData.realestate_contracts : []).filter((c) => matchBr(c.branch));
  const realEstateLeaseRev = reCollections
    .filter((c) => c.kind === 'rent' || c.kind === 'reservation_deposit')
    .reduce((s, c) => s + Number(c.amount || 0), 0);
  const realEstateSaleProfit = reContracts
    .filter((c) => c.contractType === 'sale' && c.status !== 'cancelled')
    .reduce((s, c) => s + (Number(c.totalValue || 0) - Number(c.costBasis || 0)), 0);
  const realEstateRevenue = Math.round((realEstateLeaseRev + realEstateSaleProfit) * 100) / 100;

  const solarContracts = (Array.isArray(addonData.solar_projects) ? addonData.solar_projects : []).filter((p) => matchBr(p.branch));
  const solarMaintRev = solarCollections
    .filter((c) => c.kind === 'maintenance')
    .reduce((s, c) => s + Number(c.amount || 0), 0);
  const solarInstallProfit = solarContracts
    .filter((p) => p.status !== 'cancelled')
    .reduce((s, p) => s + (Number(p.totalValue || 0) - Number(p.costBasis || 0)), 0);
  const solarRevenue = Math.round((solarMaintRev + solarInstallProfit) * 100) / 100;

  const salonCheckouts = (Array.isArray(addonData.salon_checkouts) ? addonData.salon_checkouts : []).filter((c) => matchBr(c.branch));
  const salonSupplyLogs = (Array.isArray(addonData.salon_supply_logs) ? addonData.salon_supply_logs : []).filter((l) => matchBr(l.branch));
  const salonSvcRev = salonCheckouts.reduce((s, c) => s + Number(c.servicesTotal || 0) - Number(c.discount || 0), 0);
  const salonSupProfit = salonCheckouts.reduce((s, c) => s + (Number(c.suppliesTotal || 0) - Number(c.suppliesCogs || 0)), 0);
  const salonPkgRev = salonCollections
    .filter((c) => c.kind === 'package' || c.kind === 'appointment_deposit')
    .reduce((s, c) => s + Number(c.amount || 0), 0);
  const salonConsumedCost = salonSupplyLogs.reduce((s, l) => s + Number(l.totalCost || 0), 0);
  const salonRevenue = Math.round((salonSvcRev + salonSupProfit + salonPkgRev - salonConsumedCost) * 100) / 100;

  const grossProfit = Math.round((netSalesExTaxShip - computedCogs) * 100) / 100;
  const netProfit = Math.round((grossProfit + totalSalesShipping + totalSalesExtra + realEstateRevenue + solarRevenue + salonRevenue - totalExpenses) * 100) / 100;

  const partnersCapital = (addonData.equity_partners || []).reduce((s, p) => s + Number(p.capital || 0), 0);
  const unlinkedCount = unifiedTxns.filter((tx) => !tx.accountId || !accById[tx.accountId]).length;

  return {
    accountTypes,
    accounts: enrichedAccounts,
    unifiedTxns,
    vouchers,
    checks,
    unlinkedCount,
    metrics: {
      totalSales,
      totalSalesDiscount,
      totalSalesShipping,
      totalSalesVat,
      totalSalesCollected,
      totalCustomerDue,
      totalPurchases,
      totalPurchasesPaid,
      totalSupplierDue,
      totalExpenses,
      stockValue,
      cogs: computedCogs,
      grossProfit,
      netProfit,
      realEstateRevenue,
      solarRevenue,
      salonRevenue,
      partnersCapital,
    },
  };
}
