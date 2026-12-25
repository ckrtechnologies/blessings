import { useEffect, useRef, useState } from 'react';
import { IconSearch, IconBell, IconCalendar, IconChevronDown, IconLogout, IconShieldCheck, IconUser } from '@tabler/icons-react';
import Avatar from '../../ui/Avatar';
import s from './PanelLayout.module.css';

const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'this_week', label: 'This Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'all', label: 'All Time' },
];

export default function PanelTopbar({ menuButton, title, user, alerts = [], searchHint, onSearch, onGo, onLogout, dateControl, actionsRef, extra }) {
  const [open, setOpen] = useState(null);
  const [q, setQ] = useState('');
  const searchRef = useRef(null);
  const rightRef = useRef(null);

  const results = onSearch && q.trim() ? onSearch(q.trim()) : [];

  useEffect(() => {
    const onDoc = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setOpen((o) => (o === 's' ? null : o));
      }
      if (rightRef.current && !rightRef.current.contains(e.target)) {
        setOpen((o) => (o && o !== 's' ? null : o));
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const pick = (item) => {
    if (onGo && item.path) onGo(item.path);
    setQ('');
    setOpen(null);
  };

  return (
    <header className={s.topbar}>
      {menuButton}
      {title && <h2 className={s.tbTitle}>{title}</h2>}
      {!extra && (
        <div className={s.searchWrap} ref={searchRef}>
          <label className={s.search}>
            <IconSearch size={18} />
            <input
              type="search"
              value={q}
              onFocus={() => setOpen('s')}
              onChange={(e) => { setQ(e.target.value); setOpen('s'); }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') { setOpen(null); e.currentTarget.blur(); }
                if (e.key === 'Enter' && results.length) { e.preventDefault(); pick(results[0]); }
              }}
              placeholder={searchHint}
            />
          </label>
          {open === 's' && q.trim().length > 0 && (
            <div className={s.searchMenu}>
              {results.length ? results.map((r) => (
                <button key={r.key} type="button" className={s.searchItem} onClick={() => pick(r)}>
                  <span className={s.searchBadge}>{r.type}</span>
                  <span className={s.searchTxt}>
                    <b>{r.label}</b>
                    {r.sub && <small>{r.sub}</small>}
                  </span>
                </button>
              )) : <div className={s.searchEmpty}>No matches for &ldquo;{q}&rdquo;</div>}
            </div>
          )}
        </div>
      )}
      <span className={s.tbRight} ref={rightRef}>
        {actionsRef && <span ref={actionsRef} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }} />}
        {extra}
        {dateControl && (
          <span className={s.pop}>
            <button
              type="button"
              className={s.me}
              style={{ height: 36, border: '1px solid var(--color-border)', padding: '0 10px', gap: 6 }}
              onClick={() => setOpen(open === 'd' ? null : 'd')}
            >
              <IconCalendar size={16} />
              <b style={{ fontSize: 12 }}>{dateControl.dateBounds?.label || 'This Month'}</b>
              <IconChevronDown size={14} />
            </button>
            {open === 'd' && (
              <div className={s.menu} style={{ width: 270, padding: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 10 }}>
                  {DATE_PRESETS.map((pr) => (
                    <button
                      key={pr.id}
                      type="button"
                      className={s.mItem}
                      style={{
                        height: 32,
                        justifyContent: 'center',
                        background: dateControl.dateRange === pr.id ? '#064e3b' : 'var(--color-bg-sunken)',
                        color: dateControl.dateRange === pr.id ? '#ffffff' : 'var(--color-text-primary)',
                      }}
                      onClick={() => {
                        dateControl.setDateRange(pr.id);
                        setOpen(null);
                      }}
                    >
                      {pr.label}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid var(--color-border)', paddingTop: 10 }}>
                  <small style={{ fontWeight: 700, color: 'var(--color-text-muted)', fontSize: 11 }}>CUSTOM RANGE</small>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                    From
                    <input
                      type="date"
                      aria-label="From date"
                      value={dateControl.dateRange === 'custom' ? dateControl.customRange?.from || '' : dateControl.dateBounds?.from || ''}
                      onChange={(e) => {
                        dateControl.setCustomRange((prev) => ({ ...prev, from: e.target.value }));
                        dateControl.setDateRange('custom');
                      }}
                      style={{ height: 32, border: '1px solid var(--color-border)', borderRadius: 6, padding: '0 8px', fontSize: 12 }}
                    />
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                    To
                    <input
                      type="date"
                      aria-label="To date"
                      value={dateControl.dateRange === 'custom' ? dateControl.customRange?.to || '' : dateControl.dateBounds?.to || ''}
                      onChange={(e) => {
                        dateControl.setCustomRange((prev) => ({ ...prev, to: e.target.value }));
                        dateControl.setDateRange('custom');
                      }}
                      style={{ height: 32, border: '1px solid var(--color-border)', borderRadius: 6, padding: '0 8px', fontSize: 12 }}
                    />
                  </label>
                  <button
                    type="button"
                    className={s.mItem}
                    style={{ height: 30, justifyContent: 'center', background: 'var(--color-bg-sunken)', fontSize: 12 }}
                    onClick={() => setOpen(null)}
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </span>
        )}
        <span className={s.pop}>
          <button className={s.bell} onClick={() => setOpen(open === 'n' ? null : 'n')} aria-label="Notifications"><IconBell size={20} stroke={1.75} />{alerts.length > 0 && <i />}</button>
          {open === 'n' && <div className={s.menu}>{alerts.length ? alerts.map(([t, d, w]) => <div key={t} className={s.alert}><b>{t}</b><span>{d}</span><small>{w}</small></div>) : <div className={s.alert}><span>No new alerts</span></div>}</div>}
        </span>
        <span className={s.pop} onMouseEnter={() => setOpen('p')} onMouseLeave={() => setOpen(null)}>
          <button className={s.me} onClick={() => setOpen(open === 'p' ? null : 'p')}><Avatar id={user.avatar} size="sm" /><span><b>{user.name}</b><small>{user.title}</small></span><IconChevronDown size={16} /></button>
          {open === 'p' && (
            <div className={s.menu}>
              <div className={s.profileCard}>
                <b>{user.name}</b>
                <span><IconShieldCheck size={14} /> {user.title}</span>
                {user.email && <small>{user.email}</small>}
              </div>
              {onGo && <button className={s.mItem} onClick={() => { setOpen(null); onGo(user.profilePath || 'settings'); }}><IconUser size={18} />{user.profilePath ? 'My Profile' : 'Centre Settings'}</button>}
              <button className={[s.mItem, s.mDanger].join(' ')} onClick={onLogout}><IconLogout size={18} />Sign out</button>
            </div>
          )}
        </span>
      </span>
    </header>
  );
}
