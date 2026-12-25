import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { logout as logoutAction, setCredentials } from '../../store/authSlice';
import {
  useAddEnquiryInteractionMutation,
  useAdmitStudentMutation,
  useBookEnquiryAppointmentMutation,
  useBookPtmAppointmentMutation,
  useCreateEnquiryMutation,
  useCreateRoomMutation,
  useCreateTherapyTypeMutation,
  useCreateTimetableSlotsMutation,
  useCreateUserMutation,
  useGetAppointmentsQuery,
  useGetEnquiriesQuery,
  useGetFeeSlabsQuery,
  useGetGuestUsersQuery,
  useGetHolidaysQuery,
  useGetMyAttendanceQuery,
  useGetRoomsQuery,
  useGetSettingsQuery,
  useGetStudentsQuery,
  useGetTherapyTypesQuery,
  useGetTimetableQuery,
  useGetUsersQuery,
  useLogoutSessionMutation,
  usePatchAppointmentMutation,
  usePatchEnquiryMutation,
  usePatchRoomMutation,
  usePatchTherapyTypeMutation,
  usePatchTimetableSlotMutation,
  usePatchUserMutation,
  useRefreshSessionMutation,
  useReplaceEnrolmentsMutation,
  useStaffCheckInMutation,
  useStaffCheckOutMutation,
  useSubmitPaperIntakeMutation,
} from '../../store/deskApi';

const Ctx = createContext(null);

const DEFAULT_SLOTS_9_TO_6 = (() => {
  const out = [];
  for (let m = 9 * 60; m + 30 <= 18 * 60; m += 30) {
    let h = Math.floor(m / 60);
    const min = m % 60;
    const ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    out.push(`${h}:${String(min).padStart(2, '0')} ${ap}`);
  }
  return out;
})();

const DEFAULT_OWNER_AVAILABILITY = {
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  slots: DEFAULT_SLOTS_9_TO_6,
  opdDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  opdStart: '09:00',
  opdEnd: '18:00',
  opdStep: 30,
  opdSlots: DEFAULT_SLOTS_9_TO_6,
  ptmDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ptmStart: '09:00',
  ptmEnd: '18:00',
  ptmStep: 30,
  ptmSlots: DEFAULT_SLOTS_9_TO_6,
  mins: 30,
  blocked: [],
};

const DEFAULT_CENTRE_SETTINGS = {
  name: 'Blessings — Center for Special Education, Karnal',
  owner: 'Ms Maninder Kaur',
  phone: '+91 98120 12345',
  upiId: 'blessings.karnal@okaxis',
  receiptPrefix: 'BLS/2026-27/',
  dueDay: 1,
};

export function generateTimeSlots(start24 = '09:00', end24 = '18:00', stepMins = 30) {
  const [sh, sm] = String(start24 || '09:00').split(':').map(Number);
  const [eh, em] = String(end24 || '18:00').split(':').map(Number);
  const startMin = (sh || 0) * 60 + (sm || 0);
  const endMin = (eh || 18) * 60 + (em || 0);
  const step = Math.max(15, Number(stepMins) || 30);
  const out = [];
  for (let m = startMin; m + step <= endMin; m += step) {
    let h = Math.floor(m / 60);
    const min = m % 60;
    const ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    out.push(`${h}:${String(min).padStart(2, '0')} ${ap}`);
  }
  return out;
}

export function computeProrataFee(monthlyFee, discount = 0, startDateIso = '') {
  const iso = startDateIso || new Date().toISOString().slice(0, 10);
  const [y, m, d] = iso.split('-').map(Number);
  const daysInMonth = y && m ? new Date(y, m, 0).getDate() : 30;
  const joinDay = d || 1;
  const billDays = Math.max(1, daysInMonth - joinDay + 1);
  const isProrata = joinDay > 1;
  const amount = isProrata ? Math.round((monthlyFee * billDays) / daysInMonth) : monthlyFee;
  const prorataDisc = isProrata ? Math.round(((Number(discount) || 0) * billDays) / daysInMonth) : Number(discount) || 0;
  const net = Math.max(0, amount - prorataDisc);
  return {
    month: iso.slice(0, 7),
    dueDate: isProrata ? iso : `${iso.slice(0, 7)}-01`,
    amount,
    discount: prorataDisc,
    net,
    isProrata,
    billDays,
    daysInMonth,
    prorataNote: isProrata ? `Pro-rata (${billDays}/${daysInMonth} days)` : '',
  };
}

const mapEnqStatus = (s) => {
  if (s === 'converted') return 'Converted';
  if (s === 'not_interested') return 'Not interested';
  if (s === 'opd_booked') return 'OPD booked';
  if (s === 'in_progress') return 'In progress';
  return 'New';
};

