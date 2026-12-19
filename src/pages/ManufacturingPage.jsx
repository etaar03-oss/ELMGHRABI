import React, { useState, useMemo } from 'react';
import {
  Cog,
  Layers,
  Factory,
  BarChart3,
  Settings as SettingsIcon,
  Plus,
  Search,
  Trash2,
  Edit3,
  Copy,
  CheckCircle2,
  RefreshCw,
  Printer,
  X,
  Play,
  AlertTriangle,
  Package,
  Calendar,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExcelToolbar } from '../components/ExcelToolbar';
import { getBranchScope } from '../utils/branchAccess';

const SUB_TABS = [
  { id: 'recipes', labelAr: 'منتج مصنع', labelEn: 'Recipes (BOM)', icon: Layers },
  { id: 'production', labelAr: 'إنتاج', labelEn: 'Production', icon: Factory },
  { id: 'report', labelAr: 'تقرير التصنيع', labelEn: 'Manufacturing Report', icon: BarChart3 },
  { id: 'settings', labelAr: 'إعدادات', labelEn: 'Settings', icon: SettingsIcon },
];

export function ManufacturingPage() {
  const {
    products,
    saveProduct,
    invoices,
    settings,
    plans,
    user,
    addonData,
    saveAddonRecord,
    removeAddonRecord,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    formatMoney,
    showToast,
    t,
  } = useApp();

  // Granular Cash Cloud Manufacturing Permissions (4/4)
  const canViewRecipe = isSuperAdmin || isCompanyAdmin || hasPermission('mfg.view_recipe') || hasPermission('module.manufacturing');
  const canAddRecipe = isSuperAdmin || isCompanyAdmin || hasPermission('mfg.add_recipe') || hasPermission('module.manufacturing');
  const canEditRecipe = isSuperAdmin || isCompanyAdmin || hasPermission('mfg.edit_recipe') || hasPermission('module.manufacturing');
  const canAccessProduction = isSuperAdmin || isCompanyAdmin || hasPermission('mfg.access_production') || hasPermission('module.manufacturing');

  const [subTab, setSubTab] = useState(() => (canViewRecipe ? 'recipes' : canAccessProduction ? 'production' : 'recipes'));

  const recipes = useMemo(() => (Array.isArray(addonData?.mfg_recipes) ? addonData.mfg_recipes : []), [addonData?.mfg_recipes]);
  const productions = useMemo(() => (Array.isArray(addonData?.mfg_productions) ? addonData.mfg_productions : []), [addonData?.mfg_productions]);
  const savedSettingsRec = useMemo(() => (addonData?.mfg_settings || [])[0] || {}, [addonData?.mfg_settings]);

  const mfgSettings = {
    refNoPrefix: savedSettingsRec.refNoPrefix ?? 'MFG-',
    disableEditingIngredientQty: Boolean(savedSettingsRec.disableEditingIngredientQty),
    enableUpdatingProductPrice: Boolean(savedSettingsRec.enableUpdatingProductPrice),
  };

  const branchesList = useMemo(() => {
    const list = [settings.branchName || 'الفرع الرئيسي (BL0001)'];
    (addonData?.branches || []).forEach((b) => {
      if (b?.name && !list.includes(b.name)) list.push(b.name);
    });
    return list;
  }, [settings.branchName, addonData?.branches]);

  // =========================================================================
  // TAB 1: RECIPES / BOM (/manufacturing/recipe & /manufacturing/add-ingredient)
  // =========================================================================
  const [recipeSearch, setRecipeSearch] = useState('');
  const [selectedRecipeIds, setSelectedRecipeIds] = useState([]);
  const [step1ModalOpen, setStep1ModalOpen] = useState(false);
  const [step1ProductId, setStep1ProductId] = useState('');
  const [step1CopyId, setStep1CopyId] = useState('');
  const [step2ModalOpen, setStep2ModalOpen] = useState(false);
  const [editingRecipeId, setEditingRecipeId] = useState(null);

  const [recipeForm, setRecipeForm] = useState({
    productId: '',
    productName: '',
    category: '',
    subCategory: '',
    workshopType: 'خط إنتاج قياسي',
    wastePercent: 0,
    totalQuantity: 1,
    subUnit: 'عدد (وحدة)',
    extraCost: 0,
    productionCostType: 'fixed', // 'fixed' | 'percentage' | 'per_unit'
    instructions: '',
    ingredients: [], // { productId, name, sku, wastePercent, quantity, unitCost }
    steps: [], // { id, title, durationMins, notes }
  });
  const [ingSearch, setIngSearch] = useState('');
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepMins, setNewStepMins] = useState('15');

  const computeRecipeFinancials = (draft) => {
    const ingCost = (draft.ingredients || []).reduce((sum, ing) => {
      const q = Number(ing.quantity || 0);
      const w = Number(ing.wastePercent || 0);
      const c = Number(ing.unitCost || 0);
      const effectiveQty = q * (1 + w / 100);
      return sum + effectiveQty * c;
    }, 0);
    const afterWaste = ingCost * (1 + Number(draft.wastePercent || 0) / 100);
    const totalQty = Math.max(0.001, Number(draft.totalQuantity || 1));
    const rawExtra = Number(draft.extraCost || 0);
    let extraTotal = rawExtra;
    if (draft.productionCostType === 'percentage') {
      extraTotal = afterWaste * (rawExtra / 100);
    } else if (draft.productionCostType === 'per_unit') {
      extraTotal = rawExtra * totalQty;
    }
    const grandTotal = Math.round((afterWaste + extraTotal) * 100) / 100;
    const unitCost = Math.round((grandTotal / totalQty) * 100) / 100;
    return {
      ingredientsCost: Math.round(ingCost * 100) / 100,
      extraCostTotal: Math.round(extraTotal * 100) / 100,
      totalCost: grandTotal,
      unitCost,
    };
  };

  const openStep1 = () => {
    if (!canAddRecipe) {
      showToast(t('ليس لديك صلاحية إضافة منتج مصنع', 'Missing mfg.add_recipe permission'), 'error');
      return;
    }
    setStep1ProductId(products[0]?.id || '');
    setStep1CopyId('');
    setStep1ModalOpen(true);
  };

  const proceedToStep2 = () => {
    const prod = products.find((p) => p.id === step1ProductId);
    if (!prod) {
      showToast(t('يرجى اختيار الصنف النهائي أولاً', 'Please select target product'), 'info');
      return;
    }
    const copySrc = recipes.find((r) => r.id === step1CopyId);
    setEditingRecipeId(null);
    setRecipeForm({
      productId: prod.id,
      productName: prod.name,
      category: prod.category || 'عام',
      subCategory: prod.subCategory || '',
      workshopType: copySrc?.workshopType || 'خط إنتاج قياسي',
      wastePercent: copySrc?.wastePercent ?? 0,
      totalQuantity: copySrc?.totalQuantity ?? 1,
      subUnit: prod.unit || copySrc?.subUnit || 'عدد (وحدة)',
      extraCost: copySrc?.extraCost ?? 0,
      productionCostType: copySrc?.productionCostType || 'fixed',
      instructions: copySrc?.instructions || '',
      ingredients: copySrc?.ingredients ? copySrc.ingredients.map((i) => ({ ...i })) : [],
      steps: copySrc?.steps ? copySrc.steps.map((s) => ({ ...s })) : [],
    });
    setIngSearch('');
    setStep1ModalOpen(false);
    setStep2ModalOpen(true);
  };

  const openEditRecipe = (rec) => {
    if (!canEditRecipe) {
      showToast(t('ليس لديك صلاحية تعديل المنتج المصنع', 'Missing mfg.edit_recipe permission'), 'error');
      return;
    }
    setEditingRecipeId(rec.id);
    setRecipeForm({
      productId: rec.productId,
      productName: rec.productName,
      category: rec.category || '',
      subCategory: rec.subCategory || '',
      workshopType: rec.workshopType || 'خط إنتاج قياسي',
      wastePercent: rec.wastePercent ?? 0,
      totalQuantity: rec.totalQuantity ?? 1,
      subUnit: rec.subUnit || 'عدد (وحدة)',
      extraCost: rec.extraCost ?? 0,
      productionCostType: rec.productionCostType || 'fixed',
      instructions: rec.instructions || '',
      ingredients: Array.isArray(rec.ingredients) ? rec.ingredients.map((i) => ({ ...i })) : [],
      steps: Array.isArray(rec.steps) ? rec.steps.map((s) => ({ ...s })) : [],
    });
    setIngSearch('');
    setStep2ModalOpen(true);
  };

  const addIngredientToRecipe = (prod) => {
    if (!prod) return;
    setRecipeForm((prev) => {
      if (prev.ingredients.some((i) => i.productId === prod.id)) return prev;
      return {
        ...prev,
        ingredients: [
          ...prev.ingredients,
          {
            productId: prod.id,
            name: prod.name,
            sku: prod.sku || '',
            unit: prod.unit || 'وحدة',
            wastePercent: 0,
            quantity: 1,
            unitCost: Number(prod.costPrice || prod.salePrice || 0),
          },
        ],
      };
    });
    setIngSearch('');
  };

  const handleSaveRecipe = async (e) => {
    e.preventDefault();
    if (!recipeForm.productId) return;
    if ((recipeForm.ingredients || []).length === 0) {
      showToast(t('يرجى إضافة مكون خام واحد على الأقل للمنتج المصنع', 'Add at least one raw ingredient'), 'info');
      return;
    }
    const calc = computeRecipeFinancials(recipeForm);
    await saveAddonRecord('mfg_recipes', {
      id: editingRecipeId || `bom-${Date.now()}`,
      ...recipeForm,
      wastePercent: Number(recipeForm.wastePercent || 0),
      totalQuantity: Math.max(0.001, Number(recipeForm.totalQuantity || 1)),
      extraCost: Number(recipeForm.extraCost || 0),
      ingredientsCost: calc.ingredientsCost,
      extraCostTotal: calc.extraCostTotal,
      totalCost: calc.totalCost,
      unitCost: calc.unitCost,
      updatedAt: new Date().toISOString(),
    });
    setStep2ModalOpen(false);
    setEditingRecipeId(null);
    showToast(t('تم حفظ وصفة التصنيع والمكونات بنجاح', 'BOM recipe saved successfully'));
  };

  const handleBulkUpdateRecipePrices = async () => {
    if (!canEditRecipe) {
      showToast(t('ليس لديك صلاحية تحديث أسعار التصنيع', 'Missing edit permission'), 'error');
      return;
    }
    const targets = selectedRecipeIds.length > 0 ? recipes.filter((r) => selectedRecipeIds.includes(r.id)) : recipes;
    if (targets.length === 0) {
      showToast(t('لا توجد وصفات تصنيع لتحديث أسعارها', 'No recipes to update'), 'info');
      return;
    }
    let updatedCount = 0;
    for (const r of targets) {
      const prod = products.find((p) => p.id === r.productId);
      if (!prod) continue;
      // Refresh ingredient live cost
      const refreshedIngredients = (r.ingredients || []).map((ing) => {
        const rawProd = products.find((p) => p.id === ing.productId);
        return rawProd ? { ...ing, unitCost: Number(rawProd.costPrice || ing.unitCost || 0) } : ing;
      });
      const calc = computeRecipeFinancials({ ...r, ingredients: refreshedIngredients });
      await saveAddonRecord('mfg_recipes', {
        ...r,
        ingredients: refreshedIngredients,
        ingredientsCost: calc.ingredientsCost,
        extraCostTotal: calc.extraCostTotal,
        totalCost: calc.totalCost,
        unitCost: calc.unitCost,
      });
      await saveProduct({ ...prod, costPrice: calc.unitCost });
      updatedCount += 1;
    }
    showToast(t(`تم تحديث تكلفة وسعر الشراء لـ ${updatedCount} منتج مصنع بناءً على المكونات`, `Updated prices for ${updatedCount} manufactured products`));
  };

  const filteredRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    return recipes.filter(
      (r) =>
        !q ||
        String(r.productName || '').toLowerCase().includes(q) ||
        String(r.category || '').toLowerCase().includes(q) ||
        String(r.workshopType || '').toLowerCase().includes(q)
    );
  }, [recipes, recipeSearch]);

  // =========================================================================
  // TAB 2: PRODUCTION ORDERS (/manufacturing/production & /production/create)
  // =========================================================================
  const [prodBranchFilter, setProdBranchFilter] = useState('all');
  const [prodStatusFilter, setProdStatusFilter] = useState('all');
  const [prodDateFrom, setProdDateFrom] = useState('');
  const [prodDateTo, setProdDateTo] = useState('');
  const [prodSearch, setProdSearch] = useState('');
  const [prodModalOpen, setProdModalOpen] = useState(false);

  const [prodForm, setProdForm] = useState({
    refNo: '',
    date: new Date().toISOString().slice(0, 10),
    branch: branchesList[0] || 'الفرع الرئيسي (BL0001)',
    recipeId: '',
    quantity: 1,
    wastedUnits: 0,
    extraCost: 0,
    productionCostType: 'fixed',
    batchNo: '',
    manufactureDate: new Date().toISOString().slice(0, 10),
    expiryDate: '',
    variantLabel: '',
    finalize: true,
    notes: '',
    customIngredients: [], // allows editing qty unless disabled by settings
  });

  const openCreateProduction = (presetRecipeId = '') => {
    if (!canAccessProduction) {
      showToast(t('ليس لديك صلاحية الوصول للإنتاج', 'Missing mfg.access_production permission'), 'error');
      return;
    }
    const chosenRec = recipes.find((r) => r.id === (presetRecipeId || recipes[0]?.id)) || null;
    const nextNum = `${mfgSettings.refNoPrefix || 'MFG-'}${101 + productions.length}`;
    const scaledIngs = chosenRec
      ? (chosenRec.ingredients || []).map((ing) => ({
          ...ing,
          requiredQty: Number(ing.quantity || 0) * (1 + Number(ing.wastePercent || 0) / 100),
        }))
      : [];
    setProdForm({
      refNo: nextNum,
      date: new Date().toISOString().slice(0, 10),
      branch: branchesList[0] || 'الفرع الرئيسي (BL0001)',
      recipeId: chosenRec?.id || '',
      quantity: chosenRec?.totalQuantity || 1,
      wastedUnits: 0,
      extraCost: chosenRec?.extraCost ?? 0,
      productionCostType: chosenRec?.productionCostType || 'fixed',
      batchNo: `B-${String(Date.now()).slice(-5)}`,
      manufactureDate: new Date().toISOString().slice(0, 10),
      expiryDate: '',
      variantLabel: '',
      finalize: true,
      notes: '',
      customIngredients: scaledIngs,
    });
    setProdModalOpen(true);
  };

  const handleSelectProductionRecipe = (rid, nextQty) => {
    const chosen = recipes.find((r) => r.id === rid);
    const q = Math.max(0.01, Number(nextQty ?? (chosen?.totalQuantity || 1)));
    const ratio = chosen ? q / Math.max(0.001, Number(chosen.totalQuantity || 1)) : 1;
    const scaled = chosen
      ? (chosen.ingredients || []).map((ing) => ({
          ...ing,
          requiredQty: Math.round(Number(ing.quantity || 0) * (1 + Number(ing.wastePercent || 0) / 100) * ratio * 1000) / 1000,
        }))
      : [];
    setProdForm((prev) => ({
      ...prev,
      recipeId: rid,
      quantity: q,
      extraCost: chosen?.extraCost ?? prev.extraCost,
      productionCostType: chosen?.productionCostType || prev.productionCostType,
      customIngredients: scaled,
    }));
  };

  const activeProdCalc = useMemo(() => {
    const ingCost = (prodForm.customIngredients || []).reduce(
      (s, ing) => s + Number(ing.requiredQty || 0) * Number(ing.unitCost || 0),
      0
    );
    const qty = Math.max(0.01, Number(prodForm.quantity || 1));
    const rawExtra = Number(prodForm.extraCost || 0);
    let extraTotal = rawExtra;
    if (prodForm.productionCostType === 'percentage') extraTotal = ingCost * (rawExtra / 100);
    else if (prodForm.productionCostType === 'per_unit') extraTotal = rawExtra * qty;
    const totalCost = Math.round((ingCost + extraTotal) * 100) / 100;
    const netQty = Math.max(0, qty - Number(prodForm.wastedUnits || 0));
    return {
      ingredientsCost: Math.round(ingCost * 100) / 100,
      extraCostTotal: Math.round(extraTotal * 100) / 100,
      totalCost,
      netQty,
      unitCost: netQty > 0 ? Math.round((totalCost / netQty) * 100) / 100 : 0,
    };
  }, [prodForm.customIngredients, prodForm.quantity, prodForm.wastedUnits, prodForm.extraCost, prodForm.productionCostType]);

  const applyProductionStockMovement = async (order) => {
    // Deduct each raw material ingredient from inventory
    for (const ing of order.ingredients || []) {
      const rawProd = products.find((p) => p.id === ing.productId);
      if (rawProd && rawProd.manageStock !== false) {
        const nextStock = Math.max(0, Number(rawProd.stock || 0) - Number(ing.requiredQty || 0));
        await saveProduct({ ...rawProd, stock: Math.round(nextStock * 1000) / 1000 });
      }
    }
    // Add produced net quantity to finished product + update expiry/batch & optionally costPrice
    const finishedProd = products.find((p) => p.id === order.productId);
    if (finishedProd) {
      const nextStock = Number(finishedProd.stock || 0) + Number(order.netQty || order.quantity || 0);
      await saveProduct({
        ...finishedProd,
        stock: Math.round(nextStock * 1000) / 1000,
        ...(mfgSettings.enableUpdatingProductPrice && order.unitCost > 0 ? { costPrice: order.unitCost } : {}),
        ...(order.batchNo ? { batchNo: order.batchNo } : {}),
        ...(order.manufactureDate ? { manufactureDate: order.manufactureDate } : {}),
        ...(order.expiryDate ? { expiryDate: order.expiryDate } : {}),
      });
    }
  };

  const handleSaveProductionOrder = async (e) => {
    e.preventDefault();
    const rec = recipes.find((r) => r.id === prodForm.recipeId);
    if (!rec) {
      showToast(t('يرجى اختيار وصفة المنتج المصنع أولاً', 'Select a BOM recipe first'), 'info');
      return;
    }
    const orderRecord = {
      id: `pro-${Date.now()}`,
      refNo: prodForm.refNo.trim() || `${mfgSettings.refNoPrefix || 'MFG-'}${101 + productions.length}`,
      date: prodForm.date,
      branch: prodForm.branch,
      recipeId: rec.id,
      productId: rec.productId,
      productName: rec.productName,
      workshopType: rec.workshopType || 'خط إنتاج قياسي',
      variantLabel: prodForm.variantLabel.trim(),
      quantity: Number(prodForm.quantity || 1),
      wastedUnits: Number(prodForm.wastedUnits || 0),
      netQty: activeProdCalc.netQty,
      extraCost: Number(prodForm.extraCost || 0),
      productionCostType: prodForm.productionCostType,
      ingredientsCost: activeProdCalc.ingredientsCost,
      extraCostTotal: activeProdCalc.extraCostTotal,
      totalCost: activeProdCalc.totalCost,
      unitCost: activeProdCalc.unitCost,
      batchNo: prodForm.batchNo.trim(),
      manufactureDate: prodForm.manufactureDate,
      expiryDate: prodForm.expiryDate,
      status: prodForm.finalize ? 'final' : 'draft',
      ingredients: prodForm.customIngredients,
      notes: prodForm.notes.trim(),
      createdAt: new Date().toISOString(),
    };

    if (prodForm.finalize) {
      await applyProductionStockMovement(orderRecord);
    }
    await saveAddonRecord('mfg_productions', orderRecord);
    setProdModalOpen(false);
    showToast(
      prodForm.finalize
        ? t(`تم تنفيذ الإنتاج النهائي (${orderRecord.refNo}) وخصم المواد الخام وإضافة ${orderRecord.netQty} للمخزون`, `Final production ${orderRecord.refNo} recorded`)
        : t(`تم حفظ مسودة أمر الإنتاج (${orderRecord.refNo})`, `Draft production ${orderRecord.refNo} saved`)
    );
  };

  const handleFinalizeDraftOrder = async (ord) => {
    if (ord.status === 'final') return;
    await applyProductionStockMovement(ord);
    await saveAddonRecord('mfg_productions', { ...ord, status: 'final', finalizedAt: new Date().toISOString() });
    showToast(t(`تم اعتماد الإنتاج النهائي (${ord.refNo}) وتحديث المخزون`, `Production ${ord.refNo} finalized`));
  };

  const {
    showBranchFilter,
    canViewAllBranches,
    scopedBranchesList,
    effectiveBranchFilter: effectiveProdBranchFilter,
    matchesBranch: matchProdBranch,
  } = getBranchScope({
    user,
    settings,
    plans,
    isSuperAdmin,
    isCompanyAdmin,
    hasPermission,
    allBranches: branchesList,
    requestedBranch: prodBranchFilter,
  });

  const filteredProductions = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return productions.filter((o) => {
      if (!matchProdBranch(o.branch)) return false;
      if (prodStatusFilter !== 'all' && o.status !== prodStatusFilter) return false;
      if (prodDateFrom && (o.date || '') < prodDateFrom) return false;
      if (prodDateTo && (o.date || '') > prodDateTo) return false;
      if (!q) return true;
      return (
        String(o.refNo || '').toLowerCase().includes(q) ||
        String(o.productName || '').toLowerCase().includes(q) ||
        String(o.batchNo || '').toLowerCase().includes(q)
      );
    });
  }, [productions, effectiveProdBranchFilter, canViewAllBranches, prodStatusFilter, prodDateFrom, prodDateTo, prodSearch]);

  // =========================================================================
  // TAB 3: MANUFACTURING REPORT (/manufacturing/report)
  // =========================================================================
  const [repBranch, setRepBranch] = useState('all');
  const [repFrom, setRepFrom] = useState('');
  const [repTo, setRepTo] = useState('');

  const reportSummary = useMemo(() => {
    const matching = productions.filter((o) => {
      if (o.status !== 'final') return false;
      if (repBranch !== 'all' && o.branch !== repBranch) return false;
      if (repFrom && (o.date || '') < repFrom) return false;
      if (repTo && (o.date || '') > repTo) return false;
      return true;
    });
    const mfgProductIds = new Set(recipes.map((r) => r.productId));
    matching.forEach((o) => o.productId && mfgProductIds.add(o.productId));

    const totalProducedQty = matching.reduce((s, o) => s + Number(o.netQty ?? o.quantity ?? 0), 0);
    const totalWasted = matching.reduce((s, o) => s + Number(o.wastedUnits || 0), 0);
    const totalProdCost = matching.reduce((s, o) => s + Number(o.totalCost || 0), 0);

    let totalSoldRevenue = 0;
    const perProduct = {};
    matching.forEach((o) => {
      const k = o.productId || o.productName;
      if (!perProduct[k]) {
        perProduct[k] = {
          productId: o.productId,
          productName: o.productName,
          producedQty: 0,
          wastedQty: 0,
          totalCost: 0,
          soldQty: 0,
          soldRevenue: 0,
        };
      }
      perProduct[k].producedQty += Number(o.netQty ?? o.quantity ?? 0);
      perProduct[k].wastedQty += Number(o.wastedUnits || 0);
      perProduct[k].totalCost += Number(o.totalCost || 0);
    });

    (invoices || []).forEach((inv) => {
      if (inv.status === 'returned' || inv.isReturn) return;
      if (repBranch !== 'all' && inv.branch && inv.branch !== repBranch) return;
      if (repFrom && (inv.date || '') < repFrom) return;
      if (repTo && (inv.date || '') > repTo) return;
      (inv.items || []).forEach((it) => {
        if (it.productId && mfgProductIds.has(it.productId)) {
          const lineRev = Number(it.qty || 1) * Number(it.price || 0);
          totalSoldRevenue += lineRev;
          if (!perProduct[it.productId]) {
            perProduct[it.productId] = {
              productId: it.productId,
              productName: it.name,
              producedQty: 0,
              wastedQty: 0,
              totalCost: 0,
              soldQty: 0,
              soldRevenue: 0,
            };
          }
          perProduct[it.productId].soldQty += Number(it.qty || 0);
          perProduct[it.productId].soldRevenue += lineRev;
        }
      });
    });

    return {
      totalProducedQty,
      totalWasted,
      totalProdCost,
      totalSoldRevenue,
      rows: Object.values(perProduct),
    };
  }, [productions, recipes, invoices, repBranch, repFrom, repTo]);

  // =========================================================================
  // TAB 4: MANUFACTURING SETTINGS (/manufacturing/settings)
  // =========================================================================
  const [settingsForm, setSettingsForm] = useState({
    refNoPrefix: mfgSettings.refNoPrefix,
    disableEditingIngredientQty: mfgSettings.disableEditingIngredientQty,
    enableUpdatingProductPrice: mfgSettings.enableUpdatingProductPrice,
  });

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await saveAddonRecord('mfg_settings', {
      id: savedSettingsRec.id || 'mfg-settings-default',
      ...settingsForm,
      updatedAt: new Date().toISOString(),
    });
    showToast(t('تم تحديث إعدادات معادلة التصنيع بنجاح', 'Manufacturing settings updated'));
  };

  return (
    <div className="space-y-4">
      {/* Top Cash Cloud Sub-Navigation Header (/manufacturing/*) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 font-black text-xs">
            <Cog className="w-4 h-4 text-indigo-600" />
            {t('إدارة التصنيع وخطوط الإنتاج', 'Manufacturing Management')}
          </div>
          {SUB_TABS.map((tb) => {
            if (tb.id === 'recipes' && !canViewRecipe) return null;
            if (tb.id === 'production' && !canAccessProduction) return null;
            const Icon = tb.icon;
            const active = subTab === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setSubTab(tb.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  active
                    ? 'gradient-brand-rtl text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t(tb.labelAr, tb.labelEn)}
              </button>
            );
          })}
        </div>
        <div className="text-[11px] font-bold text-slate-400">
          {t('إصدار معادلة التصنيع - 4.0', 'Manufacturing Formula v4.0')}
        </div>
      </div>

      {/* ================================================================= */}
      {/* VIEW 1: منتج مصنع (BOM RECIPES)                                    */}
      {/* ================================================================= */}
      {subTab === 'recipes' && canViewRecipe && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-slate-900">{t('منتج مصنع (وصفات التصنيع BOM)', 'Manufactured Products (Recipes)')}</h2>
              <p className="text-xs text-slate-500">
                {t('تحديد مكونات المواد الخام، مراحل التصنيع بالورشة، نسبة الهدر، وتكلفة الوحدة المصنعة', 'Define raw materials, workshop steps, waste %, and unit costing')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ExcelToolbar
                compact
                filename={`ELMGHRABI-Recipes-${new Date().toISOString().slice(0, 10)}.xlsx`}
                headers={['المنتج المصنع', 'المجموعة الرئيسية', 'خط الإنتاج', 'الكمية', 'الوحدة', 'السعر الإجمالي', 'سعر الوحدة']}
                rows={filteredRecipes.map((r) => [
                  r.productName,
                  r.category || '—',
                  r.workshopType || '—',
                  r.totalQuantity,
                  r.subUnit || 'وحدة',
                  r.totalCost,
                  r.unitCost,
                ])}
              />
              {canEditRecipe && (
                <button
                  type="button"
                  onClick={handleBulkUpdateRecipePrices}
                  className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t('تحديث سعر الصنف', 'Update Product Price')}
                </button>
              )}
              {canAddRecipe && (
                <button
                  type="button"
                  onClick={openStep1}
                  className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {t('إضافة منتج مصنع', 'Add Recipe')}
                </button>
              )}
            </div>
          </div>

          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              value={recipeSearch}
              onChange={(e) => setRecipeSearch(e.target.value)}
              placeholder={t('بحث باسم المنتج المصنع أو خط الإنتاج...', 'Search recipe or workshop...')}
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
            />
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 font-extrabold">
                <tr>
                  <th className="p-3 w-8">
                    <input
                      type="checkbox"
                      checked={filteredRecipes.length > 0 && selectedRecipeIds.length === filteredRecipes.length}
                      onChange={() =>
                        setSelectedRecipeIds((prev) =>
                          prev.length === filteredRecipes.length ? [] : filteredRecipes.map((x) => x.id)
                        )
                      }
                    />
                  </th>
                  <th className="px-3 py-3 text-start">{t('منتج مصنع', 'Product')}</th>
                  <th className="px-3 py-3 text-start">{t('المجموعة الرئيسية', 'Category')}</th>
                  <th className="px-3 py-3 text-start">{t('خط الإنتاج / الورشة', 'Workshop / Line')}</th>
                  <th className="px-3 py-3 text-center">{t('الكمية', 'Total Qty')}</th>
                  <th className="px-3 py-3 text-center">{t('المكونات', 'Ingredients')}</th>
                  <th className="px-3 py-3 text-end">{t('السعر الإجمالي', 'Total Cost')}</th>
                  <th className="px-3 py-3 text-end">{t('سعر الوحدة', 'Unit Cost')}</th>
                  <th className="px-3 py-3 text-center">{t('خيار', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecipes.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400 font-bold">
                      {t('لا توجد وصفات تصنيع مضافة بعد — اضغط "إضافة منتج مصنع" لبدء أول خط إنتاج.', 'No recipes yet — click Add Recipe to start.')}
                    </td>
                  </tr>
                ) : (
                  filteredRecipes.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedRecipeIds.includes(rec.id)}
                          onChange={() =>
                            setSelectedRecipeIds((prev) =>
                              prev.includes(rec.id) ? prev.filter((id) => id !== rec.id) : [...prev, rec.id]
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-3 font-extrabold text-slate-900">{rec.productName}</td>
                      <td className="px-3 py-3 text-slate-600">
                        {rec.category || 'عام'}
                        {rec.subCategory ? ` / ${rec.subCategory}` : ''}
                      </td>
                      <td className="px-3 py-3">
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold">
                          {rec.workshopType || 'خط إنتاج قياسي'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-bold">
                        {rec.totalQuantity} {rec.subUnit || 'وحدة'}
                      </td>
                      <td className="px-3 py-3 text-center font-bold text-slate-700">
                        {(rec.ingredients || []).length} {t('مكون', 'items')}
                      </td>
                      <td className="px-3 py-3 text-end font-mono font-black text-slate-900">{formatMoney(rec.totalCost || 0)}</td>
                      <td className="px-3 py-3 text-end font-mono font-black text-emerald-700">{formatMoney(rec.unitCost || 0)}</td>
                      <td className="px-3 py-3 text-center">
                        <div className="inline-flex items-center gap-1">
                          {canAccessProduction && (
                            <button
                              type="button"
                              onClick={() => {
                                setSubTab('production');
                                openCreateProduction(rec.id);
                              }}
                              title={t('تشغيل أمر إنتاج', 'Run Production')}
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canEditRecipe && (
                            <button
                              type="button"
                              onClick={() => openEditRecipe(rec)}
                              title={t('تعديل الوصفة', 'Edit Recipe')}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canAddRecipe && (
                            <button
                              type="button"
                              onClick={() => {
                                setStep1ProductId(rec.productId);
                                setStep1CopyId(rec.id);
                                setStep1ModalOpen(true);
                              }}
                              title={t('نسخ وصفة لصنف آخر', 'Duplicate Recipe')}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canEditRecipe && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm(t(`حذف وصفة "${rec.productName}"؟`, 'Delete recipe?'))) return;
                                await removeAddonRecord('mfg_recipes', rec.id);
                                showToast(t('تم حذف وصفة التصنيع', 'Recipe deleted'));
                              }}
                              title={t('حذف', 'Delete')}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: إنتاج (PRODUCTION ORDERS)                                 */}
      {/* ================================================================= */}
      {subTab === 'production' && canAccessProduction && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs grid sm:grid-cols-5 gap-3 items-end no-print">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('الفرع / المصنع:', 'Branch:')}</label>
              {showBranchFilter ? (
                <select value={effectiveProdBranchFilter} onChange={(e) => setProdBranchFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  {canViewAllBranches && <option value="all">{t('كل الفروع', 'All')}</option>}
                  {scopedBranchesList.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              ) : (
                <div className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
                  {effectiveProdBranchFilter}
                </div>
              )}
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('الحالة:', 'Status:')}</label>
              <select value={prodStatusFilter} onChange={(e) => setProdStatusFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="all">{t('الكل', 'All')}</option>
                <option value="final">{t('إنتاج نهائي', 'Final')}</option>
                <option value="draft">{t('مسودة', 'Draft')}</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('من تاريخ:', 'From:')}</label>
              <input type="date" value={prodDateFrom} onChange={(e) => setProdDateFrom(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('إلى تاريخ:', 'To:')}</label>
              <input type="date" value={prodDateTo} onChange={(e) => setProdDateTo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            </div>
            <div>
              <input
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                placeholder={t('بحث بالرقم المرجعي أو الصنف...', 'Search ref or item...')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-slate-900">{t('أوامر الإنتاج وخطوط التشغيل', 'Production Orders')}</h2>
              <div className="flex flex-wrap items-center gap-2 no-print">
                <ExcelToolbar
                  compact
                  filename={`ELMGHRABI-Production-${new Date().toISOString().slice(0, 10)}.xlsx`}
                  headers={['تاريخ', 'الرقم المرجعي', 'الفرع', 'صنف', 'الكمية', 'الهدر', 'الصافي', 'التكلفة الإجمالية', 'الحالة']}
                  rows={filteredProductions.map((o) => [
                    o.date,
                    o.refNo,
                    o.branch,
                    o.productName,
                    o.quantity,
                    o.wastedUnits || 0,
                    o.netQty ?? o.quantity,
                    o.totalCost,
                    o.status === 'final' ? 'إنتاج نهائي' : 'مسودة',
                  ])}
                />
                <button
                  type="button"
                  onClick={() => openCreateProduction()}
                  className="px-4 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {t('إضافة أمر إنتاج', 'Add Production')}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 font-extrabold">
                  <tr>
                    <th className="px-3 py-3 text-start">{t('تاريخ', 'Date')}</th>
                    <th className="px-3 py-3 text-start">{t('الرقم المرجعي', 'Ref No')}</th>
                    <th className="px-3 py-3 text-start">{t('الفرع', 'Branch')}</th>
                    <th className="px-3 py-3 text-start">{t('صنف', 'Product')}</th>
                    <th className="px-3 py-3 text-center">{t('الكمية (صافي)', 'Net Qty')}</th>
                    <th className="px-3 py-3 text-center">{t('التشغيلة / الصلاحية', 'Batch / Expiry')}</th>
                    <th className="px-3 py-3 text-end">{t('التكلفة الإجمالية', 'Total Cost')}</th>
                    <th className="px-3 py-3 text-center">{t('الحالة', 'Status')}</th>
                    <th className="px-3 py-3 text-center no-print">{t('خيار', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProductions.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400 font-bold">
                        {t('لا توجد أوامر إنتاج مسجلة بعد', 'No production orders found')}
                      </td>
                    </tr>
                  ) : (
                    filteredProductions.map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-3 text-slate-500 font-mono">{ord.date}</td>
                        <td className="px-3 py-3 font-mono font-black text-indigo-700">{ord.refNo}</td>
                        <td className="px-3 py-3 font-bold text-slate-700">{ord.branch}</td>
                        <td className="px-3 py-3 font-extrabold text-slate-900">
                          {ord.productName}
                          {ord.variantLabel && <div className="text-[10px] text-slate-500 font-bold">{ord.variantLabel}</div>}
                        </td>
                        <td className="px-3 py-3 text-center font-mono font-black">
                          +{ord.netQty ?? ord.quantity}
                          {Number(ord.wastedUnits || 0) > 0 && (
                            <span className="block text-[10px] text-rose-600 font-bold">هدر: {ord.wastedUnits}</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-center text-[11px] font-mono text-slate-600">
                          {ord.batchNo || '—'}
                          {ord.expiryDate && <div className="text-[10px] text-amber-700">انتهاء: {ord.expiryDate}</div>}
                        </td>
                        <td className="px-3 py-3 text-end font-mono font-black text-slate-900">{formatMoney(ord.totalCost || 0)}</td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold ${
                              ord.status === 'final' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {ord.status === 'final' ? t('إنتاج نهائي', 'Final') : t('مسودة', 'Draft')}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center no-print">
                          <div className="inline-flex items-center gap-1">
                            {ord.status !== 'final' && (
                              <button
                                type="button"
                                onClick={() => handleFinalizeDraftOrder(ord)}
                                className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-extrabold cursor-pointer"
                              >
                                {t('اعتماد نهائي', 'Finalize')}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm(t(`حذف سجل أمر الإنتاج ${ord.refNo}؟`, 'Delete production order?'))) return;
                                await removeAddonRecord('mfg_productions', ord.id);
                                showToast(t('تم حذف أمر الإنتاج', 'Order deleted'));
                              }}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {filteredProductions.length > 0 && (
                  <tfoot className="bg-slate-50 font-black text-slate-900">
                    <tr>
                      <td colSpan={6} className="px-3 py-2.5 text-end">{t('المجموع:', 'Total:')}</td>
                      <td className="px-3 py-2.5 text-end font-mono text-indigo-700">
                        {formatMoney(filteredProductions.reduce((s, o) => s + Number(o.totalCost || 0), 0))}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 3: تقرير التصنيع (MANUFACTURING REPORT)                      */}
      {/* ================================================================= */}
      {subTab === 'report' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-end justify-between gap-3 no-print">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('الفرع:', 'Branch:')}</label>
                <select value={repBranch} onChange={(e) => setRepBranch(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="all">{t('كل الفروع', 'All Branches')}</option>
                  {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('من تاريخ:', 'From:')}</label>
                <input type="date" value={repFrom} onChange={(e) => setRepFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('إلى تاريخ:', 'To:')}</label>
                <input type="date" value={repTo} onChange={(e) => setRepTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ExcelToolbar
                compact
                filename={`ELMGHRABI-MfgReport-${new Date().toISOString().slice(0, 10)}.xlsx`}
                headers={['المنتج المصنع', 'الكمية المنتجة', 'الهدر', 'تكلفة الإنتاج', 'المباع', 'إيراد المبيعات']}
                rows={reportSummary.rows.map((r) => [r.productName, r.producedQty, r.wastedQty, r.totalCost, r.soldQty, r.soldRevenue])}
              />
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {t('طباعة', 'Print')}
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500">{t('إجمالي الإنتاج:', 'Total Production:')}</div>
              <div className="text-2xl font-black text-indigo-700 mt-1 font-mono">{reportSummary.totalProducedQty}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500">{t('إجمالي تكلفة الإنتاج:', 'Total Production Cost:')}</div>
              <div className="text-2xl font-black text-slate-900 mt-1 font-mono">{formatMoney(reportSummary.totalProdCost)}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500">{t('إجمالي الهدر:', 'Total Waste:')}</div>
              <div className="text-2xl font-black text-rose-600 mt-1 font-mono">{reportSummary.totalWasted}</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-xs font-bold text-slate-500">{t('اجمالى المباع:', 'Total Sold Revenue:')}</div>
              <div className="text-2xl font-black text-emerald-700 mt-1 font-mono">{formatMoney(reportSummary.totalSoldRevenue)}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 font-extrabold">
                <tr>
                  <th className="px-3 py-3 text-start">{t('المنتج المصنع', 'Manufactured Product')}</th>
                  <th className="px-3 py-3 text-center">{t('الكمية المنتجة', 'Produced Qty')}</th>
                  <th className="px-3 py-3 text-center">{t('الهدر', 'Waste')}</th>
                  <th className="px-3 py-3 text-end">{t('تكلفة الإنتاج', 'Production Cost')}</th>
                  <th className="px-3 py-3 text-center">{t('الرصيد الحالي بالمخزون', 'Current Stock')}</th>
                  <th className="px-3 py-3 text-center">{t('الكمية المباعة', 'Sold Qty')}</th>
                  <th className="px-3 py-3 text-end">{t('إجمالي المباع', 'Sold Revenue')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportSummary.rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 font-bold">
                      {t('لا توجد بيانات إنتاج نهائية للفترة المحددة', 'No finalized manufacturing data for selected period')}
                    </td>
                  </tr>
                ) : (
                  reportSummary.rows.map((row, idx) => {
                    const liveProd = products.find((p) => p.id === row.productId);
                    return (
                      <tr key={row.productId || idx} className="hover:bg-slate-50">
                        <td className="px-3 py-3 font-extrabold text-slate-900">{row.productName}</td>
                        <td className="px-3 py-3 text-center font-mono font-bold text-indigo-700">{row.producedQty}</td>
                        <td className="px-3 py-3 text-center font-mono text-rose-600">{row.wastedQty}</td>
                        <td className="px-3 py-3 text-end font-mono font-bold">{formatMoney(row.totalCost)}</td>
                        <td className="px-3 py-3 text-center font-mono font-bold">{liveProd?.stock ?? '—'}</td>
                        <td className="px-3 py-3 text-center font-mono font-bold text-emerald-700">{row.soldQty}</td>
                        <td className="px-3 py-3 text-end font-mono font-black text-emerald-700">{formatMoney(row.soldRevenue)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 4: إعدادات التصنيع (/manufacturing/settings)                 */}
      {/* ================================================================= */}
      {subTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5 max-w-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-black text-slate-900">{t('إعدادات قسم التصنيع', 'Manufacturing Settings')}</h2>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-mono font-bold">
              {t('إصدار معادلة التصنيع - 4.0', 'Formula v4.0')}
            </span>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              {t('رقم المرجع رقم الإنتاج:', 'Production Reference Prefix:')}
            </label>
            <input
              value={settingsForm.refNoPrefix}
              onChange={(e) => setSettingsForm({ ...settingsForm, refNoPrefix: e.target.value })}
              placeholder="MFG-"
              className="w-full max-w-xs px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.disableEditingIngredientQty}
                onChange={(e) => setSettingsForm({ ...settingsForm, disableEditingIngredientQty: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
              {t('تعطيل تعديل كمية المكونات في الإنتاج', 'Disable editing ingredient quantities in production')}
            </label>
            <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.enableUpdatingProductPrice}
                onChange={(e) => setSettingsForm({ ...settingsForm, enableUpdatingProductPrice: e.target.checked })}
                className="w-4 h-4 accent-emerald-600"
              />
              {t('تحديث سعر شراء الصنف على أساس سعر الإنتاج, على الانتهاء من الإنتاج', 'Update product purchase cost from unit production cost upon finalizing')}
            </label>
          </div>

          <button type="submit" className="px-5 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer shadow-sm">
            {t('تحديث', 'Update Settings')}
          </button>
        </form>
      )}

      {/* ================================================================= */}
      {/* MODAL STEP 1: اختيار الصنف (Select Product & Copy Recipe)         */}
      {/* ================================================================= */}
      {step1ModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900">{t('اختيار الصنف', 'Choose Product')}</h3>
              <button type="button" onClick={() => setStep1ModalOpen(false)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('اختيار الصنف:*', 'Select Product:*')}</label>
                <select value={step1ProductId} onChange={(e) => setStep1ProductId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold">
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.sku || p.category})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('نسخة من المنتج المصنع:', 'Copy From Existing Recipe:')}</label>
                <select value={step1CopyId} onChange={(e) => setStep1CopyId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold">
                  <option value="">{t('غير ذلك (إنشاء وصفة جديدة)', 'None (Start Fresh)')}</option>
                  {recipes.map((r) => (
                    <option key={r.id} value={r.id}>{r.productName}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setStep1ModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer">{t('إغلاق', 'Close')}</button>
              <button type="button" onClick={proceedToStep2} className="px-5 py-2 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('استمر', 'Continue')}</button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL STEP 2: إضافة مكونات (/manufacturing/add-ingredient)        */}
      {/* ================================================================= */}
      {step2ModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveRecipe} className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">{t('إضافة مكونات وتكلفة الوصفة', 'Add Recipe Ingredients & Costing')}</h3>
                <div className="text-xs font-bold text-indigo-700 mt-0.5">{t('صنف:', 'Product:')} {recipeForm.productName}</div>
              </div>
              <button type="button" onClick={() => setStep2ModalOpen(false)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            {/* Workshop Line + Steps */}
            <div className="grid sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('نوع المصنع / خط الإنتاج:', 'Factory / Line Preset:')}</label>
                <select value={recipeForm.workshopType} onChange={(e) => setRecipeForm({ ...recipeForm, workshopType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                  <option value="خط إنتاج قياسي">{t('ورشة تصنيع / خط إنتاج قياسي', 'Standard Workshop / Line')}</option>
                  <option value="مصنع أغذية">{t('مصنع أغذية ومخبوزات', 'Food Factory')}</option>
                  <option value="مصنع ملابس">{t('مصنع ملابس ونسيج', 'Clothing Factory')}</option>
                  <option value="مصنع أثاث">{t('مصنع أثاث ونجارة', 'Furniture Factory')}</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('أضف خطوة الإنتاج (مراحل الورشة):', 'Add Production Step:')}</label>
                <div className="flex gap-1.5">
                  <input value={newStepTitle} onChange={(e) => setNewStepTitle(e.target.value)} placeholder={t('مثال: قص / تجميع / طهي / تغليف', 'e.g. Cutting / Assembly')} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white" />
                  <input type="number" min="1" value={newStepMins} onChange={(e) => setNewStepMins(e.target.value)} className="w-16 px-2 py-2 rounded-xl border border-slate-200 bg-white text-center font-mono" title={t('دقائق', 'Mins')} />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newStepTitle.trim()) return;
                      setRecipeForm((prev) => ({
                        ...prev,
                        steps: [...(prev.steps || []), { id: `st-${Date.now()}`, title: newStepTitle.trim(), durationMins: Number(newStepMins || 15) }],
                      }));
                      setNewStepTitle('');
                    }}
                    className="px-3 py-2 rounded-xl bg-indigo-600 text-white font-extrabold cursor-pointer"
                  >
                    + {t('أضف خطوة الإنتاج', 'Add Step')}
                  </button>
                </div>
              </div>
              {(recipeForm.steps || []).length > 0 && (
                <div className="sm:col-span-2 flex flex-wrap gap-1.5 pt-1">
                  {recipeForm.steps.map((st, idx) => (
                    <span key={st.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-800 font-bold text-[11px]">
                      {idx + 1}. {st.title} ({st.durationMins} د)
                      <button type="button" onClick={() => setRecipeForm((p) => ({ ...p, steps: p.steps.filter((x) => x.id !== st.id) }))} className="text-rose-500 cursor-pointer">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Search Raw Material Ingredient */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold text-slate-700">{t('حدد المكون (المواد الخام):', 'Select Raw Ingredient:')}</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  value={ingSearch}
                  onChange={(e) => setIngSearch(e.target.value)}
                  placeholder={t('ابحث باسم الخامة أو الباركود لإضافتها للوصفة...', 'Search ingredient by name or SKU...')}
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
                />
              </div>
              {ingSearch.trim() && (
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white shadow-sm">
                  {products
                    .filter(
                      (p) =>
                        p.id !== recipeForm.productId &&
                        (String(p.name || '').toLowerCase().includes(ingSearch.toLowerCase()) ||
                          String(p.sku || '').toLowerCase().includes(ingSearch.toLowerCase()))
                    )
                    .slice(0, 10)
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addIngredientToRecipe(p)}
                        className="w-full px-3 py-2 text-start text-xs hover:bg-blue-50 flex items-center justify-between cursor-pointer"
                      >
                        <span className="font-bold text-slate-800">{p.name} ({p.unit || 'وحدة'})</span>
                        <span className="font-mono text-slate-500">متاح: {p.stock} | تكلفة: {formatMoney(p.costPrice || 0)}</span>
                      </button>
                    ))}
                </div>
              )}
            </div>

            {/* Ingredients Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 font-extrabold">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{t('المكونات', 'Ingredient')}</th>
                    <th className="px-3 py-2.5 text-center">{t('نسبة الهدر %', 'Waste %')}</th>
                    <th className="px-3 py-2.5 text-center">{t('الكمية النهائية', 'Final Qty')}</th>
                    <th className="px-3 py-2.5 text-center">{t('سعر الوحدة', 'Unit Cost')}</th>
                    <th className="px-3 py-2.5 text-end">{t('السعر', 'Line Cost')}</th>
                    <th className="px-3 py-2.5 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recipeForm.ingredients.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-5 text-center text-slate-400 font-bold">{t('ابحث أعلاه وأضف المكونات الخام للوصفة', 'Search above to add ingredients')}</td>
                    </tr>
                  ) : (
                    recipeForm.ingredients.map((ing, idx) => {
                      const effQty = Number(ing.quantity || 0) * (1 + Number(ing.wastePercent || 0) / 100);
                      const lineCost = effQty * Number(ing.unitCost || 0);
                      return (
                        <tr key={ing.productId}>
                          <td className="px-3 py-2 font-bold text-slate-900">{ing.name} <span className="text-[10px] text-slate-400">({ing.unit})</span></td>
                          <td className="px-3 py-2 text-center">
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={ing.wastePercent}
                              onChange={(e) =>
                                setRecipeForm((p) => {
                                  const next = [...p.ingredients];
                                  next[idx] = { ...next[idx], wastePercent: Number(e.target.value || 0) };
                                  return { ...p, ingredients: next };
                                })
                              }
                              className="w-16 px-2 py-1 rounded-lg border border-slate-200 text-center font-mono"
                            />
                          </td>
                          <td className="px-3 py-2 text-center">
                            <input
                              type="number"
                              min="0.001"
                              step="0.01"
                              value={ing.quantity}
                              onChange={(e) =>
                                setRecipeForm((p) => {
                                  const next = [...p.ingredients];
                                  next[idx] = { ...next[idx], quantity: Number(e.target.value || 0) };
                                  return { ...p, ingredients: next };
                                })
                              }
                              className="w-20 px-2 py-1 rounded-lg border border-slate-200 text-center font-mono font-bold"
                            />
                          </td>
                          <td className="px-3 py-2 text-center font-mono">{formatMoney(ing.unitCost || 0)}</td>
                          <td className="px-3 py-2 text-end font-mono font-black">{formatMoney(lineCost)}</td>
                          <td className="px-3 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => setRecipeForm((p) => ({ ...p, ingredients: p.ingredients.filter((_, i) => i !== idx) }))}
                              className="text-rose-500 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Summary & Costing Controls */}
            {(() => {
              const calc = computeRecipeFinancials(recipeForm);
              return (
                <div className="grid sm:grid-cols-4 gap-3 text-xs bg-indigo-50/60 p-4 rounded-2xl border border-indigo-100">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{t('الهدر الكلي (%):', 'Overall Waste (%):')}</label>
                    <input type="number" min="0" step="0.5" value={recipeForm.wastePercent} onChange={(e) => setRecipeForm({ ...recipeForm, wastePercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{t('كمية الإنتاج الكلية:', 'Total Output Qty:')}</label>
                    <div className="flex gap-1">
                      <input type="number" min="0.01" step="0.01" value={recipeForm.totalQuantity} onChange={(e) => setRecipeForm({ ...recipeForm, totalQuantity: e.target.value })} className="w-20 px-2 py-2 rounded-xl border border-slate-200 bg-white font-mono font-bold" />
                      <input value={recipeForm.subUnit} onChange={(e) => setRecipeForm({ ...recipeForm, subUnit: e.target.value })} className="flex-1 px-2 py-2 rounded-xl border border-slate-200 bg-white font-bold" />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{t('تكلفة الإنتاج الإضافية:', 'Extra Cost:')}</label>
                    <div className="flex gap-1">
                      <input type="number" min="0" step="0.5" value={recipeForm.extraCost} onChange={(e) => setRecipeForm({ ...recipeForm, extraCost: e.target.value })} className="w-20 px-2 py-2 rounded-xl border border-slate-200 bg-white font-mono" />
                      <select value={recipeForm.productionCostType} onChange={(e) => setRecipeForm({ ...recipeForm, productionCostType: e.target.value })} className="flex-1 px-2 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                        <option value="fixed">{t('ثابت', 'Fixed')}</option>
                        <option value="percentage">{t('نسبة مئوية', '%')}</option>
                        <option value="per_unit">{t('لكل وحدة', 'Per Unit')}</option>
                      </select>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-2.5 border border-indigo-200 space-y-1">
                    <div className="flex justify-between"><span>{t('تكلفة المكونات:', 'Ingredients:')}</span><b className="font-mono">{formatMoney(calc.ingredientsCost)}</b></div>
                    <div className="flex justify-between"><span>{t('المجموع:', 'Total:')}</span><b className="font-mono text-indigo-700">{formatMoney(calc.totalCost)}</b></div>
                    <div className="flex justify-between border-t pt-1"><span>{t('سعر الوحدة:', 'Unit Cost:')}</span><b className="font-mono text-emerald-700">{formatMoney(calc.unitCost)}</b></div>
                  </div>
                </div>
              );
            })()}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('تعليمات المنتج المصنع:', 'Production Instructions:')}</label>
              <textarea rows={2} value={recipeForm.instructions} onChange={(e) => setRecipeForm({ ...recipeForm, instructions: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" placeholder={t('خطوات التحضير والتعبئة وملاحظات الجودة...', 'Preparation and quality notes...')} />
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStep2ModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('حفظ', 'Save Recipe')}</button>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: CREATE PRODUCTION ORDER (/manufacturing/production/create) */}
      {/* ================================================================= */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveProductionOrder} className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-base text-slate-900">{t('إضافة أمر إنتاج جديد', 'Create Production Order')}</h3>
              <button type="button" onClick={() => setProdModalOpen(false)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('الرقم المرجعي:', 'Ref No:')}</label>
                <input value={prodForm.refNo} onChange={(e) => setProdForm({ ...prodForm, refNo: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('تاريخ التصنيع:*', 'Production Date:*')}</label>
                <input type="date" required value={prodForm.date} onChange={(e) => setProdForm({ ...prodForm, date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('الفرع:*', 'Branch:*')}</label>
                <select required value={prodForm.branch} onChange={(e) => setProdForm({ ...prodForm, branch: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  {branchesList.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">{t('صنف (من المنتجات المصنعة):*', 'Manufactured Product:*')}</label>
                <select
                  required
                  value={prodForm.recipeId}
                  onChange={(e) => handleSelectProductionRecipe(e.target.value, prodForm.quantity)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                >
                  <option value="">{t('يرجى الاختيار...', 'Select product recipe...')}</option>
                  {recipes.map((r) => (
                    <option key={r.id} value={r.id}>{r.productName} ({r.workshopType || 'BOM'})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('الكمية:*', 'Quantity:*')}</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={prodForm.quantity}
                  onChange={(e) => handleSelectProductionRecipe(prodForm.recipeId, e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-black text-indigo-700"
                />
              </div>
            </div>

            {/* Auto-Loaded Ingredients Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <div className="bg-slate-50 px-3 py-2 font-black text-xs text-slate-700 flex items-center justify-between">
                <span>{t('مكونات أمر الإنتاج (تُخصم تلقائياً عند الاعتماد النهائي)', 'Ingredients Required')}</span>
                {mfgSettings.disableEditingIngredientQty && (
                  <span className="text-[10px] text-amber-700 font-bold">{t('مقفل حسب إعدادات التصنيع', 'Locked by settings')}</span>
                )}
              </div>
              <table className="w-full text-xs">
                <thead className="bg-slate-50/70 text-slate-500">
                  <tr>
                    <th className="px-3 py-2 text-start">{t('المكون', 'Ingredient')}</th>
                    <th className="px-3 py-2 text-center">{t('متاح بالمخزون', 'In Stock')}</th>
                    <th className="px-3 py-2 text-center">{t('الكمية المطلوبة', 'Required Qty')}</th>
                    <th className="px-3 py-2 text-end">{t('التكلفة', 'Cost')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {prodForm.customIngredients.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-slate-400 font-bold">
                        {t('اختر الصنف المصنع لعرض المكونات المطلوبة', 'Select a recipe to preview ingredients')}
                      </td>
                    </tr>
                  ) : (
                    prodForm.customIngredients.map((ing, idx) => {
                      const rawProd = products.find((p) => p.id === ing.productId);
                      const inStock = Number(rawProd?.stock ?? 0);
                      const low = inStock < Number(ing.requiredQty || 0);
                      return (
                        <tr key={ing.productId}>
                          <td className="px-3 py-2 font-bold text-slate-900">{ing.name}</td>
                          <td className={`px-3 py-2 text-center font-mono font-bold ${low ? 'text-rose-600' : 'text-emerald-700'}`}>
                            {inStock} {low && '⚠️'}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              disabled={mfgSettings.disableEditingIngredientQty}
                              value={ing.requiredQty}
                              onChange={(e) =>
                                setProdForm((p) => {
                                  const next = [...p.customIngredients];
                                  next[idx] = { ...next[idx], requiredQty: Number(e.target.value || 0) };
                                  return { ...p, customIngredients: next };
                                })
                              }
                              className="w-24 px-2 py-1 rounded-lg border border-slate-200 text-center font-mono font-bold disabled:bg-slate-100"
                            />
                          </td>
                          <td className="px-3 py-2 text-end font-mono font-bold">{formatMoney(Number(ing.requiredQty || 0) * Number(ing.unitCost || 0))}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Food Expiry / Batch + Clothing/Furniture Variant + Waste & Extra Cost */}
            <div className="grid sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('الكمية المهدرة:', 'Wasted Units:')}</label>
                <input type="number" min="0" step="0.01" value={prodForm.wastedUnits} onChange={(e) => setProdForm({ ...prodForm, wastedUnits: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('تكلفة الإنتاج:', 'Extra Production Cost:')}</label>
                <div className="flex gap-1">
                  <input type="number" min="0" value={prodForm.extraCost} onChange={(e) => setProdForm({ ...prodForm, extraCost: e.target.value })} className="w-20 px-2 py-2 rounded-xl border border-slate-200 bg-white font-mono" />
                  <select value={prodForm.productionCostType} onChange={(e) => setProdForm({ ...prodForm, productionCostType: e.target.value })} className="flex-1 px-2 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                    <option value="fixed">{t('ثابت', 'Fixed')}</option>
                    <option value="percentage">{t('نسبة مئوية', '%')}</option>
                    <option value="per_unit">{t('لكل وحدة', 'Per Unit')}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('رقم التشغيلة / المقاس واللون:', 'Batch / Size-Color:')}</label>
                <input value={prodForm.variantLabel} onChange={(e) => setProdForm({ ...prodForm, variantLabel: e.target.value })} placeholder={t('مثال: مقاس L - أسود / خشب زان', 'Size/Color/Material...')} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('رقم الباتش (Batch No):', 'Batch No:')}</label>
                <input value={prodForm.batchNo} onChange={(e) => setProdForm({ ...prodForm, batchNo: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('تاريخ الصنع (للأغذية):', 'Manufacture Date:')}</label>
                <input type="date" value={prodForm.manufactureDate} onChange={(e) => setProdForm({ ...prodForm, manufactureDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t('تاريخ الانتهاء (للأغذية):', 'Expiry Date:')}</label>
                <input type="date" value={prodForm.expiryDate} onChange={(e) => setProdForm({ ...prodForm, expiryDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-indigo-50 p-3.5 rounded-2xl border border-indigo-100 text-xs">
              <label className="inline-flex items-center gap-2 font-black text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodForm.finalize}
                  onChange={(e) => setProdForm({ ...prodForm, finalize: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                {t('إنتاج نهائي (لايمكن تعديله) — خصم الخامات وإضافة الصنف النهائي للمخزون', 'Finalize Production (Deduct raw stock & add finished goods)')}
              </label>
              <div className="flex items-center gap-4 font-mono font-black">
                <span>{t('الصافي:', 'Net:')} <b className="text-emerald-700">{activeProdCalc.netQty}</b></span>
                <span>{t('التكلفة الإجمالية:', 'Total:')} <b className="text-indigo-700">{formatMoney(activeProdCalc.totalCost)}</b></span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setProdModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer">{t('إلغاء', 'Cancel')}</button>
              <button type="submit" className="px-6 py-2.5 rounded-xl gradient-brand-rtl text-white text-xs font-extrabold cursor-pointer">{t('إرسال', 'Submit')}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
