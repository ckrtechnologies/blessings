import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import PanelLayout from '@shared/layout/PanelLayout';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import useGo from '../hooks/useGo';
import { socket } from '../lib/socket';
import { setCredentials, logout } from '../store/authSlice';
import { useGetMyChatsQuery, useRefreshSessionMutation } from '../store/deskApi';
import { navGroups, receptionist, alerts } from '../data/nav';
import { resolveAvatarUrl } from '../features/access/screens/FD25Profile';

let deskBootstrapPromise = null;

export default function DeskShell({ meta, children }) {
  const go = useGo();
  const dispatch = useDispatch();
  const { accessToken, refreshToken, user: authUser } = useSelector((s) => s.auth);
  const [refreshSession] = useRefreshSessionMutation();
  const [bootstrapping, setBootstrapping] = useState(() => !accessToken && !!refreshToken);
  const chatsQ = useGetMyChatsQuery(undefined, { skip: !accessToken || meta.bare, pollingInterval: 15000 });

  useEffect(() => {
    if (meta.bare || accessToken || !refreshToken) {
      setBootstrapping(false);
      return;
    }
    let active = true;
    if (!deskBootstrapPromise) {
      deskBootstrapPromise = refreshSession({ refreshToken })
        .unwrap()
        .then((payload) => {
          dispatch(
            setCredentials({
              accessToken: payload.accessToken,
              refreshToken: payload.refreshToken ?? refreshToken,
              user: payload.user,
            })
          );
        })
        .catch((err) => {
          if (err?.status === 401) dispatch(logout());
        })
        .finally(() => {
          deskBootstrapPromise = null;
        });
    }
    deskBootstrapPromise.finally(() => {
      if (active) setBootstrapping(false);
    });
    return () => { active = false; };
  }, [meta.bare, accessToken, refreshToken, refreshSession, dispatch]);

  useEffect(() => {
    const uid = authUser?.id;
    if (!accessToken || meta.bare || !uid) return undefined;
    socket.auth = { token: accessToken };
    if (!socket.connected) socket.connect();
    else socket.emit('identify', uid);
    const onConnect = () => socket.emit('identify', uid);
    const onMsg = () => chatsQ.refetch();
    socket.on('connect', onConnect);
    socket.on('receive_message', onMsg);
    return () => {
      socket.off('connect', onConnect);
      socket.off('receive_message', onMsg);
    };
  }, [accessToken, meta.bare, authUser?.id]);

  const unreadMessages = useMemo(() => {
    const list = Array.isArray(chatsQ.data) ? chatsQ.data : chatsQ.data?.items || [];
    return list.reduce((sum, c) => sum + Number(c.unreadCount || (c.hasUnread ? 1 : 0)), 0);
  }, [chatsQ.data]);

  const groupsWithCounts = useMemo(
    () =>
      navGroups.map((g) => ({
        ...g,
        items: g.items.map((it) => (it.id === 'FD-27' ? { ...it, badge: unreadMessages || undefined } : it)),
      })),
    [unreadMessages]
  );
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
  if (!meta.bare && bootstrapping) {
    return null;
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
      groups={groupsWithCounts}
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
