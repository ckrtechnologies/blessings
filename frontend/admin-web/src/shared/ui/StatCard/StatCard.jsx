import s from './StatCard.module.css';

export default function StatCard({ icon: Icon, label, title, value, trend, sub, tone = 'brand', onClick }) {
  const displayLabel = label ?? title;
  const displayTrend = trend ?? sub;
  return (
    <div
      className={s.card}
      onClick={onClick}
      style={onClick ? { cursor: 'pointer' } : undefined}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && onClick(e) : undefined}
    >
      <span className={[s.ic, s[tone]].join(' ')}>
        {Icon ? <Icon size={22} stroke={1.75} /> : null}
      </span>
      <span className={s.label}>{displayLabel}</span>
      <span className={s.value}>{value}</span>
      {displayTrend ? <span className={s.trend}>{displayTrend}</span> : null}
    </div>
  );
}
