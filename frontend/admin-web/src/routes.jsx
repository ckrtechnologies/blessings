import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import PanelLayout from '@shared/layout/PanelLayout';
import { logout, setCredentials } from './store/authSlice';
import { setDateRange } from './store/filtersSlice';
import {
  useGetAppointmentsQuery,
  useGetDuesQuery,
  useGetEnquiriesQuery,
  useGetLeaveRequestsQuery,
  useGetMeQuery,
  useGetMyChatsQuery,
  useGetQrProofsQuery,
  useGetReceiptsQuery,
  useGetSettingsQuery,
  useGetStudentsQuery,
  useGetTeachersQuery,
  useLogoutApiMutation,
  useRefreshSessionMutation,
} from './store/adminApi';
import useGo from './hooks/useGo';
import { socket } from './lib/socket';
import A01Login from './features/access/screens/A01Login';
import A17SessionExpired from './features/access/screens/A17SessionExpired';
import A02Dashboard from './features/dashboard/screens/A02Dashboard';
import A08Dues from './features/finance/screens/A08Dues';
import A18QrVerify from './features/finance/screens/A18QrVerify';
import A09RecordPayment from './features/finance/screens/A09RecordPayment';
import A10Receipts from './features/finance/screens/A10Receipts';
import A11Collections from './features/finance/screens/A11Collections';
import A07FeeSlabs from './features/finance/screens/A07FeeSlabs';
import A03Enquiries from './features/admissions/screens/A03Enquiries';
import A29EnquiryDetail from './features/admissions/screens/A29EnquiryDetail';
import A19Intake from './features/admissions/screens/A19Intake';
import A34GuestUsers from './features/students/screens/A34GuestUsers';
import A05Students from './features/students/screens/A05Students';
import A06Student360 from './features/students/screens/A06Student360';
import A04StudentForm from './features/students/screens/A04StudentForm';
import A24Appointments from './features/appointments/screens/A24Appointments';
import A25Timetable from './features/sessions/screens/A25Timetable';
import A23BookingSettings from './features/appointments/screens/A23BookingSettings';
import A32Holidays from './features/appointments/screens/A32Holidays';
import A12AttendanceReport from './features/attendance/screens/A12AttendanceReport';
import A31Teachers from './features/staff/screens/A31Teachers';
import A15StaffRoles from './features/owner/screens/A15StaffRoles';
import A30StaffDetail from './features/owner/screens/A30StaffDetail';
import A26StaffAttendance from './features/staff/screens/A26StaffAttendance';
import A27LeaveRequests from './features/staff/screens/A27LeaveRequests';
import A28LeavePolicy from './features/staff/screens/A28LeavePolicy';
import A13TherapyTypes from './features/setup/screens/A13TherapyTypes';
import A22Videos from './features/learn/screens/A22Videos';
import A16Settings from './features/owner/screens/A16Settings';
import A35Messages from './features/messages/screens/A35Messages';

