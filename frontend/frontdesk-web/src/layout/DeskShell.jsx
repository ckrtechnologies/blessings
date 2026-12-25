import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import PanelLayout from '@shared/layout/PanelLayout';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import useGo from '../hooks/useGo';
import { navGroups, receptionist, alerts } from '../data/nav';
import { resolveAvatarUrl } from '../features/access/screens/FD25Profile';

export default function DeskShell({ meta, children }) {
  const go = useGo();
  const { accessToken, refreshToken, user: authUser } = useSelector((s) => s.auth);
  const {
    students,
    enquiries,
    therapists,
    appointments,
    staffLogout,
    dateRange,
    setDateRange,
    customRange,
    setCustomRange,
    dateBounds,
  } = useProtoStore();

  if (!meta.bare && !accessToken && !refreshToken) {
    return <Navigate to="/login" replace />;
  }

  const displayUser = authUser
    ? {
        name: authUser.name || receptionist.name,
        title: 'Front Desk',
        email: authUser.email || authUser.mobile || receptionist.email,
        avatar: resolveAvatarUrl(authUser.avatarUrl) || 'frontdesk',
      }
    : receptionist;

  const onSearch = (raw) => {
    const q = raw.toLowerCase();
    const out = [];
    for (const s of students) {
      if ((s.name + s.adm + s.parent + s.phone).toLowerCase().includes(q)) {
        out.push({ key: `st-${s.id}`, type: 'Student', label: `${s.name} (${s.adm})`, sub: `${s.parent} · ${s.phone}`, path: `student/${s.id}` });
      }
    }
    for (const e of enquiries) {
      if ((e.id + e.child + e.parent + e.phone).toLowerCase().includes(q)) {
        out.push({ key: `en-${e.id}`, type: 'Enquiry', label: e.code ? `${e.child} (${e.code})` : e.child, sub: `${e.parent} · ${e.phone} · ${e.stage || 'Working'}`, path: `enquiry/${e.id}` });
      }
    }
    for (const t of therapists) {
      if ((t.name + t.speciality + (t.phone || '')).toLowerCase().includes(q)) {
        out.push({ key: `th-${t.id}`, type: 'Teacher', label: t.name, sub: `${t.speciality} · ${t.room || ''}`, path: `sessions/${t.id}` });
      }
    }
    for (const a of appointments) {
      if ((a.id + a.e.child + a.e.parent).toLowerCase().includes(q)) {
        out.push({ key: `ap-${a.id}`, type: a.kind || 'OPD', label: `${a.e.child} · ${a.date}`, sub: `${a.time} · ${a.status}`, path: 'appointments' });
      }
    }
    return out.slice(0, 12);
  };

  return (
    <PanelLayout
      domainId="front-desk"
      label="Front Desk"
      title={meta.title}
      groups={navGroups}
      active={meta.navId || meta.id}
      user={displayUser}
      alerts={alerts}
      dateControl={{ dateRange, setDateRange, customRange, setCustomRange, dateBounds }}
      searchHint="Search student, enquiry, parent, mobile or teacher…"
      onSearch={onSearch}
      onGo={go}
      onLogout={() => { staffLogout(); go('login'); }}
      bare={meta.bare}
      footer="Blessings · Front Desk"
    >
      {children}
    </PanelLayout>
  );
}
