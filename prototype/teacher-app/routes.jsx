import { Navigate, Route, Routes } from 'react-router-dom';
import TeacherShell from './layout/TeacherShell';
import screens from './screens';

export default function TeacherApp() {
  return (
    <Routes>
      {screens.map(({ Component, meta }) => (
        <Route key={meta.id} path={`${meta.path}/*`} element={<TeacherShell key={meta.id} meta={meta}><Component /></TeacherShell>} />
      ))}
      <Route path="*" element={<Navigate to="splash" replace />} />
    </Routes>
  );
}
