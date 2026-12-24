import { useSelector } from 'react-redux';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from './shared/layout/AdminLayout.jsx';
import A01Login from './features/access/screens/A01Login.jsx';
import A02Dashboard from './features/dashboard/screens/A02Dashboard.jsx';

function RequireAuth({ children }) {
  const user = useSelector((st) => st.auth.user);
  const token = useSelector((st) => st.auth.accessToken);
  if (!user && !token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function ComingInNextPart({ title }) {
  return (
    <div
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 24,
        color: 'var(--text-secondary)',
      }}
    >
      <strong style={{ color: 'var(--text-primary)' }}>{title}</strong> — scheduled in the next part of Phase 3.
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/admin">
      <Routes>
        <Route path="/login" element={<A01Login />} />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <AdminLayout title="Dashboard">
                <A02Dashboard />
              </AdminLayout>
            </RequireAuth>
          }
        />
        <Route
          path="/:section"
          element={
            <RequireAuth>
              <AdminLayout title="Admin">
                <ComingInNextPart title="Module" />
              </AdminLayout>
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
