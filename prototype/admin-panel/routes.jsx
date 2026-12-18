import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AdminShell from './layout/AdminShell';
import screens from './screens';

// Domain root: persistent shell so only the center panel updates on navigation.
export default function SuperAdminPanel() {
  const { pathname } = useLocation();
  const rel = pathname.replace(/^\/admin-panel\/?/, '').split('/')[0];
  const activeMeta = screens.find((s) => s.meta.path === rel)?.meta || screens[1].meta;

  return (
    <AdminShell meta={activeMeta}>
      <Routes>
        {screens.map(({ Component, meta }) => (
          <Route key={meta.id} path={`${meta.path}/*`} element={<Component />} />
        ))}
        <Route path="*" element={<Navigate to="login" replace />} />
      </Routes>
    </AdminShell>
  );
}
