import { getIcon } from '../../icons';
import LockBadge from '../../ui/LockBadge';
import { LogoMark } from '../../ui/Logo';
import s from './PanelLayout.module.css';

// Grouped sidebar for web panels. Items with `phase` are locked roadmap items.
export default function PanelSidebar({ label, groups, active, onLocked, onGo, footer }) {
  return (
    <aside className={s.sidebar}>
      <div className={s.brand}><span className={s.brandTile}><LogoMark size={30} /></span><div><b>Blessings</b><span>{label}</span></div></div>
      <nav className={s.nav}>
        {groups.map((g) => (
          <div key={g.title} className={s.group}>
            <span className={s.gTitle}>{g.title}</span>
            {g.items.map((it) => {
              const Icon = getIcon(it.icon);
              return (
                <button key={it.label} className={[s.item, it.id === active ? s.itemOn : '', it.phase ? s.itemLocked : ''].join(' ')}
                  onClick={() => (it.phase ? onLocked({ title: it.label, phase: it.phase, note: it.note }) : onGo(it.path))}>
                  <Icon size={20} stroke={1.75} /><span className={s.itemLabel}>{it.label}</span>
                  {it.phase ? <LockBadge phase={it.phase} compact /> : it.badge ? <i className={s.count}>{it.badge}</i> : null}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className={s.sFoot}>{footer}</div>
    </aside>
  );
}
