import s from './SectionTitle.module.css';
export default function SectionTitle({ children, action, onAction }) {
  return <div className={s.row}><h3 className={s.t}>{children}</h3>{action && <button className={s.a} onClick={onAction}>{action}</button>}</div>;
}
