import React, { useState, useMemo, useEffect } from 'react';
import {
  Landmark,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  UserCheck,
  Building2,
  Printer,
  Plus,
  Trash2,
  X,
  FileSpreadsheet,
  Wallet,
  Banknote,
  Search,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { escapeHtml } from '../utils/safeHtml';
import { getPlanAccessContext } from '../utils/planAccess';
import { getBranchScope, sameBranchName as sameBrHelper } from '../utils/branchAccess';

const DEFAULT_VAULT = {
  id: 'vault-main',
  name: 'الخزينة الرئيسية',
  branch: 'الفرع الرئيسي',
  openingBalance: 0,
  isDefault: true,
};

export function TreasuryPage({ initialView = 'vault' }) {
  const {
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    invoices,
    installments,
    expenses,
    staffMembers,
    plans,
    settings,
    user,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  const planAccess = useMemo(
    () => getPlanAccessContext({ settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission }),
    [settings, plans, isSuperAdmin, isCompanyAdmin, hasPermission]
  );
  const isInstallmentsPlanAllowed = planAccess.isModuleAllowed('installments');
  const isRealEstatePlanAllowed = planAccess.isModuleAllowed('realestate');
  const isSolarPlanAllowed = planAccess.isModuleAllowed('solar');

  const isManagerView = Boolean(isSuperAdmin || isCompanyAdmin);
  const canSettle =
    planAccess.isModuleAllowed('treasury') &&
    (isManagerView || hasPermission('treasury.settle') || hasPermission('treasury.access') || hasPermission('module.treasury'));
  const canSeeReport =
    planAccess.isModuleAllowed('treasury') &&
    (isManagerView || hasPermission('treasury.report') || hasPermission('treasury.access') || hasPermission('module.treasury'));

  const [view, setView] = useState(initialView === 'staff-report' ? 'staff-report' : 'vault');
  useEffect(() => {
    setView(initialView === 'staff-report' ? 'staff-report' : 'vault');
  }, [initialView]);
  const todayIso = new Date().toISOString().slice(0, 10);

  // Filters
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [selectedStaffKey, setSelectedStaffKey] = useState('all');
  const [vaultFilter, setVaultFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modals
  const [txModal, setTxModal] = useState(false);
  const [txForm, setTxForm] = useState({
    type: 'remittance',
    vaultId: 'vault-main',
    staffKey: '',
    branch: settings?.branchName || 'الفرع الرئيسي',
    shiftId: '',
    amount: '',
    paymentMethod: 'نقدي',
    date: todayIso,
    notes: '',
  });
  const [vaultModal, setVaultModal] = useState(false);
  const [vaultForm, setVaultForm] = useState({
    name: '',
    branch: settings?.branchName || 'الفرع الرئيسي',
    openingBalance: '0',
  });
  const [receiptTx, setReceiptTx] = useState(null);

  const sameBranchName = (a, b) => {
    const na = String(a || settings?.branchName || 'الفرع الرئيسي').trim();
    const nb = String(b || '').trim();
    if (!nb || nb === 'all') return true;
    if (na === nb) return true;
    const baseA = na.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const baseB = nb.replace(/\s*\([^)]*\)\s*$/, '').trim();
    return Boolean(baseA && baseB && baseA === baseB);
  };

  // Vaults list (default + custom vaults — isolated strictly to branch for non-managers)
  const vaults = useMemo(() => {
    const saved = Array.isArray(addonData?.treasuries) ? addonData.treasuries : [];
    const hasMain = saved.some((v) => v.id === 'vault-main');
    const base = hasMain
      ? saved
      : [{ ...DEFAULT_VAULT, branch: settings?.branchName || 'الفرع الرئيسي' }, ...saved];
    if (canViewAllBranches && effectiveBranchFilter === 'all') return base;
    return base.filter((v) => sameBrHelper(v.branch, effectiveBranchFilter, settings?.branchName || 'الفرع الرئيسي'));
  }, [addonData?.treasuries, settings?.branchName, canViewAllBranches, effectiveBranchFilter]);

  const allBranchesRaw = useMemo(() => {
    const s = new Set([settings?.branchName || 'الفرع الرئيسي']);
    (addonData?.branches || []).forEach((b) => b?.name && s.add(b.name));
    (staffMembers || []).forEach((st) => {
      if (st?.branch) s.add(st.branch);
      (st?.allowedBranches || []).forEach((ab) => ab && s.add(ab));
    });
    invoices.forEach((inv) => {
      const b = inv.branch || inv.branchName;
      if (b) s.add(b);
    });
    return Array.from(s);
  }, [settings?.branchName, addonData?.branches, staffMembers, invoices]);

  const {
    showBranchFilter,
    canViewAllBranches,
    scopedBranchesList: branchesList,
    effectiveBranchFilter,
  } = getBranchScope({
    user,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    allBranches: allBranchesRaw,
    requestedBranch: branchFilter,
  });
  const canViewAllStaff = Boolean(isManagerView || canViewAllBranches);

  const returnedInvoiceNumbers = useMemo(() => {
    const s = new Set();
    (invoices || []).forEach((i) => {
      if (i.status === 'returned' && i.invoiceNumber) s.add(i.invoiceNumber);
    });
    return s;
  }, [invoices]);

  const livePlanMap = useMemo(() => {
    const m = new Map();
    (installments || []).forEach((pl) => {
      if (pl?.id && !(pl.invoiceNumber && returnedInvoiceNumbers.has(pl.invoiceNumber))) {
        m.set(pl.id, pl);
      }
    });
    return m;
  }, [installments, returnedInvoiceNumbers]);

  // Live debt settlements validated against existing non-returned installment plans
  const debtSettlements = useMemo(() => {
    const raw = Array.isArray(addonData?.debt_settlements) ? addonData.debt_settlements : [];
    const out = [];
    raw.forEach((dv) => {
      const allocs = Array.isArray(dv.allocations) ? dv.allocations : [];
      if (allocs.length === 0) {
        out.push(dv);
        return;
      }
      const origSum = allocs.reduce((s, a) => s + Number(a.paidNow || 0), 0);
      const validAllocs = allocs.filter((a) => {
        if (a.invoiceNumber && returnedInvoiceNumbers.has(a.invoiceNumber)) return false;
        const pl = livePlanMap.get(a.planId);
        if (!pl) return false;
        const row = (pl.schedule || []).find((r) => r.no === a.installmentNo);
        return row ? Number(row.paidAmount || 0) > 0.001 : false;
      });
      if (validAllocs.length === 0) return;
      if (validAllocs.length === allocs.length) {
        out.push(dv);
        return;
      }
      const validSum = Math.round(validAllocs.reduce((s, a) => s + Number(a.paidNow || 0), 0) * 100) / 100;
      const scale = origSum > 0 ? validSum / origSum : 0;
      out.push({
        ...dv,
        amountPaid: validSum,
        cashPortion:
          typeof dv.cashPortion === 'number'
            ? Math.round(dv.cashPortion * scale * 100) / 100
            : undefined,
        allocations: validAllocs,
      });
    });
    return out;
  }, [addonData?.debt_settlements, livePlanMap, returnedInvoiceNumbers]);

  // Live active receipt numbers currently collected in installments / debt settlements
  const liveInstallmentReceiptSet = useMemo(() => {
    const s = new Set();
    debtSettlements.forEach((dv) => dv.receiptNo && s.add(dv.receiptNo));
    livePlanMap.forEach((pl) => {
      (pl.schedule || []).forEach((r) => {
        if (r.receiptNo && Number(r.paidAmount || 0) > 0) s.add(r.receiptNo);
      });
    });
    return s;
  }, [debtSettlements, livePlanMap]);

  // Exclude automatic installment treasury remittances whose source contract/invoice was deleted or returned
  const remittances = useMemo(() => {
    const raw = Array.isArray(addonData?.treasury_remittances) ? addonData.treasury_remittances : [];
    return raw.filter((r) => {
      const isAutoInst = r.sourceType === 'installment_collection' || r.sourceType === 'debt_settlement';
      if (isAutoInst && r.sourceReceiptNo) {
        return liveInstallmentReceiptSet.has(r.sourceReceiptNo);
      }
      return true;
    });
  }, [addonData?.treasury_remittances, liveInstallmentReceiptSet]);

  const isCashPaymentMethod = (label) => {
    const s = String(label || '').trim().toLowerCase();
    if (!s) return true;
    if (
      s.includes('بطاقة') ||
      s.includes('شبكة') ||
      s.includes('pos') ||
      s.includes('تحويل') ||
      s.includes('بنكي') ||
      s.includes('انستا') ||
      s.includes('إنستا') ||
      s.includes('فودافون') ||
      s.includes('محفظة') ||
      s.includes('أورنج') ||
      s.includes('اتصالات') ||
      s.includes('شيك') ||
      s.includes('خصم')
    ) {
      return false;
    }
    if (s === 'آجل' || s === 'بالتقسيط') return true; // when paidAmount > 0 without bank/card downPaymentMethod, down payment at register is cash
    return s.includes('نقد') || s.includes('كاش') || s.includes('cash') || s.includes('مقدماً');
  };

  const shifts = useMemo(() => addonData?.pos_shifts || [], [addonData?.pos_shifts]);

  // Unified normalized staff directory (strictly deduplicated by uid OR alias so no employee is double-counted)
  const staffDirectory = useMemo(() => {
    const map = new Map();
    const upsertStaff = (entry) => {
      const nameClean = String(entry.name || '').trim();
      if (!nameClean || nameClean === 'غير محدد') return;
      const candidateAliases = [
        nameClean.toLowerCase(),
        entry.username ? String(entry.username).trim().toLowerCase() : '',
        entry.email ? String(entry.email).trim().toLowerCase() : '',
      ].filter(Boolean);

      let matchedKey = '';
      for (const [k, rec] of map.entries()) {
        if (entry.uid && rec.uid && entry.uid === rec.uid) {
          matchedKey = k;
          break;
        }
        if (candidateAliases.some((a) => rec.aliases.has(a))) {
          matchedKey = k;
          break;
        }
      }

      const key = matchedKey || (entry.uid ? `uid:${entry.uid}` : `name:${nameClean.toLowerCase()}`);
      if (!map.has(key)) {
        map.set(key, {
          key,
          uid: entry.uid || '',
          name: nameClean,
          username: entry.username || '',
          branch: entry.branch || settings?.branchName || 'الفرع الرئيسي',
          roleName: entry.roleName || 'موظف',
          aliases: new Set(candidateAliases),
        });
      }
      const rec = map.get(key);
      if (entry.uid && !rec.uid) rec.uid = entry.uid;
      candidateAliases.forEach((a) => rec.aliases.add(a));
    };

    (staffMembers || []).forEach((st) => {
      upsertStaff({
        uid: st.uid || st.id,
        name: st.name || st.username || st.email,
        username: st.username,
        email: st.email,
        branch: st.branch || st.allowedBranches?.[0] || settings?.branchName || 'الفرع الرئيسي',
        roleName: st.roleName || 'موظف',
      });
    });

    const ownerDisplay = user?.displayName || settings?.ownerName;
    if (ownerDisplay) {
      upsertStaff({
        uid: user?.uid || '',
        name: ownerDisplay,
        username: user?.username || '',
        email: user?.email || '',
        branch: user?.branch || settings?.branchName || 'الفرع الرئيسي',
        roleName: 'المدير / المالك',
      });
    }
    if (settings?.ownerName && settings.ownerName !== ownerDisplay) {
      upsertStaff({
        uid: user?.uid || '',
        name: settings.ownerName,
        branch: user?.branch || settings?.branchName || 'الفرع الرئيسي',
        roleName: 'المدير / المالك',
      });
    }

    invoices.forEach((inv) => {
      if (inv.cashierName) {
        upsertStaff({
          uid: inv.cashierUid || '',
          name: inv.cashierName,
          branch: inv.branch || inv.branchName || settings?.branchName || 'الفرع الرئيسي',
          roleName: 'كاشير / مبيعات',
        });
      }
      if (Array.isArray(inv.payments)) {
        inv.payments.forEach((pe) => {
          if (pe?.collectorName) {
            upsertStaff({
              uid: pe.collectorUid || '',
              name: pe.collectorName,
              branch: pe.branch || inv.branch || inv.branchName || settings?.branchName || 'الفرع الرئيسي',
              roleName: 'محصل / مبيعات',
            });
          }
        });
      }
    });

    shifts.forEach((sh) => {
      if (sh.cashierName) {
        upsertStaff({
          uid: sh.cashierUid || '',
          name: sh.cashierName,
          branch: sh.branch || settings?.branchName || 'الفرع الرئيسي',
          roleName: 'كاشير',
        });
      }
    });

    remittances.forEach((r) => {
      if (r.staffName) {
        upsertStaff({
          uid: r.staffUid || '',
          name: r.staffName,
          branch: r.branch || settings?.branchName || 'الفرع الرئيسي',
          roleName: 'موظف',
        });
      }
    });

    if (isInstallmentsPlanAllowed) {
      debtSettlements.forEach((dv) => {
        if (dv.collectorName) {
          upsertStaff({
            uid: dv.collectorUid || '',
            name: dv.collectorName,
            branch: dv.branch || settings?.branchName || 'الفرع الرئيسي',
            roleName: 'محصل أقساط',
          });
        }
      });
      livePlanMap.forEach((pl) => {
        if (pl.downPaymentSource === 'installment_setup' && Number(pl.downPayment || 0) > 0 && pl.downPaymentCollectorName) {
          upsertStaff({
            uid: pl.downPaymentCollectorUid || '',
            name: pl.downPaymentCollectorName,
            branch: pl.branch || settings?.branchName || 'الفرع الرئيسي',
            roleName: 'محصل أقساط',
          });
        }
        (pl.schedule || []).forEach((r) => {
          if (r.collectorName && Number(r.paidAmount || 0) > 0) {
            upsertStaff({
              uid: r.collectorUid || '',
              name: r.collectorName,
              branch: r.branch || settings?.branchName || 'الفرع الرئيسي',
              roleName: 'محصل أقساط',
            });
          }
        });
      });
    }

    if (isRealEstatePlanAllowed) {
      const reCollections = Array.isArray(addonData?.realestate_collections) ? addonData.realestate_collections : [];
      reCollections.forEach((rc) => {
        if (rc.collectorName && Number(rc.amount || 0) > 0) {
          upsertStaff({
            uid: rc.collectorUid || '',
            name: rc.collectorName,
            branch: rc.branch || settings?.branchName || 'الفرع الرئيسي',
            roleName: 'محصل عقارات',
          });
        }
      });
    }

    if (isSolarPlanAllowed) {
      const solarCols = Array.isArray(addonData?.solar_collections) ? addonData.solar_collections : [];
      solarCols.forEach((sc) => {
        if (sc.collectorName && Number(sc.amount || 0) > 0) {
          upsertStaff({
            uid: sc.collectorUid || '',
            name: sc.collectorName,
            branch: sc.branch || settings?.branchName || 'الفرع الرئيسي',
            roleName: 'محصل طاقة شمسية',
          });
        }
      });
    }

    return Array.from(map.values());
  }, [staffMembers, user, settings?.ownerName, settings?.branchName, invoices, shifts, remittances, debtSettlements, livePlanMap, addonData?.realestate_collections, addonData?.solar_collections, isInstallmentsPlanAllowed, isRealEstatePlanAllowed, isSolarPlanAllowed]);

  const matchesStaffRecord = (st, recUid, recName) => {
    if (st.uid && recUid && st.uid === recUid) return true;
    const rn = String(recName || '').trim().toLowerCase();
    return Boolean(rn && st.aliases.has(rn));
  };

  // Compute Staff Remittance & Settlement Ledger per Employee
  const staffBalances = useMemo(() => {
    return staffDirectory
      .map((st) => {
        const stInvoices = invoices.filter((inv) => {
          if (
            inv.status === 'returned' ||
            inv.status === 'quotation' ||
            inv.status === 'draft' ||
            inv.status === 'proforma'
          ) {
            return false;
          }
          if (dateFrom && (inv.date || '') < dateFrom) return false;
          if (dateTo && (inv.date || '') > dateTo) return false;
          if (effectiveBranchFilter !== 'all' && !sameBranchName(inv.branch || inv.branchName, effectiveBranchFilter)) return false;
          return matchesStaffRecord(st, inv.cashierUid, inv.cashierName);
        });

        // Read direct invoice payments & down payments accurately across all active invoices (supporting payments[] & partial/installment down payments)
        let directCashCollected = 0;
        let directCardCollected = 0;
        invoices.forEach((inv) => {
          if (
            inv.status === 'returned' ||
            inv.status === 'quotation' ||
            inv.status === 'draft' ||
            inv.status === 'proforma'
          ) {
            return;
          }
          const directPaidTotal = Math.max(
            0,
            Math.round((Number(inv.paidAmount || 0) - Number(inv.installmentCollectedTotal || 0)) * 100) / 100
          );
          if (directPaidTotal <= 0) return;

          if (Array.isArray(inv.payments) && inv.payments.length > 0) {
            let loggedPaymentsSum = 0;
            inv.payments.forEach((pe) => {
              const pAmt = Number(pe?.amount || 0);
              if (pAmt <= 0 || pe?.isInstallment) return;
              loggedPaymentsSum += pAmt;
              const pDate = pe.date || inv.date || '';
              if (dateFrom && pDate < dateFrom) return;
              if (dateTo && pDate > dateTo) return;
              const pBranch = pe.branch || inv.branch || inv.branchName;
              if (effectiveBranchFilter !== 'all' && !sameBranchName(pBranch, effectiveBranchFilter)) return;
              const cUid = pe.collectorUid || inv.cashierUid;
              const cName = pe.collectorName || inv.cashierName;
              if (!matchesStaffRecord(st, cUid, cName)) return;

              const pMethod = pe.method || inv.downPaymentMethod || inv.paymentMethod || 'نقدي';
              if (isCashPaymentMethod(pMethod)) directCashCollected += pAmt;
              else directCardCollected += pAmt;
            });

            // Catch any unlogged initial paid remainder if paidAmount > loggedPaymentsSum
            const unloggedRem = Math.max(0, Math.round((directPaidTotal - loggedPaymentsSum) * 100) / 100);
            if (
              unloggedRem > 0.01 &&
              (!dateFrom || (inv.date || '') >= dateFrom) &&
              (!dateTo || (inv.date || '') <= dateTo) &&
              (effectiveBranchFilter === 'all' || sameBranchName(inv.branch || inv.branchName, effectiveBranchFilter)) &&
              matchesStaffRecord(st, inv.cashierUid, inv.cashierName)
            ) {
              const effMethod = inv.downPaymentMethod || inv.paymentMethod || 'نقدي';
              if (isCashPaymentMethod(effMethod)) directCashCollected += unloggedRem;
              else directCardCollected += unloggedRem;
            }
          } else {
            if (dateFrom && (inv.date || '') < dateFrom) return;
            if (dateTo && (inv.date || '') > dateTo) return;
            if (effectiveBranchFilter !== 'all' && !sameBranchName(inv.branch || inv.branchName, effectiveBranchFilter)) return;
            if (!matchesStaffRecord(st, inv.cashierUid, inv.cashierName)) return;

            const effMethod = inv.downPaymentMethod || inv.paymentMethod || 'نقدي';
            if (isCashPaymentMethod(effMethod)) directCashCollected += directPaidTotal;
            else directCardCollected += directPaidTotal;
          }
        });
        directCashCollected = Math.round(directCashCollected * 100) / 100;
        directCardCollected = Math.round(directCardCollected * 100) / 100;

        // Linked Installments & Debt Settlement Collections (only when Installments module is active on plan)
        let installmentCashCollected = 0;
        let installmentCardCollected = 0;
        let installmentCollectionsCount = 0;

        if (isInstallmentsPlanAllowed) {
          debtSettlements.forEach((dv) => {
            if (dateFrom && (dv.paidDate || '') < dateFrom) return;
            if (dateTo && (dv.paidDate || '') > dateTo) return;
            if (effectiveBranchFilter !== 'all' && !sameBranchName(dv.branch, effectiveBranchFilter)) return;
            if (!matchesStaffRecord(st, dv.collectorUid, dv.collectorName)) return;

            const amt = Number(dv.amountPaid || 0);
            if (amt <= 0) return;
            installmentCollectionsCount += 1;

            if (typeof dv.cashPortion === 'number') {
              installmentCashCollected += dv.cashPortion;
              installmentCardCollected += Math.max(0, amt - dv.cashPortion);
            } else if (Array.isArray(dv.paymentBreakdown) && dv.paymentBreakdown.length > 0) {
              const cashSum = dv.paymentBreakdown
                .filter((sp) => isCashPaymentMethod(sp.method))
                .reduce((s, sp) => s + Number(sp.amount || 0), 0);
              installmentCashCollected += Math.min(amt, cashSum);
              installmentCardCollected += Math.max(0, amt - cashSum);
            } else if (isCashPaymentMethod(dv.paymentMethod)) {
              installmentCashCollected += amt;
            } else {
              installmentCardCollected += amt;
            }
          });

          livePlanMap.forEach((pl) => {
            // Read down payments (المقدمات) collected directly in InstallmentsPage setup modal
            if (
              pl.downPaymentSource === 'installment_setup' &&
              Number(pl.downPayment || 0) > 0 &&
              pl.downPaymentCollectorName
            ) {
              const dpDate = pl.downPaymentDate || pl.startDate || '';
              if (
                (!dateFrom || dpDate >= dateFrom) &&
                (!dateTo || dpDate <= dateTo) &&
                (effectiveBranchFilter === 'all' || sameBranchName(pl.branch, effectiveBranchFilter)) &&
                matchesStaffRecord(st, pl.downPaymentCollectorUid, pl.downPaymentCollectorName)
              ) {
                const dpAmt = Number(pl.downPayment || 0);
                installmentCollectionsCount += 1;
                if (isCashPaymentMethod(pl.downPaymentMethod)) installmentCashCollected += dpAmt;
                else installmentCardCollected += dpAmt;
              }
            }

            (pl.schedule || []).forEach((r) => {
              // Skip rows already counted via سداد الديون (DEBT-REC-...) to avoid double counting
              if (String(r.receiptNo || '').startsWith('DEBT-REC-')) return;
              const paidAmt = Number(r.collectedAmountNow ?? r.paidAmount ?? 0);
              if (paidAmt <= 0 || !r.collectorName) return;
              if (dateFrom && (r.paidDate || '') < dateFrom) return;
              if (dateTo && (r.paidDate || '') > dateTo) return;
              if (effectiveBranchFilter !== 'all' && !sameBranchName(r.branch, effectiveBranchFilter)) return;
              if (!matchesStaffRecord(st, r.collectorUid, r.collectorName)) return;

              installmentCollectionsCount += 1;
              if (isCashPaymentMethod(r.paymentMethod)) {
                installmentCashCollected += paidAmt;
              } else {
                installmentCardCollected += paidAmt;
              }
            });
          });
        }

        let realEstateCashCollected = 0;
        let realEstateCardCollected = 0;
        let realEstateCollectionsCount = 0;
        if (isRealEstatePlanAllowed) {
          const reCols = Array.isArray(addonData?.realestate_collections) ? addonData.realestate_collections : [];
          reCols.forEach((rc) => {
            const amt = Number(rc.amount || 0);
            if (amt <= 0 || !rc.collectorName) return;
            if (dateFrom && (rc.date || '') < dateFrom) return;
            if (dateTo && (rc.date || '') > dateTo) return;
            if (effectiveBranchFilter !== 'all' && !sameBranchName(rc.branch, effectiveBranchFilter)) return;
            if (!matchesStaffRecord(st, rc.collectorUid, rc.collectorName)) return;

            realEstateCollectionsCount += 1;
            if (isCashPaymentMethod(rc.paymentMethod)) realEstateCashCollected += amt;
            else realEstateCardCollected += amt;
          });
        }

        let solarCashCollected = 0;
        let solarCardCollected = 0;
        let solarCollectionsCount = 0;
        if (isSolarPlanAllowed) {
          const solCols = Array.isArray(addonData?.solar_collections) ? addonData.solar_collections : [];
          solCols.forEach((sc) => {
            const amt = Number(sc.amount || 0);
            if (amt <= 0 || !sc.collectorName) return;
            if (dateFrom && (sc.date || '') < dateFrom) return;
            if (dateTo && (sc.date || '') > dateTo) return;
            if (effectiveBranchFilter !== 'all' && !sameBranchName(sc.branch, effectiveBranchFilter)) return;
            if (!matchesStaffRecord(st, sc.collectorUid, sc.collectorName)) return;

            solarCollectionsCount += 1;
            if (isCashPaymentMethod(sc.paymentMethod)) solarCashCollected += amt;
            else solarCardCollected += amt;
          });
        }

        installmentCashCollected = Math.round(installmentCashCollected * 100) / 100;
        installmentCardCollected = Math.round(installmentCardCollected * 100) / 100;
        realEstateCashCollected = Math.round(realEstateCashCollected * 100) / 100;
        realEstateCardCollected = Math.round(realEstateCardCollected * 100) / 100;
        solarCashCollected = Math.round(solarCashCollected * 100) / 100;
        solarCardCollected = Math.round(solarCardCollected * 100) / 100;
        const cashCollected = Math.round((directCashCollected + installmentCashCollected + realEstateCashCollected + solarCashCollected) * 100) / 100;
        const cardCollected = Math.round((directCardCollected + installmentCardCollected + realEstateCardCollected + solarCardCollected) * 100) / 100;

        const creditSales = stInvoices.reduce(
          (s, i) => s + Math.max(0, Number(i.total || 0) - Number(i.paidAmount || 0)),
          0
        );

        const stExpenses = expenses.filter((ex) => {
          if (dateFrom && (ex.date || '') < dateFrom) return false;
          if (dateTo && (ex.date || '') > dateTo) return false;
          if (effectiveBranchFilter !== 'all' && !sameBranchName(ex.branch, effectiveBranchFilter)) return false;
          if (ex.paymentMethod && ex.paymentMethod !== 'نقدي') return false;
          return matchesStaffRecord(st, ex.cashierUid, ex.cashierName || ex.staffName);
        });
        const cashExpenses = stExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);

        // Cross-shift cash refunds paid out by a different staff member OR outside the filtered sale date window
        const crossShiftRefunds = invoices
          .filter((inv) => {
            if (inv.status !== 'returned') return false;
            if (!inv.returnedInShiftId || inv.shiftId === inv.returnedInShiftId) return false;
            if (inv.returnedMethod && !isCashPaymentMethod(inv.returnedMethod)) return false;
            const retDate = (inv.returnedAt || inv.date || '').slice(0, 10);
            if (dateFrom && retDate < dateFrom) return false;
            if (dateTo && retDate > dateTo) return false;
            const sameCollector = matchesStaffRecord(st, inv.cashierUid, inv.cashierName);
            const origWasOutsideRange = Boolean(dateFrom && (inv.date || '') < dateFrom);
            if (sameCollector && !origWasOutsideRange) return false;
            return matchesStaffRecord(st, inv.returnedByUid, inv.returnedByName);
          })
          .reduce((s, inv) => s + Number(inv.returnedPaidAmount || 0), 0);

        const netDueGross = Math.max(0, Math.round((cashCollected - cashExpenses - crossShiftRefunds) * 100) / 100);

        const stRemittances = remittances.filter((r) => {
          if (r.type !== 'remittance' && r.type !== 'settlement') return false;
          if (dateFrom && (r.date || '') < dateFrom) return false;
          if (dateTo && (r.date || '') > dateTo) return false;
          if (effectiveBranchFilter !== 'all' && !sameBranchName(r.branch, effectiveBranchFilter)) return false;
          return matchesStaffRecord(st, r.staffUid, r.staffName);
        });
        const alreadyRemitted = stRemittances.reduce((s, r) => s + Number(r.amount || 0), 0);

        const remainingDue = Math.max(0, Math.round((netDueGross - alreadyRemitted) * 100) / 100);
        const stShifts = shifts.filter((sh) => matchesStaffRecord(st, sh.cashierUid, sh.cashierName));
        const openShift = stShifts.find((sh) => sh.status === 'open') || null;

        return {
          ...st,
          invoiceCount: stInvoices.length,
          shiftCount: stShifts.length,
          openShift,
          directCashCollected,
          directCardCollected,
          installmentCashCollected,
          installmentCardCollected,
          installmentCollectionsCount,
          realEstateCashCollected,
          realEstateCardCollected,
          realEstateCollectionsCount,
          solarCashCollected,
          solarCardCollected,
          solarCollectionsCount,
          cashCollected,
          cardCollected,
          creditSales,
          cashExpenses,
          crossShiftRefunds,
          netDueGross,
          alreadyRemitted,
          remainingDue,
          lastRemittanceDate: stRemittances[0]?.date || '',
          remittancesList: stRemittances,
          invoicesList: stInvoices,
          _hasBranchActivity:
            stInvoices.length > 0 ||
            stExpenses.length > 0 ||
            installmentCollectionsCount > 0 ||
            realEstateCollectionsCount > 0 ||
            solarCollectionsCount > 0 ||
            stRemittances.length > 0 ||
            crossShiftRefunds > 0,
        };
      })
      .filter(
        (row) =>
          effectiveBranchFilter === 'all' ||
          sameBranchName(row.branch, effectiveBranchFilter) ||
          row._hasBranchActivity
      );
  }, [staffDirectory, invoices, livePlanMap, debtSettlements, addonData?.realestate_collections, addonData?.solar_collections, isInstallmentsPlanAllowed, isRealEstatePlanAllowed, isSolarPlanAllowed, expenses, remittances, shifts, effectiveBranchFilter, dateFrom, dateTo]);

  const selfStaffEntry = useMemo(() => {
    const myName = user?.displayName || user?.name || user?.username || '';
    return staffDirectory.find((st) => matchesStaffRecord(st, user?.uid, myName)) || null;
  }, [staffDirectory, user?.uid, user?.displayName, user?.name, user?.username]);

  const effectiveStaffKey = canViewAllStaff
    ? selectedStaffKey
    : selfStaffEntry?.key || '__self_only__';

  const visibleStaffReportRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staffBalances.filter((row) => {
      if (!canViewAllStaff && !matchesStaffRecord(row, user?.uid, user?.displayName || user?.name || user?.username)) {
        return false;
      }
      if (canViewAllStaff && effectiveStaffKey !== 'all' && row.key !== effectiveStaffKey) return false;
      if (q) {
        const hitName = row.name.toLowerCase().includes(q);
        const hitBranch = String(row.branch || '').toLowerCase().includes(q);
        if (!hitName && !hitBranch) return false;
      }
      return true;
    });
  }, [staffBalances, effectiveStaffKey, canViewAllStaff, user?.uid, user?.displayName, user?.name, user?.username, search]);

  const selectedStaffObj = useMemo(
    () => (effectiveStaffKey !== 'all' ? staffBalances.find((s) => s.key === effectiveStaffKey) || null : null),
    [staffBalances, effectiveStaffKey]
  );

  // Filtered Treasury Remittance/Deposit/Withdrawal ledger
  const filteredRemittances = useMemo(() => {
    const q = search.trim().toLowerCase();
    return remittances.filter((r) => {
      if (vaultFilter !== 'all' && r.vaultId !== vaultFilter) return false;
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (effectiveBranchFilter !== 'all' && !sameBranchName(r.branch, effectiveBranchFilter)) return false;
      if (!canViewAllStaff && !matchesStaffRecord({ uid: user?.uid || '', aliases: new Set([String(user?.displayName || user?.name || user?.username || '').trim().toLowerCase()]) }, r.staffUid, r.staffName)) {
        return false;
      }
      if (canViewAllStaff && effectiveStaffKey !== 'all') {
        const stObj = staffBalances.find((s) => s.key === effectiveStaffKey);
        if (stObj && !matchesStaffRecord(stObj, r.staffUid, r.staffName)) return false;
      }
      if (dateFrom && (r.date || '') < dateFrom) return false;
      if (dateTo && (r.date || '') > dateTo) return false;
      if (q) {
        const hay = `${r.refNo || ''} ${r.staffName || ''} ${r.branch || ''} ${r.notes || ''} ${r.treasuryName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [remittances, vaultFilter, typeFilter, effectiveBranchFilter, effectiveStaffKey, canViewAllStaff, user?.uid, user?.displayName, user?.name, user?.username, staffBalances, dateFrom, dateTo, search]);

  // Vault Balances & Global KPIs (synchronized with active branch/date/staff/vault filters and Staff Report)
  const vaultSummary = useMemo(() => {
    const openingTotal = vaults
      .filter((v) => (vaultFilter === 'all' || v.id === vaultFilter) && (effectiveBranchFilter === 'all' || sameBranchName(v.branch, effectiveBranchFilter)))
      .reduce((s, v) => s + Number(v.openingBalance || 0), 0);

    const selectedStaffObjForSummary =
      effectiveStaffKey !== 'all' ? staffBalances.find((s) => s.key === effectiveStaffKey) || null : null;

    const activeTxs = remittances.filter((r) => {
      if (vaultFilter !== 'all' && r.vaultId !== vaultFilter) return false;
      if (effectiveBranchFilter !== 'all' && !sameBranchName(r.branch, effectiveBranchFilter)) return false;
      if (dateFrom && (r.date || '') < dateFrom) return false;
      if (dateTo && (r.date || '') > dateTo) return false;
      if (!canViewAllStaff && !matchesStaffRecord({ uid: user?.uid || '', aliases: new Set([String(user?.displayName || user?.name || user?.username || '').trim().toLowerCase()]) }, r.staffUid, r.staffName)) {
        return false;
      }
      if (selectedStaffObjForSummary && !matchesStaffRecord(selectedStaffObjForSummary, r.staffUid, r.staffName)) {
        return false;
      }
      return true;
    });

    const totalRemittedIn = Math.round(
      activeTxs
        .filter((r) => r.type === 'remittance' || r.type === 'settlement')
        .reduce((s, r) => s + Number(r.amount || 0), 0) * 100
    ) / 100;
    const totalDirectDeposits = Math.round(
      activeTxs
        .filter((r) => r.type === 'deposit')
        .reduce((s, r) => s + Number(r.amount || 0), 0) * 100
    ) / 100;
    const totalWithdrawals = Math.round(
      activeTxs
        .filter((r) => r.type === 'withdrawal')
        .reduce((s, r) => s + Number(r.amount || 0), 0) * 100
    ) / 100;

    const currentTreasuryBalance =
      Math.round((openingTotal + totalRemittedIn + totalDirectDeposits - totalWithdrawals) * 100) / 100;

    const totalOutstandingDue =
      Math.round(visibleStaffReportRows.reduce((s, st) => s + Number(st.remainingDue || 0), 0) * 100) / 100;
    const totalNetObligation =
      Math.round(visibleStaffReportRows.reduce((s, st) => s + Number(st.netDueGross || 0), 0) * 100) / 100;
    const totalStaffRemitted =
      Math.round(visibleStaffReportRows.reduce((s, st) => s + Number(st.alreadyRemitted || 0), 0) * 100) / 100;

    return {
      openingTotal,
      totalRemittedIn,
      totalDirectDeposits,
      totalWithdrawals,
      currentTreasuryBalance,
      totalOutstandingDue,
      totalNetObligation,
      totalStaffRemitted,
    };
  }, [vaults, vaultFilter, effectiveBranchFilter, dateFrom, dateTo, effectiveStaffKey, canViewAllStaff, user?.uid, user?.displayName, user?.name, user?.username, remittances, staffBalances, visibleStaffReportRows]);

  const getVaultBalance = (v) => {
    const vTxs = remittances.filter((r) => r.vaultId === v.id);
    const inflows = vTxs
      .filter((r) => r.type !== 'withdrawal')
      .reduce((s, r) => s + Number(r.amount || 0), 0);
    const outflows = vTxs
      .filter((r) => r.type === 'withdrawal')
      .reduce((s, r) => s + Number(r.amount || 0), 0);
    return Math.round((Number(v.openingBalance || 0) + inflows - outflows) * 100) / 100;
  };

  const openSettleForStaff = (stRow, mode = 'settlement') => {
    setTxForm({
      type: mode,
      vaultId: vaults[0]?.id || 'vault-main',
      staffKey: stRow.key,
      branch: stRow.branch || settings?.branchName || 'الفرع الرئيسي',
      shiftId: stRow.openShift?.id || '',
      amount: String(stRow.remainingDue > 0 ? stRow.remainingDue : ''),
      paymentMethod: 'نقدي',
      date: todayIso,
      notes:
        mode === 'settlement'
          ? `تصفية المبالغ المستحق توريدها للخزينة من الموظف ${stRow.name}${
              isInstallmentsPlanAllowed && stRow.installmentCashCollected > 0
                ? ` (يشمل تحصيل أقساط/ديون: ${formatMoney(stRow.installmentCashCollected)})`
                : ''
            }`
          : `توريد نقدي للخزينة من الموظف ${stRow.name}`,
    });
    setTxModal(true);
  };

  const handleSaveTreasuryTx = async (e) => {
    e.preventDefault();
    if (!canSettle) {
      showToast(t('غير مصرح لك بإجراء عمليات توريد أو تصفية بالخزينة', 'Permission denied'), 'error');
      return;
    }
    const amt = Number(txForm.amount || 0);
    if (amt <= 0) {
      showToast(t('أدخل مبلغاً صحيحاً أكبر من صفر', 'Enter a valid amount > 0'), 'error');
      return;
    }
    const vaultObj = vaults.find((v) => v.id === txForm.vaultId) || vaults[0] || DEFAULT_VAULT;
    const staffObj = staffDirectory.find((s) => s.key === txForm.staffKey) || null;
    const shiftObj = shifts.find((s) => s.id === txForm.shiftId) || null;
    const nowIso = new Date().toISOString();

    const rec = {
      id: `tr-${Date.now()}`,
      refNo: `${txForm.type === 'settlement' ? 'STL' : txForm.type === 'withdrawal' ? 'WDR' : 'TR'}-${String(Date.now()).slice(-5)}`,
      type: txForm.type,
      vaultId: vaultObj.id,
      treasuryName: vaultObj.name,
      staffUid: staffObj?.uid || '',
      staffName: staffObj?.name || (txForm.type === 'deposit' || txForm.type === 'withdrawal' ? user?.displayName || 'الإدارة' : 'غير محدد'),
      branch: txForm.branch || staffObj?.branch || settings?.branchName || 'الفرع الرئيسي',
      shiftId: shiftObj?.id || '',
      shiftNo: shiftObj?.shiftNo || '',
      amount: amt,
      paymentMethod: txForm.paymentMethod || 'نقدي',
      date: txForm.date || todayIso,
      notes: txForm.notes || '',
      recordedBy: user?.displayName || user?.username || settings?.ownerName || 'المدير',
      createdAt: nowIso,
    };

    await saveAddonRecord('treasury_remittances', rec);
    setTxModal(false);
    setReceiptTx(rec);
    showToast(
      txForm.type === 'settlement'
        ? t(`تمت تصفية وتوريد ${formatMoney(amt)} للخزينة من ${rec.staffName} بنجاح`, 'Employee settled cleanly')
        : t(`تم تسجيل حركة الخزينة (${rec.refNo}) بمبلغ ${formatMoney(amt)}`, 'Treasury transaction saved')
    );
  };

  const handleSaveVault = async (e) => {
    e.preventDefault();
    if (!vaultForm.name.trim()) return;
    if (!(addonData?.treasuries || []).some((v) => v.id === 'vault-main')) {
      await saveAddonRecord('treasuries', { ...DEFAULT_VAULT, branch: settings?.branchName || 'الفرع الرئيسي' });
    }
    const nextVault = {
      id: `vault-${Date.now()}`,
      name: vaultForm.name.trim(),
      branch: vaultForm.branch || settings?.branchName || 'الفرع الرئيسي',
      openingBalance: Number(vaultForm.openingBalance || 0),
      createdAt: new Date().toISOString(),
    };
    await saveAddonRecord('treasuries', nextVault);
    setVaultModal(false);
    setVaultForm({ name: '', branch: settings?.branchName || 'الفرع الرئيسي', openingBalance: '0' });
    showToast(t(`تم إنشاء الخزينة "${nextVault.name}" بنجاح`, 'Vault created'));
  };

  const printReceipt = (rec) => {
    if (!rec) return;
    const typeLabel =
      rec.type === 'settlement'
        ? 'سند تصفية وتوريد عهدة موظف للخزينة'
        : rec.type === 'remittance'
        ? 'إيصال توريد نقدية للخزينة'
        : rec.type === 'deposit'
        ? 'سند إيداع بالخزينة'
        : 'سند صرف من الخزينة';
    const win = window.open('', '_blank', 'width=520,height=680');
    if (!win) return;
    win.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
      <title>${escapeHtml(typeLabel)} - ${escapeHtml(rec.refNo)}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;padding:24px;color:#0f172a;font-size:12px}.box{border:2px solid #0f172a;border-radius:14px;padding:20px;max-width:440px;margin:auto}.c{text-align:center}.r{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed #cbd5e1}.amt{background:#ecfdf5;border:1px solid #10b981;border-radius:10px;padding:12px;text-align:center;font-size:18px;font-weight:900;color:#047857;margin:12px 0}</style>
      </head><body><div class="box">
      <div class="c"><h2 style="margin:0">${escapeHtml(settings?.businessName || 'المغــــــربي كلاود')}</h2><div style="font-weight:bold;margin-top:4px">${escapeHtml(typeLabel)}</div><div style="font-family:monospace;margin-top:2px">${escapeHtml(rec.refNo)}</div></div>
      <div class="amt">${formatMoney(rec.amount)}</div>
      <div class="r"><span>التاريخ:</span><b>${escapeHtml(rec.date)}</b></div>
      <div class="r"><span>الخزينة:</span><b>${escapeHtml(rec.treasuryName || 'الخزينة الرئيسية')}</b></div>
      <div class="r"><span>الموظف:</span><b>${escapeHtml(rec.staffName || '—')}</b></div>
      <div class="r"><span>الفرع:</span><b>${escapeHtml(rec.branch || '—')}</b></div>
      ${rec.shiftNo ? `<div class="r"><span>الشيفت:</span><b>${escapeHtml(rec.shiftNo)}</b></div>` : ''}
      <div class="r"><span>طريقة التوريد:</span><b>${escapeHtml(rec.paymentMethod || 'نقدي')}</b></div>
      <div class="r"><span>المستلم / المسجل:</span><b>${escapeHtml(rec.recordedBy || 'المدير')}</b></div>
      <div class="r"><span>القائم بالطباعة:</span><b>${escapeHtml(user?.displayName || user?.name || user?.username || settings?.ownerName || 'المدير')}</b></div>
      ${rec.notes ? `<div style="margin-top:10px">ملاحظات: ${escapeHtml(rec.notes)}</div>` : ''}
      <div style="display:flex;justify-content:space-between;margin-top:28px;font-weight:bold"><span>توقيع الموظف: ...............</span><span>توقيع أمين الخزينة: ...............</span></div>
      </div><script>window.onload=()=>setTimeout(()=>window.print(),300);</script></body></html>`);
    win.document.close();
  };

  const TYPE_BADGE = {
    remittance: { label: t('توريد للخزينة', 'Remittance In'), cls: 'bg-emerald-100 text-emerald-800', isOut: false },
    settlement: { label: t('تصفية موظف', 'Employee Settlement'), cls: 'bg-blue-100 text-blue-800', isOut: false },
    deposit: { label: t('إيداع بالخزينة', 'Deposit'), cls: 'bg-teal-100 text-teal-800', isOut: false },
    withdrawal: { label: t('صرف من الخزينة', 'Withdrawal'), cls: 'bg-rose-100 text-rose-800', isOut: true },
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Top Header & Navigation */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs print:border-0 print:border-b print:border-slate-300 print:rounded-none print:p-0 print:pb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-[240px]">
          <span className="w-11 h-11 rounded-2xl gradient-brand-rtl text-white flex items-center justify-center shadow-sm no-print shrink-0">
            <Landmark className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="hidden print:flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1">
              <span>{settings?.businessName || 'المغــــــربي كلاود'}</span>
              <span>
                {t('القائم بالطباعة:', 'Printed by:')}{' '}
                {user?.displayName || user?.name || user?.username || settings?.ownerName || 'المدير'}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900">
              {t('إدارة الخزينة وتوريدات وتصفية الموظفين', 'Treasury Vault, Remittances & Staff Settlement')}
              <span className="hidden print:inline text-sm font-extrabold text-slate-600 ms-2">
                — {view === 'staff-report' ? t('تقرير المستحقات والتصفية للموظفين', 'Staff Settlement Report') : t('سجل الخزينة وحركة التوريدات', 'Vault Remittances Ledger')}
              </span>
            </h1>
            <p className="text-[11px] text-slate-500 font-bold no-print">
              {t(
                'ربط حركة التوريدات بالخزينة، متابعة المبالغ المستحق توريدها من كل موظف حسب الفرع، وتصفية عهدة كل موظف',
                'Linked vault ledger, per-staff remittance dues by branch, and instant employee settlement'
              )}
            </p>

            {/* Print-Only Summary of Active Selections & Date / Date Range */}
            <div className="hidden print:flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 pt-2 border-t border-dashed border-slate-300 text-[11px] font-bold text-slate-800">
              <span>
                {dateFrom || dateTo
                  ? `${t('الفترة: من تاريخ', 'Period: From')} ${dateFrom || '—'} ${t('إلى تاريخ', 'To')} ${dateTo || todayIso}`
                  : `${t('تاريخ التقرير (اليوم):', 'Report Date (Today):')} ${todayIso}`}
              </span>
              {selectedStaffObj && (
                <span>
                  • {t('الموظف المختار:', 'Selected Employee:')} {selectedStaffObj.name}
                </span>
              )}
              {effectiveBranchFilter !== 'all' && (
                <span>
                  • {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
                </span>
              )}
              {vaultFilter !== 'all' && (
                <span>
                  • {t('الخزينة:', 'Vault:')} {vaults.find((v) => v.id === vaultFilter)?.name || vaultFilter}
                </span>
              )}
              {view === 'vault' && typeFilter !== 'all' && (
                <span>
                  • {t('نوع الحركة:', 'Type:')} {TYPE_BADGE[typeFilter]?.label || typeFilter}
                </span>
              )}
              {search.trim() && (
                <span>
                  • {t('تصفية البحث:', 'Filter:')} {search.trim()}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs font-extrabold">
            <button
              type="button"
              onClick={() => setView('vault')}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition ${
                view === 'vault' ? 'gradient-brand-rtl text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('الخزينة وحركة التوريدات', 'Treasury & Remittances')}
            </button>
            {canSeeReport && (
              <button
                type="button"
                onClick={() => setView('staff-report')}
                className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition ${
                  view === 'staff-report' ? 'gradient-brand-rtl text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('تقرير المستحقات والتصفية للموظفين', 'Staff Due & Settlement Report')}
              </button>
            )}
          </div>

          {canSettle && (
            <>
              <button
                type="button"
                onClick={() => setVaultModal(true)}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('خزينة جديدة', 'New Vault')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const firstDue = staffBalances.find((s) => s.remainingDue > 0) || staffBalances[0];
                  setTxForm({
                    type: 'remittance',
                    vaultId: vaults[0]?.id || 'vault-main',
                    staffKey: firstDue?.key || '',
                    branch: firstDue?.branch || settings?.branchName || 'الفرع الرئيسي',
                    shiftId: firstDue?.openShift?.id || '',
                    amount: firstDue?.remainingDue > 0 ? String(firstDue.remainingDue) : '',
                    paymentMethod: 'نقدي',
                    date: todayIso,
                    notes: '',
                  });
                  setTxModal(true);
                }}
                className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Banknote className="w-4 h-4" />
                {t('توريد / تصفية بالخزينة', 'Record Remittance / Settle')}
              </button>
            </>
          )}
        </div>
      </div>

      {/* 4 Live Treasury KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 no-print">
        <div className="rounded-2xl p-4 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm">
          <div className="text-[11px] font-bold text-emerald-100 flex items-center justify-between">
            <span>{t('الرصيد الفعلي بالخزينة', 'Current Vault Balance')}</span>
            <Landmark className="w-4 h-4 opacity-80" />
          </div>
          <div className="text-xl sm:text-2xl font-black mt-1.5">{formatMoney(vaultSummary.currentTreasuryBalance)}</div>
        </div>
        <div className="rounded-2xl p-4 bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
            <span>{t('إجمالي التوريدات والتصفيات المستلمة', 'Total Staff Remittances')}</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-emerald-700 mt-1.5">{formatMoney(vaultSummary.totalRemittedIn)}</div>
        </div>
        <div className="rounded-2xl p-4 bg-white border border-amber-200 shadow-xs">
          <div className="text-[11px] font-bold text-amber-700 flex items-center justify-between">
            <span>{t('المبالغ المستحق توريدها من الموظفين', 'Outstanding Staff Dues')}</span>
            <Wallet className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-black text-amber-600 mt-1.5">{formatMoney(vaultSummary.totalOutstandingDue)}</div>
          <div className="text-[10px] text-slate-500 font-bold mt-1">
            {t('صافي المستحق', 'Net')}: {formatMoney(vaultSummary.totalNetObligation)} − {t('مورّد', 'Remitted')}: {formatMoney(vaultSummary.totalStaffRemitted)}
          </div>
        </div>
        <div className="rounded-2xl p-4 bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
            <span>{t('إجمالي المسحوبات / المنصرف', 'Total Withdrawals')}</span>
            <ArrowUpRight className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-black text-rose-600 mt-1.5">{formatMoney(vaultSummary.totalWithdrawals)}</div>
        </div>
      </div>

      {/* Vault Cards Strip */}
      <div className="flex flex-wrap gap-2.5 no-print">
        {vaults.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setVaultFilter((prev) => (prev === v.id ? 'all' : v.id))}
            className={`px-3.5 py-2.5 rounded-xl border text-start cursor-pointer transition ${
              vaultFilter === v.id
                ? 'bg-emerald-50 border-emerald-500 shadow-xs'
                : 'bg-white border-slate-200 hover:border-emerald-300'
            }`}
          >
            <div className="text-[11px] font-extrabold text-slate-500 flex items-center gap-1">
              <Building2 className="w-3 h-3 text-emerald-600" />
              {v.branch}
            </div>
            <div className="text-xs font-black text-slate-900 mt-0.5">{v.name}</div>
            <div className="text-sm font-black text-emerald-700 mt-0.5">{formatMoney(getVaultBalance(v))}</div>
          </button>
        ))}
      </div>

      {/* Shared Filters Bar (Including Selected Employee & Branch) */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs grid sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs no-print">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('بحث باسم الموظف / المرجع / الفرع...', 'Search staff / ref / branch...')}
            className="w-full ps-8 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold outline-none focus:border-emerald-500"
          />
        </div>
        <select
          value={effectiveStaffKey}
          onChange={(e) => setSelectedStaffKey(e.target.value)}
          disabled={!canViewAllStaff}
          className="px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-black text-emerald-900 outline-none"
        >
          {canViewAllStaff && <option value="all">{t('الموظف المختار: الكل', 'Employee: All')}</option>}
          {(canViewAllStaff ? staffDirectory : selfStaffEntry ? [selfStaffEntry] : []).map((st) => (
            <option key={st.key} value={st.key}>
              {st.name} ({st.branch})
            </option>
          ))}
        </select>
        {showBranchFilter ? (
          <select
            value={effectiveBranchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold outline-none"
          >
            {canViewAllBranches && <option value="all">{t('الفرع: الكل', 'Branch: All')}</option>}
            {branchesList.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        ) : (
          <span className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-700 inline-flex items-center">
            {t('الفرع:', 'Branch:')} {effectiveBranchFilter}
          </span>
        )}
        {view === 'vault' ? (
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold outline-none"
          >
            <option value="all">{t('نوع الحركة: الكل', 'Type: All')}</option>
            <option value="remittance">{t('توريد للخزينة', 'Remittance')}</option>
            <option value="settlement">{t('تصفية موظف', 'Settlement')}</option>
            <option value="deposit">{t('إيداع مباشر', 'Deposit')}</option>
            <option value="withdrawal">{t('صرف / سحب', 'Withdrawal')}</option>
          </select>
        ) : (
          <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-500 flex items-center">
            {t(`عدد الموظفين: ${visibleStaffReportRows.length}`, `Employees: ${visibleStaffReportRows.length}`)}
          </div>
        )}
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 font-mono"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 font-mono"
        />
      </div>

      {/* Selected Employee Quick Highlight Card (when a specific employee is picked) */}
      {selectedStaffObj && (
        <div className="rounded-2xl bg-gradient-to-l from-slate-900 via-slate-800 to-emerald-950 text-white p-5 shadow-md space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
            <div>
              <div className="text-[11px] text-emerald-300 font-bold">{t('كشف الموظف المختار وتصفيته للخزينة', 'Selected Employee Treasury Summary')}</div>
              <h2 className="text-base sm:text-lg font-black flex items-center gap-2 mt-0.5">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                {selectedStaffObj.name}
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
                  {selectedStaffObj.branch}
                </span>
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {canSettle && (
                <button
                  type="button"
                  onClick={() => openSettleForStaff(selectedStaffObj, 'settlement')}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {t('تصفية الموظف وتوريد المستحق للخزينة', 'Settle Employee to Treasury')}
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" />
                {t('طباعة', 'Print')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white/10">
              <div className="text-white/70">{t('إجمالي النقدي المحصل', 'Cash Collected')}</div>
              <div className="text-base font-black text-emerald-300 mt-1">{formatMoney(selectedStaffObj.cashCollected)}</div>
              {isInstallmentsPlanAllowed && selectedStaffObj.installmentCashCollected > 0 && (
                <div className="text-[10px] text-emerald-200/90 font-bold mt-0.5">
                  {t('منها أقساط:', 'Installments:')} {formatMoney(selectedStaffObj.installmentCashCollected)}
                </div>
              )}
            </div>
            <div className="p-3 rounded-xl bg-white/10">
              <div className="text-white/70">{t('مصروفات / مرتجعات نقدية', 'Cash Expenses')}</div>
              <div className="text-base font-black text-rose-300 mt-1">-{formatMoney(selectedStaffObj.cashExpenses + selectedStaffObj.crossShiftRefunds)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white/10">
              <div className="text-white/70">{t('صافي المطلوب توريده', 'Net Obligation')}</div>
              <div className="text-base font-black text-white mt-1">{formatMoney(selectedStaffObj.netDueGross)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white/10">
              <div className="text-white/70">{t('تم توريده للخزينة', 'Already Remitted')}</div>
              <div className="text-base font-black text-sky-300 mt-1">{formatMoney(selectedStaffObj.alreadyRemitted)}</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/25 border border-emerald-400/50">
              <div className="text-emerald-100 font-bold">{t('المتبقي المستحق للخزينة', 'Remaining Due Now')}</div>
              <div className="text-lg font-black text-white mt-1">{formatMoney(selectedStaffObj.remainingDue)}</div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 1: TREASURY VAULT & LINKED REMITTANCES TABLE */}
      {view === 'vault' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <h2 className="font-black text-sm text-slate-900">
              {t('سجل الخزينة وحركة التوريدات والتصفيات', 'Treasury Remittances & Vault Ledger')} ({filteredRemittances.length})
            </h2>
            <div className="flex items-center gap-2">
              <ExcelToolbar
                compact
                filename={`ELMGHRABI-Treasury-${todayIso}.xlsx`}
                headers={['المرجع', 'التاريخ', 'النوع', 'الخزينة', 'الموظف', 'الفرع', 'الشيفت', 'الطريقة', 'المبلغ', 'المستلم', 'ملاحظات']}
                rows={filteredRemittances.map((r) => [
                  r.refNo,
                  r.date,
                  TYPE_BADGE[r.type]?.label || r.type,
                  r.treasuryName || 'الخزينة الرئيسية',
                  r.staffName || '—',
                  r.branch || '—',
                  r.shiftNo || '—',
                  r.paymentMethod || 'نقدي',
                  r.type === 'withdrawal' ? -Number(r.amount || 0) : Number(r.amount || 0),
                  r.recordedBy || '—',
                  r.notes || '',
                ])}
              />
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                {t('طباعة', 'Print')}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">{t('المرجع', 'Ref #')}</th>
                  <th className="px-3 py-3 text-start">{t('التاريخ', 'Date')}</th>
                  <th className="px-3 py-3 text-center">{t('النوع', 'Type')}</th>
                  <th className="px-3 py-3 text-start">{t('الخزينة', 'Vault')}</th>
                  <th className="px-3 py-3 text-start">{t('الموظف', 'Employee')}</th>
                  <th className="px-3 py-3 text-start">{t('الفرع / الشيفت', 'Branch / Shift')}</th>
                  <th className="px-3 py-3 text-end">{t('المبلغ', 'Amount')}</th>
                  <th className="px-3 py-3 text-start">{t('المستلم / ملاحظات', 'Received By')}</th>
                  <th className="px-3 py-3 text-center no-print">{t('إجراءات', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRemittances.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400 font-bold">
                      {t('لا توجد توريدات أو حركات مسجلة بالخزينة بعد — اضغط (توريد / تصفية بالخزينة) للبدء', 'No treasury movements recorded yet')}
                    </td>
                  </tr>
                ) : (
                  filteredRemittances.map((r) => {
                    const meta = TYPE_BADGE[r.type] || TYPE_BADGE.remittance;
                    return (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-mono font-black text-blue-700">{r.refNo}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-500">{r.date}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${meta.cls}`}>
                            {meta.label}
                          </span>
                          {(r.sourceType === 'installment_collection' || r.sourceType === 'debt_settlement' || r.sourceType === 'realestate_collection' || r.sourceType === 'realestate_commission' || r.sourceType === 'realestate_expense' || r.sourceType === 'solar_collection' || r.sourceType === 'solar_expense') && (
                            <span className="block mt-1 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[9px] font-black">
                              {r.sourceType === 'debt_settlement'
                                ? t('مرتبط بسداد الديون', 'Debt Settlement')
                                : r.sourceType === 'realestate_collection'
                                ? t('تحصيل عقارات', 'Real Estate Collection')
                                : r.sourceType === 'realestate_commission'
                                ? t('عمولة عقارات', 'Real Estate Commission')
                                : r.sourceType === 'realestate_expense'
                                ? t('مصروف عقارات', 'Real Estate Expense')
                                : r.sourceType === 'solar_collection'
                                ? t('تحصيل طاقة شمسية', 'Solar Collection')
                                : r.sourceType === 'solar_expense'
                                ? t('مصروف طاقة شمسية', 'Solar Expense')
                                : t('مرتبط بالأقساط', 'Installments')}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-bold text-slate-800">{r.treasuryName || 'الخزينة الرئيسية'}</td>
                        <td className="px-3 py-2.5 font-extrabold text-slate-900">{r.staffName || '—'}</td>
                        <td className="px-3 py-2.5 text-slate-600">
                          <div>{r.branch || '—'}</div>
                          {r.shiftNo && <div className="text-[10px] font-mono text-slate-400">{r.shiftNo}</div>}
                        </td>
                        <td className={`px-3 py-2.5 text-end font-black ${meta.isOut ? 'text-rose-600' : 'text-emerald-700'}`}>
                          {meta.isOut ? '-' : '+'}{formatMoney(r.amount)}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          <div className="font-bold">{r.recordedBy || '—'}</div>
                          {r.notes && <div className="text-[10px] text-slate-400 truncate max-w-[180px]">{r.notes}</div>}
                        </td>
                        <td className="px-3 py-2.5 text-center no-print">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => printReceipt(r)}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                              title={t('طباعة السند', 'Print Receipt')}
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            {isManagerView && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (window.confirm(t(`حذف حركة الخزينة ${r.refNo}؟`, `Delete ${r.refNo}?`))) {
                                    await removeAddonRecord('treasury_remittances', r.id);
                                  }
                                }}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                title={t('حذف الحركة', 'Delete')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: STAFF DUE TO REMIT & SETTLEMENT REPORT (تقرير أسماء الموظفين والفرع والمبالغ المستحق توريدها وتصفيتها) */}
      {view === 'staff-report' && canSeeReport && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <div>
              <h2 className="font-black text-sm sm:text-base text-slate-900">
                {t('تقرير المبالغ المستحق توريدها للخزينة وتصفية الموظفين', 'Staff Treasury Due & Settlement Report')}
              </h2>
              <p className="text-[11px] text-slate-500">
                {t('يعرض اسم كل موظف والفرع والمبيعات النقدية المحصلة وما تم توريده والمبلغ المستحق للتوريد والتصفية', 'Per-employee cash collected, remitted, and remaining due to Treasury')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ExcelToolbar
                compact
                filename={`ELMGHRABI-Staff-Treasury-Due-${todayIso}.xlsx`}
                headers={
                  isInstallmentsPlanAllowed
                    ? ['اسم الموظف', 'الفرع', 'عدد الفواتير', 'مبيعات نقدية', 'تحصيل أقساط نقدي', 'إجمالي النقدي', 'بطاقة/شبكة', 'آجل', 'مصروفات نقدية', 'صافي المستحق', 'تم توريده للخزينة', 'المتبقي المستحق للتوريد']
                    : ['اسم الموظف', 'الفرع', 'عدد الفواتير', 'تحصيل نقدي', 'بطاقة/شبكة', 'آجل', 'مصروفات نقدية', 'صافي المستحق', 'تم توريده للخزينة', 'المتبقي المستحق للتوريد']
                }
                rows={visibleStaffReportRows.map((st) =>
                  isInstallmentsPlanAllowed
                    ? [
                        st.name,
                        st.branch,
                        st.invoiceCount,
                        st.directCashCollected,
                        st.installmentCashCollected,
                        st.cashCollected,
                        st.cardCollected,
                        st.creditSales,
                        st.cashExpenses + st.crossShiftRefunds,
                        st.netDueGross,
                        st.alreadyRemitted,
                        st.remainingDue,
                      ]
                    : [
                        st.name,
                        st.branch,
                        st.invoiceCount,
                        st.cashCollected,
                        st.cardCollected,
                        st.creditSales,
                        st.cashExpenses + st.crossShiftRefunds,
                        st.netDueGross,
                        st.alreadyRemitted,
                        st.remainingDue,
                      ]
                )}
              />
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {t('طباعة التقرير', 'Print Report')}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-3 text-start">{t('اسم الموظف', 'Employee')}</th>
                  <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                  <th className="px-3 py-3 text-center">{t('الفواتير', 'Invoices')}</th>
                  <th className="px-3 py-3 text-end">{t('تحصيل نقدي', 'Cash In')}</th>
                  {isInstallmentsPlanAllowed && (
                    <th className="px-3 py-3 text-end">{t('أقساط/ديون نقدي', 'Installments Cash')}</th>
                  )}
                  <th className="px-3 py-3 text-end">{t('شبكة / بنك', 'Card / Bank')}</th>
                  <th className="px-3 py-3 text-end">{t('مصروفات', 'Expenses')}</th>
                  <th className="px-3 py-3 text-end">{t('المستحق الكلي', 'Net Obligation')}</th>
                  <th className="px-3 py-3 text-end">{t('تم توريده', 'Remitted')}</th>
                  <th className="px-3 py-3 text-end">{t('المستحق توريده الآن', 'Remaining Due')}</th>
                  <th className="px-3 py-3 text-center">{t('الحالة', 'Status')}</th>
                  {canSettle && <th className="px-3 py-3 text-center no-print">{t('تصفية بالخزينة', 'Settle')}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleStaffReportRows.length === 0 ? (
                  <tr>
                    <td colSpan={(canSettle ? 11 : 10) + (isInstallmentsPlanAllowed ? 1 : 0)} className="p-8 text-center text-slate-400 font-bold">
                      {t('لا توجد بيانات موظفين مطابقة للفلتر المحدد', 'No employees matching filter')}
                    </td>
                  </tr>
                ) : (
                  visibleStaffReportRows.map((st) => (
                    <tr
                      key={st.key}
                      className={`hover:bg-slate-50 cursor-pointer ${selectedStaffKey === st.key ? 'bg-emerald-50/50' : ''}`}
                      onClick={() => setSelectedStaffKey((prev) => (prev === st.key ? 'all' : st.key))}
                    >
                      <td className="px-3 py-2.5">
                        <div className="font-black text-slate-900">{st.name}</div>
                        <div className="text-[10px] text-slate-400">{st.roleName}</div>
                      </td>
                      <td className="px-3 py-2.5 font-bold text-slate-700">{st.branch}</td>
                      <td className="px-3 py-2.5 text-center font-mono font-bold">{st.invoiceCount}</td>
                      <td className="px-3 py-2.5 text-end font-bold text-emerald-700">
                        {formatMoney(st.cashCollected)}
                        {isRealEstatePlanAllowed && st.realEstateCashCollected > 0 && (
                          <span className="block text-[9px] text-amber-700 font-black">
                            ({t('منها عقارات:', 'RE:')} {formatMoney(st.realEstateCashCollected)})
                          </span>
                        )}
                        {isSolarPlanAllowed && st.solarCashCollected > 0 && (
                          <span className="block text-[9px] text-orange-700 font-black">
                            ({t('منها طاقة شمسية:', 'Solar:')} {formatMoney(st.solarCashCollected)})
                          </span>
                        )}
                      </td>
                      {isInstallmentsPlanAllowed && (
                        <td className="px-3 py-2.5 text-end font-bold text-indigo-700">
                          {formatMoney(st.installmentCashCollected)}
                          {st.installmentCollectionsCount > 0 && (
                            <span className="block text-[9px] text-slate-400 font-normal">
                              ({st.installmentCollectionsCount} {t('عملية', 'tx')})
                            </span>
                          )}
                        </td>
                      )}
                      <td className="px-3 py-2.5 text-end font-bold text-blue-700">{formatMoney(st.cardCollected)}</td>
                      <td className="px-3 py-2.5 text-end font-bold text-rose-600">{formatMoney(st.cashExpenses + st.crossShiftRefunds)}</td>
                      <td className="px-3 py-2.5 text-end font-black text-slate-800">{formatMoney(st.netDueGross)}</td>
                      <td className="px-3 py-2.5 text-end font-bold text-teal-700">{formatMoney(st.alreadyRemitted)}</td>
                      <td className={`px-3 py-2.5 text-end font-black ${st.remainingDue > 0 ? 'text-amber-700 bg-amber-50/60' : 'text-emerald-700'}`}>
                        {formatMoney(st.remainingDue)}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {st.remainingDue <= 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                            {t('تمت التصفية ✓', 'Settled ✓')}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                            {t('مستحق للتوريد', 'Due')}
                          </span>
                        )}
                      </td>
                      {canSettle && (
                        <td className="px-3 py-2.5 text-center no-print" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openSettleForStaff(st, 'settlement')}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer inline-flex items-center gap-1 ${
                                st.remainingDue > 0
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              }`}
                            >
                              <RefreshCw className="w-3 h-3" />
                              {st.remainingDue > 0 ? t('تصفية الموظف', 'Settle') : t('توريد جديد', 'Remit')}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-slate-100 font-black border-t-2 border-slate-200">
                <tr>
                  <td colSpan={3} className="px-3 py-3">{t('الإجمالي:', 'Totals:')}</td>
                  <td className="px-3 py-3 text-end text-emerald-700">
                    {formatMoney(visibleStaffReportRows.reduce((s, r) => s + r.cashCollected, 0))}
                  </td>
                  {isInstallmentsPlanAllowed && (
                    <td className="px-3 py-3 text-end text-indigo-700">
                      {formatMoney(visibleStaffReportRows.reduce((s, r) => s + r.installmentCashCollected, 0))}
                    </td>
                  )}
                  <td className="px-3 py-3 text-end text-blue-700">
                    {formatMoney(visibleStaffReportRows.reduce((s, r) => s + r.cardCollected, 0))}
                  </td>
                  <td className="px-3 py-3 text-end text-rose-600">
                    {formatMoney(visibleStaffReportRows.reduce((s, r) => s + r.cashExpenses + r.crossShiftRefunds, 0))}
                  </td>
                  <td className="px-3 py-3 text-end">
                    {formatMoney(visibleStaffReportRows.reduce((s, r) => s + r.netDueGross, 0))}
                  </td>
                  <td className="px-3 py-3 text-end text-teal-700">
                    {formatMoney(visibleStaffReportRows.reduce((s, r) => s + r.alreadyRemitted, 0))}
                  </td>
                  <td className="px-3 py-3 text-end text-amber-700">
                    {formatMoney(visibleStaffReportRows.reduce((s, r) => s + r.remainingDue, 0))}
                  </td>
                  <td colSpan={canSettle ? 2 : 1} />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: RECORD REMITTANCE / EMPLOYEE SETTLEMENT / DEPOSIT / WITHDRAWAL */}
      {txModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSaveTreasuryTx} className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-t-4 border-t-emerald-600 space-y-3.5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-black text-base text-slate-900">
                {txForm.type === 'settlement'
                  ? t('تصفية حساب وعهدة موظف بالخزينة', 'Settle Employee to Treasury')
                  : t('تسجيل حركة / توريد للخزينة', 'Record Treasury Transaction')}
              </h3>
              <button type="button" onClick={() => setTxModal(false)} className="p-1 text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('نوع العملية', 'Type')}</label>
                <select
                  value={txForm.type}
                  onChange={(e) => setTxForm((p) => ({ ...p, type: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="settlement">{t('تصفية موظف بالخزينة', 'Employee Settlement')}</option>
                  <option value="remittance">{t('توريد جزئي من موظف', 'Employee Remittance')}</option>
                  <option value="deposit">{t('إيداع مباشر بالخزينة', 'Direct Deposit')}</option>
                  <option value="withdrawal">{t('صرف / سحب من الخزينة', 'Withdrawal')}</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الخزينة', 'Vault')}</label>
                <select
                  value={txForm.vaultId}
                  onChange={(e) => setTxForm((p) => ({ ...p, vaultId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  {vaults.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </div>
            </div>

            {(txForm.type === 'remittance' || txForm.type === 'settlement') && (
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الموظف المختار *', 'Selected Employee *')}</label>
                <select
                  required
                  value={txForm.staffKey}
                  onChange={(e) => {
                    const st = staffBalances.find((x) => x.key === e.target.value);
                    setTxForm((p) => ({
                      ...p,
                      staffKey: e.target.value,
                      branch: st?.branch || p.branch,
                      shiftId: st?.openShift?.id || '',
                      amount: st && st.remainingDue > 0 ? String(st.remainingDue) : p.amount,
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-black"
                >
                  <option value="">{t('-- اختر الموظف --', '-- Select Employee --')}</option>
                  {staffBalances.map((st) => (
                    <option key={st.key} value={st.key}>
                      {st.name} ({st.branch}) — متبقي: {formatMoney(st.remainingDue)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('الفرع', 'Branch')}</label>
                <select
                  value={txForm.branch}
                  onChange={(e) => setTxForm((p) => ({ ...p, branch: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  {branchesList.map((bn) => <option key={bn} value={bn}>{bn}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">{t('التاريخ', 'Date')}</label>
                <input
                  type="date"
                  value={txForm.date}
                  onChange={(e) => setTxForm((p) => ({ ...p, date: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block font-extrabold text-slate-700 mb-1">{t('المبلغ *', 'Amount *')}</label>
              <input
                required
                type="number"
                min="0.01"
                step="any"
                value={txForm.amount}
                onChange={(e) => setTxForm((p) => ({ ...p, amount: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-emerald-400 text-base font-black text-center text-emerald-700 outline-none"
              />
            </div>

            <textarea
              rows={2}
              value={txForm.notes}
              onChange={(e) => setTxForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder={t('بيان / ملاحظات التوريد والتصفية...', 'Notes...')}
              className="w-full p-2.5 rounded-xl border border-slate-200"
            />

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setTxModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-6 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">
                {t('حفظ واعتماد بالخزينة', 'Save & Confirm')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD NEW VAULT */}
      {vaultModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <form onSubmit={handleSaveVault} className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-black text-base text-slate-900">{t('إضافة خزينة جديدة', 'Add New Vault')}</h3>
              <button type="button" onClick={() => setVaultModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input
              required
              value={vaultForm.name}
              onChange={(e) => setVaultForm((p) => ({ ...p, name: e.target.value }))}
              placeholder={t('اسم الخزينة (مثال: خزينة فرع المعادي)', 'Vault Name')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
            />
            <select
              value={vaultForm.branch}
              onChange={(e) => setVaultForm((p) => ({ ...p, branch: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
            >
              {branchesList.map((bn) => <option key={bn} value={bn}>{bn}</option>)}
            </select>
            <input
              type="number"
              min="0"
              step="any"
              value={vaultForm.openingBalance}
              onChange={(e) => setVaultForm((p) => ({ ...p, openingBalance: e.target.value }))}
              placeholder={t('الرصيد الافتتاحي بالخزينة', 'Opening Balance')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setVaultModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold cursor-pointer">{t('حفظ الخزينة', 'Save Vault')}</button>
            </div>
          </form>
        </div>
      )}

      {/* RECEIPT PROMPT MODAL AFTER SETTLEMENT */}
      {receiptTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl text-center space-y-3 text-xs">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-base text-slate-900">{t('تم اعتماد الحركة بالخزينة بنجاح', 'Treasury Transaction Saved')}</h3>
            <p className="text-slate-600 font-bold">
              {receiptTx.refNo} — {receiptTx.staffName} — <b className="text-emerald-700">{formatMoney(receiptTx.amount)}</b>
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <button type="button" onClick={() => setReceiptTx(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer">{t('إغلاق', 'Close')}</button>
              <button
                type="button"
                onClick={() => {
                  printReceipt(receiptTx);
                  setReceiptTx(null);
                }}
                className="px-5 py-2 rounded-xl gradient-brand-rtl text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                {t('طباعة السند', 'Print Receipt')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
