import { Navigate, Route, Routes } from 'react-router-dom';
import DeskShell from './layout/DeskShell';
import screens from './screens';

// Domain root: router only.
export default function FrontDeskPanel() {
  return (
    <Routes>
      {screens.map(({ Component, meta }) => (
        <Route key={meta.id} path={`${meta.path}/*`} element={<DeskShell key={meta.id} meta={meta}><Component /></DeskShell>} />
      ))}
      <Route path="*" element={<Navigate to="login" replace />} />
    </Routes>
  );
}
