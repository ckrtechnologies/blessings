import { useMemo } from 'react';
import usePreset from '@shared/hooks/usePreset';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';

const WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function useTherapist() {
  const { therapistId: presetThId } = usePreset();
  const {
    therapists,
    students,
    timetables,
    specialities,
    intakes,
    attendanceLogs,
    staffLoginLogs,
    leaveRequests,
    activeTeacherId,
    setActiveTeacherId,
    checkInSession,
    checkOutSession,
    markSessionAbsent,
    staffLogin,
    staffLogout,
    addLeaveRequest,
  } = useProtoStore();

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayDayName = WEEKDAYS_FULL[new Date().getDay()];

  const me = useMemo(() => {
    const list = therapists || [];
    const found =
      (activeTeacherId && list.find((t) => t.id === activeTeacherId)) ||
      (presetThId && list.find((t) => t.id === presetThId)) ||
      list[0] ||
      null;
    if (!found) {
      return {
        id: '',
        avatar: 'th1',
        name: 'No Teacher Added',
        speciality: 'Create a teacher in Admin / Front Desk',
        phone: '—',
        email: '',
        status: 'Inactive',
        since: '—',
        hoursMonth: 0,
        isPlaceholder: true,
      };
    }
    const spec = found.specialities?.length ? found.specialities.join(', ') : (found.speciality || 'Therapist');
    const hrs = (attendanceLogs || [])
      .filter((l) => l.therapistId === found.id && l.status === 'Present')
      .reduce((sum, l) => sum + (Number(l.durationHrs ?? l.hours) || 0), 0);
    return {
      ...found,
      speciality: spec,
      since: found.joiningDate || found.since || '2026',
      hoursMonth: Math.round(hrs * 10) / 10,
      isPlaceholder: false,
    };
  }, [therapists, activeTeacherId, presetThId, attendanceLogs]);

  const therapyName = (id) => (specialities.find((sp) => sp.id === id) || {}).name || id;

  const myStudents = useMemo(() => {
    if (!me.id) return [];
    return (students || [])
      .filter((s) => s.status !== 'Discharged' && (s.therapies || []).some((t) => t.th === me.id))
      .map((s) => {
        const mine = (s.therapies || [])
          .filter((t) => t.th === me.id)
          .map((t) => ({ id: t.t, name: therapyName(t.t) }));
        const att = (attendanceLogs || [])
          .filter((l) => l.studentId === s.id && l.therapistId === me.id)
          .map((l) => ({
            id: l.id,
            sessionId: l.sessionId,
            date: l.date,
            status: l.status === 'Present' || l.status === 'Checked In' ? 'Attended' : l.status,
            hours: Number(l.durationHrs ?? l.hours) || 0,
            therapy: therapyName(l.therapy),
          }));
        const done = att.filter((a) => a.status === 'Attended').reduce((n, a) => n + a.hours, 0);
        const todayMarked = (attendanceLogs || []).some((l) => l.studentId === s.id && l.therapistId === me.id && l.date === todayIso);
        const intake = (s.enquiryId && intakes[s.enquiryId]) || {};
        return {
          ...s,
          mine,
          att,
          done: Math.round(done * 10) / 10,
          plan: Math.max(1, (Number(s.hours) || 1) * 24),
          today: todayMarked ? 'Marked' : 'Pending',
          intake,
        };
      });
  }, [me.id, students, specialities, attendanceLogs, intakes, todayIso]);

  const todaySessions = useMemo(() => {
    if (!me.id) return [];
    const out = [];
    for (const st of students || []) {
      if (st.status !== 'Active') continue;
      for (const d of timetables[st.id] || []) {
        for (const x of d.sessions || []) {
          if (x.therapist !== me.id) continue;
          const matchesToday = x.date ? x.date === todayIso : d.day === todayDayName;
          if (!matchesToday) continue;
          const sessionId = x.id || `${st.id}-${x.date || d.day}-${x.start}`;
          const logEntry = (attendanceLogs || []).find((l) => l.sessionId === sessionId && l.date === todayIso);
          out.push({
            ...x,
            sessionId,
            child: st.id,
            student: st,
            day: d.day,
            date: x.date || todayIso,
            therapyName: therapyName(x.therapy),
            marked: !!logEntry,
            attStatus: logEntry?.status || null,
          });
        }
      }
    }
    return out.sort((a, b) => (a.start || '').localeCompare(b.start || ''));
  }, [me.id, students, timetables, specialities, attendanceLogs, todayIso, todayDayName]);

  const log = useMemo(() => {
    if (!me.id) return [];
    const stMap = Object.fromEntries((students || []).map((s) => [s.id, s]));
    return (attendanceLogs || [])
      .filter((l) => l.therapistId === me.id)
      .map((l) => ({
        id: l.id,
        date: l.date,
        studentId: l.studentId,
        student: stMap[l.studentId]?.name || 'Student',
        therapy: therapyName(l.therapy),
        status: l.status === 'Present' || l.status === 'Checked In' ? 'Attended' : l.status,
        hours: Number(l.durationHrs ?? l.hours) || 0,
      }))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [me.id, students, attendanceLogs, specialities]);

  const myShiftLogs = useMemo(() => {
    if (!me.id) return [];
    return (staffLoginLogs || [])
      .filter((l) => l.staffId === me.id || (!l.staffId && l.staffName === me.name))
      .map((l) => ({
        date: l.date,
        in: l.loginAt || '',
        out: l.logoutAt || '',
        hours: l.durationHrs || 0,
        status: l.status === 'Logged Out' || l.status === 'Logged In' ? 'Present' : l.status,
      }));
  }, [me.id, me.name, staffLoginLogs]);

  const todayShift = useMemo(() => {
    if (!me.id) return null;
    return (staffLoginLogs || []).find((l) => l.date === todayIso && (l.staffId === me.id || (!l.staffId && l.staffName === me.name))) || null;
  }, [me.id, me.name, staffLoginLogs, todayIso]);

  const myLeaves = useMemo(() => {
    if (!me.id) return [];
    return (leaveRequests || []).filter((l) => l.therapistId === me.id || l.th === me.id);
  }, [me.id, leaveRequests]);

  return {
    me,
    therapists: therapists || [],
    students: myStudents,
    todaySessions,
    log,
    myShiftLogs,
    todayShift,
    myLeaves,
    todayIso,
    setActiveTeacherId,
    checkInSession,
    checkOutSession,
    markSessionAbsent,
    staffLogin,
    staffLogout,
    addLeaveRequest,
  };
}