const buildNavGroups = ({ enquiries = 0, dues = 0, qr = 0, appointments = 0, leaves = 0, messages = 0 } = {}) => [
  {
    title: 'Overview',
    items: [
      { id: 'A-02', label: 'Dashboard', icon: 'IconLayoutDashboard', path: 'dashboard' },
      { id: 'A-35', label: 'Messages', icon: 'IconMessageCircle', path: 'messages', badge: messages || undefined },
    ],
  },
  {
    title: 'Students',
    items: [
      { id: 'A-05', label: 'Students', icon: 'IconUsers', path: 'students' },
      { id: 'A-03', label: 'Enquiries', icon: 'IconPhoneCall', path: 'enquiries', badge: enquiries || undefined },
      { id: 'A-34', label: 'Guests', icon: 'IconUserPlus', path: 'guests' },
      { id: 'A-12', label: 'Attendance', icon: 'IconCalendarStats', path: 'attendance' },
    ],
  },
  {
    title: 'Calendars',
    items: [
      { id: 'A-24', label: 'OPD', icon: 'IconCalendarEvent', path: 'appointments', badge: appointments || undefined },
      { id: 'A-25', label: 'Sessions', icon: 'IconCalendarWeek', path: 'timetable' },
      { id: 'A-23', label: 'Availability', icon: 'IconClockCog', path: 'booking-settings' },
      { id: 'A-32', label: 'Holidays', icon: 'IconCalendarOff', path: 'holidays' },
    ],
  },
  {
    title: 'Fees',
    items: [
      { id: 'A-08', label: 'Dues', icon: 'IconAlertTriangle', path: 'dues', badge: dues || undefined },
      { id: 'A-18', label: 'QR verify', icon: 'IconQrcode', path: 'qr-verify', badge: qr || undefined },
      { id: 'A-09', label: 'Record payment', icon: 'IconNotebook', path: 'record-payment' },
      { id: 'A-10', label: 'Receipts', icon: 'IconReceipt2', path: 'receipts' },
      { id: 'A-11', label: 'Collections', icon: 'IconReportMoney', path: 'collections' },
      { id: 'A-07', label: 'Fee slabs', icon: 'IconCurrencyRupee', path: 'fee-slabs' },
    ],
  },
  {
    title: 'Staff',
    items: [
      { id: 'A-31', label: 'Teachers', icon: 'IconUserHeart', path: 'teachers' },
      { id: 'A-26', label: 'Staff shifts', icon: 'IconUserCheck', path: 'staff-attendance' },
      { id: 'A-27', label: 'Leave requests', icon: 'IconBeach', path: 'leave-requests', badge: leaves || undefined },
      { id: 'A-28', label: 'Leave policy', icon: 'IconFileDescription', path: 'leave-policy' },
    ],
  },
  {
    title: 'Setup',
    items: [
      { id: 'A-13', label: 'Specialities', icon: 'IconHeartbeat', path: 'therapy-types' },
      { id: 'A-15', label: 'Users & teachers', icon: 'IconUsersGroup', path: 'staff' },
      { id: 'A-22', label: 'Learn videos', icon: 'IconBrandYoutube', path: 'videos' },
      { id: 'A-16', label: 'Settings', icon: 'IconSettings', path: 'settings' },
    ],
  },
];

