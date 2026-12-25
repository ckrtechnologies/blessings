// Screen registry in flow order (sidebar order = prev/next order). One screen per file.
import FD01Login, { meta as m01 } from './features/access/screens/FD01Login';
import FD25Profile, { meta as m25 } from './features/access/screens/FD25Profile';
import FD00Overview, { meta as m00 } from './features/overview/screens/FD00Overview';
import FD22Attendance, { meta as m22 } from './features/overview/screens/FD22Attendance';
import FD23StaffLogins, { meta as m23 } from './features/overview/screens/FD23StaffLogins';
import FD03Enquiries, { meta as m03 } from './features/enquiries/screens/FD03Enquiries';
import FD14EnquiryDetail, { meta as m14 } from './features/enquiries/screens/FD14EnquiryDetail';
import FD12Intake, { meta as m12 } from './features/enquiries/screens/FD12Intake';
import FD07Appointments, { meta as m07 } from './features/appointments/screens/FD07Appointments';
import FD02Students, { meta as m02 } from './features/students/screens/FD02Students';
import FD15Admission, { meta as m15 } from './features/students/screens/FD15Admission';
const m15Edit = { ...m15, id: 'FD-19', title: 'Edit Student', path: 'student-edit' };
import FD04Student360, { meta as m04 } from './features/students/screens/FD04Student360';
import FD13Allocations, { meta as m13 } from './features/students/screens/FD13Allocations';
import FD24GuestUsers, { meta as m24 } from './features/students/screens/FD24GuestUsers';
import FD16Teachers, { meta as m16 } from './features/staff/screens/FD16Teachers';
import FD26Teacher360, { meta as m26 } from './features/staff/screens/FD26Teacher360';
import FD20TeacherForm, { meta as m20 } from './features/staff/screens/FD20TeacherForm';
const m20Edit = { ...m20, id: 'FD-21', title: 'Edit Teacher', path: 'teacher-edit' };
import FD17Rooms, { meta as m17 } from './features/staff/screens/FD17Rooms';
import FD18Specialities, { meta as m18 } from './features/staff/screens/FD18Specialities';
import FD09Sessions, { meta as m09 } from './features/sessions/screens/FD09Sessions';
import FD10FeeStructure, { meta as m10 } from './features/fees/screens/FD10FeeStructure';
import FD27Messages, { meta as m27 } from './features/messages/screens/FD27Messages';

export default [
  [FD01Login, m01], [FD25Profile, m25], [FD00Overview, m00], [FD27Messages, m27], [FD22Attendance, m22], [FD23StaffLogins, m23], [FD03Enquiries, m03], [FD14EnquiryDetail, m14], [FD12Intake, m12], [FD07Appointments, m07],
  [FD02Students, m02], [FD15Admission, m15], [FD15Admission, m15Edit], [FD04Student360, m04], [FD24GuestUsers, m24], [FD16Teachers, m16], [FD26Teacher360, m26], [FD20TeacherForm, m20], [FD20TeacherForm, m20Edit], [FD17Rooms, m17], [FD18Specialities, m18], [FD13Allocations, m13], [FD09Sessions, m09],
  [FD10FeeStructure, m10],
].map(([Component, meta]) => ({ Component, meta }));
