export const formatINR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const formatDate = (iso) => {
  if (!iso) return '—';
  let str = '';
  if (iso instanceof Date) {
    if (Number.isNaN(iso.getTime())) return '—';
    str = iso.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  } else {
    str = String(iso).trim();
  }
  if (!str) return '—';
  const d = new Date(str.length === 10 ? `${str}T00:00:00` : str);
  if (Number.isNaN(d.getTime())) return str;
  return `${String(d.getDate()).padStart(2, '0')} ${M[d.getMonth()]} ${d.getFullYear()}`;
};

export const monthLabel = (ym) => {
  if (!ym) return '—';
  const [y, m] = String(ym).slice(0, 7).split('-');
  if (!y || !m || !M[+m - 1]) return String(ym);
  return `${M[+m - 1]} ${y}`;
};

export const maskPhone = (p) => {
  if (!p) return '—';
  return String(p).replace(/(\+91 \d{2})\d{3}(\d{2})(\d{3})/, '$1•••$2$3');
};

export const hrs = (h) => `${h ?? 0} hr${Number(h) === 1 ? '' : 's'}`;
