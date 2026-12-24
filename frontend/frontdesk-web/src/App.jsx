import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Provider, useSelector } from 'react-redux';
import { store } from './shared/store/store';
import DeskShell from './shared/layout/DeskShell';
import FD01Login from './features/access/FD01Login';
import FD00Overview from './features/overview/FD00Overview';
import FD03Enquiries from './features/enquiries/FD03Enquiries';
import FD14EnquiryDetail from './features/enquiries/FD14EnquiryDetail';
import FD12Intake from './features/enquiries/FD12Intake';
import PublicIntakePage from './features/enquiries/PublicIntakePage';
import { FD07Appointments } from './features/appointments/FD07Appointments';
import { FD09Sessions } from './features/sessions/FD09Sessions';
import { FD02Students } from './features/students/FD02Students';
import { FD04Student360 } from './features/students/FD04Student360';
import { FD13Allocations } from './features/students/FD13Allocations';
import { FD24GuestUsers } from './features/students/FD24GuestUsers';
import { FD22Attendance } from './features/overview/FD22Attendance';
import { FD16Teachers } from './features/masters/FD16Teachers';
import { FD23MyShifts } from './features/masters/FD23MyShifts';
import { FD10FeeSlabs, FD17Rooms, FD18Specialities } from './features/masters/FDMasters';

function RequireDeskAuth({ title, children }) {
  const token = useSelector((s) => s.auth.accessToken);
  if (!token) return <Navigate to="/login" replace />;
  return <DeskShell title={title}>{children}</DeskShell>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<FD01Login />} />
      <Route path="/q/:token" element={<PublicIntakePage />} />
      <Route path="/" element={<RequireDeskAuth title="Overview"><FD00Overview /></RequireDeskAuth>} />
      <Route path="/enquiries" element={<RequireDeskAuth title="Enquiries"><FD03Enquiries /></RequireDeskAuth>} />
      <Route path="/enquiries/:id" element={<RequireDeskAuth title="Enquiry Detail"><FD14EnquiryDetail /></RequireDeskAuth>} />
      <Route path="/enquiries/:id/intake" element={<RequireDeskAuth title="Paper Intake"><FD12Intake /></RequireDeskAuth>} />
      <Route path="/attendance" element={<RequireDeskAuth title="Attendance"><FD22Attendance /></RequireDeskAuth>} />
      <Route path="/appointments" element={<RequireDeskAuth title="OPD & PTM"><FD07Appointments /></RequireDeskAuth>} />
      <Route path="/sessions" element={<RequireDeskAuth title="Sessions"><FD09Sessions /></RequireDeskAuth>} />
      <Route path="/students" element={<RequireDeskAuth title="Students"><FD02Students /></RequireDeskAuth>} />
      <Route path="/students/:id" element={<RequireDeskAuth title="Student 360"><FD04Student360 /></RequireDeskAuth>} />
      <Route path="/allocations" element={<RequireDeskAuth title="Allocations"><FD13Allocations /></RequireDeskAuth>} />
      <Route path="/guests" element={<RequireDeskAuth title="Guests"><FD24GuestUsers /></RequireDeskAuth>} />
      <Route path="/teachers" element={<RequireDeskAuth title="Teachers"><FD16Teachers /></RequireDeskAuth>} />
      <Route path="/rooms" element={<RequireDeskAuth title="Rooms"><FD17Rooms /></RequireDeskAuth>} />
      <Route path="/specialities" element={<RequireDeskAuth title="Specialities"><FD18Specialities /></RequireDeskAuth>} />
      <Route path="/fee-slabs" element={<RequireDeskAuth title="Slabs"><FD10FeeSlabs /></RequireDeskAuth>} />
      <Route path="/shifts" element={<RequireDeskAuth title="Shifts"><FD23MyShifts /></RequireDeskAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <Provider store={store}>
      <BrowserRouter basename="/frontdesk">
        <AppRoutes />
      </BrowserRouter>
    </Provider>
  );
}

export default App;
