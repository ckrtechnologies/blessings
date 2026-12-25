import { getIcon } from '../../icons';

const LogoutIcon = getIcon('IconLogout');
import Avatar from '../../ui/Avatar';
import LockBadge from '../../ui/LockBadge';
import s from './AppShell.module.css';
export default function Drawer({ open, onClose, profile, items, onItem, onLogout, version }) {
  if (!open) return null;
  return (
    <div className={s.drawerLayer}>
      <div className={s.scrim} onClick={onClose} />
      <aside className={s.drawer}>
        <div className={s.dHead}>
          <Avatar id={profile.avatar} size="lg" ring />
          <b>{profile.name}</b>
          <span>{profile.line1}</span>
          <span>{profile.line2}</span>
        </div>
        <div className={s.dList}>
          {items.map((it) => {
            const Icon = getIcon(it.icon);
            return (
              <button key={it.label} className={s.dItem} onClick={() => onItem(it)}>
                <Icon size={24} stroke={1.75} className={it.phase ? s.dLocked : ''} /><span className={s.dLabel}>{it.label}</span>
                {it.phase && <LockBadge phase={it.phase} compact />}
              </button>
            );
          })}
        </div>
        <button className={s.logout} onClick={onLogout}><LogoutIcon size={24} stroke={1.75} />Log out</button>
        <span className={s.version}>{version}</span>
      </aside>
    </div>
  );
}
