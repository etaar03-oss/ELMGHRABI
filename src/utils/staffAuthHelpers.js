// Helpers for staff login supporting optional emails and Arabic/English usernames

export function normalizeLoginIdentifier(raw = '') {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function isValidEmailAddress(raw = '') {
  const s = String(raw || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

function encodeHexIdentifier(normalized = '') {
  try {
    const bytes = new TextEncoder().encode(normalized);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return encodeURIComponent(normalized).replace(/%/g, '_');
  }
}

export function sanitizeDocSegment(raw = '') {
  return String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '_');
}

// Encodes any Unicode identifier (Arabic, English, spaces, symbols) into a safe hex Firestore doc ID
export function toStaffAliasDocId(identifier = '') {
  const normalized = normalizeLoginIdentifier(identifier);
  if (!normalized) return '';
  return `staff-alias-${encodeHexIdentifier(normalized)}`;
}

// Tenant-scoped staff login alias doc ID so identical usernames across different subscribers NEVER collide or mix
export function toTenantScopedStaffAliasDocId(businessId = '', identifier = '') {
  const cleanBiz = sanitizeDocSegment(String(businessId || '').trim());
  const normalized = normalizeLoginIdentifier(identifier);
  if (!cleanBiz || !normalized) return '';
  return `staff-talias-${cleanBiz}-${encodeHexIdentifier(normalized)}`;
}

// Deterministic per-subscriber workspace code displayed to owners & used by cashiers to load ONLY their business roster
export function buildWorkspaceCode(businessId = '') {
  const alnum = String(businessId || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (!alnum) return 'ELM-0000';
  return `ELM-${alnum.slice(0, 6)}`;
}

export function toWorkspaceRosterDocId(businessId = '') {
  const cleanBiz = sanitizeDocSegment(String(businessId || '').trim());
  return cleanBiz ? `workspace-roster-${cleanBiz}` : '';
}

export function toWorkspaceLookupDocId(identifier = '') {
  const normalized = normalizeLoginIdentifier(identifier);
  if (!normalized) return '';
  return `workspace-lookup-${encodeHexIdentifier(normalized)}`;
}

export function normalizePhoneVariants(rawPhone = '') {
  const digits = String(rawPhone || '').replace(/[^0-9]/g, '');
  if (!digits) return [];
  const variants = new Set([digits]);
  if (digits.startsWith('00')) variants.add(digits.slice(2));
  if (digits.startsWith('20') && digits.length >= 11) {
    variants.add(digits.slice(1)); // 010...
    variants.add(digits.slice(2)); // 10...
  } else if (digits.startsWith('0') && digits.length >= 10) {
    variants.add(`2${digits}`); // 2010...
    variants.add(digits.slice(1)); // 10...
  }
  return Array.from(variants);
}

export function buildInternalAuthEmail(username = '', explicitEmail = '', uniqueSeed = '') {
  if (isValidEmailAddress(explicitEmail)) {
    return String(explicitEmail).trim().toLowerCase();
  }
  const asciiSlug = String(username || '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+|\.+$/g, '');
  const seed =
    String(uniqueSeed || '').replace(/[^a-z0-9]/gi, '').toLowerCase() ||
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const localPart = asciiSlug ? `${asciiSlug.slice(0, 18)}.${seed}` : `emp.${seed}`;
  return `${localPart}@staff.elmghrabi.app`;
}
