// Strict Branch & Manager Isolation Helpers
// Ensures branch-assigned employees only see their own branch (All Branches is Manager-only).

export function sameBranchName(a, b, fallbackBranch = 'الفرع الرئيسي') {
  const na = String(a || fallbackBranch).trim();
  const nb = String(b || '').trim();
  if (!nb || nb === 'all') return true;
  if (na === nb) return true;
  const baseA = na.replace(/\s*\([^)]*\)\s*$/, '').trim();
  const baseB = nb.replace(/\s*\([^)]*\)\s*$/, '').trim();
  return Boolean(baseA && baseB && baseA === baseB);
}

export function getBranchScope({
  user,
  settings = {},
  isSuperAdmin = false,
  isCompanyAdmin = false,
  hasPermission,
  allBranches = [],
  requestedBranch = 'all',
}) {
  const canViewAllBranches = Boolean(
    isSuperAdmin ||
      isCompanyAdmin ||
      (user?.accessAllBranches !== false &&
        typeof hasPermission === 'function' &&
        hasPermission('dashboard.all_branches'))
  );

  const defaultBranch = user?.branch || settings?.branchName || 'الفرع الرئيسي';
  const assignedBranches =
    user?.accessAllBranches === false && Array.isArray(user?.allowedBranches) && user.allowedBranches.length > 0
      ? user.allowedBranches
      : [defaultBranch];

  const scopedBranchesList = canViewAllBranches
    ? allBranches.length > 0
      ? allBranches
      : [defaultBranch]
    : assignedBranches;

  const effectiveBranchFilter = canViewAllBranches
    ? requestedBranch
    : scopedBranchesList.includes(requestedBranch)
    ? requestedBranch
    : scopedBranchesList[0] || defaultBranch;

  const matchesBranch = (recordBranch) => {
    if (canViewAllBranches && effectiveBranchFilter === 'all') return true;
    return sameBranchName(recordBranch, effectiveBranchFilter, defaultBranch);
  };

  return {
    canViewAllBranches,
    scopedBranchesList,
    effectiveBranchFilter,
    defaultBranch,
    matchesBranch,
  };
}
