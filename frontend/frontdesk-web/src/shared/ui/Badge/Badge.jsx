import s from './Badge.module.css';
const toneOf = { Paid: 'success', Active: 'success', Attended: 'success', Converted: 'success', Due: 'warning', 'Follow-up': 'warning', Paused: 'warning', 'Appointment booked': 'info', Booked: 'info', Arrived: 'success', Joined: 'success', 'No-show': 'error', Verified: 'success', Rejected: 'error', 'To enter': 'warning', Entered: 'success', 'Filled · link': 'success', 'Filled · paper': 'success', 'Link sent': 'warning', 'Not started': 'neutral', New: 'info', Overdue: 'error', Absent: 'error', 'Not interested': 'neutral', Discharged: 'neutral', Cancelled: 'neutral', 'On leave': 'warning', Pending: 'warning', Failed: 'error', 'Phase 2': 'locked', 'Phase 3': 'locked' };
export default function Badge({ children, tone }) {
  return <span className={[s.badge, s[tone || toneOf[children] || 'neutral']].join(' ')}>{children}</span>;
}
