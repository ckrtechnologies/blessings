import { useEffect, useState } from 'react';
import { IconChevronDown, IconChevronRight, IconChevronsDown, IconChevronsUp, IconLayoutSidebarLeftCollapse, IconLayoutSidebarLeftExpand } from '@tabler/icons-react';
import { getIcon } from '../../icons';
import LockBadge from '../../ui/LockBadge';
import { LogoMark } from '../../ui/Logo';
import s from './PanelLayout.module.css';

// Grouped collapsible sidebar for web panels. Items with `phase` are locked roadmap items.
export default function PanelSidebar({ label, groups, active, collapsed = false, onToggleCollapse, onLocked, onGo, footer }) {
  const storageKey = `blessings_nav_groups_${String(label || 'panel').toLowerCase().replace(/\s+/g, '_')}`;
  const [openGroups, setOpenGroups] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved && typeof saved === 'object') return saved;
    } catch {
      // ignore storage errors
    }
    const init = {};
    for (const g of groups) init[g.title] = true;
    return init;
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(openGroups));
    } catch {
      // ignore storage errors
    }
  }, [openGroups, storageKey]);

  const toggleGroup = (title) => {
    setOpenGroups((prev) => ({ ...prev, [title]: prev[title] === false }));
  };

  const allOpen = groups.every((g) => openGroups[g.title] !== false);
  const toggleAllGroups = () => {
    const nextState = {};
    for (const g of groups) nextState[g.title] = !allOpen;
    setOpenGroups(nextState);
  };

  return (
    <aside className={s.sidebar}>
      <div className={[s.brand, collapsed ? s.brandCollapsed : ''].join(' ')}>
        <span className={s.brandTile} title={collapsed ? 'Blessings' : undefined}><LogoMark size={28} /></span>
        {!collapsed && <div style={{ flex: 1, minWidth: 0 }}><b>Blessings</b><span>{label}</span></div>}
        {onToggleCollapse && (
          <button
            type="button"
            className={s.collapseBtn}
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <IconLayoutSidebarLeftExpand size={18} stroke={1.75} /> : <IconLayoutSidebarLeftCollapse size={18} stroke={1.75} />}
          </button>
        )}
      </div>
      <nav className={s.nav}>
        {!collapsed && groups.length > 1 && (
          <button type="button" className={s.allToggle} onClick={toggleAllGroups}>
            {allOpen ? <IconChevronsUp size={14} /> : <IconChevronsDown size={14} />}
            <span>{allOpen ? 'Collapse all menus' : 'Expand all menus'}</span>
          </button>
        )}
        {groups.map((g) => {
          const isOpen = collapsed ? true : openGroups[g.title] !== false;
          const groupBadge = g.items.reduce((sum, it) => sum + Number(it.badge || 0), 0);
          return (
            <div key={g.title} className={s.group}>
              {!collapsed && (
                <button
                  type="button"
                  className={s.gToggle}
                  onClick={() => toggleGroup(g.title)}
                  aria-expanded={isOpen}
                >
                  <span className={s.gTitle}>{g.title}</span>
                  {!isOpen && groupBadge > 0 && <i className={s.count}>{groupBadge}</i>}
                  {isOpen ? <IconChevronDown size={14} /> : <IconChevronRight size={14} />}
                </button>
              )}
              {isOpen && g.items.map((it) => {
                const Icon = getIcon(it.icon);
                return (
                  <button
                    key={it.label}
                    title={collapsed ? it.label : undefined}
                    className={[s.item, collapsed ? s.itemCollapsed : '', it.id === active ? s.itemOn : '', it.phase ? s.itemLocked : ''].join(' ')}
                    onClick={() => (it.phase ? onLocked({ title: it.label, phase: it.phase, note: it.note }) : onGo(it.path))}
                  >
                    <Icon size={20} stroke={1.75} />
                    {!collapsed && <span className={s.itemLabel}>{it.label}</span>}
                    {!collapsed && (it.phase ? <LockBadge phase={it.phase} compact /> : it.badge ? <i className={s.count}>{it.badge}</i> : null)}
                    {collapsed && it.badge ? <i className={s.countDot} /> : null}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>
      {!collapsed && <div className={s.sFoot}>{footer}</div>}
    </aside>
  );
}
