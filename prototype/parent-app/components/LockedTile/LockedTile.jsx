import { getIcon } from '@shared/icons';
import LockBadge from '@shared/ui/LockBadge';
import s from './LockedTile.module.css';
// Quick-action tile. Locked tiles (phase set) open the "Coming soon" sheet instead of navigating.
export default function LockedTile({ icon, label, phase, onClick }) {
  const Icon = getIcon(icon);
  return (
    <button className={[s.tile, phase ? s.locked : ''].join(' ')} onClick={onClick}>
      <span className={s.ic}><Icon size={26} stroke={1.75} /></span>
      <span className={s.label}>{label}</span>
      {phase && <span className={s.badge}><LockBadge phase={phase} compact /></span>}
    </button>
  );
}
