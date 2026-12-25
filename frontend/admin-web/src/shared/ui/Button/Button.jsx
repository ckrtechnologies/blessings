import s from './Button.module.css';
export default function Button({ variant = 'primary', size = 'lg', block = true, loading, children, ...rest }) {
  return (
    <button className={[s.btn, s[variant], s[size], block ? s.block : ''].join(' ')} disabled={loading || rest.disabled} {...rest}>
      {loading ? <span className={s.spinner} /> : children}
    </button>
  );
}
