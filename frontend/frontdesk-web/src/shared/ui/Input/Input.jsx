import { useState } from 'react';
import { IconEye, IconEyeOff } from '@tabler/icons-react';
import s from './Input.module.css';
export default function Input({ label, error, hint, icon: Icon, type = 'text', prefix, as, children, ...rest }) {
  const [show, setShow] = useState(false);
  const isPw = type === 'password';
  const Field = as === 'select' ? 'select' : as === 'textarea' ? 'textarea' : 'input';
  return (
    <label className={s.wrap}>
      {label && <span className={s.label}>{label}</span>}
      <span className={[s.box, error ? s.err : '', as === 'textarea' ? s.area : ''].join(' ')}>
        {Icon && <Icon size={20} stroke={1.75} className={s.icon} />}
        {prefix && <span className={s.prefix}>{prefix}</span>}
        <Field className={s.field} type={isPw && show ? 'text' : type} {...rest}>{children}</Field>
        {isPw && (
          <button type="button" className={s.eye} onClick={() => setShow(!show)} aria-label="Show password">
            {show ? <IconEyeOff size={20} stroke={1.75} /> : <IconEye size={20} stroke={1.75} />}
          </button>
        )}
      </span>
      {error ? <span className={s.error}>{error}</span> : hint ? <span className={s.hint}>{hint}</span> : null}
    </label>
  );
}
