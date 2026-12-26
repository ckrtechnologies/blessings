import s from './Chip.module.css';
export default function Chip({ active, children, onClick, count }) {
  return <button type="button" className={[s.chip, active ? s.on : ''].join(' ')} onClick={onClick}>{children}{count != null && <span className={s.n}>{count}</span>}</button>;
}
