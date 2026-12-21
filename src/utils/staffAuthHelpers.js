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

// Encodes any Unicode identifier (Arabic, English, spaces, symbols) into a safe hex Firestore doc ID
export function toStaffAliasDocId(identifier = '') {
  const normalized = normalizeLoginIdentifier(identifier);
  if (!normalized) return '';
  try {
    const bytes = new TextEncoder().encode(normalized);
    const hex = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `staff-alias-${hex}`;
  } catch {
    return `staff-alias-${encodeURIComponent(normalized).replace(/%/g, '_')}`;
  }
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
