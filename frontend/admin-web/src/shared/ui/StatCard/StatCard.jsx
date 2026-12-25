import s from './StatCard.module.css';
export default function StatCard({ icon: Icon, label, value, trend, tone = 'brand' }) {
  return (
    <div className={s.card}>
      <span className={[s.ic, s[tone]].join(' ')}><Icon size={22} stroke={1.75} /></span>
      <span className={s.label}>{label}</span>
      <span className={s.value}>{value}</span>
      {trend && <span className={s.trend}>{trend}</span>}
    </div>
  );
}
