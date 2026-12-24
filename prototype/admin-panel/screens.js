import A01Login, { meta as m01 } from './features/access/screens/A01Login';
import A02Dashboard, { meta as m02 } from './features/dashboard/screens/A02Dashboard';
import A03Enquiries, { meta as m03 } from './features/admissions/screens/A03Enquiries';
import A29EnquiryDetail, { meta as m29 } from './features/admissions/screens/A29EnquiryDetail';
import A19Intake, { meta as m19 } from './features/admissions/screens/A19Intake';
import A04NewAdmission, { meta as m04 } from './features/admissions/screens/A04NewAdmission';
import A05Students, { meta as m05 } from './features/students/screens/A05Students';
import A06StudentDetail, { meta as m06 } from './features/students/screens/A06StudentDetail';
import A07FeeSlabs, { meta as m07 } from './features/finance/screens/A07FeeSlabs';
import A08Dues, { meta as m08 } from './features/finance/screens/A08Dues';
import A18QrVerify, { meta as m18 } from './features/finance/screens/A18QrVerify';
import A09RecordPayment, { meta as m09 } from './features/finance/screens/A09RecordPayment';
import A10Receipts, { meta as m10 } from './features/finance/screens/A10Receipts';
import A11Collections, { meta as m11 } from './features/finance/screens/A11Collections';
import A12AttendanceReport, { meta as m12 } from './features/attendance/screens/A12AttendanceReport';
import A13TherapyTypes, { meta as m13 } from './features/setup/screens/A13TherapyTypes';
import A15StaffRoles, { meta as m15 } from './features/owner/screens/A15StaffRoles';
import A30StaffDetail, { meta as m30 } from './features/owner/screens/A30StaffDetail';
import A16Settings, { meta as m16 } from './features/owner/screens/A16Settings';
import A17NoAccess, { meta as m17 } from './features/access/screens/A17NoAccess';
import A22Videos, { meta as m22 } from './features/learn/screens/A22Videos';
import A23BookingSettings, { meta as m23 } from './features/appointments/screens/A23BookingSettings';
import A24Appointments, { meta as m24 } from './features/appointments/screens/A24Appointments';
import A25Timetable, { meta as m25 } from './features/sessions/screens/A25Timetable';
import A26StaffAttendance, { meta as m26 } from './features/staff/screens/A26StaffAttendance';
import A27LeaveRequests, { meta as m27 } from './features/staff/screens/A27LeaveRequests';
import A28LeavePolicy, { meta as m28 } from './features/staff/screens/A28LeavePolicy';
import A31Teachers, { meta as m31 } from './features/staff/screens/A31Teachers';
import A32Holidays, { meta as m32 } from './features/appointments/screens/A32Holidays';
import A34GuestUsers, { meta as m34 } from './features/students/screens/A34GuestUsers';

const m04Edit = { ...m04, id: 'A-33', title: 'Edit Student', path: 'student-edit', navId: 'A-05' };

export default [[A01Login, m01], [A02Dashboard, m02], [A05Students, m05], [A03Enquiries, m03], [A34GuestUsers, m34], [A29EnquiryDetail, m29], [A19Intake, m19], [A04NewAdmission, m04], [A04NewAdmission, m04Edit], [A06StudentDetail, m06],
  [A25Timetable, m25], [A12AttendanceReport, m12], [A08Dues, m08], [A18QrVerify, m18], [A09RecordPayment, m09], [A10Receipts, m10], [A11Collections, m11], [A07FeeSlabs, m07],
  [A24Appointments, m24], [A23BookingSettings, m23], [A32Holidays, m32], [A22Videos, m22], [A31Teachers, m31], [A26StaffAttendance, m26], [A27LeaveRequests, m27], [A28LeavePolicy, m28], [A13TherapyTypes, m13], [A15StaffRoles, m15], [A30StaffDetail, m30], [A16Settings, m16], [A17NoAccess, m17]]
  .map(([Component, meta]) => ({ Component, meta }));
