import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import PanelLayout from './PanelLayout';
import { navGroups } from './nav';
import { logout } from '../store/authSlice';
import { useGetEnquiriesQuery, useGetStudentsQuery } from '../../features/deskApi';

export function DeskShell({ title, children }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((s) => s.auth.user);

  const { data: students = [] } = useGetStudentsQuery({});
  const { data: enquiries = [] } = useGetEnquiriesQuery();

  const active = useMemo(() => {
    const p = location.pathname;
    if (p === '/' || p === '/overview') return '/';
    for (const grp of navGroups) {
      for (const item of grp.items) {
        if (item.path !== '/' && p.startsWith(item.path)) return item.path;
      }
    }
    return '/';
  }, [location.pathname]);

  const groupsWithCounts = useMemo(() => {
    const workingEnquiries = enquiries.filter((e) => (e.stage || 'working') === 'working').length;
    return navGroups.map((g) => ({
      ...g,
      items: g.items.map((it) =>
        it.id === 'FD-03' && workingEnquiries > 0 ? { ...it, count: workingEnquiries } : it
      ),
    }));
  }, [enquiries]);

  const handleSearch = (query) => {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    const out = [];
    for (const s of students) {
      if (`${s.fullName} ${s.admissionNo || ''} ${s.parentName || ''} ${s.parentPhone || ''}`.toLowerCase().includes(q)) {
        out.push({
          id: s.id,
          badge: 'Student',
          label: s.fullName,
          sub: `${s.admissionNo || 'Active'} · ${s.parentPhone || ''}`,
          to: `/students/${s.id}`,
        });
      }
    }
    for (const e of enquiries) {
      if (`${e.childName} ${e.code || ''} ${e.parentName || ''} ${e.parentPhone || ''}`.toLowerCase().includes(q)) {
        out.push({
          id: e.id,
          badge: 'Enquiry',
          label: `${e.code || ''} · ${e.childName}`,
          sub: `${e.parentName || ''} · ${e.parentPhone || ''}`,
          to: `/enquiries/${e.id}`,
        });
      }
    }
    return out.slice(0, 12);
  };

  return (
    <PanelLayout
      domainId="front-desk"
      label="Front Desk"
      title={title}
      groups={groupsWithCounts}
      active={active}
      user={{
        name: user?.name || 'Front Desk',
        title: 'Front Desk Officer',
        email: user?.mobile || '',
        avatar: 'frontdesk',
      }}
      alerts={[]}
      searchHint="Search student, parent, enquiry..."
      onSearch={handleSearch}
      onGo={(to) => navigate(to)}
      onLogout={() => {
        dispatch(logout());
        navigate('/login');
      }}
      footer="Blessings · Front Desk"
    >
      {children}
    </PanelLayout>
  );
}

export default DeskShell;
