import s from './Skeleton.module.css';
export default function Skeleton({ rows = 6, avatar = true }) {
  return (
    <div className={s.wrap} aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={s.row}>
          {avatar && <span className={s.circle} />}
          <span className={s.lines}><span className={s.l1} /><span className={s.l2} /></span>
        </div>
      ))}
    </div>
  );
}
