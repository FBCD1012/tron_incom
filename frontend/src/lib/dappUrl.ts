export function getDappOrigin() {
  const v = (import.meta as any)?.env?.VITE_DAPP_ORIGIN;
  if (typeof v === 'string' && v.trim()) return v.trim().replace(/\/$/, '');
  const stored = getStoredDappOrigin();
  if (stored) return stored;
  return window.location.origin;
}

const DAPP_ORIGIN_KEY = 'tronpay_dapp_origin';

export function getStoredDappOrigin() {
  const v = localStorage.getItem(DAPP_ORIGIN_KEY);
  if (!v) return '';
  const normalized = v.trim().replace(/\/$/, '');

  // If stored value is localhost/127.0.0.1, ignore it
  if (normalized.includes('localhost') || normalized.includes('127.0.0.1')) return '';

  // If current location is localhost, ignore stored LAN IP
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  if (currentOrigin.includes('localhost') || currentOrigin.includes('127.0.0.1')) {
    return '';
  }

  return normalized;
}

export function setStoredDappOrigin(origin: string) {
  const normalized = origin.trim().replace(/\/$/, '');
  if (!normalized) {
    localStorage.removeItem(DAPP_ORIGIN_KEY);
    return;
  }
  localStorage.setItem(DAPP_ORIGIN_KEY, normalized);
}
