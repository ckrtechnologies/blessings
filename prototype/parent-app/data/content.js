import { studentById, therapistById, therapyName, duesFor, receiptsFor, attendanceFor, centre, roadmap, goalsFor, sessionNotes, qrPayments, upi, intakeFor, INTAKE_CONDITIONS, videos, videoTopics, timetableFor, parentNotifications, WEEKDAYS } from '@shared/mocks/seed';

export { upi, INTAKE_CONDITIONS, videos, videoTopics, parentNotifications, WEEKDAYS };

export { centre, roadmap };
export const appInfo = { name: 'Blessings Parent', version: 'Parent App v1.5 · Prototype', support: centre.phoneDisplay };

// Everything the parent app shows for one child (one child per login).
export const childBundle = (childId) => {
  const c = studentById(childId);
  const therapies = c.therapies.map((x) => ({ id: x.t, name: therapyName(x.t), therapist: therapistById(x.th) }));
  const att = attendanceFor(c.id, c.hours);
  const attended = att.filter((a) => a.status === 'Attended');
  const hoursDone = attended.reduce((n, a) => n + a.hours, 0);
  return {
    child: c, therapies,
    dues: duesFor(c),
    totalDue: duesFor(c).reduce((n, d) => n + d.amount, 0),
    receipts: c.dues > 0 && c.overdueDays > 30 ? receiptsFor(c.id, c.fee - c.discount).slice(2) : receiptsFor(c.id, c.fee - c.discount),
    attendance: att,
    goals: goalsFor(c),
    timetable: timetableFor(c).map((d) => ({ ...d, sessions: d.sessions.map((x) => ({ ...x, therapyName: therapyName(x.therapy), therapistObj: therapistById(x.therapist) })) })),
    notes: sessionNotes.map((n) => ({ ...n, therapist: therapistById(n.th) })),
    qr: qrPayments.filter((x) => x.child === 'c01').map((x) => ({ ...x, child: c.id })),
    intake: intakeFor({ ...c, date: c.since }),
    recommended: videos.filter((v) => v.recommendedFor.includes(c.id)),
    summary: { days: att.length, attended: attended.length, absent: att.filter((a) => a.status === 'Absent').length, cancelled: att.filter((a) => a.status === 'Cancelled').length, hoursDone, hoursPlan: att.length * c.hours },
  };
};
