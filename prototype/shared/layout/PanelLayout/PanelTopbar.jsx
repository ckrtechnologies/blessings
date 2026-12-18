import { useEffect, useRef, useState } from 'react';
import { IconSearch, IconBell, IconChevronDown, IconLogout, IconShieldCheck } from '@tabler/icons-react';
import Avatar from '../../ui/Avatar';
import s from './PanelLayout.module.css';

export default function PanelTopbar({ menuButton, title, user, alerts = [], searchHint, onSearch, onGo, onLogout, extra }) {
  const [open, setOpen] = useState(null);
  const [q, setQ] = useState('');
  const searchRef = useRef(null);

  const results = onSearch && q.trim() ? onSearch(q.trim()) : [];

  useEffect(() => {
    const onDoc = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setOpen((o) => (o === 's' ? null : o));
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
      <span className={s.tbRight}>
        {extra}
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
              <button className={[s.mItem, s.mDanger].join(' ')} onClick={onLogout}><IconLogout size={18} />Sign out</button>
            </div>
          )}
        </span>
      </span>
    </header>
  );
}
