import { students, therapistById, therapyName, attendanceFor, roadmap, goalsFor, goalLibrary, ratingScale, appointments, appointmentTypes, studentById, todaySessionsFor, leavePolicy, leaveTaken, leaveRequests, leaveTypeName, myAttendanceDays, videos, videoTopics, intakeFor } from '@shared/mocks/seed';
export { intakeFor };
export { therapyName, todaySessionsFor, leavePolicy, leaveTaken, leaveRequests, leaveTypeName, myAttendanceDays, videos, videoTopics };
export { goalsFor, goalLibrary, ratingScale, appointmentTypes, studentById };

// Parent meetings booked with a therapist (therapist meetings for their own children).
export const myMeetings = (thId) => appointments.filter((a) => a.type === 'meet' && students.find((s) => s.id === a.child)?.therapies.some((t) => t.th === thId));
export { roadmap };

// Students assigned to one therapist (only active / paused children appear).
export const myStudents = (thId) => students
  .filter((s) => s.status !== 'Discharged' && s.therapies.some((t) => t.th === thId))
  .map((s) => {
    const mine = s.therapies.filter((t) => t.th === thId).map((t) => ({ id: t.t, name: therapyName(t.t) }));
    const att = attendanceFor(s.id, s.hours);
    const done = att.filter((a) => a.status === 'Attended').reduce((n, a) => n + a.hours, 0);
    const today = (Number(s.id.slice(1)) % 4 === 0) ? 'Marked' : 'Pending';
    return { ...s, mine, att, done, plan: att.length * s.hours, today };
  });

export const sessionLog = (thId) => myStudents(thId).flatMap((s) => s.att.slice(-6).map((a) => ({ ...a, student: s.name, studentId: s.id, therapy: s.mine[0].name }))).sort((a, b) => (a.date < b.date ? 1 : -1));

export const leaves = [
  { id: 'L-07', from: '2026-12-24', to: '2026-12-26', days: 3, reason: 'Family function', status: 'Pending' },
  { id: 'L-06', from: '2026-11-12', to: '2026-11-12', days: 1, reason: 'Medical appointment', status: 'Approved' },
  { id: 'L-05', from: '2026-10-20', to: '2026-10-21', days: 2, reason: 'Diwali', status: 'Approved' },
  { id: 'L-04', from: '2026-09-08', to: '2026-09-08', days: 1, reason: 'Personal work', status: 'Approved' },
  { id: 'L-03', from: '2026-08-15', to: '2026-08-15', days: 1, reason: 'Travel', status: 'Rejected' },
  { id: 'L-02', from: '2026-07-03', to: '2026-07-04', days: 2, reason: 'Workshop (RCI CRE)', status: 'Approved' },
];
export { therapistById };
