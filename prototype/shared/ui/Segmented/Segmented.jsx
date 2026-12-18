import s from './Segmented.module.css';
export default function Segmented({ options, value, onChange }) {
  return (
    <div className={s.seg}>
      {options.map((o) => (
        <button key={o.value} className={[s.opt, value === o.value ? s.on : '', o.tone ? s[o.tone] : ''].join(' ')} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}
