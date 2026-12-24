import s from './ui.module.css';

export function StatCard({ title, value, sub, icon: Icon, onClick }) {
  return (
    <button type="button" className={s.statCard} onClick={onClick}>
      <div className={s.statHead}>
        <span>{title}</span>
        {Icon && <Icon size={20} stroke={1.75} color="var(--action-primary)" />}
      </div>
      <div className={s.statValue}>{value}</div>
      {sub && <div className={s.statSub}>{sub}</div>}
    </button>
  );
}

export default StatCard;
