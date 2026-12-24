/**
 * Format integer paise as Indian Rupees (e.g. 12999900 -> '₹1,29,999').
 * @param {number} paise
 * @returns {string}
 */
export function formatINR(paise) {
  const rupees = Math.round((Number(paise) || 0) / 100);
  return `₹${rupees.toLocaleString('en-IN')}`;
}

/**
 * Format whole rupees as Indian Rupees (e.g. 11000 -> '₹11,000').
 * @param {number} rupees
 * @returns {string}
 */
export function formatINRFromRupees(rupees) {
  return `₹${Math.round(Number(rupees) || 0).toLocaleString('en-IN')}`;
}

/**
 * Format ISO date (YYYY-MM-DD) or Date as '12 Mar 2026'.
 * @param {string|Date} value
 * @returns {string}
 */
export function formatDate(value) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/**
 * Format YYYY-MM as 'Dec 2026'.
 * @param {string} ym
 * @returns {string}
 */
export function monthLabel(ym) {
  if (!ym || !/^\d{4}-\d{2}/.test(ym)) return ym || '—';
  const [y, m] = ym.slice(0, 7).split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}
