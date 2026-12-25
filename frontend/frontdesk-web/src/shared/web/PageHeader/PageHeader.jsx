import { useContext } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { IconChevronRight } from '@tabler/icons-react';
import { TopbarActionsContext } from '../../layout/PanelLayout/PanelLayout';
import s from './PageHeader.module.css';

const CRUMB_ROUTES = {
  'front desk': '/overview',
  admin: '/overview',
  overview: '/overview',
  enquiries: '/enquiries',
  students: '/students',
  teachers: '/teachers',
  rooms: '/rooms',
  specialities: '/specialities',
  appointments: '/appointments',
  opd: '/appointments',
  sessions: '/sessions',
  guests: '/guests',
  allocations: '/allocations',
  attendance: '/attendance',
  'my shifts': '/logins',
  profile: '/profile',
};

// Top-level title & actions live in PanelTopbar so the full center panel is dedicated to data.
// Detail/sub-pages with breadcrumbs render clickable breadcrumbs + actions cleanly at the top.
export default function PageHeader({ crumbs = [], root = 'Admin', desc, actions, leading }) {
  const navigate = useNavigate();
  const topbarActionsEl = useContext(TopbarActionsContext);

  if (crumbs.length === 0) {
    if (actions && topbarActionsEl) {
      return createPortal(actions, topbarActionsEl);
    }
    return null;
  }

  const allCrumbs = [root, ...crumbs];

  const resolveRoute = (item) => {
    if (item && typeof item === 'object' && item.to) return item.to;
    const key = String(item || '').trim().toLowerCase();
    return CRUMB_ROUTES[key] || null;
  };

  return (
    <div className={s.wrap}>
      <div className={s.row}>
        <div className={s.leadWrap}>
          {leading && <div className={s.leading}>{leading}</div>}
          <div>
            <div className={s.crumbs}>
            {allCrumbs.map((c, i, a) => {
              const label = typeof c === 'object' ? c.label : c;
              const isLast = i === a.length - 1;
              const to = isLast ? null : resolveRoute(c);
              return (
                <span key={`${label}-${i}`}>
                  {to ? (
                    <button type="button" className={s.crumbBtn} onClick={() => navigate(to)}>
                      {label}
                    </button>
                  ) : (
                    <span>{label}</span>
                  )}
                  {!isLast && <IconChevronRight size={14} />}
                </span>
              );
            })}
          </div>
          {desc && <p className={s.desc}>{desc}</p>}
          </div>
        </div>
        {actions && <div className={s.actions}>{actions}</div>}
      </div>
    </div>
  );
}
