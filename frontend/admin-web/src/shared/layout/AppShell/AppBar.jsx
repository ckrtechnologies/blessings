import { IconMenu2, IconArrowLeft, IconX, IconBell } from '@tabler/icons-react';
import { LogoMark } from '../../ui/Logo';
import s from './AppShell.module.css';
// Solid brand app bar. Variants: root (☰ + logo), stack (← + title), flow (✕ + title + step).
export default function AppBar({ variant, title, step, appName, onMenu, onBack, onBell, bellDot, action }) {
  return (
    <div className={s.appbar}>
      {variant === 'root' && <button className={s.ib} onClick={onMenu} aria-label="Menu"><IconMenu2 size={24} stroke={1.9} /></button>}
      {variant === 'stack' && <button className={s.ib} onClick={onBack} aria-label="Back"><IconArrowLeft size={24} stroke={1.9} /></button>}
      {variant === 'flow' && <button className={s.ib} onClick={onBack} aria-label="Close"><IconX size={24} stroke={1.9} /></button>}
      {variant === 'root'
        ? <span className={s.brand}><span className={s.markTile}><LogoMark size={26} /></span>{appName}</span>
        : <span className={s.titleWrap}><span className={s.title}>{title}</span>{step && <span className={s.step}>{step}</span>}</span>}
      <span className={s.actions}>
        {action}
        {variant === 'root' && onBell && <button className={s.ib} onClick={onBell} aria-label="Notifications"><IconBell size={24} stroke={1.9} />{bellDot && <i className={s.dot} />}</button>}
      </span>
    </div>
  );
}
