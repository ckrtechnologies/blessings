import s from './ui.module.css';

export function Input({ label, icon: Icon, error, ...rest }) {
  return (
    <label className={s.field}>
      {label && <span className={s.label}>{label}</span>}
      <span className={`${s.inputWrap} ${error ? s.inputError : ''}`}>
        {Icon && <Icon size={18} stroke={1.75} color="var(--text-muted)" />}
        <input className={s.input} {...rest} />
      </span>
      {error && <span className={s.errorText}>{error}</span>}
    </label>
  );
}

export default Input;
