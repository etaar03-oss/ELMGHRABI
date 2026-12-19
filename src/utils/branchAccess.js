// Strict Subscriber, Branch & Multi-Branch Entitlement Isolation Helpers
// 1. Branch Filter is ONLY visible when the subscriber's active package/quota allows > 1 branch
//    (or Super Admin explicitly unlocked multi-branch access) AND the user has cross-branch role access.
// 2. Single-branch accounts & branch-locked employees strictly see ONLY their single assigned branch.

export function sameBranchName(a, b, fallbackBranch = 'الفرع الرئيسي') {
  const na = String(a || fallbackBranch).trim();
  const nb = String(b || '').trim();
  if (!nb || nb === 'all') return true;
  if (na === nb) return true;
  const baseA = na.replace(/\s*\([^)]*\)\s*$/, '').trim();
  const baseB = nb.replace(/\s*\([^)]*\)\s*$/, '').trim();
  return Boolean(baseA && baseB && baseA === baseB);
}

export function hasMultiBranchEntitlement({ settings = {}, plans = [], isSuperAdmin = false }) {
  if (isSuperAdmin) return true;
  const sub = settings?.subscription || {};
  const activePlanObj = (plans || []).find((p) => p.id === sub.planId) || null;
  const maxBranches = Number(sub.maxBranches ?? activePlanObj?.maxBranches ?? 1);
  if (maxBranches <= 1) return false;

  const trialInfo = sub.moduleTrials?.multi_branches;
  if (trialInfo?.expiresAt && new Date(trialInfo.expiresAt).getTime() > Date.now()) {
    return true;
  }

  const allowedMods = sub.allowedModules ?? activePlanObj?.allowedModules;
  if (Array.isArray(allowedMods) && !allowedMods.includes('multi_branches')) {
    return false;
  }
  return true;
}

export function getBranchScope({
  user,
  settings = {},
  plans = [],
  isSuperAdmin = false,
  isCompanyAdmin = false,
  hasPermission,
  allBranches = [],
  requestedBranch = 'all',
}) {
  const hasMultiBranchInPlan = hasMultiBranchEntitlement({ settings, plans, isSuperAdmin });
  const hasRoleCrossBranch = Boolean(
    isSuperAdmin ||
      isCompanyAdmin ||
      (user?.accessAllBranches !== false &&
        typeof hasPermission === 'function' &&
        hasPermission('dashboard.all_branches'))
  );

  const showBranchFilter = Boolean(hasMultiBranchInPlan && hasRoleCrossBranch);
  const canViewAllBranches = showBranchFilter;

  const defaultBranch = user?.branch || settings?.branchName || 'الفرع الرئيسي';
  const assignedBranches =
    !hasMultiBranchInPlan
      ? [settings?.branchName || user?.branch || 'الفرع الرئيسي']
      : user?.accessAllBranches === false && Array.isArray(user?.allowedBranches) && user.allowedBranches.length > 0
      ? user.allowedBranches
      : [defaultBranch];

  const scopedBranchesList = showBranchFilter
    ? allBranches.length > 0
      ? allBranches
      : [defaultBranch]
    : [assignedBranches[0] || defaultBranch];

  const effectiveBranchFilter = showBranchFilter
    ? requestedBranch
    : scopedBranchesList[0] || defaultBranch;

  const matchesBranch = (recordBranch) => {
    if (showBranchFilter && effectiveBranchFilter === 'all') return true;
    return sameBranchName(recordBranch, effectiveBranchFilter, defaultBranch);
  };

  return {
    hasMultiBranchInPlan,
    showBranchFilter,
    canViewAllBranches,
    scopedBranchesList,
    effectiveBranchFilter,
    defaultBranch,
    matchesBranch,
  };
}
