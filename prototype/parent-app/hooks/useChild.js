import { useMemo } from 'react';
import usePreset from '@shared/hooks/usePreset';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { WEEKDAYS } from '@shared/mocks/seed';

const WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function useChild() {
  const { childId: presetChildId } = usePreset();
  const {
    students,
    therapists,
    specialities,
    fees,
    receipts,
    qrProofs,
    attendanceLogs,
    timetables,
    intakes,
    feeSlabs,
    centreSettings,
    holidays,
    ownerAvailability,
    appointments,
    activeChildId,
    setActiveChildId,
    guestUser,
    isGuest,
    loginAsGuest,
    exitGuest,
    addEnquiry,
    bookPtmAppointment,
    submitQrProof,
    recordOfflinePayment,
  } = useProtoStore();

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayDayName = WEEKDAYS_FULL[new Date().getDay()];

  const getFreeOwnerSlots = (dateIso, kind = 'OPD') => {
    if (!dateIso) return { availableDay: false, holiday: null, freeSlots: [], bookedSlots: [] };
    const dt = new Date(`${dateIso}T00:00:00`);
    const dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()];
    const holiday = (holidays || []).find((h) => h.date === dateIso) || null;
    const isBlocked = (ownerAvailability?.blocked || []).includes(dateIso);
    const activeDays = kind === 'PTM'
      ? (ownerAvailability?.ptmDays || ownerAvailability?.days || [])
      : (ownerAvailability?.opdDays || ownerAvailability?.days || []);
    const activeSlots = kind === 'PTM'
      ? (ownerAvailability?.ptmSlots || ownerAvailability?.slots || [])
      : (ownerAvailability?.opdSlots || ownerAvailability?.slots || []);
    const availableDay = activeDays.includes(dayShort) && !isBlocked && !holiday;
    const bookedSlots = (appointments || [])
      .filter((a) => a.date === dateIso && !['Cancelled', 'No-show'].includes(a.status))
      .map((a) => a.time);
    const freeSlots = availableDay
      ? activeSlots.filter((sl) => !bookedSlots.includes(sl))
      : [];
    return { availableDay, holiday, freeSlots, bookedSlots };
  };

  const therapyName = (id) => (specialities.find((sp) => sp.id === id) || {}).name || id;
  const therapistById = (id) => (therapists || []).find((t) => t.id === id) || { id: id || '', name: 'Unassigned', speciality: '' };

  return useMemo(() => {
    const list = students || [];
    const found =
      (activeChildId && list.find((s) => s.id === activeChildId)) ||
      (presetChildId && list.find((s) => s.id === presetChildId)) ||
      list[0] ||
      null;

    if (!found) {
      return {
        child: {
          id: '',
          avatar: 'c01',
          adm: '—',
          name: 'No Student Admitted',
          age: 0,
          gender: '—',
          hours: 1,
          fee: 0,
          discount: 0,
          parent: 'Parent',
          relation: 'Parent',
          phone: '—',
          area: 'Karnal',
          since: todayIso,
          status: 'Inactive',
          therapies: [],
          isPlaceholder: true,
        },
        students: list,
        therapies: [],
        dues: [],
        totalDue: 0,
        fees: [],
        receipts: [],
        attendance: [],
        timetable: WEEKDAYS.map((day) => ({ day, sessions: [] })),
        todaySessions: [],
        qr: [],
        intake: { diagnosis: '—', weight: '—', height: '—', yes: [], medicines: 'None', alerts: [], declaration: { date: todayIso, time: '—', via: 'Centre' } },
        summary: { days: 0, attended: 0, absent: 0, cancelled: 0, hoursDone: 0, hoursPlan: 0 },
        upi: { id: centreSettings?.upiId || 'blessings.karnal@okaxis', name: centreSettings?.name || 'Blessings' },
        todayIso,
        appointments: appointments || [],
        ownerAvailability,
        getFreeOwnerSlots,
        guestUser,
        isGuest,
        loginAsGuest,
        exitGuest,
        addEnquiry,
        bookPtmAppointment,
        setActiveChildId,
        submitQrProof,
        recordOfflinePayment,
      };
    }

    const slab = (feeSlabs || []).find((f) => f.hours === Number(found.hours)) || feeSlabs?.[0];
    const monthlyFee = slab?.fee || 11000;
    const child = {
      ...found,
      fee: monthlyFee,
      discount: Number(found.discount) || 0,
    };

    const assignedTherapies = (child.therapies || []).map((x) => ({
      id: x.t,
      name: therapyName(x.t),
      therapist: therapistById(x.th),
    }));

    const childFees = (fees || []).filter((f) => f.studentId === child.id);
    const dues = childFees
      .map((f) => {
        const net = Math.max(0, (f.amount || 0) - (f.discount || 0));
        const bal = Math.max(0, net - (f.paid || 0));
        return {
          id: f.id,
          month: f.month,
          title: f.prorataNote ? `Monthly fee (${f.prorataNote})` : 'Monthly therapy fee',
          hours: child.hours,
          due: f.dueDate,
          amount: bal,
          discount: f.discount || 0,
          status: f.dueDate && f.dueDate < todayIso ? 'Overdue' : 'Due',
        };
      })
      .filter((d) => d.amount > 0);

    const totalDue = dues.reduce((sum, d) => sum + d.amount, 0);

    const childReceipts = (receipts || [])
      .filter((r) => r.studentId === child.id)
      .map((r) => ({
        no: r.no,
        month: r.month || (r.date || todayIso).slice(0, 7),
        amount: r.amount,
        mode: r.mode,
        date: r.date,
        txn: r.ref || r.no,
        by: r.enteredBy || 'Super Admin',
      }));

    const att = (attendanceLogs || [])
      .filter((l) => l.studentId === child.id)
      .map((l) => {
        const rawHrs = Number(l.durationHrs ?? l.hours);
        const isAtt = l.status === 'Present' || l.status === 'Checked In';
        const hrs = isAtt ? (rawHrs > 0 ? rawHrs : (Number(l.hours) || Number(child.hours) || 1)) : 0;
        return {
          id: l.id,
          date: l.date,
          status: isAtt ? 'Attended' : l.status,
          hours: hrs,
          therapy: therapyName(l.therapy),
          therapistName: therapistById(l.therapistId).name,
          room: l.room || 'Room 1',
          scheduledStart: l.scheduledStart || '',
          scheduledEnd: l.scheduledEnd || '',
          checkInAt: l.checkInAt || '',
          checkOutAt: l.checkOutAt || '',
        };
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));

    const attended = att.filter((a) => a.status === 'Attended');
    const hoursDone = Math.round(attended.reduce((n, a) => n + a.hours, 0) * 10) / 10;

    const rawTt = timetables?.[child.id] || WEEKDAYS.map((day) => ({ day, sessions: [] }));
    const timetable = rawTt.map((d) => ({
      ...d,
      sessions: (d.sessions || []).map((x) => ({
        ...x,
        therapyName: therapyName(x.therapy),
        therapistObj: therapistById(x.therapist),
      })),
    }));

    const todaySessions = timetable
      .flatMap((d) => (d.sessions || []).filter((x) => (x.date ? x.date === todayIso : d.day === todayDayName)))
      .sort((a, b) => (a.start || '').localeCompare(b.start || ''));

    const childQr = (qrProofs || []).filter((q) => q.studentId === child.id || q.child === child.id);

    const savedIntake = (child.enquiryId && intakes?.[child.enquiryId]) || {};
    const intake = {
      diagnosis: child.concern || savedIntake.diagnosis || '—',
      weight: child.weight ? `${child.weight} kg` : (savedIntake.weight ? `${savedIntake.weight} kg` : '—'),
      height: child.height ? `${child.height} cm` : (savedIntake.height ? `${savedIntake.height} cm` : '—'),
      yes: child.conditions || savedIntake.conditions || [],
      medicines: child.medicines || savedIntake.medicines || 'None',
      alerts: child.alerts || [],
      declaration: { date: child.since || todayIso, time: '10:00 am', via: 'Centre Admission' },
    };

    return {
      child,
      students: list,
      therapies: assignedTherapies,
      dues,
      totalDue,
      fees: childFees,
      receipts: childReceipts,
      attendance: att,
      timetable,
      todaySessions,
      qr: childQr,
      intake,
      summary: {
        days: att.length,
        attended: attended.length,
        absent: att.filter((a) => a.status === 'Absent').length,
        cancelled: att.filter((a) => a.status === 'Cancelled').length,
        hoursDone,
        hoursPlan: Math.max(1, att.length * (Number(child.hours) || 1)),
      },
      upi: { id: centreSettings?.upiId || 'blessings.karnal@okaxis', name: centreSettings?.name || 'Blessings' },
      todayIso,
      appointments: appointments || [],
      ownerAvailability,
      getFreeOwnerSlots,
      guestUser,
      isGuest,
      loginAsGuest,
      exitGuest,
      addEnquiry,
      bookPtmAppointment,
      setActiveChildId,
      submitQrProof,
      recordOfflinePayment,
    };
  }, [
    students,
    therapists,
    specialities,
    fees,
    receipts,
    qrProofs,
    attendanceLogs,
    timetables,
    intakes,
    feeSlabs,
    centreSettings,
    holidays,
    ownerAvailability,
    appointments,
    activeChildId,
    presetChildId,
    guestUser,
    isGuest,
    todayIso,
    todayDayName,
    loginAsGuest,
    exitGuest,
    addEnquiry,
    bookPtmAppointment,
    setActiveChildId,
    submitQrProof,
    recordOfflinePayment,
  ]);
}
