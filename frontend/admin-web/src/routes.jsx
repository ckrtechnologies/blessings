import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  IconCalendarEvent,
  IconCash,
  IconClock,
  IconCoinRupee,
  IconFileInvoice,
  IconLayoutDashboard,
  IconQrcode,
  IconReceipt,
  IconReportAnalytics,
  IconSettings,
  IconUsers,
} from '@tabler/icons-react';
import PanelLayout from '@shared/layout/PanelLayout';
import { logout, setCredentials } from './store/authSlice';
import { setDateRange } from './store/filtersSlice';
import { useLogoutApiMutation, useRefreshSessionMutation } from './store/adminApi';
import useGo from './hooks/useGo';
import A01Login from './features/access/screens/A01Login';
import A17SessionExpired from './features/access/screens/A17SessionExpired';
import A02Dashboard from './features/dashboard/screens/A02Dashboard';
import A08Dues from './features/finance/screens/A08Dues';
import A18QrVerify from './features/finance/screens/A18QrVerify';
import A09RecordPayment from './features/finance/screens/A09RecordPayment';
import A10Receipts from './features/finance/screens/A10Receipts';
import A11Collections from './features/finance/screens/A11Collections';
import A07FeeSlabs from './features/finance/screens/A07FeeSlabs';

const GROUPS = [
  {
    label: 'OVERVIEW',
    items: [{ id: 'A-02', label: 'Dashboard', path: 'dashboard', icon: IconLayoutDashboard }],
  },
  {
    label: 'FINANCE',
    items: [
      { id: 'A-08', label: 'Dues', path: 'dues', icon: IconCoinRupee },
      { id: 'A-18', label: 'Verify', path: 'qr-verify', icon: IconQrcode },
      { id: 'A-09', label: 'Payments', path: 'record-payment', icon: IconCash },
      { id: 'A-10', label: 'Receipts', path: 'receipts', icon: IconReceipt },
      { id: 'A-11', label: 'Collections', path: 'collections', icon: IconReportAnalytics },
      { id: 'A-07', label: 'Slabs', path: 'slabs', icon: IconFileInvoice },
    ],
  },
  {
    label: 'OPERATIONS',
    items: [
      { id: 'A-05', label: 'Students', path: 'students', icon: IconUsers },
      { id: 'A-25', label: 'Sessions', path: 'sessions', icon: IconCalendarEvent },
      { id: 'A-26', label: 'Shifts', path: 'shifts', icon: IconClock },
      { id: 'A-16', label: 'Settings', path: 'settings', icon: IconSettings },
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

export default function AdminPanel() {
  const { pathname } = useLocation();
  const go = useGo();
  const dispatch = useDispatch();
  const { accessToken, refreshToken, user } = useSelector((s) => s.auth);
  const dateRange = useSelector((s) => s.filters.dateRange);
  const [refreshSession] = useRefreshSessionMutation();
  const [logoutApi] = useLogoutApiMutation();
  const [bootstrapping, setBootstrapping] = useState(() => !accessToken && !!refreshToken);

  useEffect(() => {
    let active = true;
    if (!accessToken && refreshToken) {
      refreshSession({ refreshToken })
        .unwrap()
        .then((payload) => {
          if (!active) return;
          dispatch(
            setCredentials({
              accessToken: payload.accessToken,
              refreshToken: payload.refreshToken ?? refreshToken,
              user: payload.user,
            })
          );
        })
        .catch(() => {
          if (active) dispatch(logout());
        })
        .finally(() => {
          if (active) setBootstrapping(false);
        });
    } else {
      setBootstrapping(false);
    }
    return () => {
      active = false;
    };
  }, [accessToken, refreshToken, refreshSession, dispatch]);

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

  const activeItem = GROUPS.flatMap((g) => g.items).find((it) => it.path === seg) || GROUPS[0].items[0];

  const handleLogout = async () => {
    try {
      if (refreshToken) await logoutApi({ refreshToken }).unwrap();
    } catch {
      // ignore logout network errors
    }
    dispatch(logout());
    go('login');
  };

  return (
    <PanelLayout
      domainId="admin-panel"
      label="SUPER ADMIN"
      title={activeItem.label}
      groups={GROUPS}
      active={activeItem.id}
      bare={isPublic}
      user={{ name: user?.name || 'Maninder Kaur', role: user?.role === 'super_admin' ? 'Super Admin' : (user?.role || 'Admin'), avatar: 'owner' }}
      searchHint="Search student, receipt, enquiry or staff…"
      onGo={go}
      onLogout={handleLogout}
      dateControl={{
        value: dateRange,
        onChange: (val) => dispatch(setDateRange(val)),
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
        <Route path="slabs" element={<A07FeeSlabs />} />
        {GROUPS.flatMap((g) => g.items)
          .filter((it) => !['dashboard', 'dues', 'qr-verify', 'record-payment', 'receipts', 'collections', 'slabs'].includes(it.path))
          .map((it) => (
            <Route key={it.id} path={`${it.path}/*`} element={<NextPhaseNotice title={it.label} />} />
          ))}
        <Route path="*" element={<Navigate to={accessToken ? 'dashboard' : 'login'} replace />} />
      </Routes>
    </PanelLayout>
  );
}
