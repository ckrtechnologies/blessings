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
  useDeleteAppointmentMutation,
  useDeleteEnquiryMutation,
  useDeleteStudentMutation,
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
  useUpdateStudentMutation,
  useUploadIntakeReportMutation,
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
    dueDate: iso,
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
  if (s === 'follow_up') return 'Follow-up';
  return 'New';
};

const to24hTime = (t) => {
  if (!t) return '09:00';
  if (/^\d{2}:\d{2}$/.test(String(t).trim())) return String(t).trim();
  const m = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(String(t).trim());
  if (!m) return '09:00';
  let h = Number(m[1]);
  if (m[3].toLowerCase() === 'pm' && h !== 12) h += 12;
  if (m[3].toLowerCase() === 'am' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
};

const WEEKDAY_NUM = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const NUM_WEEKDAY = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };

const to12hTime = (hhmm) => {
  if (!hhmm) return '9:00 am';
  const [h0, m0] = String(hhmm).split(':').map(Number);
  const ap = h0 >= 12 ? 'pm' : 'am';
  const h = h0 % 12 || 12;
  return `${h}:${String(m0 || 0).padStart(2, '0')} ${ap}`;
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

const toIsoDate = (val) => {
  if (!val) return '';
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? str.slice(0, 10) : d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

const toIstStartsAt = (dateStr, timeStr) => {
  if (!dateStr || !timeStr) return undefined;
  const m = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(String(timeStr).trim());
  if (!m) return new Date(`${dateStr}T${timeStr}:00+05:30`).toISOString();
  let h = Number(m[1]);
  const min = m[2];
  const ap = m[3].toLowerCase();
  if (ap === 'pm' && h !== 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  return `${dateStr}T${String(h).padStart(2, '0')}:${min}:00+05:30`;
};

export function computeDateBounds(range, customFrom = '', customTo = '') {
  const now = new Date();
  const istToday = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [y, m, d] = istToday.split('-').map(Number);
  if (range === 'today') return { from: istToday, to: istToday, label: 'Today' };
  if (range === '7d') {
    const dt = new Date(y, m - 1, d);
    const dow = (dt.getDay() + 6) % 7;
    const mon = new Date(y, m - 1, d - dow);
    const sat = new Date(y, m - 1, d - dow + 5);
    const fmt = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    return { from: fmt(mon), to: fmt(sat), label: 'This Week' };
  }
  if (range === 'this_month') {
    const last = new Date(y, m, 0).getDate();
    const ym = `${y}-${String(m).padStart(2, '0')}`;
    return { from: `${ym}-01`, to: `${ym}-${String(last).padStart(2, '0')}`, label: 'This Month' };
  }
  if (range === 'custom' && (customFrom || customTo)) {
    return { from: customFrom || undefined, to: customTo || undefined, label: 'Custom' };
  }
  return { from: undefined, to: undefined, label: 'All Time' };
}

export function ProtoStoreProvider({ children }) {
  const dispatch = useDispatch();
  const { accessToken, refreshToken, user } = useSelector((s) => s.auth);
  const [dateRange, setDateRange] = useState('this_month');
  const [customRange, setCustomRange] = useState({ from: '', to: '' });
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
  const dateBounds = useMemo(
    () => computeDateBounds(dateRange, customRange.from, customRange.to),
    [dateRange, customRange.from, customRange.to]
  );

  const { data: enquiriesRaw } = useGetEnquiriesQuery({ limit: 100 }, { skip });
  const { data: appointmentsRaw } = useGetAppointmentsQuery({}, { skip });
  const { data: studentsRaw } = useGetStudentsQuery({ limit: 100 }, { skip });
  const { data: therapistsRaw } = useGetUsersQuery({ role: 'therapist' }, { skip });
  const { data: guestsRaw } = useGetGuestUsersQuery(undefined, { skip });
  const { data: roomsRaw } = useGetRoomsQuery(undefined, { skip });
  const { data: therapyTypesRaw } = useGetTherapyTypesQuery(undefined, { skip });
  const { data: feeSlabsRaw } = useGetFeeSlabsQuery(undefined, {
    skip,
    refetchOnFocus: true,
    refetchOnMountOrArgChange: true,
  });
  const { data: holidaysRaw } = useGetHolidaysQuery(undefined, { skip });
  const { data: timetableRaw } = useGetTimetableQuery({ from: '2020-01-01', to: '2099-12-31' }, { skip });
  const { data: myAttendanceRaw } = useGetMyAttendanceQuery({}, { skip });
  const { data: settingsRaw } = useGetSettingsQuery(undefined, { skip });

  const [logoutSession] = useLogoutSessionMutation();
  const [createEnquiry] = useCreateEnquiryMutation();
  const [patchEnquiry] = usePatchEnquiryMutation();
  const [deleteEnquiryMut] = useDeleteEnquiryMutation();
  const [addInteractionMut] = useAddEnquiryInteractionMutation();
  const [submitPaperIntake] = useSubmitPaperIntakeMutation();
  const [uploadIntakeReportMut] = useUploadIntakeReportMutation();
  const [bookEnquiryAppt] = useBookEnquiryAppointmentMutation();
  const [bookPtmAppt] = useBookPtmAppointmentMutation();
  const [patchAppt] = usePatchAppointmentMutation();
  const [deleteApptMut] = useDeleteAppointmentMutation();
  const [admitStudentMut] = useAdmitStudentMutation();
  const [updateStudentMut] = useUpdateStudentMutation();
  const [replaceEnrolments] = useReplaceEnrolmentsMutation();
  const [deleteStudentMut] = useDeleteStudentMutation();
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
      const mins = Number(a.minutes || 30);
      const endDt = dt ? new Date(dt.getTime() + mins * 60000) : null;
      const endTimeStr = endDt
        ? endDt
            .toLocaleTimeString('en-IN', {
              timeZone: 'Asia/Kolkata',
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
            })
            .toLowerCase()
        : a.endTime || '';
      const enq = enquiries.find((x) => x.id === a.enquiryId) || {};
      return {
        id: a.id,
        code: a.code,
        kind: String(a.kind || 'opd').toUpperCase(),
        date: dateStr,
        time: timeStr,
        endTime: endTimeStr,
        minutes: mins,
        status: a.status === 'booked' ? 'Booked' : a.status === 'cancelled' ? 'Cancelled' : a.status,
        note: a.note || '',
        enquiryId: a.enquiryId || null,
        studentId: a.studentId || enq.studentId || null,
        e: {
          id: a.enquiryId || a.studentId || a.id,
          code: enq.code || a.code,
          child: a.childName || enq.child || 'Child',
          age: enq.age ?? '',
          concern: enq.concern || '',
          parent: a.parentName || enq.parent || 'Parent',
          phone: a.mobile || enq.phone || '',
        },
      };
    });
  }, [appointmentsRaw, enquiries]);

  const students = useMemo(() => {
    const items = Array.isArray(studentsRaw) ? studentsRaw : studentsRaw?.items || [];
    const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/api\/v1\/?$/, '');
    const resolveAv = (url) => {
      if (!url) return null;
      if (url.startsWith('/cdn/')) return `${apiOrigin}${url}`;
      return url;
    };
    const cap = (v, fallback) => (v ? String(v).charAt(0).toUpperCase() + String(v).slice(1).toLowerCase() : fallback);
    const calcAge = (dobStr) => {
      if (!dobStr || !/^\d{4}-\d{2}-\d{2}$/.test(dobStr)) return null;
      const [by, bm, bd] = dobStr.split('-').map(Number);
      const now = new Date();
      let yrs = now.getFullYear() - by;
      if (now.getMonth() + 1 < bm || (now.getMonth() + 1 === bm && now.getDate() < bd)) yrs -= 1;
      return Math.max(0, yrs);
    };
    return items.map((s) => {
      const dobIso = toIsoDate(s.dob);
      const age = calcAge(dobIso) ?? s.age ?? '';
      const enrols = Array.isArray(s.enrolments) ? s.enrolments : [];
      const ind = s.intake || {};
      const issues = Array.isArray(ind.issues) ? ind.issues : [];
      return {
        id: s.id,
        adm: s.admissionNo || s.adm || '',
        enquiryId: s.enquiryId || null,
        avatar: resolveAv(s.avatarUrl) || 'c01',
        name: s.name || '',
        dob: dobIso,
        age,
        gender: cap(s.gender, 'Boy'),
        address: s.address || '',
        area: ind.place || s.address || '',
        weight: ind.weightKg != null ? String(ind.weightKg) : '',
        height: ind.heightCm != null ? String(ind.heightCm) : '',
        aadhaar: ind.aadhaarLast4 || '',
        concern: ind.diagnosis || '',
        conditions: issues,
        alerts: issues.filter((c) => ['Fits', 'Seizures', 'Food Allergy'].includes(c)),
        allergyNote: ind.foodAllergyDetails || '',
        medicines: ind.medicines || '',
        father: ind.father
          ? {
              ...ind.father,
              occ: ind.father.occupation ?? ind.father.occ ?? '',
              phone: ind.father.mobile ?? ind.father.phone ?? '',
              aadhaar: ind.father.aadhaarLast4 ?? ind.father.aadhaar ?? '',
            }
          : {},
        mother: ind.mother
          ? {
              ...ind.mother,
              occ: ind.mother.occupation ?? ind.mother.occ ?? '',
              phone: ind.mother.mobile ?? ind.mother.phone ?? '',
              aadhaar: ind.mother.aadhaarLast4 ?? ind.mother.aadhaar ?? '',
            }
          : {},
        reportUrl: ind.reportUrl || '',
        status: mapStudentStatus(s.status),
        joined: toIsoDate(s.joinedOn),
        since: toIsoDate(s.joinedOn),
        hours: Number(s.hoursPerDay ?? 1),
        discount: Math.round(Number(s.discountPaise || 0) / 100),
        relation: cap(s.parentRelation, 'Mother'),
        parent: s.parentName || '',
        phone: s.parentMobile || '',
        email: s.parentEmail || '',
        enrolments: enrols,
        therapies: enrols.map((en) => ({
          t: en.therapyTypeId || en.t || '',
          th: en.therapistId || en.th || '',
          therapyName: en.therapyName || en.therapyTypeName || '',
          therapistName: en.therapistName || '',
        })),
      };
    });
  }, [studentsRaw]);

  const therapists = useMemo(() => {
    const items = Array.isArray(therapistsRaw) ? therapistsRaw : therapistsRaw?.items || [];
    const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/api\/v1\/?$/, '');
    const resolveAv = (url) => {
      if (!url) return null;
      if (url.startsWith('/') && !url.startsWith('/cdn/')) return url;
      if (url.startsWith('/cdn/')) return `${apiOrigin}${url}`;
      return url;
    };
    return items.map((u) => {
      const meta = u.employmentMeta || {};
      return {
        ...meta,
        id: u.id,
        avatar: resolveAv(u.avatarUrl) || meta.avatar || 'th1',
        name: u.name || '',
        phone: u.mobile || '',
        email: u.email || '',
        speciality: u.speciality || 'Speech Therapy',
        specialities: u.speciality ? u.speciality.split(',').map((x) => x.trim()).filter(Boolean) : [],
        shift: u.shift || '9:00 AM – 5:00 PM',
        empCode: u.empCode || '',
        room: meta.room || u.room || '',
        status: u.status === 'inactive' ? 'Inactive' : (meta.displayStatus || 'Active'),
      };
    });
  }, [therapistsRaw]);

  const guestUsers = useMemo(
    () => (Array.isArray(guestsRaw) ? guestsRaw : guestsRaw?.items || []),
    [guestsRaw]
  );

  const rooms = useMemo(
    () =>
      (Array.isArray(roomsRaw) ? roomsRaw : roomsRaw?.items || []).map((r) => ({
        id: r.id,
        name: r.name || '',
        floor: r.floor || 'Ground Floor',
        type: r.roomType || r.type || 'General Therapy',
        roomType: r.roomType || r.type || 'General Therapy',
        capacity: r.capacity ?? 2,
        status: r.active === false ? 'Maintenance' : 'Active',
        active: r.active !== false,
      })),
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
      (Array.isArray(feeSlabsRaw) ? feeSlabsRaw : feeSlabsRaw?.items || []).map((f) => {
        const paise = Number(f.monthlyPaise ?? f.amountPaise ?? 0);
        return {
          hours: Number(f.hoursPerDay ?? f.hours),
          fee: Math.round(paise / 100),
          amount: Math.round(paise / 100),
          amountPaise: paise,
        };
      }),
    [feeSlabsRaw]
  );

  const holidays = useMemo(
    () => (Array.isArray(holidaysRaw) ? holidaysRaw : holidaysRaw?.items || []),
    [holidaysRaw]
  );

  const timetableList = useMemo(
    () => (Array.isArray(timetableRaw) ? timetableRaw : timetableRaw?.items || []),
    [timetableRaw]
  );

  const timetables = useMemo(() => {
    const byStudent = {};
    for (const slot of timetableList) {
      const stId = slot.studentId;
      if (!stId) continue;
      if (!byStudent[stId]) byStudent[stId] = {};
      const dayName = NUM_WEEKDAY[slot.weekday] || 'Mon';
      if (!byStudent[stId][dayName]) byStudent[stId][dayName] = [];
      byStudent[stId][dayName].push({
        id: slot.id,
        enrolmentId: slot.enrolmentId,
        weekday: slot.weekday,
        start: to12hTime(slot.startAt),
        end: to12hTime(slot.endAt),
        therapy: slot.therapyName || slot.therapyShort || '',
        therapist: slot.therapistId,
        room: slot.room || 'Room 1',
        validFrom: toIsoDate(slot.validFrom),
        validTo: slot.validTo ? toIsoDate(slot.validTo) : null,
      });
    }
    const out = {};
    for (const [stId, daysObj] of Object.entries(byStudent)) {
      out[stId] = Object.entries(daysObj).map(([day, sessions]) => ({ day, sessions }));
    }
    return out;
  }, [timetableList]);

  const staffLoginLogs = useMemo(() => {
    const items = Array.isArray(myAttendanceRaw)
      ? myAttendanceRaw
      : myAttendanceRaw?.entries || myAttendanceRaw?.items || [];
    return items.map((row) => {
      const inDt = row.checkInAt ? new Date(row.checkInAt) : null;
      const outDt = row.checkOutAt ? new Date(row.checkOutAt) : null;
      const rawDay = row.day || row.date || '';
      const istDay =
        typeof rawDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDay)
          ? rawDay
          : rawDay
            ? new Date(rawDay).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
            : inDt
              ? inDt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
              : '';
      const fmtT = (d) =>
        d
          ? d
              .toLocaleTimeString('en-IN', {
                timeZone: 'Asia/Kolkata',
                hour: 'numeric',
                minute: '2-digit',
                hour12: true,
              })
              .toLowerCase()
          : '';
      return {
        id: row.id,
        date: istDay,
        status: outDt ? 'Logged Out' : 'Logged In',
        loginMs: inDt ? inDt.getTime() : 0,
        logoutMs: outDt ? outDt.getTime() : 0,
        loginAt: fmtT(inDt),
        logoutAt: fmtT(outDt),
        late: !!row.late,
      };
    });
  }, [myAttendanceRaw]);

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
        if (stage === 'Won') {
          throw new Error('Admit the student to mark an enquiry as Won.');
        }
        const statusMap = { Working: 'follow_up', Lost: 'not_interested' };
        await patchEnquiry({ id, status: statusMap[stage] || 'follow_up' }).unwrap();
      },
      deleteEnquiry: async (id) => {
        await deleteEnquiryMut(id).unwrap();
      },
      addEnquiryInteraction: async (id, { channel, note }) => {
        await addInteractionMut({ id, channel, note }).unwrap();
      },
      savePaperIntake: async (id, payload) => {
        if (payload?.child && payload?.declaration) {
          await submitPaperIntake({ id, ...payload }).unwrap();
          return;
        }
        const enq = enquiries.find((x) => x.id === id);
        const parseOcc = (raw = '') => {
          const m = /^(\d{2})\s*[·,/-]\s*(.+)$/.exec(String(raw).trim());
          return m ? { age: Number(m[1]), occupation: m[2].trim() } : { age: null, occupation: String(raw).trim() || undefined };
        };
        const fOcc = parseOcc(payload?.fatherOcc);
        const mOcc = parseOcc(payload?.motherOcc);
        const clean4 = (v) => (/^\d{4}$/.test(String(v || '').trim()) ? String(v).trim() : null);
        const posNum = (v) => {
          const n = Number(v);
          return Number.isFinite(n) && n > 0 ? n : null;
        };
        const genderRaw = String(payload?.gender || 'boy').toLowerCase();
        const gender = ['boy', 'girl', 'other'].includes(genderRaw) ? genderRaw : 'boy';
        const ageNum = Math.min(25, Math.max(1, Number(payload?.age || enq?.age || 4) || 4));
        const body = {
          child: {
            name: String(payload?.name || enq?.child || '').trim(),
            age: ageNum,
            gender,
            place: payload?.place?.trim() || undefined,
            weightKg: posNum(payload?.weight),
            heightCm: posNum(payload?.height),
            diagnosis: payload?.diagnosis?.trim() || undefined,
            aadhaarLast4: clean4(payload?.aadhaar),
          },
          issues: Array.isArray(payload?.conditions) ? payload.conditions : [],
          foodAllergyDetails: payload?.foodAllergyDetails?.trim() || null,
          medicines: payload?.medicines?.trim() || null,
          father: {
            name: payload?.fatherName?.trim() || undefined,
            age: fOcc.age,
            occupation: fOcc.occupation,
            mobile: payload?.fatherPhone?.trim() || undefined,
            aadhaarLast4: clean4(payload?.fatherAadhaar),
          },
          mother: {
            name: payload?.motherName?.trim() || undefined,
            age: mOcc.age,
            occupation: mOcc.occupation,
            mobile: payload?.motherPhone?.trim() || undefined,
            aadhaarLast4: clean4(payload?.motherAadhaar),
          },
          reportUrl: typeof payload?.file === 'string' && payload.file.startsWith('/cdn/') ? payload.file : null,
          declaration: {
            accepted: true,
            name: (payload?.motherName || payload?.fatherName || enq?.parent || 'Parent').trim(),
            textVersion: 'v1.0',
            ...(payload?.date ? { date: payload.date } : {}),
            ...(payload?.time ? { time: payload.time } : {}),
          },
        };
        await submitPaperIntake({ id, ...body }).unwrap();
      },
      uploadIntakeReport: async (id, { fileName, dataUrl }) => {
        return uploadIntakeReportMut({ id, fileName, dataUrl }).unwrap();
      },
      bookEnquiryAppointment: async (enquiryId, { date, time, endTime, minutes, startsAt, note }) => {
        const calcMins = minutes || (time && endTime ? Math.max(15, Math.min(180, Math.round((new Date(toIstStartsAt(date, endTime)) - new Date(toIstStartsAt(date, time))) / 60000))) : 30);
        await bookEnquiryAppt({
          enquiryId,
          startsAt: startsAt || toIstStartsAt(date, time),
          minutes: calcMins,
          note,
        }).unwrap();
      },
      bookPtmAppointment: async ({ studentId, date, time, endTime, minutes, startsAt, note }) => {
        const calcMins = minutes || (time && endTime ? Math.max(15, Math.min(180, Math.round((new Date(toIstStartsAt(date, endTime)) - new Date(toIstStartsAt(date, time))) / 60000))) : 30);
        await bookPtmAppt({
          studentId,
          startsAt: startsAt || toIstStartsAt(date, time),
          minutes: calcMins,
          note,
        }).unwrap();
      },
      updateAppointment: async (id, patch) => {
        const statusMap = {
          Booked: 'booked',
          booked: 'booked',
          Arrived: 'arrived',
          arrived: 'arrived',
          Attended: 'attended',
          attended: 'attended',
          'No-show': 'no_show',
          no_show: 'no_show',
          Cancelled: 'cancelled',
          cancelled: 'cancelled',
        };
        const body = { ...patch };
        if (patch.date && patch.time && !patch.startsAt) {
          body.action = 'reschedule';
          body.startsAt = toIstStartsAt(patch.date, patch.time);
          delete body.date;
          delete body.time;
          delete body.status;
        } else if (body.status) {
          body.status = statusMap[body.status] || String(body.status).toLowerCase();
        }
        await patchAppt({ id, ...body }).unwrap();
      },
      deleteAppointment: async (id) => {
        await deleteApptMut(id).unwrap();
      },
      admitStudent: async (payload) => {
        if (payload?.child && payload?.login && payload?.plan) {
          const created = await admitStudentMut({
            ...payload,
            plan: {
              ...payload.plan,
              discountPaise: payload.plan.discountPaise ?? Math.max(0, Math.round(Number(payload?.discount || 0) * 100)),
            },
          }).unwrap();
          return payload?.withMeta
            ? { admissionNo: created?.admissionNo || created?.id, tempPassword: created?.tempPassword || '' }
            : (created?.admissionNo || created?.id);
        }
        const ageYrs = Math.min(25, Math.max(1, Number(payload?.age || 4) || 4));
        const yob = new Date().getFullYear() - ageYrs;
        const dob = payload?.dob && /^\d{4}-\d{2}-\d{2}$/.test(payload.dob) ? payload.dob : `${yob}-01-01`;
        const genderRaw = String(payload?.gender || 'boy').toLowerCase();
        const gender = ['boy', 'girl', 'other'].includes(genderRaw) ? genderRaw : 'boy';
        const relRaw = String(payload?.relation || 'mother').toLowerCase();
        const relation = ['mother', 'father', 'guardian'].includes(relRaw) ? relRaw : 'mother';
        const mobile = String(payload?.phone || payload?.mobile || '').replace(/\D/g, '').slice(-10);

        let enrolments = [];
        if (Array.isArray(payload?.therapies) && payload.therapies.length > 0) {
          const seen = new Set();
          for (const r of payload.therapies) {
            if (r?.t && r?.th && !seen.has(`${r.t}|${r.th}`)) {
              seen.add(`${r.t}|${r.th}`);
              enrolments.push({ therapyTypeId: r.t, therapistId: r.th });
            }
          }
        } else {
          const therapyTypeId = payload?.therapy || specialities[0]?.id;
          const therapistId = payload?.therapistId || therapists[0]?.id;
          if (therapyTypeId && therapistId) enrolments = [{ therapyTypeId, therapistId }];
        }

        const posNum = (v) => {
          const n = Number(v);
          return Number.isFinite(n) && n > 0 ? n : null;
        };
        const clean4 = (v) => (/^\d{4}$/.test(String(v || '').trim()) ? String(v).trim() : null);
        const normParent = (p) => {
          if (!p) return null;
          const ageNum = Number(p.age);
          const mobileRaw = String(p.mobile || p.phone || '').replace(/\D/g, '').slice(-10);
          const obj = {
            name: String(p.name || '').trim() || undefined,
            age: Number.isFinite(ageNum) && ageNum > 0 ? Math.round(ageNum) : null,
            occupation: String(p.occupation || p.occ || '').trim() || null,
            place: String(p.place || '').trim() || null,
            mobile: mobileRaw.length === 10 ? mobileRaw : null,
            aadhaarLast4: clean4(p.aadhaarLast4 || p.aadhaar),
          };
          return Object.values(obj).some((v) => v != null && v !== '') ? obj : null;
        };

        const hasIntakeFields = Boolean(
          payload?.weight || payload?.height || payload?.aadhaar || payload?.concern ||
          (Array.isArray(payload?.conditions) && payload.conditions.length > 0) ||
          payload?.allergyNote || payload?.medicines || payload?.reportUrl ||
          normParent(payload?.father) || normParent(payload?.mother)
        );
        const intakePayload = hasIntakeFields
          ? {
              child: {
                name: String(payload?.name || '').trim(),
                age: ageYrs,
                gender,
                place: payload?.area?.trim() || payload?.address?.trim() || null,
                weightKg: posNum(payload?.weight),
                heightCm: posNum(payload?.height),
                diagnosis: payload?.concern?.trim() || null,
                aadhaarLast4: clean4(payload?.aadhaar),
              },
              issues: Array.isArray(payload?.conditions) ? payload.conditions : [],
              foodAllergyDetails: payload?.allergyNote?.trim() || null,
              medicines: payload?.medicines?.trim() || null,
              father: normParent(payload?.father),
              mother: normParent(payload?.mother),
              ...(payload?.reportUrl ? { reportUrl: payload.reportUrl } : {}),
              declaration: {
                accepted: true,
                parentName: String(payload?.parent || '').trim() || 'Parent',
              },
            }
          : null;

        const joinedRaw = payload?.startDate || payload?.since || payload?.joined;
        const joinedOn = joinedRaw && /^\d{4}-\d{2}-\d{2}$/.test(joinedRaw)
          ? joinedRaw
          : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

        const created = await admitStudentMut({
          fromEnquiryId: payload?.enquiryId || payload?.fromEnquiryId || null,
          child: {
            name: String(payload?.name || '').trim(),
            dob,
            gender,
            address: payload?.area || payload?.address || null,
          },
          ...(intakePayload ? { intake: intakePayload } : {}),
          login: {
            name: String(payload?.parent || '').trim() || undefined,
            relation,
            mobile,
            email: payload?.email || null,
          },
          enrolments,
          plan: {
            hoursPerDay: Math.min(8, Math.max(0.5, Number(payload?.hours || 1) || 1)),
            discountPaise: Math.max(0, Math.round(Number(payload?.discount || 0) * 100)),
            joinedOn,
          },
        }).unwrap();
        return payload?.withMeta
          ? { admissionNo: created?.admissionNo || created?.id, tempPassword: created?.tempPassword || '' }
          : (created?.admissionNo || created?.id);
      },
      updateStudent: async (id, payload) => {
        const body = {};
        if (payload?.name?.trim()) body.name = payload.name.trim();
        if (payload?.dob && /^\d{4}-\d{2}-\d{2}$/.test(payload.dob)) body.dob = payload.dob;
        if (payload?.gender) {
          const g = String(payload.gender).toLowerCase();
          if (['boy', 'girl', 'other'].includes(g)) body.gender = g;
        }
        if (payload?.address !== undefined) {
          body.address = String(payload.address || '').trim() || null;
        }
        if (payload?.hours != null) body.hoursPerDay = Math.min(8, Math.max(0.5, Number(payload.hours) || 1));
        if (payload?.discount != null) body.discountPaise = Math.max(0, Math.round(Number(payload.discount) * 100));
        if (payload?.startDate && /^\d{4}-\d{2}-\d{2}$/.test(payload.startDate)) body.joinedOn = payload.startDate;
        if (payload?.status) {
          const st = String(payload.status).toLowerCase();
          if (['active', 'paused', 'discharged'].includes(st)) body.status = st;
          else if (st === 'inactive') body.status = 'discharged';
        }
        if (payload?.avatar !== undefined) body.avatarUrl = payload.avatar || null;
        if (payload?.relation) {
          const rel = String(payload.relation).toLowerCase();
          if (['mother', 'father', 'guardian'].includes(rel)) body.parentRelation = rel;
        }
        if (payload?.email !== undefined) body.parentEmail = String(payload.email || '').trim() || null;
        if (payload?.phone) {
          const mob = String(payload.phone).replace(/\D/g, '').slice(-10);
          if (mob.length === 10) body.parentMobile = mob;
        }

        const posNum = (v) => {
          const n = Number(v);
          return Number.isFinite(n) && n > 0 ? n : null;
        };
        const clean4 = (v) => (/^\d{4}$/.test(String(v || '').trim()) ? String(v).trim() : null);

        const normParent = (p) => {
          if (!p) return null;
          const ageNum = Number(p.age);
          const mobileRaw = String(p.mobile || p.phone || '').replace(/\D/g, '').slice(-10);
          const obj = {
            name: String(p.name || '').trim() || undefined,
            age: Number.isFinite(ageNum) && ageNum > 0 ? Math.round(ageNum) : null,
            occupation: String(p.occupation || p.occ || '').trim() || null,
            place: String(p.place || '').trim() || null,
            mobile: mobileRaw.length === 10 ? mobileRaw : null,
            aadhaarLast4: clean4(p.aadhaarLast4 || p.aadhaar),
          };
          return Object.values(obj).some((v) => v != null && v !== '') ? obj : null;
        };

        body.intake = {
          child: {
            name: payload?.name?.trim() || undefined,
            age: Number(payload?.age) || undefined,
            gender: body.gender || undefined,
            place: payload?.area?.trim() || null,
            weightKg: posNum(payload?.weight),
            heightCm: posNum(payload?.height),
            diagnosis: String(payload?.concern ?? '').trim(),
            aadhaarLast4: clean4(payload?.aadhaar),
          },
          issues: Array.isArray(payload?.conditions) ? payload.conditions : [],
          foodAllergyDetails: payload?.allergyNote?.trim() || null,
          medicines: payload?.medicines?.trim() || null,
          father: normParent(payload?.father),
          mother: normParent(payload?.mother),
          ...(payload?.reportUrl !== undefined ? { reportUrl: payload.reportUrl || null } : {}),
        };

        await updateStudentMut({ id, ...body }).unwrap();
        const rawEnrols = Array.isArray(payload?.enrolments)
          ? payload.enrolments
          : Array.isArray(payload?.therapies)
            ? payload.therapies.filter((r) => r?.t && r?.th).map((r) => ({ therapyTypeId: r.t, therapistId: r.th }))
            : [];
        const uniqueEnrols = [];
        const seenEnrols = new Set();
        for (const e of rawEnrols) {
          const key = `${e.therapyTypeId}|${e.therapistId}`;
          if (!seenEnrols.has(key)) {
            seenEnrols.add(key);
            uniqueEnrols.push(e);
          }
        }
        if (uniqueEnrols.length) {
          await replaceEnrolments({ id, enrolments: uniqueEnrols }).unwrap();
        }
      },
      deleteStudent: async (id) => {
        await deleteStudentMut(id).unwrap();
      },
      updateStudentAllocation: async (id, enrolments) => {
        await replaceEnrolments({ id, enrolments }).unwrap();
      },
      scheduleSessions: async (payload) => {
        const studentId = payload?.studentId || payload?.childId;
        const st = students.find((x) => x.id === studentId);
        let enrolmentId =
          payload?.enrolmentId ||
          st?.enrolments?.find(
            (e) =>
              (!payload?.therapy || e.therapyTypeId === payload.therapy) &&
              (!payload?.therapistId || e.therapistId === payload.therapistId)
          )?.id;

        if (!enrolmentId && studentId && payload?.therapy && payload?.therapistId) {
          const existingEnrols = (st?.enrolments || []).map((e) => ({
            therapyTypeId: e.therapyTypeId,
            therapistId: e.therapistId,
          }));
          const updated = await replaceEnrolments({
            id: studentId,
            enrolments: [
              ...existingEnrols,
              { therapyTypeId: payload.therapy, therapistId: payload.therapistId },
            ],
          }).unwrap();
          const listAfter = Array.isArray(updated) ? updated : updated?.enrolments || [];
          enrolmentId = listAfter.find(
            (e) => e.therapyTypeId === payload.therapy && e.therapistId === payload.therapistId
          )?.id;
        }

        const dateStr =
          payload?.validFrom ||
          payload?.date ||
          new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

        let weekdays;
        if (Array.isArray(payload?.weekdays) && payload.weekdays.length) {
          weekdays = payload.weekdays.map((w) => (typeof w === 'number' ? w : WEEKDAY_NUM[w] || 1));
        } else if (payload?.day && WEEKDAY_NUM[payload.day]) {
          weekdays = [WEEKDAY_NUM[payload.day]];
        } else {
          const d = new Date(`${dateStr}T12:00:00Z`);
          const dow = d.getUTCDay();
          if (dow === 0) {
            throw new Error('Centre is closed on Sunday. Please pick Mon–Sat.');
          }
          weekdays = [dow];
        }

        const start24 = to24hTime(payload?.startAt || payload?.start);
        let hours = Number(payload?.hours || 0);
        if (!hours && payload?.end) {
          const end24 = to24hTime(payload.end);
          const [sh, sm] = start24.split(':').map(Number);
          const [eh, em] = end24.split(':').map(Number);
          const diffH = (eh * 60 + em - (sh * 60 + sm)) / 60;
          hours = Math.max(0.5, Math.min(6, Math.round(diffH * 2) / 2));
        }
        if (!hours) hours = 1;

        await createSlots({
          studentId,
          enrolmentId,
          weekdays,
          startAt: start24,
          hours,
          room: payload?.room || null,
          note: payload?.assignment?.trim() || payload?.note?.trim() || null,
          validFrom: dateStr,
          validTo: payload?.validTo !== undefined ? payload.validTo : dateStr,
        }).unwrap();
      },
      updateSessionSlot: async (idOrPayload, maybePatch) => {
        const isObj = typeof idOrPayload === 'object' && idOrPayload !== null;
        const patch = isObj ? idOrPayload : { ...maybePatch, id: idOrPayload };
        let slotId = patch.id;
        if (!slotId && patch.childId) {
          const wd = WEEKDAY_NUM[patch.day];
          const match = timetableList.find(
            (s) =>
              s.studentId === patch.childId &&
              (!wd || s.weekday === wd) &&
              (!patch.oldStart || to12hTime(s.startAt) === String(patch.oldStart).toLowerCase())
          );
          slotId = match?.id;
        }
        if (!slotId) return;
        const body = {
          fromDate: patch.fromDate || patch.newDate || patch.date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
        };
        if (patch.newDate) {
          const d = new Date(`${patch.newDate}T12:00:00Z`);
          const dow = d.getUTCDay();
          if (dow >= 1 && dow <= 6) body.weekday = dow;
        } else if (patch.newDay && WEEKDAY_NUM[patch.newDay]) {
          body.weekday = WEEKDAY_NUM[patch.newDay];
        }
        const stStr = patch.newStart || patch.startAt || patch.start;
        if (stStr) body.startAt = to24hTime(stStr);
        if (patch.hours != null) body.hours = Number(patch.hours);
        else if (stStr && patch.newEnd) {
          const s24 = to24hTime(stStr);
          const e24 = to24hTime(patch.newEnd);
          const [sh, sm] = s24.split(':').map(Number);
          const [eh, em] = e24.split(':').map(Number);
          const diffH = (eh * 60 + em - (sh * 60 + sm)) / 60;
          if (diffH >= 0.5) body.hours = Math.max(0.5, Math.min(6, Math.round(diffH * 2) / 2));
        }
        if (patch.therapistId) body.therapistId = patch.therapistId;
        if (patch.room !== undefined) body.room = patch.room;
        if (patch.assignment !== undefined || patch.note !== undefined) {
          body.note = (patch.assignment ?? patch.note)?.trim() || null;
        }
        if (patch.cancel !== undefined) body.cancel = Boolean(patch.cancel);
        await patchSlot({ id: slotId, ...body }).unwrap();
      },
      cancelSessionSlot: async (idOrPayload) => {
        const isObj = typeof idOrPayload === 'object' && idOrPayload !== null;
        let slotId = isObj ? idOrPayload.id : idOrPayload;
        if (!slotId && isObj && idOrPayload.childId) {
          const wd = WEEKDAY_NUM[idOrPayload.day];
          const match = timetableList.find(
            (s) =>
              s.studentId === idOrPayload.childId &&
              (!wd || s.weekday === wd) &&
              (!idOrPayload.start || to12hTime(s.startAt) === String(idOrPayload.start).toLowerCase())
          );
          slotId = match?.id;
        }
        if (!slotId) return;
        await patchSlot({
          id: slotId,
          fromDate: (isObj && idOrPayload.date) || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
          cancel: true,
        }).unwrap();
      },
      addTeacher: async (form) => {
        const mobile = String(form?.phone || form?.mobile || '').replace(/\D/g, '').slice(-10);
        const speciality = Array.isArray(form?.specialities)
          ? form.specialities.join(', ')
          : form?.speciality || null;
        const shiftStr =
          form?.shift ||
          (form?.shiftStart && form?.shiftEnd ? `${form.shiftStart}-${form.shiftEnd}` : '09:00-18:00');
        const {
          name: _n,
          phone: _p,
          mobile: _m,
          email: _e,
          speciality: _sp,
          specialities: _sps,
          shift: _sh,
          empCode: _ec,
          status: _st,
          password: _pw,
          ...employmentMeta
        } = form || {};
        await createUser({
          name: String(form?.name || '').trim(),
          mobile,
          email: form?.email?.trim() || null,
          role: 'therapist',
          speciality,
          shift: shiftStr,
          empCode: form?.empCode || null,
          avatarUrl: form?.avatar || null,
          employmentMeta: { ...employmentMeta, displayStatus: form?.status || 'Active' },
          password: form?.password || 'Blessings@2026',
        }).unwrap();
      },
      updateTeacher: async (id, patch) => {
        const body = {};
        if (patch?.name) body.name = patch.name.trim();
        const rawMob = String(patch?.phone || patch?.mobile || '').replace(/\D/g, '').slice(-10);
        if (rawMob.length === 10) body.mobile = rawMob;
        if (patch?.email !== undefined) body.email = patch.email?.trim() || null;
        if (patch?.status) body.status = String(patch.status).toLowerCase() === 'inactive' ? 'inactive' : 'active';
        if (Array.isArray(patch?.specialities)) body.speciality = patch.specialities.join(', ');
        else if (patch?.speciality !== undefined) body.speciality = patch.speciality;
        if (patch?.shift !== undefined) body.shift = patch.shift;
        else if (patch?.shiftStart && patch?.shiftEnd) body.shift = `${patch.shiftStart}-${patch.shiftEnd}`;
        if (patch?.empCode !== undefined) body.empCode = patch.empCode?.trim() || null;
        if (patch?.avatar !== undefined) body.avatarUrl = patch.avatar || null;
        const {
          name: _n,
          phone: _p,
          mobile: _m,
          email: _e,
          speciality: _sp,
          specialities: _sps,
          shift: _sh,
          empCode: _ec,
          status: _st,
          password: _pw,
          ...employmentMeta
        } = patch || {};
        if (patch?.status) employmentMeta.displayStatus = patch.status;
        if (Object.keys(employmentMeta).length > 0) {
          body.employmentMeta = employmentMeta;
        }
        await patchUser({ id, ...body }).unwrap();
      },
      addRoom: async (form) => {
        await createRoom({
          name: String(form?.name || '').trim(),
          floor: form?.floor || 'Ground Floor',
          roomType: form?.roomType || form?.type || 'General Therapy',
          capacity: Math.min(20, Math.max(1, Number(form?.capacity || 2) || 2)),
        }).unwrap();
      },
      updateRoom: async (id, patch) => {
        const body = {};
        if (patch?.name) body.name = patch.name.trim();
        if (patch?.floor !== undefined) body.floor = patch.floor;
        if (patch?.roomType || patch?.type) body.roomType = patch.roomType || patch.type;
        if (patch?.capacity != null) body.capacity = Math.min(20, Math.max(1, Number(patch.capacity) || 2));
        if (patch?.active !== undefined) body.active = Boolean(patch.active);
        else if (patch?.status) body.active = patch.status === 'Active';
        await patchRoom({ id, ...body }).unwrap();
      },
      addSpeciality: async (form) => {
        const name = String(form?.name || '').trim();
        const short = String(form?.short || name.slice(0, 2)).trim().toUpperCase();
        await createTherapyType({ name, short: short.length >= 2 ? short : `${short}T` }).unwrap();
      },
      updateSpeciality: async (id, patch) => {
        const body = {};
        if (patch?.name) body.name = patch.name.trim();
        if (patch?.short) body.short = patch.short.trim().toUpperCase();
        if (patch?.active !== undefined) body.active = Boolean(patch.active);
        await patchTherapyType({ id, ...body }).unwrap();
      },
    }),
    [
      staffLogout,
      staffCheckIn,
      staffCheckOut,
      students,
      timetableList,
      createEnquiry,
      patchEnquiry,
      deleteEnquiryMut,
      addInteractionMut,
      submitPaperIntake,
      uploadIntakeReportMut,
      bookEnquiryAppt,
      bookPtmAppt,
      patchAppt,
      deleteApptMut,
      admitStudentMut,
      updateStudentMut,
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
      customRange,
      setCustomRange,
      dateBounds,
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
      customRange,
      dateBounds,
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
