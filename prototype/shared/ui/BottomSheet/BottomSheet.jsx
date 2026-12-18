import s from './BottomSheet.module.css';
// Renders inside the phone screen (parent is position: relative), never against the window.
export default function BottomSheet({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className={s.layer}>
      <div className={s.scrim} onClick={onClose} />
      <div className={s.sheet} role="dialog" aria-label={title}>
        <span className={s.grab} />
        {title && <h3 className={s.title}>{title}</h3>}
        {children}
      </div>
    </div>
  );
}
