import { useSelector } from 'react-redux';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from './shared/layout/AdminLayout.jsx';
import A01Login from './features/access/screens/A01Login.jsx';
import A02Dashboard from './features/dashboard/screens/A02Dashboard.jsx';
import A05Students from './features/students/screens/A05Students.jsx';
import A06StudentDetail from './features/students/screens/A06StudentDetail.jsx';
import A04NewAdmission from './features/students/screens/A04NewAdmission.jsx';
import A34GuestUsers from './features/students/screens/A34GuestUsers.jsx';
import A03Enquiries from './features/admissions/screens/A03Enquiries.jsx';
import A29EnquiryDetail from './features/admissions/screens/A29EnquiryDetail.jsx';
import A19Intake from './features/admissions/screens/A19Intake.jsx';
import A24Appointments from './features/appointments/screens/A24Appointments.jsx';
import A23BookingSettings from './features/appointments/screens/A23BookingSettings.jsx';
import A32Holidays from './features/appointments/screens/A32Holidays.jsx';
import A25Timetable from './features/sessions/screens/A25Timetable.jsx';
import A12AttendanceReport from './features/sessions/screens/A12AttendanceReport.jsx';
import A08Dues from './features/finance/screens/A08Dues.jsx';
import A18QrVerify from './features/finance/screens/A18QrVerify.jsx';
import A09RecordPayment from './features/finance/screens/A09RecordPayment.jsx';
import A10Receipts from './features/finance/screens/A10Receipts.jsx';
import A11Collections from './features/finance/screens/A11Collections.jsx';
import A07FeeSlabs from './features/finance/screens/A07FeeSlabs.jsx';
import A31Teachers from './features/staff/screens/A31Teachers.jsx';
import A15StaffRoles from './features/staff/screens/A15StaffRoles.jsx';
import A26StaffAttendance from './features/staff/screens/A26StaffAttendance.jsx';
import A27LeaveRequests from './features/staff/screens/A27LeaveRequests.jsx';
import A28LeavePolicy from './features/staff/screens/A28LeavePolicy.jsx';
import A13TherapyTypes from './features/staff/screens/A13TherapyTypes.jsx';
import A22Videos from './features/staff/screens/A22Videos.jsx';
import A16Settings from './features/staff/screens/A16Settings.jsx';

function RequireAuth({ children }) {
  const user = useSelector((st) => st.auth.user);
  const token = useSelector((st) => st.auth.accessToken);
  if (!user && !token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

const wrap = (title, node) => (
  <RequireAuth>
    <AdminLayout title={title}>{node}</AdminLayout>
  </RequireAuth>
);

export default function App() {
  return (
    <BrowserRouter basename="/admin">
      <Routes>
        <Route path="/login" element={<A01Login />} />
        <Route path="/dashboard" element={wrap('Dashboard', <A02Dashboard />)} />
        <Route path="/students" element={wrap('Students', <A05Students />)} />
        <Route path="/students/:id" element={wrap('Students', <A06StudentDetail />)} />
        <Route path="/admit" element={wrap('Students', <A04NewAdmission />)} />
        <Route path="/guests" element={wrap('Guests', <A34GuestUsers />)} />
        <Route path="/enquiries" element={wrap('Enquiries', <A03Enquiries />)} />
        <Route path="/enquiries/:id" element={wrap('Enquiries', <A29EnquiryDetail />)} />
        <Route path="/intake/:id" element={wrap('Enquiries', <A19Intake />)} />
        <Route path="/appointments" element={wrap('OPD', <A24Appointments />)} />
        <Route path="/availability" element={wrap('Availability', <A23BookingSettings />)} />
        <Route path="/holidays" element={wrap('Holidays', <A32Holidays />)} />
        <Route path="/timetable" element={wrap('Sessions', <A25Timetable />)} />
        <Route path="/attendance" element={wrap('Attendance', <A12AttendanceReport />)} />
        <Route path="/dues" element={wrap('Dues', <A08Dues />)} />
        <Route path="/qr-verify" element={wrap('Verify', <A18QrVerify />)} />
        <Route path="/record-payment" element={wrap('Payments', <A09RecordPayment />)} />
        <Route path="/receipts" element={wrap('Receipts', <A10Receipts />)} />
        <Route path="/collections" element={wrap('Collections', <A11Collections />)} />
        <Route path="/fee-slabs" element={wrap('Slabs', <A07FeeSlabs />)} />
        <Route path="/teachers" element={wrap('Teachers', <A31Teachers />)} />
        <Route path="/users" element={wrap('Users', <A15StaffRoles />)} />
        <Route path="/staff-shifts" element={wrap('Shifts', <A26StaffAttendance />)} />
        <Route path="/leave-requests" element={wrap('Leaves', <A27LeaveRequests />)} />
        <Route path="/leave-policy" element={wrap('Policy', <A28LeavePolicy />)} />
        <Route path="/therapy-types" element={wrap('Specialities', <A13TherapyTypes />)} />
        <Route path="/videos" element={wrap('Videos', <A22Videos />)} />
        <Route path="/settings" element={wrap('Settings', <A16Settings />)} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
