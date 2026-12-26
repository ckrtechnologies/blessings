export const formatINR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const formatDate = (iso) => { const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')); return `${String(d.getDate()).padStart(2,'0')} ${M[d.getMonth()]} ${d.getFullYear()}`; };
export const monthLabel = (ym) => { const [y, m] = ym.split('-'); return `${M[+m - 1]} ${y}`; };
export const maskPhone = (p) => p.replace(/(\+91 \d{2})\d{3}(\d{2})(\d{3})/, '$1•••$2$3');
export const hrs = (h) => `${h} hr${h === 1 ? '' : 's'}`;
const INTAKE_STATUS_LABELS = {
  not_started: 'Not started',
  filled_paper: 'Filled on paper',
  submitted: 'Submitted online',
  sent: 'Link sent',
};
export const formatIntakeStatus = (s) => INTAKE_STATUS_LABELS[s] || s || 'Not started';