function NextPhaseNotice({ title }) {
  return (
    <div style={{ padding: 20, background: 'var(--color-bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
      <h2 style={{ margin: '0 0 8px', fontSize: 18, color: 'var(--color-text-primary)' }}>{title}</h2>
      <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
        Scheduled for the next implementation phase (connected to live Express API &amp; Postgres).
      </p>
    </div>
  );
}

let bootstrapRefreshPromise = null;

export default function AdminPanel() {
  const { pathname } = useLocation();
  const go = useGo();
  const dispatch = useDispatch();
  const { accessToken, refreshToken, user } = useSelector((s) => s.auth);
  const { dateRange, from: filterFrom, to: filterTo } = useSelector((s) => s.filters);
  const [refreshSession] = useRefreshSessionMutation();
  const [logoutApi] = useLogoutApiMutation();
  const [bootstrapping, setBootstrapping] = useState(() => !accessToken && !!refreshToken);

  const authed = !!accessToken;
  const meQ = useGetMeQuery(undefined, { skip: !authed });
  const settingsQ = useGetSettingsQuery(undefined, { skip: !authed });
  const enqQ = useGetEnquiriesQuery(undefined, { skip: !authed });
  const duesQ = useGetDuesQuery(undefined, { skip: !authed });
  const qrQ = useGetQrProofsQuery({ status: 'pending' }, { skip: !authed });
  const apptQ = useGetAppointmentsQuery(undefined, { skip: !authed });
  const leaveQ = useGetLeaveRequestsQuery({ status: 'pending' }, { skip: !authed });
  const stQ = useGetStudentsQuery(undefined, { skip: !authed });
  const thQ = useGetTeachersQuery(undefined, { skip: !authed });
  const recQ = useGetReceiptsQuery(undefined, { skip: !authed });
  const chatsQ = useGetMyChatsQuery(undefined, { skip: !authed, pollingInterval: 15000 });

  useEffect(() => {
    let active = true;
    if (!accessToken && refreshToken) {
      if (!bootstrapRefreshPromise) {
        bootstrapRefreshPromise = refreshSession({ refreshToken })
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
          .catch(() => {
            dispatch(logout());
          })
          .finally(() => {
            bootstrapRefreshPromise = null;
          });
      }
      bootstrapRefreshPromise.finally(() => {
        if (active) setBootstrapping(false);
      });
    } else {
      setBootstrapping(false);
    }
    return () => {
      active = false;
    };
  }, [accessToken, refreshToken, refreshSession, dispatch]);

  const toList = (d) => (Array.isArray(d) ? d : d?.items || []);
  const enqList = toList(enqQ.data);
  const duesList = toList(duesQ.data);
  const qrList = toList(qrQ.data);
  const apptList = toList(apptQ.data);
  const leaveList = toList(leaveQ.data);
  const stList = toList(stQ.data);
  const thList = toList(thQ.data);
  const recList = toList(recQ.data);
  const chatsList = toList(chatsQ.data);
  const unreadMessages = chatsList.reduce((sum, c) => sum + Number(c.unreadCount || (c.hasUnread ? 1 : 0)), 0);

  useEffect(() => {
    const uid = meQ.data?.id || user?.id;
    if (!authed || !uid) return undefined;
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
  }, [authed, accessToken, meQ.data?.id, user?.id]);

  const groups = useMemo(
    () =>
      buildNavGroups({
        enquiries: enqList.filter((e) => !['admitted', 'not_interested'].includes(e.status)).length,
        dues: duesList.length,
        qr: qrList.length,
        appointments: apptList.filter((a) => a.status === 'booked' || a.status === 'scheduled').length,
        leaves: leaveList.length,
        messages: unreadMessages,
      }),
    [enqList, duesList, qrList, apptList, leaveList, unreadMessages]
  );

  const alerts = useMemo(() => {
    const out = [];
    if (qrList.length) out.push([`${qrList.length} QR payment${qrList.length > 1 ? 's' : ''} to verify`, 'Open QR verify queue', 'Pending']);
    if (leaveList.length) out.push([`${leaveList.length} leave request${leaveList.length > 1 ? 's' : ''} pending`, 'Review staff leave requests', 'Pending']);
    if (duesList.length) out.push([`${duesList.length} fee invoice${duesList.length > 1 ? 's' : ''} due`, 'Pending settlement', 'Fees']);
    return out;
  }, [qrList.length, leaveList.length, duesList.length]);

  const onSearch = (raw) => {
    const q = raw.toLowerCase();
    const out = [];
    for (const s of stList) {
      if (`${s.name} ${s.admissionNo} ${s.parentName || ''} ${s.parentMobile || ''}`.toLowerCase().includes(q)) {
        out.push({ key: `st-${s.id}`, type: 'Student', label: `${s.name} (${s.admissionNo})`, sub: `${s.parentName || ''} · ${s.parentMobile || ''}`, path: `student/${s.id}` });
      }
    }
    for (const e of enqList) {
      if (`${e.code} ${e.childName} ${e.parentName} ${e.mobile}`.toLowerCase().includes(q)) {
        out.push({ key: `en-${e.id}`, type: 'Enquiry', label: `${e.childName} (${e.code})`, sub: `${e.parentName} · ${e.status}`, path: `enquiry/${e.id}` });
      }
    }
    for (const t of thList) {
      if (`${t.name} ${t.speciality || ''} ${t.empCode || ''}`.toLowerCase().includes(q)) {
        out.push({ key: `th-${t.id}`, type: 'Teacher', label: t.name, sub: t.speciality || 'Therapist', path: 'teachers' });
      }
    }
    for (const r of recList) {
      if (`${r.no} ${r.studentName || ''}`.toLowerCase().includes(q)) {
        out.push({ key: `rc-${r.id}`, type: 'Receipt', label: r.no, sub: `${r.studentName || ''} · ${r.source}`, path: 'receipts' });
      }
    }
    return out.slice(0, 12);
  };

  const seg = pathname.replace(/^\//, '').split('/')[0] || 'dashboard';
  const isPublic = seg === 'login' || seg === 'session-expired';

  if (bootstrapping) {
    return (
      <div data-domain="admin-panel" style={{ flex: 1, display: 'grid', placeItems: 'center', background: 'var(--color-bg-app)', color: 'var(--color-text-secondary)', fontSize: 14 }}>
        Restoring Super Admin session…
      </div>
    );
  }

  if (!isPublic && !accessToken && !refreshToken) {
    return <Navigate to="/login" replace />;
  }

  const navMap = {
    student: 'A-05',
    'student-edit': 'A-05',
    admit: 'A-05',
    enquiry: 'A-03',
    intake: 'A-03',
    slabs: 'A-07',
    'staff-360': 'A-31',
  };
  const allItems = groups.flatMap((g) => g.items);
  const activeItem =
    allItems.find((it) => it.path === seg) ||
    allItems.find((it) => it.id === navMap[seg]) ||
    allItems[0];

  const handleLogout = async () => {
    try {
      if (refreshToken) await logoutApi({ refreshToken }).unwrap();
    } catch {
      // ignore logout network errors
    }
    dispatch(logout());
    go('login');
  };

  const implemented = new Set([
    'dashboard',
    'dues',
    'qr-verify',
    'record-payment',
    'receipts',
    'collections',
    'fee-slabs',
    'enquiries',
    'guests',
    'students',
    'appointments',
    'timetable',
    'booking-settings',
    'holidays',
    'attendance',
    'teachers',
    'staff',
    'staff-attendance',
    'leave-requests',
    'leave-policy',
    'therapy-types',
    'messages',
  ]);

  const me = meQ.data || user;
  const settingsMap = settingsQ.data?.settings || settingsQ.data;
  const centreName = settingsMap?.centre_name || settingsMap?.centreName || 'Blessings';
  const rangeLabels = { today: 'Today', this_week: 'This Week', this_month: 'This Month', all: 'All Time', custom: filterFrom && filterTo ? `${filterFrom} – ${filterTo}` : 'Custom Range' };

  return (
    <PanelLayout
      domainId="admin-panel"
      label="SUPER ADMIN"
      title={activeItem.label}
      groups={groups}
      active={activeItem.id}
      bare={isPublic}
      alerts={alerts}
      user={{
        name: me?.name || 'Admin',
        title: me?.role === 'super_admin' ? 'Super Admin' : (me?.role || 'Admin'),
        email: me?.email || me?.mobile || '',
        avatar: me?.avatarUrl || me?.id || 'owner',
        profilePath: me?.id ? `staff-360/${me.id}` : 'settings',
      }}
      searchHint="Search student, enquiry, receipt or teacher…"
      onSearch={onSearch}
      onGo={go}
      onLogout={handleLogout}
      footer={`${centreName} · Super Admin`}
      dateControl={{
        dateRange,
        dateBounds: { label: rangeLabels[dateRange] || 'This Month', from: filterFrom, to: filterTo },
        customRange: { from: filterFrom, to: filterTo },
        setDateRange: (range) => dispatch(setDateRange({ range, from: filterFrom, to: filterTo })),
        setCustomRange: (updater) => {
          const next = typeof updater === 'function' ? updater({ from: filterFrom, to: filterTo }) : updater;
          dispatch(setDateRange({ range: 'custom', from: next?.from || '', to: next?.to || '' }));
        },
      }}
    >
      <Routes>
        <Route path="login" element={<A01Login />} />
        <Route path="session-expired" element={<A17SessionExpired />} />
        <Route path="dashboard" element={<A02Dashboard />} />
        <Route path="dues" element={<A08Dues />} />
        <Route path="qr-verify" element={<A18QrVerify />} />
        <Route path="record-payment" element={<A09RecordPayment />} />
        <Route path="receipts" element={<A10Receipts />} />
        <Route path="collections" element={<A11Collections />} />
        <Route path="fee-slabs" element={<A07FeeSlabs />} />
        <Route path="slabs" element={<A07FeeSlabs />} />
        <Route path="enquiries" element={<A03Enquiries />} />
        <Route path="enquiry/*" element={<A29EnquiryDetail />} />
        <Route path="intake/*" element={<A19Intake />} />
        <Route path="guests" element={<A34GuestUsers />} />
        <Route path="students" element={<A05Students />} />
        <Route path="student/*" element={<A06Student360 />} />
        <Route path="admit" element={<A04StudentForm mode="admit" />} />
        <Route path="student-edit/*" element={<A04StudentForm mode="edit" />} />
        <Route path="appointments" element={<A24Appointments />} />
        <Route path="timetable" element={<A25Timetable />} />
        <Route path="booking-settings" element={<A23BookingSettings />} />
        <Route path="holidays" element={<A32Holidays />} />
        <Route path="attendance" element={<A12AttendanceReport />} />
        <Route path="teachers" element={<A31Teachers />} />
        <Route path="staff" element={<A15StaffRoles />} />
        <Route path="staff-360/*" element={<A30StaffDetail />} />
        <Route path="staff-attendance" element={<A26StaffAttendance />} />
        <Route path="leave-requests" element={<A27LeaveRequests />} />
        <Route path="leave-policy" element={<A28LeavePolicy />} />
        <Route path="therapy-types" element={<A13TherapyTypes />} />
        <Route path="videos" element={<A22Videos />} />
        <Route path="messages" element={<A35Messages />} />
        <Route path="settings" element={<A16Settings />} />
        <Route path="*" element={<Navigate to={accessToken ? 'dashboard' : 'login'} replace />} />
      </Routes>
    </PanelLayout>
  );
}
