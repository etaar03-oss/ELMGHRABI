// Unified Shipping & Delivery Status Helpers
// Ensures invoices where shipping/delivery is ignored NEVER hang in pending shipments,
// and status changes persist cleanly from 'تم الطلب' to any selected stage.

export const SHIPPING_STATUSES = [
  { id: 'تم الطلب', ar: 'تم الطلب', en: 'Ordered' },
  { id: 'مغلفة', ar: 'مغلفة', en: 'Packed' },
  { id: 'شحنت', ar: 'شحنت', en: 'Shipped' },
  { id: 'تم التوصيل', ar: 'تم التوصيل', en: 'Delivered' },
  { id: 'ألغيت', ar: 'ألغيت', en: 'Cancelled' },
];

const LEGACY_STATUS_MAP = {
  ordered: 'تم الطلب',
  packed: 'مغلفة',
  shipped: 'شحنت',
  'تم الشحن': 'شحنت',
  delivered: 'تم التوصيل',
  cancelled: 'ألغيت',
  ملغاة: 'ألغيت',
};

export function normalizeShippingStatus(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  return LEGACY_STATUS_MAP[s] || LEGACY_STATUS_MAP[s.toLowerCase()] || s;
}

export function hasActiveShipment(inv = {}) {
  if (!inv) return false;
  if (['returned', 'quotation', 'draft', 'proforma'].includes(inv.status)) {
    return false;
  }
  const norm = normalizeShippingStatus(inv.shippingStatus);
  if (norm) return true;
  if (Number(inv.shipping || 0) > 0) return true;
  if (String(inv.shippingDetails || '').trim()) return true;
  if (String(inv.shippingAddress || '').trim()) return true;
  if (String(inv.deliveredTo || '').trim()) return true;
  if (String(inv.shippingDocName || '').trim()) return true;
  if (String(inv.deliveryPerson || '').trim()) return true;
  return false;
}

export function getResolvedShippingStatus(inv = {}) {
  const norm = normalizeShippingStatus(inv.shippingStatus);
  if (norm) return norm;
  return hasActiveShipment(inv) ? 'تم الطلب' : '';
}

export function isPendingShipment(inv = {}) {
  if (!hasActiveShipment(inv)) return false;
  const st = getResolvedShippingStatus(inv);
  return st !== 'تم التوصيل' && st !== 'ألغيت';
}
