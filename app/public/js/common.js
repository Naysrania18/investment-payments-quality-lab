// Shared helpers for all pages. Money is handled as integer cents; no floats anywhere.
export function getToken() {
  return localStorage.getItem('token');
}

export function requireLogin() {
  if (!getToken()) location.href = '/login.html';
}

export async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers ?? {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(path, { ...options, headers });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

// 123456 -> "$1,234.56"  (integer maths only)
export function formatCents(cents) {
  const dollars = Math.floor(cents / 100).toLocaleString('en-US');
  const rest = String(cents % 100).padStart(2, '0');
  return `$${dollars}.${rest}`;
}

// "12.5" -> 1250, "12.50" -> 1250, "abc" -> null.  String parsing, not parseFloat * 100.
export function dollarsToCents(text) {
  if (!/^\d+(\.\d{1,2})?$/.test(text.trim())) return null;
  const [whole, frac = ''] = text.trim().split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}
