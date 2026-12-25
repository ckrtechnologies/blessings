import s from './Tabs.module.css';
export default function Tabs({ tabs, value, onChange }) {
  return <div className={s.tabs}>{tabs.map((t) => <button key={t.value} className={[s.tab, value === t.value ? s.on : ''].join(' ')} onClick={() => onChange(t.value)}>{t.label}{t.count != null && <i>{t.count}</i>}</button>)}</div>;
}
