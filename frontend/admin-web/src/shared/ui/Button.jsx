import s from './ui.module.css';

export function Button({
  children,
  variant = 'primary',
  loading = false,
  disabled = false,
  type = 'button',
  onClick,
  ...rest
}) {
  const cls = variant === 'secondary' ? `${s.btn} ${s.btnSecondary}` : `${s.btn} ${s.btnPrimary}`;
  return (
    <button type={type} className={cls} disabled={disabled || loading} onClick={onClick} {...rest}>
      {loading ? 'Please wait…' : children}
    </button>
  );
}

export default Button;
