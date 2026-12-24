import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import PanelLayout from './PanelLayout';
import { Segmented } from '@shared/ui';
import { navGroups } from './nav.js';
import { logout } from '../store/authSlice.js';
import { setDateRange } from '../store/filtersSlice.js';

const DATE_RANGES = [
  { value: 'today', label: 'Today' },
  { value: '7days', label: '7 Days' },
  { value: '30days', label: '30 Days' },
  { value: 'all', label: 'All Time' },
];

export function AdminLayout({ title, children }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((st) => st.auth.user);
  const dateRange = useSelector((st) => st.filters.dateRange);

  const active = useMemo(() => {
    const p = location.pathname;
    for (const grp of navGroups) {
      for (const item of grp.items) {
        if (p === item.path || (item.path !== '/' && p.startsWith(item.path))) {
          return item.path;
        }
      }
    }
    return '/dashboard';
  }, [location.pathname]);

  const handleSearch = (query) => {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    const out = [];
    for (const grp of navGroups) {
      for (const item of grp.items) {
        if (item.label.toLowerCase().includes(q) || grp.title.toLowerCase().includes(q)) {
          out.push({
            id: item.id,
            badge: grp.title,
            label: item.label,
            sub: `Open ${item.label}`,
            to: item.path,
          });
        }
      }
    }
    return out;
  };

  return (
    <PanelLayout
      domainId="admin-panel"
      label="Super Admin"
      title={title}
      groups={navGroups}
      active={active}
      user={{
        name: user?.name || 'Ms Maninder Kaur',
        title: user?.role === 'super_admin' ? 'Super admin' : 'Admin',
        email: user?.mobile || '',
        avatar: 'owner',
      }}
      alerts={[]}
      searchHint="Search student, enquiry, teacher, receipt..."
      onSearch={handleSearch}
      onGo={(to) => navigate(to)}
      onLogout={() => {
        dispatch(logout());
        navigate('/login');
      }}
      extra={
        <Segmented
          value={dateRange}
          onChange={(v) => dispatch(setDateRange(v))}
          options={DATE_RANGES}
        />
      }
      footer="Blessings · Super Admin"
    >
      {children}
    </PanelLayout>
  );
}

export default AdminLayout;
