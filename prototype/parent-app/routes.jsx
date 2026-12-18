import { Navigate, Route, Routes } from 'react-router-dom';
import ParentShell from './layout/ParentShell';
import screens from './screens';

// Domain root: router only. Each screen is wrapped in the shell its meta asks for.
export default function ParentApp() {
  return (
    <Routes>
      {screens.map(({ Component, meta }) => (
        <Route key={meta.id} path={`${meta.path}/*`} element={<ParentShell key={meta.id} meta={meta}><Component /></ParentShell>} />
      ))}
      <Route path="*" element={<Navigate to="splash" replace />} />
    </Routes>
  );
}
