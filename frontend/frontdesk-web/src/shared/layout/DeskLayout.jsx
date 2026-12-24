import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/authSlice.js';
import { Logo } from '../ui/index.js';
import { navGroups } from './nav.js';
import s from './layout.module.css';

export function DeskLayout({ title, children }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((st) => st.auth.user);
  const [menuOpen, setMenuOpen] = useState(false);

  const initials = (user?.name || 'FD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={s.shell}>
      <aside className={s.sidebar}>
        <div className={s.sideHead}>
          <Logo size={34} light />
        </div>
        <nav className={s.sideNav}>
          {navGroups.map((grp) => (
            <div key={grp.title}>
              <div className={s.groupTitle}>{grp.title}</div>
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    className={({ isActive }) => `${s.navItem} ${isActive ? s.navActive : ''}`}
                  >
                    <Icon size={17} stroke={1.75} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      <div className={s.main}>
        <header className={s.topbar}>
          <div className={s.pageTitle}>{title}</div>

          <div
            className={s.avatarWrap}
            onMouseEnter={() => setMenuOpen(true)}
            onMouseLeave={() => setMenuOpen(false)}
          >
            <button type="button" className={s.avatarBtn}>
              <span className={s.avatarCircle}>{initials}</span>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{user?.name || 'Front Desk'}</span>
            </button>

            {menuOpen && (
              <div className={s.popover}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{user?.name || 'Front Desk'}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Front Desk Officer</div>
                <button
                  type="button"
                  className={s.signOutBtn}
                  onClick={() => {
                    dispatch(logout());
                    navigate('/login');
                  }}
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className={s.content}>{children}</main>
      </div>
    </div>
  );
}

export default DeskLayout;
