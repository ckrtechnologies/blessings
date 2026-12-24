/**
 * Compute first-month pro-rata fee in integer paise.
 * Mid-month admission (day > 1) bills remaining days inclusive; 1st of month bills full month.
 * @param {number} monthlyPaise
 * @param {number} [discountPaise=0]
 * @param {string} [startDateIso]
 * @returns {{ month: string, dueDate: string, amountPaise: number, discountPaise: number, netPaise: number, isProrata: boolean, billDays: number, daysInMonth: number, prorataNote: string }}
 */
export function computeProrataPaise(monthlyPaise, discountPaise = 0, startDateIso = '') {
  const iso = startDateIso || new Date().toISOString().slice(0, 10);
  const [y, m, d] = iso.split('-').map(Number);
  const daysInMonth = y && m ? new Date(y, m, 0).getDate() : 30;
  const joinDay = d || 1;
  const billDays = Math.max(1, daysInMonth - joinDay + 1);
  const isProrata = joinDay > 1;
  const amountPaise = isProrata ? Math.round((Number(monthlyPaise) * billDays) / daysInMonth) : Number(monthlyPaise);
  const disc = isProrata
    ? Math.round(((Number(discountPaise) || 0) * billDays) / daysInMonth)
    : Number(discountPaise) || 0;
  const netPaise = Math.max(0, amountPaise - disc);
  return {
    month: iso.slice(0, 7),
    dueDate: isProrata ? iso : `${iso.slice(0, 7)}-01`,
    amountPaise,
    discountPaise: disc,
    netPaise,
    isProrata,
    billDays,
    daysInMonth,
    prorataNote: isProrata ? `Pro-rata (${billDays}/${daysInMonth} days)` : '',
  };
}

/**
 * Generate 12-hour slot labels from start24 to end24 in stepMins increments.
 * @param {string} [start24='09:00']
 * @param {string} [end24='18:00']
 * @param {number} [stepMins=30]
 * @returns {string[]}
 */
export function generateTimeSlots(start24 = '09:00', end24 = '18:00', stepMins = 30) {
  const [sh, sm] = String(start24 || '09:00')
    .split(':')
    .map(Number);
  const [eh, em] = String(end24 || '18:00')
    .split(':')
    .map(Number);
  const startMin = (sh || 0) * 60 + (sm || 0);
  const endMin = (eh || 18) * 60 + (em || 0);
  const step = Math.max(15, Number(stepMins) || 30);
  const out = [];
  for (let m = startMin; m + step <= endMin; m += step) {
    let h = Math.floor(m / 60);
    const min = m % 60;
    const ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    out.push(`${h}:${String(min).padStart(2, '0')} ${ap}`);
  }
  return out;
}
