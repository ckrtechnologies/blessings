export function formatINR(paiseOrRupees, { inPaise = true } = {}) {
  const rs = inPaise ? Math.round(Number(paiseOrRupees || 0) / 100) : Math.round(Number(paiseOrRupees || 0));
  return `₹${rs.toLocaleString('en-IN')}`;
}

export function formatDate(input) {
  if (!input) return '—';
  const d = input instanceof Date ? input : new Date(String(input).length === 10 ? `${input}T12:00:00Z` : input);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(hhmm) {
  if (!hhmm) return '—';
  const [hRaw, mRaw] = String(hhmm).slice(0, 5).split(':').map(Number);
  if (Number.isNaN(hRaw)) return String(hhmm);
  const ap = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12}:${String(mRaw || 0).padStart(2, '0')} ${ap}`;
}

export function todayIST() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}
