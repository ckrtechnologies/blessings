import s from './RatingPill.module.css';
const LABELS = ['Not started', 'Emerging', 'Progressing', 'Achieved'];
// Goal rating 0–3 shown as 4 steps + label.
export default function RatingPill({ r, compact }) {
  return (
    <span className={s.wrap}>
      <span className={s.steps}>{LABELS.map((_, i) => <i key={i} className={i <= r ? s[`on${r}`] : ''} />)}</span>
      {!compact && <span className={[s.label, s[`l${r}`]].join(' ')}>{LABELS[r]}</span>}
    </span>
  );
}
