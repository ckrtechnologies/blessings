import { IconX } from '@tabler/icons-react';
import s from './Modal.module.css';
export default function Modal({ open, onClose, title, children, footer, width = 'md' }) {
  if (!open) return null;
  return (
    <div className={s.layer}>
      <div className={s.scrim} onClick={onClose} />
      <div className={[s.modal, s[width]].join(' ')} role="dialog" aria-label={title}>
        <header className={s.head}>
          <h3 className={s.title}>{title}</h3>
          <button className={s.x} onClick={onClose} aria-label="Close"><IconX size={20} stroke={1.75} /></button>
        </header>
        <div className={s.body}>{children}</div>
        {footer && <footer className={s.foot}>{footer}</footer>}
      </div>
    </div>
  );
}