const deriveStage = (s) => {
  if (s === 'converted' || s === 'Converted') return 'Won';
  if (s === 'not_interested' || s === 'Not interested') return 'Lost';
  return 'Working';
};

const mapStudentStatus = (s) => {
  if (s === 'inactive') return 'Inactive';
  if (s === 'paused') return 'Paused';
  return 'Active';
};

const toIsoDate = (val) => (val ? String(val).slice(0, 10) : '');

export function ProtoStoreProvider({ children }) {
  const dispatch = useDispatch();
  const { accessToken, refreshToken, user } = useSelector((s) => s.auth);
  const [dateRange, setDateRange] = useState('this_month');
  const [activeTeacherId, setActiveTeacherId] = useState(null);
  const [activeChildId, setActiveChildId] = useState(null);

  const [refreshSession] = useRefreshSessionMutation();
  const bootstrapTried = useRef(false);

  useEffect(() => {
    if (bootstrapTried.current) return;
    if (!accessToken && refreshToken) {
      bootstrapTried.current = true;
      refreshSession({ refreshToken })
        .unwrap()
        .then((payload) => {
          dispatch(
            setCredentials({
              accessToken: payload.accessToken,
              refreshToken: payload.refreshToken ?? refreshToken,
              user: payload.user,
            })
          );
        })
        .catch(() => {
          dispatch(logoutAction());
        });
    }
  }, [accessToken, refreshToken, refreshSession, dispatch]);

  const skip = !accessToken;

  const { data: enquiriesRaw } = useGetEnquiriesQuery({ limit: 100 }, { skip });
  const { data: appointmentsRaw } = useGetAppointmentsQuery({ limit: 100 }, { skip });
  const { data: studentsRaw } = useGetStudentsQuery({ limit: 100 }, { skip });
  const { data: therapistsRaw } = useGetUsersQuery({ role: 'therapist' }, { skip });
  const { data: guestsRaw } = useGetGuestUsersQuery(undefined, { skip });
  const { data: roomsRaw } = useGetRoomsQuery(undefined, { skip });
  const { data: therapyTypesRaw } = useGetTherapyTypesQuery(undefined, { skip });
  const { data: feeSlabsRaw } = useGetFeeSlabsQuery(undefined, { skip });
  const { data: holidaysRaw } = useGetHolidaysQuery(undefined, { skip });
  const { data: timetableRaw } = useGetTimetableQuery({}, { skip });
  const { data: myAttendanceRaw } = useGetMyAttendanceQuery({}, { skip });
  const { data: settingsRaw } = useGetSettingsQuery(undefined, { skip });

  const [logoutSession] = useLogoutSessionMutation();
  const [createEnquiry] = useCreateEnquiryMutation();
  const [patchEnquiry] = usePatchEnquiryMutation();
  const [addInteractionMut] = useAddEnquiryInteractionMutation();
  const [submitPaperIntake] = useSubmitPaperIntakeMutation();
  const [bookEnquiryAppt] = useBookEnquiryAppointmentMutation();
  const [bookPtmAppt] = useBookPtmAppointmentMutation();
  const [patchAppt] = usePatchAppointmentMutation();
  const [admitStudentMut] = useAdmitStudentMutation();
  const [replaceEnrolments] = useReplaceEnrolmentsMutation();
  const [createSlots] = useCreateTimetableSlotsMutation();
  const [patchSlot] = usePatchTimetableSlotMutation();
  const [createUser] = useCreateUserMutation();
  const [patchUser] = usePatchUserMutation();
  const [createRoom] = useCreateRoomMutation();
  const [patchRoom] = usePatchRoomMutation();
  const [createTherapyType] = useCreateTherapyTypeMutation();
  const [patchTherapyType] = usePatchTherapyTypeMutation();
  const [staffCheckIn] = useStaffCheckInMutation();
  const [staffCheckOut] = useStaffCheckOutMutation();

  const enquiries = useMemo(() => {
    const items = Array.isArray(enquiriesRaw) ? enquiriesRaw : enquiriesRaw?.items || [];
    return items.map((e) => ({
      id: e.id,
      code: e.code,
      child: e.childName || e.child || '',
      age: e.childAge ?? e.age ?? '',
      parent: e.parentName || e.parent || '',
      phone: e.mobile || e.phone || '',
      concern: e.concern || '',
      source: e.source || 'Walk-in',
      notes: e.notes || '',
      status: mapEnqStatus(e.status),
      rawStatus: e.status,
      stage: deriveStage(e.status),
      intakeStatus: e.intakeStatus || 'not_started',
      studentId: e.studentId || null,
      date: toIsoDate(e.createdAt),
      interactionCount: e.interactionCount || 0,
      interactions: e.interactions || [],
    }));
  }, [enquiriesRaw]);

  const intakeStatus = useMemo(() => {
    const map = {};
    for (const e of enquiries) {
      map[e.id] = e.intakeStatus;
      if (e.code) map[e.code] = e.intakeStatus;
    }
    return map;
  }, [enquiries]);

  const appointments = useMemo(() => {
    const items = Array.isArray(appointmentsRaw) ? appointmentsRaw : appointmentsRaw?.items || [];
    return items.map((a) => {
      const dt = a.startsAt ? new Date(a.startsAt) : null;
      const dateStr = dt
        ? dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
        : a.date || '';
      const timeStr = dt
        ? dt
            .toLocaleTimeString('en-IN', {
              timeZone: 'Asia/Kolkata',
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
            })
            .toLowerCase()
        : a.time || '';
      const enq = enquiries.find((x) => x.id === a.enquiryId) || {};
      return {
        id: a.id,
        code: a.code,
        kind: a.kind || 'OPD',
        date: dateStr,
        time: timeStr,
        status: a.status === 'booked' ? 'Confirmed' : a.status,
        note: a.note || '',
        enquiryId: a.enquiryId || null,
        studentId: a.studentId || null,
        e: {
          id: a.enquiryId || a.studentId || a.id,
          code: enq.code || a.code,
          child: a.childName || enq.child || 'Child',
          parent: a.parentName || enq.parent || 'Parent',
          phone: a.mobile || enq.phone || '',
        },
      };
    });
  }, [appointmentsRaw, enquiries]);

  const students = useMemo(() => {
    const items = Array.isArray(studentsRaw) ? studentsRaw : studentsRaw?.items || [];
    return items.map((s) => ({
      id: s.id,
      adm: s.admissionNo || s.adm || '',
      name: s.name || '',
      dob: toIsoDate(s.dob),
      gender: s.gender || '',
      status: mapStudentStatus(s.status),
      joined: toIsoDate(s.joinedOn),
      hours: s.hoursPerDay ?? 1,
      relation: s.parentRelation || 'Parent',
      parent: s.parentName || '',
      phone: s.parentMobile || '',
      enrolments: s.enrolments || [],
    }));
  }, [studentsRaw]);

  const therapists = useMemo(() => {
    const items = Array.isArray(therapistsRaw) ? therapistsRaw : therapistsRaw?.items || [];
    return items.map((u) => ({
      id: u.id,
      name: u.name || '',
      phone: u.mobile || '',
      email: u.email || '',
      speciality: u.speciality || 'Speech Therapy',
      shift: u.shift || '9:00 AM – 5:00 PM',
      empCode: u.empCode || '',
      room: u.room || '',
      status: u.status === 'active' ? 'Active' : 'Inactive',
    }));
  }, [therapistsRaw]);

  const guestUsers = useMemo(
    () => (Array.isArray(guestsRaw) ? guestsRaw : guestsRaw?.items || []),
    [guestsRaw]
  );

  const rooms = useMemo(
    () => (Array.isArray(roomsRaw) ? roomsRaw : roomsRaw?.items || []),
    [roomsRaw]
  );

  const specialities = useMemo(
    () =>
      (Array.isArray(therapyTypesRaw) ? therapyTypesRaw : therapyTypesRaw?.items || []).map(
        (t) => ({
          id: t.id,
          name: t.name,
          short: t.short || t.code || t.name?.slice(0, 2).toUpperCase(),
          active: t.active !== false,
        })
      ),
    [therapyTypesRaw]
  );

  const feeSlabs = useMemo(
    () =>
      (Array.isArray(feeSlabsRaw) ? feeSlabsRaw : feeSlabsRaw?.items || []).map((f) => ({
        hours: f.hoursPerDay ?? f.hours,
        amount: Math.round((f.amountPaise ?? 0) / 100),
        amountPaise: f.amountPaise ?? 0,
      })),
    [feeSlabsRaw]
  );

  const holidays = useMemo(
    () => (Array.isArray(holidaysRaw) ? holidaysRaw : holidaysRaw?.items || []),
    [holidaysRaw]
  );

  const timetables = useMemo(
    () => (Array.isArray(timetableRaw) ? timetableRaw : timetableRaw?.items || []),
    [timetableRaw]
  );

  const staffLoginLogs = useMemo(
    () => (Array.isArray(myAttendanceRaw) ? myAttendanceRaw : myAttendanceRaw?.items || []),
    [myAttendanceRaw]
  );

  const staffLogout = useCallback(async () => {
    try {
      await logoutSession({ refreshToken }).unwrap();
    } catch {
      // ignore logout network errors
    } finally {
      dispatch(logoutAction());
    }
  }, [logoutSession, refreshToken, dispatch]);

  const actions = useMemo(
    () => ({
      staffLogin: async () => {
        try {
          await staffCheckIn().unwrap();
        } catch {
          // ignore if already checked in
        }
      },
      staffLogout,
      checkInShift: () => staffCheckIn().unwrap(),
      checkOutShift: () => staffCheckOut().unwrap(),
      addEnquiry: async (form) => {
        const created = await createEnquiry({
          childName: form.child || form.childName,
          childAge: Number(form.age || form.childAge || 4),
          parentName: form.parent || form.parentName,
          mobile: String(form.phone || form.mobile || '').replace(/\D/g, '').slice(-10),
          concern: form.concern || 'Speech delay',
          source: form.source || 'Walk-in',
          notes: form.notes || '',
        }).unwrap();
        return created?.code || created?.id;
      },
      updateEnquiryStage: async (id, stage) => {
        const statusMap = { Working: 'in_progress', Won: 'converted', Lost: 'not_interested' };
        await patchEnquiry({ id, status: statusMap[stage] || 'in_progress' }).unwrap();
      },
      addEnquiryInteraction: async (id, { channel, note }) => {
        await addInteractionMut({ id, channel, note }).unwrap();
      },
      savePaperIntake: async (id, payload) => {
        await submitPaperIntake({ id, ...payload }).unwrap();
      },
      bookEnquiryAppointment: async (enquiryId, { date, time, note }) => {
        await bookEnquiryAppt({ enquiryId, date, time, note }).unwrap();
      },
      bookPtmAppointment: async (payload) => {
        await bookPtmAppt(payload).unwrap();
      },
      updateAppointment: async (id, patch) => {
        await patchAppt({ id, ...patch }).unwrap();
      },
      deleteAppointment: async (id) => {
        await patchAppt({ id, status: 'cancelled' }).unwrap();
      },
      admitStudent: async (payload) => {
        const created = await admitStudentMut({
          ...payload,
          plan: payload?.plan ? { ...payload.plan, discountPaise: 0 } : { discountPaise: 0 },
        }).unwrap();
        return created?.id || created?.admissionNo;
      },
      updateStudent: async () => {
        // Front desk edits allocations via updateStudentAllocation
      },
      updateStudentAllocation: async (id, enrolments) => {
        await replaceEnrolments({ id, enrolments }).unwrap();
      },
      scheduleSessions: async (slots) => {
        await createSlots({ slots }).unwrap();
      },
      updateSessionSlot: async (id, patch) => {
        await patchSlot({ id, ...patch }).unwrap();
      },
      cancelSessionSlot: async (id) => {
        await patchSlot({ id, active: false }).unwrap();
      },
      addTeacher: async (form) => {
        await createUser({ ...form, role: 'therapist' }).unwrap();
      },
      updateTeacher: async (id, patch) => {
        await patchUser({ id, ...patch }).unwrap();
      },
      addRoom: async (form) => {
        await createRoom(form).unwrap();
      },
      updateRoom: async (id, patch) => {
        await patchRoom({ id, ...patch }).unwrap();
      },
      addSpeciality: async (form) => {
        await createTherapyType(form).unwrap();
      },
      updateSpeciality: async (id, patch) => {
        await patchTherapyType({ id, ...patch }).unwrap();
      },
      resetStore: () => {},
    }),
    [
      staffLogout,
      staffCheckIn,
      staffCheckOut,
      createEnquiry,
      patchEnquiry,
      addInteractionMut,
      submitPaperIntake,
      bookEnquiryAppt,
      bookPtmAppt,
      patchAppt,
      admitStudentMut,
      replaceEnrolments,
      createSlots,
      patchSlot,
      createUser,
      patchUser,
      createRoom,
      patchRoom,
      createTherapyType,
      patchTherapyType,
    ]
  );

  const value = useMemo(
    () => ({
      currentUser: user,
      dateRange,
      setDateRange,
      activeTeacherId,
      setActiveTeacherId,
      activeChildId,
      setActiveChildId,
      guestUser: null,
      isGuest: false,
      students,
      enquiries,
      appointments,
      intakeStatus,
      intakes: {},
      timetables,
      fees: [],
      therapists,
      staffMembers: [],
      rooms,
      specialities,
      attendanceLogs: [],
      staffLoginLogs,
      qrProofs: [],
      receipts: [],
      leaveRequests: [],
      feeSlabs,
      centreSettings: settingsRaw || DEFAULT_CENTRE_SETTINGS,
      holidays,
      guestUsers,
      ownerAvailability: DEFAULT_OWNER_AVAILABILITY,
      ...actions,
    }),
    [
      user,
      dateRange,
      activeTeacherId,
      activeChildId,
      students,
      enquiries,
      appointments,
      intakeStatus,
      timetables,
      therapists,
      rooms,
      specialities,
      staffLoginLogs,
      feeSlabs,
      settingsRaw,
      holidays,
      guestUsers,
      actions,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useProtoStore = () => useContext(Ctx);
