import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  enquiries as seedEnquiries,
  feeSlabs,
  intakeStatus as seedIntakeStatus,
  leaveRequests as seedLeaveRequests,
  ownerAppointments as seedOwnerAppointments,
  qrPayments as seedQrPayments,
  receiptsFor,
  staff as seedStaff,
  students as seedStudents,
  therapists as seedTherapists,
  therapyTypes as seedSpecialities,
  timetableFor,
  toMin,
  WEEKDAYS,
} from './seed';

const STORAGE_KEY = 'blessings-proto-store-v9';
// Clear any legacy seeded store keys so updated 50-student seed loads cleanly
try {
  ['blessings-proto-store-v1', 'blessings-proto-store-v2', 'blessings-proto-store-v3', 'blessings-proto-store-v4', 'blessings-proto-store-v5', 'blessings-proto-store-v6', 'blessings-proto-store-v7', 'blessings-proto-store-v8'].forEach((k) => localStorage.removeItem(k));
} catch { /* ignore */ }
const Ctx = createContext(null);

const fmtTime = (mins) => {
  let h = Math.floor(mins / 60);
  const m = mins % 60;
  const ap = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
};

const nowStamp = () => {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mon = d.toLocaleString('en-IN', { month: 'short' });
  const tm = d.toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
  return `${dd} ${mon}, ${tm}`;
};

const addHoursToTime = (start, hrs) => fmtTime(toMin(start) + Math.round(Number(hrs) * 60));

const dayNameFromIso = (iso) => {
  if (!iso) return 'Mon';
  const [y, m, d] = iso.split('-').map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  return dow === 0 ? 'Sun' : WEEKDAYS[dow - 1];
};

const deriveStage = (status) => {
  if (status === 'Converted') return 'Won';
  if (status === 'Not interested') return 'Lost';
  return 'Working';
};

const DEFAULT_ROOMS = [
  { id: 'rm1', name: 'Room 1', floor: 'Ground Floor', type: 'Speech Therapy', capacity: 2, status: 'Active' },
  { id: 'rm2', name: 'Room 2', floor: 'Ground Floor', type: 'Occupational Therapy', capacity: 2, status: 'Active' },
  { id: 'rm3', name: 'Room 3', floor: '1st Floor', type: 'Behaviour & Sensory', capacity: 3, status: 'Active' },
  { id: 'rm4', name: 'Room 4', floor: '1st Floor', type: 'Special Education', capacity: 4, status: 'Active' },
];

const DEFAULT_SPECIALITIES = seedSpecialities.map(({ id, name, short, active }) => ({ id, name, short, active }));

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

const DEFAULT_SLOTS_9_TO_6 = generateTimeSlots('09:00', '18:00', 30);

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

export function computeProrataFee(monthlyFee, discount = 0, startDateIso = '') {
  const iso = startDateIso || new Date().toISOString().slice(0, 10);
  const [y, m, d] = iso.split('-').map(Number);
  const daysInMonth = (y && m) ? new Date(y, m, 0).getDate() : 30;
  const joinDay = d || 1;
  const billDays = Math.max(1, daysInMonth - joinDay + 1);
  const isProrata = joinDay > 1;
  const amount = isProrata ? Math.round((monthlyFee * billDays) / daysInMonth) : monthlyFee;
  const prorataDisc = isProrata ? Math.round(((Number(discount) || 0) * billDays) / daysInMonth) : (Number(discount) || 0);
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

const buildInitialState = () => {
  const timetables = {};
  const fees = [];
  const receipts = [];
  for (const st of seedStudents) {
    timetables[st.id] = timetableFor(st);
    const net = Math.max(0, (st.fee || 0) - (st.discount || 0));
    const hasDue = (st.dues || 0) > 0;
    fees.push({
      id: `fee-${st.id}-2026-12`,
      studentId: st.id,
      month: '2026-12',
      dueDate: '2026-12-01',
      amount: st.fee || 0,
      discount: st.discount || 0,
      paid: hasDue ? 0 : net,
      status: hasDue ? (st.overdueDays > 0 ? 'Overdue' : 'Due') : 'Paid',
      method: hasDue ? '' : 'UPI · Razorpay',
      ref: hasDue ? '' : `pay_${st.id}dec26`,
      paidOn: hasDue ? '' : '2026-12-03',
      receiptNo: hasDue ? '' : `BLS/2026-27/${String(100 + Number(st.id.slice(1))).padStart(4, '0')}`,
    });
    const prevReceipts = receiptsFor(st.id, net).slice(0, 2);
    for (const r of prevReceipts) {
      receipts.push({
        id: `RCP-${st.id}-${r.month}`,
        no: r.no,
        studentId: st.id,
        feeId: `fee-${st.id}-${r.month}`,
        amount: r.amount,
        mode: r.mode,
        ref: r.txn,
        date: r.date,
        note: 'Monthly therapy fee',
        enteredBy: r.by,
      });
    }
  }
  return {
    students: seedStudents.map((s) => ({ ...s })),
    enquiries: seedEnquiries.map((e) => ({ ...e, stage: deriveStage(e.status), interactions: [] })),
    appointments: seedOwnerAppointments.map((a) => ({ ...a })),
    intakeStatus: { ...seedIntakeStatus },
    intakes: {},
    timetables,
    fees,
    qrProofs: seedQrPayments.map((q) => ({ ...q })),
    receipts,
    leaveRequests: seedLeaveRequests.map((l) => ({ ...l })),
    feeSlabs: [...feeSlabs],
    centreSettings: DEFAULT_CENTRE_SETTINGS,
    therapists: seedTherapists.map((t) => ({ ...t })),
    staffMembers: seedStaff.map((u) => ({ ...u })),
    rooms: DEFAULT_ROOMS,
    specialities: DEFAULT_SPECIALITIES,
    attendanceLogs: [],
    staffLoginLogs: [],
    holidays: [],
    guestUsers: [],
    ownerAvailability: DEFAULT_OWNER_AVAILABILITY,
  };
};

const readSaved = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.enquiries) || !Array.isArray(parsed.appointments) || !parsed.timetables || !Array.isArray(parsed.students) || parsed.students.length === 0) return null;
    const rawLogs = Array.isArray(parsed.staffLoginLogs) ? parsed.staffLoginLogs : [];
    const seenDates = new Set();
    const dedupedLogs = rawLogs.filter((l) => {
      if (!l?.date || seenDates.has(l.date)) return false;
      seenDates.add(l.date);
      return true;
    });
    return {
      fees: [],
      intakes: {},
      therapists: [],
      staffMembers: [],
      rooms: DEFAULT_ROOMS,
      specialities: DEFAULT_SPECIALITIES,
      attendanceLogs: [],
      qrProofs: [],
      receipts: [],
      leaveRequests: [],
      feeSlabs: [...feeSlabs],
      centreSettings: DEFAULT_CENTRE_SETTINGS,
      ...parsed,
      staffLoginLogs: dedupedLogs,
    };
  } catch {
    return null;
  }
};

export function ProtoStoreProvider({ children }) {
  const [state, setState] = useState(() => readSaved() || buildInitialState());
  const [dateRange, setDateRange] = useState('all');
  const [activeTeacherId, setActiveTeacherId] = useState('');
  const [activeChildId, setActiveChildId] = useState('');
  const [guestUser, setGuestUser] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage blocked */
    }
  }, [state]);

  const appointments = useMemo(
    () =>
      state.appointments.map((a) => {
        const kind = a.kind || 'OPD';
        if (kind === 'PTM' && a.studentId) {
          const st = state.students.find((s) => s.id === a.studentId);
          return {
            ...a,
            kind: 'PTM',
            e: st
              ? { id: st.adm, child: st.name, age: st.age, parent: st.parent, phone: st.phone, concern: st.concern, source: 'Existing student', by: 'Ritika (Front desk)' }
              : { id: a.studentId, child: 'Student', age: '', parent: '', phone: '', concern: 'PTM', source: 'Existing student', by: 'Ritika (Front desk)' },
          };
        }
        const enq = state.enquiries.find((x) => x.id === a.enquiry);
        return {
          ...a,
          kind: 'OPD',
          e: enq || { id: a.enquiry || 'OPD', child: 'Unknown', age: '', parent: '', phone: '', concern: '', source: '', by: '' },
        };
      }),
    [state.appointments, state.enquiries, state.students]
  );

  const actions = useMemo(() => ({
    resetStore: () => {
      const fresh = buildInitialState();
      setState(fresh);
      setGuestUser(null);
      try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    },

    loginAsGuest: ({ name, phone }) => {
      const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
      const formattedPhone = cleanPhone ? `+91 ${cleanPhone}` : '';
      const cleanName = String(name || '').trim();
      const todayIso = new Date().toISOString().slice(0, 10);
      setGuestUser({
        name: cleanName,
        phone: formattedPhone,
        joinedAt: new Date().toISOString(),
      });
      setState((prev) => {
        const list = prev.guestUsers || [];
        const existing = list.find((g) => (g.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone);
        if (existing) {
          return {
            ...prev,
            guestUsers: list.map((g) => (g.id === existing.id ? { ...g, name: cleanName || g.name, lastActiveAt: nowStamp() } : g)),
          };
        }
        const entry = {
          id: `GST-${String(list.length + 1).padStart(3, '0')}`,
          name: cleanName,
          phone: formattedPhone,
          joinedDate: todayIso,
          lastActiveAt: nowStamp(),
        };
        return { ...prev, guestUsers: [entry, ...list] };
      });
    },

    exitGuest: () => {
      setGuestUser(null);
    },

    addEnquiry: (form, appt) => {
      let createdId = '';
      setState((prev) => {
        const nextNum = prev.enquiries.reduce((m, x) => Math.max(m, Number(x.id.replace(/\D/g, '')) || 0), 120) + 1;
        createdId = `E-${nextNum}`;
        const logs = [
          {
            id: `${createdId}-${Date.now()}`,
            at: nowStamp(),
            by: 'Ritika (Front desk)',
            channel: form.source || 'Walk-in',
            note: form.notes?.trim() ? `${form.concern || 'Enquiry'} — ${form.notes.trim()}` : `Enquiry logged · ${form.concern || 'Speech delay'}`,
          },
        ];
        if (appt) {
          logs.unshift({
            id: `${createdId}-${Date.now() + 1}`,
            at: nowStamp(),
            by: 'Ritika (Front desk)',
            channel: 'OPD',
            note: `Booked OPD with Manpreet Ma'am for ${appt.date} at ${appt.time}`,
          });
        }
        const newEnq = {
          id: createdId,
          child: form.child.trim() || 'Harshit Malik',
          age: Number(form.age) || 4,
          parent: form.parent.trim() || 'Pooja Malik',
          phone: form.phone.startsWith('+91') ? form.phone : `+91 ${form.phone.trim() || '98126 40311'}`,
          concern: form.concern || 'Speech delay',
          source: form.source || 'Walk-in',
          date: '2026-12-16',
          status: appt ? 'Appointment booked' : 'New',
          stage: 'Working',
          by: 'Ritika (Front desk)',
          notes: form.notes || '',
          interactions: logs,
        };
        let nextAppts = prev.appointments;
        if (appt) {
          const oaNum = prev.appointments.reduce((m, x) => Math.max(m, Number(x.id.replace(/\D/g, '')) || 0), 50) + 1;
          nextAppts = [{ id: `OA-${String(oaNum).padStart(3, '0')}`, kind: 'OPD', enquiry: createdId, date: appt.date, time: appt.time, ...(appt.endTime ? { endTime: appt.endTime } : {}), ...(appt.note ? { note: appt.note } : {}), status: 'Booked' }, ...prev.appointments];
        }
        return {
          ...prev,
          enquiries: [newEnq, ...prev.enquiries],
          appointments: nextAppts,
        };
      });
      return createdId;
    },

    updateEnquiryStatus: (id, status) => {
      setState((prev) => ({
        ...prev,
        enquiries: prev.enquiries.map((e) => {
          if (e.id !== id) return e;
          const stage = deriveStage(status);
          const log = { id: `${id}-${Date.now()}`, at: nowStamp(), by: 'Ritika (Front desk)', channel: 'System', note: `Status updated to ${status} (${stage})` };
          return { ...e, status, stage, interactions: [log, ...(e.interactions || [])] };
        }),
      }));
    },

    updateEnquiryStage: (id, stage) => {
      setState((prev) => ({
        ...prev,
        enquiries: prev.enquiries.map((e) => {
          if (e.id !== id || e.stage === stage) return e;
          const status = stage === 'Won' ? 'Converted' : stage === 'Lost' ? 'Not interested' : (['Converted', 'Not interested'].includes(e.status) ? 'Follow-up' : e.status);
          const log = { id: `${id}-${Date.now()}`, at: nowStamp(), by: 'Ritika (Front desk)', channel: 'Stage', note: `Stage changed from ${e.stage} to ${stage}` };
          return { ...e, stage, status, interactions: [log, ...(e.interactions || [])] };
        }),
      }));
    },

    addEnquiryInteraction: (id, { channel, note }) => {
      setState((prev) => ({
        ...prev,
        enquiries: prev.enquiries.map((e) => {
          if (e.id !== id) return e;
          const log = { id: `${id}-${Date.now()}`, at: nowStamp(), by: 'Ritika (Front desk)', channel: channel || 'Call', note: note.trim() };
          return {
            ...e,
            interactions: [log, ...(e.interactions || [])],
          };
        }),
      }));
    },

    bookEnquiryAppointment: (enquiryId, { date, time, endTime, note }) => {
      setState((prev) => {
        const oaNum = prev.appointments.reduce((m, x) => Math.max(m, Number(x.id.replace(/\D/g, '')) || 0), 50) + 1;
        const newAppt = { id: `OA-${String(oaNum).padStart(3, '0')}`, kind: 'OPD', enquiry: enquiryId, date, time, ...(endTime ? { endTime } : {}), ...(note ? { note } : {}), status: 'Booked' };
        return {
          ...prev,
          enquiries: prev.enquiries.map((e) => {
            if (e.id !== enquiryId) return e;
            const label = endTime ? `${time} – ${endTime}` : time;
            const log = { id: `${enquiryId}-${Date.now()}`, at: nowStamp(), by: 'Ritika (Front desk)', channel: 'OPD', note: `Booked OPD with Manpreet Ma'am for ${date} at ${label}` };
            return { ...e, status: 'Appointment booked', stage: 'Working', interactions: [log, ...(e.interactions || [])] };
          }),
          appointments: [newAppt, ...prev.appointments],
        };
      });
    },

    bookPtmAppointment: ({ studentId, date, time, endTime, note }) => {
      let id = '';
      setState((prev) => {
        const oaNum = prev.appointments.reduce((m, x) => Math.max(m, Number(x.id.replace(/\D/g, '')) || 0), 50) + 1;
        id = `PTM-${String(oaNum).padStart(3, '0')}`;
        const newAppt = { id, kind: 'PTM', studentId, date, time, ...(endTime ? { endTime } : {}), ...(note ? { note } : {}), status: 'Booked' };
        return {
          ...prev,
          appointments: [newAppt, ...prev.appointments],
        };
      });
      return id;
    },

    updateAppointment: (id, patch) => {
      setState((prev) => {
        const target = prev.appointments.find((a) => a.id === id);
        const nextAppts = prev.appointments.map((a) => (a.id === id ? { ...a, ...patch } : a));
        if (!target || !target.enquiry) return { ...prev, appointments: nextAppts };
        const msg = patch.date || patch.time
          ? `Appointment rescheduled to ${patch.date || target.date} at ${patch.time || target.time}`
          : `Appointment marked ${patch.status}`;
        const nextEnq = prev.enquiries.map((e) => {
          if (e.id !== target.enquiry) return e;
          const log = { id: `${e.id}-${Date.now()}`, at: nowStamp(), by: 'Ritika (Front desk)', channel: target.kind || 'OPD', note: msg };
          return { ...e, interactions: [log, ...(e.interactions || [])] };
        });
        return { ...prev, appointments: nextAppts, enquiries: nextEnq };
      });
    },

    deleteAppointment: (id) => {
      setState((prev) => ({
        ...prev,
        appointments: prev.appointments.filter((a) => a.id !== id),
      }));
    },

    admitStudent: ({ enquiryId, avatar, name, age, dob, gender, concern, weight, height, aadhaar, parent, relation, phone, email, area, address, father, mother, hours, discount = 0, therapies, therapy, therapistId, conditions = [], allergyNote = '', medicines = '', startDate }) => {
      let admCode = '';
      setState((prev) => {
        const existingStudent = enquiryId ? prev.students.find((s) => s.enquiryId === enquiryId) : null;
        if (existingStudent) {
          admCode = existingStudent.adm;
          const hrs = Number(hours) || existingStudent.hours || 1;
          const disc = Number(discount) || 0;
          const alerts = conditions.filter((c) => ['Fits', 'Seizures', 'Food Allergy'].includes(c));
          const finalTherapies = Array.isArray(therapies) && therapies.length ? therapies : existingStudent.therapies;
          return {
            ...prev,
            students: prev.students.map((s) => (s.id === existingStudent.id ? {
              ...s,
              avatar: avatar || s.avatar,
              name: name.trim(),
              age: Number(age) || s.age,
              dob: dob || s.dob,
              gender: gender || s.gender,
              weight: weight || s.weight,
              height: height || s.height,
              aadhaar: aadhaar || s.aadhaar,
              parent: parent.trim(),
              relation: relation || s.relation,
              phone: phone.startsWith('+91') ? phone : `+91 ${phone.trim()}`,
              email: email || s.email,
              area: area?.trim() || s.area,
              address: address?.trim() || s.address,
              father: father || s.father,
              mother: mother || s.mother,
              concern: concern || s.concern,
              hours: hrs,
              discount: disc,
              alerts,
              conditions,
              allergyNote,
              medicines,
              therapies: finalTherapies,
            } : s)),
          };
        }
        const nextIdx = prev.students.reduce((m, s) => Math.max(m, Number(s.id.replace(/\D/g, '')) || 0), 0) + 1;
        const nextAdm = prev.students.reduce((m, s) => Math.max(m, Number((s.adm || '').split('-').pop()) || 0), 0) + 1;
        const id = `c${String(nextIdx).padStart(2, '0')}`;
        admCode = `BLS-2026-${String(nextAdm).padStart(3, '0')}`;
        const hrs = Number(hours) || 1;
        const disc = Number(discount) || 0;
        const slab = feeSlabs.find((f) => f.hours === hrs) || feeSlabs[0];
        const feeId = `FEE-${String(prev.fees.length + 1).padStart(4, '0')}`;
        const alerts = conditions.filter((c) => ['Fits', 'Seizures', 'Food Allergy'].includes(c));
        const finalTherapies = Array.isArray(therapies) && therapies.length ? therapies : (therapy ? [{ t: therapy, th: therapistId || '' }] : []);
        const firstFee = computeProrataFee(slab?.fee || 11000, disc, startDate || new Date().toISOString().slice(0, 10));
        const newFee = {
          id: feeId,
          studentId: id,
          month: firstFee.month,
          dueDate: firstFee.dueDate,
          amount: firstFee.amount,
          discount: firstFee.discount,
          prorataNote: firstFee.prorataNote,
          paid: 0,
          status: 'Due',
          method: '—',
          ref: '—',
          paidOn: '',
          receiptNo: '',
        };
        const newStudent = {
          id,
          enquiryId: enquiryId || '',
          adm: admCode,
          avatar: avatar || `c${String(((nextIdx - 1) % 12) + 1).padStart(2, '0')}`,
          name: name.trim(),
          age: Number(age) || 4,
          dob: dob || '',
          gender: gender || 'Boy',
          weight: weight || '',
          height: height || '',
          aadhaar: aadhaar || '',
          parent: parent.trim(),
          relation: relation || 'Mother',
          phone: phone.startsWith('+91') ? phone : `+91 ${phone.trim()}`,
          email: email || '',
          area: area?.trim() || 'Model Town',
          address: address?.trim() || '',
          father: father || {},
          mother: mother || {},
          concern: concern || 'Speech delay',
          hours: hrs,
          discount: disc,
          since: startDate || '2026-12-16',
          status: 'Active',
          alerts,
          conditions,
          allergyNote,
          medicines,
          therapies: finalTherapies,
        };
        const nextEnquiries = enquiryId
          ? prev.enquiries.map((e) => {
              if (e.id !== enquiryId) return e;
              const log = { id: `${e.id}-${Date.now()}`, at: nowStamp(), by: 'Ritika (Front desk)', channel: 'Admission', note: `Admitted by Front Desk as ${admCode}` };
              return { ...e, stage: 'Won', status: 'Converted', interactions: [log, ...(e.interactions || [])] };
            })
          : prev.enquiries;
        return {
          ...prev,
          students: [newStudent, ...prev.students],
          enquiries: nextEnquiries,
          fees: [newFee, ...prev.fees],
          timetables: {
            ...prev.timetables,
            [id]: WEEKDAYS.map((day) => ({ day, sessions: [] })),
          },
        };
      });
      return admCode;
    },

    updateStudentAllocation: (studentId, { therapies, hours }) => {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId ? { ...s, therapies, ...(hours !== undefined ? { hours: Number(hours) || s.hours } : {}) } : s
        ),
      }));
    },

    updateStudent: (studentId, patch) => {
      setState((prev) => {
        const slabs = prev.feeSlabs || feeSlabs;
        const nextStudents = prev.students.map((s) => (s.id === studentId ? { ...s, ...patch } : s));
        const updated = nextStudents.find((s) => s.id === studentId);
        let nextFees = prev.fees || [];
        if (updated && (patch.discount !== undefined || patch.hours !== undefined)) {
          const slab = slabs.find((f) => f.hours === Number(updated.hours)) || slabs[0];
          const monthlyFee = slab?.fee || 11000;
          const disc = Number(updated.discount) || 0;
          nextFees = nextFees.map((f) => {
            if (f.studentId !== studentId || (f.paid || 0) > 0 || f.status !== 'Due') return f;
            const calc = computeProrataFee(monthlyFee, disc, f.prorataNote ? (updated.since || f.dueDate) : `${f.month}-01`);
            return { ...f, amount: calc.amount, discount: calc.discount };
          });
        }
        return { ...prev, students: nextStudents, fees: nextFees };
      });
    },

    addTeacher: ({ name, speciality, phone, room, status, avatar, empCode, ...rest }) => {
      let id = '';
      setState((prev) => {
        const list = prev.therapists || [];
        const nextNum = list.reduce((m, t) => Math.max(m, Number(t.id.replace(/\D/g, '')) || 0), 0) + 1;
        id = `th${nextNum}`;
        const newT = {
          ...rest,
          id,
          empCode: empCode?.trim() || `EMP-${String(nextNum).padStart(3, '0')}`,
          avatar: avatar || `th${((nextNum - 1) % 6) + 1}`,
          name: name.trim(),
          speciality: speciality || 'Speech Therapy',
          phone: phone?.trim() ? (phone.startsWith('+91') ? phone : `+91 ${phone.trim()}`) : '+91 98120 00000',
          room: room?.trim() || 'Room 1',
          status: status || 'Active',
        };
        return { ...prev, therapists: [...list, newT] };
      });
      return id;
    },

    updateTeacher: (id, patch) => {
      setState((prev) => ({
        ...prev,
        therapists: (prev.therapists || []).map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
    },

    addStaffMember: ({ name, role = 'Front Desk', phone, email, avatar, empCode, ...rest }) => {
      let id = '';
      setState((prev) => {
        const list = prev.staffMembers || [];
        const nextNum = list.reduce((m, s) => Math.max(m, Number(s.id.replace(/\D/g, '')) || 0), 0) + 1;
        id = `st${nextNum}`;
        const newS = {
          ...rest,
          id,
          role,
          empCode: empCode?.trim() || `FD-${String(nextNum).padStart(3, '0')}`,
          avatar: avatar || 'frontdesk',
          name: name.trim(),
          phone: phone?.trim() ? (phone.startsWith('+91') ? phone : `+91 ${phone.trim()}`) : '',
          email: email?.trim() || '',
          status: rest.status || 'Active',
        };
        return { ...prev, staffMembers: [...list, newS] };
      });
      return id;
    },

    updateStaffMember: (id, patch) => {
      setState((prev) => ({
        ...prev,
        staffMembers: (prev.staffMembers || []).map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
    },

    addRoom: ({ name, floor, type, capacity, status }) => {
      let id = '';
      setState((prev) => {
        const list = prev.rooms || DEFAULT_ROOMS;
        const nextNum = list.reduce((m, r) => Math.max(m, Number(r.id.replace(/\D/g, '')) || 0), 0) + 1;
        id = `rm${nextNum}`;
        const newR = {
          id,
          name: name.trim(),
          floor: floor?.trim() || 'Ground Floor',
          type: type || 'General Therapy',
          capacity: Number(capacity) || 2,
          status: status || 'Active',
        };
        return { ...prev, rooms: [...list, newR] };
      });
      return id;
    },

    updateRoom: (id, patch) => {
      setState((prev) => ({
        ...prev,
        rooms: (prev.rooms || DEFAULT_ROOMS).map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }));
    },

    addSpeciality: ({ name, short, active }) => {
      let id = '';
      setState((prev) => {
        const list = prev.specialities || DEFAULT_SPECIALITIES;
        id = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `sp-${list.length + 1}`;
        const newS = {
          id,
          name: name.trim(),
          short: short?.trim() || name.trim().split(' ')[0],
          active: active !== false,
        };
        return { ...prev, specialities: [...list, newS] };
      });
      return id;
    },

    updateSpeciality: (id, patch) => {
      setState((prev) => ({
        ...prev,
        specialities: (prev.specialities || DEFAULT_SPECIALITIES).map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
    },

    savePaperIntake: (enquiryId, data) => {
      setState((prev) => {
        const conds = data?.conditions || [];
        const alerts = conds.filter((c) => ['Fits', 'Seizures', 'Food Allergy'].includes(c));
        const nextStudents = prev.students.map((st) => {
          if (st.enquiryId !== enquiryId) return st;
          return {
            ...st,
            conditions: conds,
            alerts,
            medicines: data?.medicines ?? st.medicines,
            weight: data?.weight || st.weight,
            height: data?.height || st.height,
            aadhaar: data?.aadhaar || st.aadhaar,
            concern: data?.diagnosis || st.concern,
          };
        });
        return {
          ...prev,
          students: nextStudents,
          intakeStatus: { ...prev.intakeStatus, [enquiryId]: 'Filled · paper' },
          intakes: { ...(prev.intakes || {}), [enquiryId]: { ...(data || {}), savedAt: nowStamp() } },
          enquiries: prev.enquiries.map((e) => {
            if (e.id !== enquiryId) return e;
            const log = { id: `${enquiryId}-${Date.now()}`, at: nowStamp(), by: 'Ritika (Front desk)', channel: 'Questionnaire', note: 'Paper intake questionnaire saved' };
            return { ...e, interactions: [log, ...(e.interactions || [])] };
          }),
        };
      });
    },

    scheduleSessions: ({ childId, therapy, therapistId, date, start, end, hrs, room, assignment }) => {
      const hours = end ? Math.max(0.5, Math.round(((toMin(end) - toMin(start)) / 60) * 10) / 10) : (Number(hrs) || 1);
      const finalEnd = end || addHoursToTime(start, hours);
      const dayName = dayNameFromIso(date);
      setState((prev) => {
        const existing = prev.timetables[childId] || WEEKDAYS.map((day) => ({ day, sessions: [] }));
        const targetDay = existing.some((d) => d.day === dayName) ? dayName : 'Mon';
        const updated = existing.map((d) => {
          if (d.day !== targetDay) return d;
          const slot = { id: `SES-${Date.now()}`, day: targetDay, date, start, end: finalEnd, hours, therapy, therapist: therapistId, room: room || 'Room 1', assignment: assignment || '' };
          return { ...d, sessions: [...d.sessions, slot].sort((a, b) => (a.date || '').localeCompare(b.date || '') || toMin(a.start) - toMin(b.start)) };
        });
        return { ...prev, timetables: { ...prev.timetables, [childId]: updated } };
      });
    },

    updateSessionSlot: ({ childId, day, date: oldDate, oldStart, newDate, newStart, newEnd, therapistId, room, assignment }) => {
      setState((prev) => {
        const existing = prev.timetables[childId];
        if (!existing) return prev;
        let moved = null;
        const stripped = existing.map((d) => {
          if (d.day !== day) return d;
          const keep = [];
          for (const s of d.sessions) {
            const match = s.start === oldStart && (!oldDate || s.date === oldDate);
            if (match && !moved) {
              const hours = newEnd ? Math.max(0.5, Math.round(((toMin(newEnd) - toMin(newStart)) / 60) * 10) / 10) : s.hours;
              const end = newEnd || addHoursToTime(newStart, s.hours);
              const nextDate = newDate || s.date;
              moved = { ...s, date: nextDate, day: nextDate ? dayNameFromIso(nextDate) : s.day, start: newStart, end, hours, therapist: therapistId, room, assignment: assignment ?? s.assignment };
            } else {
              keep.push(s);
            }
          }
          return { ...d, sessions: keep };
        });
        if (!moved) return prev;
        const targetDay = stripped.some((d) => d.day === moved.day) ? moved.day : day;
        const updated = stripped.map((d) => (d.day === targetDay ? { ...d, sessions: [...d.sessions, moved].sort((a, b) => (a.date || '').localeCompare(b.date || '') || toMin(a.start) - toMin(b.start)) } : d));
        return { ...prev, timetables: { ...prev.timetables, [childId]: updated } };
      });
    },

    cancelSessionSlot: ({ childId, day, date, start }) => {
      setState((prev) => {
        const existing = prev.timetables[childId];
        if (!existing) return prev;
        const updated = existing.map((d) => (d.day === day ? { ...d, sessions: d.sessions.filter((s) => !(s.start === start && (!date || s.date === date))) } : d));
        return { ...prev, timetables: { ...prev.timetables, [childId]: updated } };
      });
    },

    checkInSession: ({ sessionId, studentId, date, therapy, therapistId, room, scheduledStart, scheduledEnd, hours, checkInAt, note = '' }) => {
      const nowMs = Date.now();
      const nowStr = checkInAt || new Date(nowMs).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
      setState((prev) => {
        const logs = prev.attendanceLogs || [];
        const exists = logs.find((l) => l.sessionId === sessionId && l.date === date);
        const entry = {
          id: exists?.id || `ATT-${nowMs}`,
          sessionId,
          studentId,
          date,
          therapy,
          therapistId,
          room: room || 'Room 1',
          scheduledStart,
          scheduledEnd,
          hours: hours || 1,
          checkInAt: nowStr,
          checkInMs: exists?.checkInMs || nowMs,
          checkOutAt: exists?.checkOutAt || '',
          checkOutMs: exists?.checkOutMs || null,
          status: 'Checked In',
          markedBy: 'Front Desk',
          note: note || exists?.note || '',
        };
        const nextLogs = exists ? logs.map((l) => (l.id === exists.id ? entry : l)) : [entry, ...logs];
        return { ...prev, attendanceLogs: nextLogs };
      });
    },

    checkOutSession: ({ sessionId, studentId, date, checkOutAt, note }) => {
      const nowMs = Date.now();
      const nowStr = checkOutAt || new Date(nowMs).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
      setState((prev) => {
        const logs = prev.attendanceLogs || [];
        const nextLogs = logs.map((l) => {
          if (!(l.sessionId === sessionId && l.date === date)) return l;
          const elapsedMs = l.checkInMs ? Math.max(0, nowMs - l.checkInMs) : 0;
          const calcHrs = Math.round((elapsedMs / 3600000) * 100) / 100;
          const durationHrs = calcHrs >= 0.1 ? calcHrs : (Number(l.hours) || 1);
          return { ...l, checkOutAt: nowStr, checkOutMs: nowMs, durationHrs, status: 'Present', note: note ?? l.note };
        });
        const target = nextLogs.find((l) => l.sessionId === sessionId && l.date === date);
        const nextStudents = (prev.students || []).map((st) => {
          if (st.id !== studentId) return st;
          const att = st.attendance || [];
          const has = att.some((a) => a.sessionId === sessionId && a.date === date);
          const rec = { date, sessionId, status: 'Attended', hours: target?.durationHrs ?? target?.hours ?? 1, checkInAt: target?.checkInAt || '', checkOutAt: nowStr };
          return { ...st, attendance: has ? att.map((a) => (a.sessionId === sessionId && a.date === date ? rec : a)) : [...att, rec] };
        });
        return { ...prev, attendanceLogs: nextLogs, students: nextStudents };
      });
    },

    markSessionAbsent: ({ sessionId, studentId, date, therapy, therapistId, room, scheduledStart, scheduledEnd, hours, note = '' }) => {
      setState((prev) => {
        const logs = prev.attendanceLogs || [];
        const exists = logs.find((l) => l.sessionId === sessionId && l.date === date);
        const entry = {
          id: exists?.id || `ATT-${Date.now()}`,
          sessionId,
          studentId,
          date,
          therapy,
          therapistId,
          room: room || 'Room 1',
          scheduledStart,
          scheduledEnd,
          hours: hours || 1,
          checkInAt: '',
          checkOutAt: '',
          status: 'Absent',
          markedBy: 'Front Desk',
          note,
        };
        const nextLogs = exists ? logs.map((l) => (l.id === exists.id ? entry : l)) : [entry, ...logs];
        const nextStudents = (prev.students || []).map((st) => {
          if (st.id !== studentId) return st;
          const att = st.attendance || [];
          const has = att.some((a) => a.sessionId === sessionId && a.date === date);
          const rec = { date, sessionId, status: 'Absent', hours: 0 };
          return { ...st, attendance: has ? att.map((a) => (a.sessionId === sessionId && a.date === date ? rec : a)) : [...att, rec] };
        });
        return { ...prev, attendanceLogs: nextLogs, students: nextStudents };
      });
    },

    staffLogin: ({ staffId = '', name = 'Ritika Chauhan', email = 'frontdesk@blessings.in', role = 'Front Desk' } = {}) => {
      const nowMs = Date.now();
      const date = new Date(nowMs).toISOString().slice(0, 10);
      const loginAt = new Date(nowMs).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
      setState((prev) => {
        const logs = prev.staffLoginLogs || [];
        // One punch-in and one punch-out allowed per day per staff member
        const matchStaff = (l) => (staffId ? l.staffId === staffId : (!l.staffId && l.staffName === name));
        if (logs.some((l) => l.date === date && matchStaff(l))) return prev;
        const entry = {
          id: `LOG-${nowMs}`,
          staffId,
          role,
          staffName: name,
          email,
          date,
          loginAt,
          loginMs: nowMs,
          logoutAt: '',
          logoutMs: null,
          durationHrs: 0,
          status: 'Logged In',
        };
        return { ...prev, staffLoginLogs: [entry, ...logs] };
      });
    },

    staffLogout: (staffId = '') => {
      const nowMs = Date.now();
      const date = new Date(nowMs).toISOString().slice(0, 10);
      const logoutAt = new Date(nowMs).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
      setState((prev) => {
        const logs = prev.staffLoginLogs || [];
        const nextLogs = logs.map((l) => {
          const matchStaff = staffId ? l.staffId === staffId : !l.staffId;
          if (l.date !== date || l.status !== 'Logged In' || !matchStaff) return l;
          const elapsedMs = l.loginMs ? Math.max(0, nowMs - l.loginMs) : 0;
          const durationHrs = Math.round((elapsedMs / 3600000) * 100) / 100;
          return { ...l, logoutAt, logoutMs: nowMs, durationHrs, status: 'Logged Out' };
        });
        return { ...prev, staffLoginLogs: nextLogs };
      });
    },

    recordOfflinePayment: ({ studentId, feeId, amount, method = 'Cash', ref = '', paidOn, note = '' }) => {
      let receiptNo = '';
      setState((prev) => {
        const payAmt = Number(amount) || 0;
        if (payAmt <= 0) return prev;
        const prefix = prev.centreSettings?.receiptPrefix || 'BLS/2026-27/';
        const nextNum = (prev.receipts || []).length + 1;
        receiptNo = `${prefix}${String(nextNum).padStart(4, '0')}`;
        const dateStr = paidOn || new Date().toISOString().slice(0, 10);
        const targetFee = (prev.fees || []).find((f) => f.id === feeId || (!feeId && f.studentId === studentId));
        const nextFees = targetFee
          ? (prev.fees || []).map((f) => {
              if (f.id !== targetFee.id) return f;
              const net = Math.max(0, f.amount - (f.discount || 0));
              const newPaid = (f.paid || 0) + payAmt;
              const nextStatus = newPaid >= net ? 'Paid' : 'Part paid';
              return { ...f, paid: newPaid, status: nextStatus, method, ref: ref || receiptNo, paidOn: dateStr, receiptNo };
            })
          : prev.fees || [];
        const newReceipt = {
          id: `RCP-${Date.now()}`,
          no: receiptNo,
          studentId,
          feeId: targetFee?.id || '',
          amount: payAmt,
          mode: method,
          ref: ref || receiptNo,
          date: dateStr,
          note,
          enteredBy: 'Super Admin',
        };
        return { ...prev, fees: nextFees, receipts: [newReceipt, ...(prev.receipts || [])] };
      });
      return receiptNo;
    },

    submitQrProof: ({ studentId, month, amount, utr, paidOn, app = 'UPI App', screenshot = '', fileName = '' }) => {
      let id = '';
      setState((prev) => {
        const list = prev.qrProofs || [];
        id = `QR-${String(list.length + 1).padStart(4, '0')}`;
        const dateStr = paidOn || new Date().toISOString().slice(0, 10);
        const entry = {
          id,
          studentId,
          child: studentId,
          month,
          amount: Number(amount) || 0,
          utr: String(utr || '').trim(),
          date: dateStr,
          paidOn: dateStr,
          uploaded: 'Just now',
          app,
          screenshot,
          fileName,
          status: 'Pending',
        };
        return { ...prev, qrProofs: [entry, ...list] };
      });
      return id;
    },

    verifyQrProof: (proofId) => {
      let receiptNo = '';
      setState((prev) => {
        const proof = (prev.qrProofs || []).find((q) => q.id === proofId);
        if (!proof || proof.status !== 'Pending') return prev;
        const prefix = prev.centreSettings?.receiptPrefix || 'BLS/2026-27/';
        const nextNum = (prev.receipts || []).length + 1;
        receiptNo = `${prefix}${String(nextNum).padStart(4, '0')}`;
        const dateStr = new Date().toISOString().slice(0, 10);
        const targetFee =
          (prev.fees || []).find((f) => f.id === proof.feeId) ||
          (prev.fees || []).find((f) => f.studentId === proof.studentId && f.status !== 'Paid') ||
          (prev.fees || []).find((f) => f.studentId === proof.studentId);
        const nextFees = targetFee
          ? (prev.fees || []).map((f) => {
              if (f.id !== targetFee.id) return f;
              const net = Math.max(0, f.amount - (f.discount || 0));
              const newPaid = (f.paid || 0) + (Number(proof.amount) || 0);
              return { ...f, paid: newPaid, status: newPaid >= net ? 'Paid' : 'Part paid', method: 'UPI QR', ref: proof.utr || proof.id, paidOn: dateStr, receiptNo };
            })
          : prev.fees || [];
        const newReceipt = {
          id: `RCP-${Date.now()}`,
          no: receiptNo,
          studentId: proof.studentId,
          feeId: targetFee?.id || '',
          amount: Number(proof.amount) || 0,
          mode: 'UPI QR',
          ref: proof.utr || proof.id,
          date: dateStr,
          enteredBy: 'Super Admin (QR Verified)',
        };
        return {
          ...prev,
          qrProofs: (prev.qrProofs || []).map((q) => (q.id === proofId ? { ...q, status: 'Verified', receiptNo } : q)),
          fees: nextFees,
          receipts: [newReceipt, ...(prev.receipts || [])],
        };
      });
      return receiptNo;
    },

    rejectQrProof: (proofId, reason = 'UTR not matched in bank statement') => {
      setState((prev) => ({
        ...prev,
        qrProofs: (prev.qrProofs || []).map((q) => (q.id === proofId ? { ...q, status: 'Rejected', reason } : q)),
      }));
    },

    addLeaveRequest: ({ therapistId, therapistName, type, from, to, days, reason }) => {
      let id = '';
      setState((prev) => {
        const list = prev.leaveRequests || [];
        id = `LV-${String(list.length + 1).padStart(3, '0')}`;
        const entry = {
          id,
          therapistId,
          th: therapistId,
          therapistName,
          type,
          from,
          to,
          days: Number(days) || 1,
          reason: reason?.trim() || 'Personal work',
          status: 'Pending',
        };
        return { ...prev, leaveRequests: [entry, ...list] };
      });
      return id;
    },

    approveLeave: (id) => {
      setState((prev) => ({
        ...prev,
        leaveRequests: (prev.leaveRequests || []).map((l) => (l.id === id ? { ...l, status: 'Approved' } : l)),
      }));
    },

    rejectLeave: (id, note = '') => {
      setState((prev) => ({
        ...prev,
        leaveRequests: (prev.leaveRequests || []).map((l) => (l.id === id ? { ...l, status: 'Rejected', note } : l)),
      }));
    },

    updateFeeSlab: (hours, newFee) => {
      setState((prev) => ({
        ...prev,
        feeSlabs: (prev.feeSlabs || feeSlabs).map((sl) => (sl.hours === hours ? { ...sl, fee: Number(newFee) || sl.fee } : sl)),
      }));
    },

    updateCentreSettings: (patch) => {
      setState((prev) => ({
        ...prev,
        centreSettings: { ...(prev.centreSettings || DEFAULT_CENTRE_SETTINGS), ...patch },
      }));
    },

    addHoliday: ({ name, date, category = 'Festival', appliesTo = 'All (Centre Closed)', note = '' }) => {
      let id = '';
      setState((prev) => {
        const list = prev.holidays || [];
        id = `HOL-${String(list.length + 1).padStart(3, '0')}-${Date.now().toString(36).slice(-3)}`;
        const entry = {
          id,
          name: name.trim(),
          date,
          category,
          appliesTo,
          note: note.trim(),
        };
        return { ...prev, holidays: [...list, entry].sort((a, b) => (a.date || '').localeCompare(b.date || '')) };
      });
      return id;
    },

    updateHoliday: (id, patch) => {
      setState((prev) => ({
        ...prev,
        holidays: (prev.holidays || [])
          .map((h) => (h.id === id ? { ...h, ...patch } : h))
          .sort((a, b) => (a.date || '').localeCompare(b.date || '')),
      }));
    },

    deleteHoliday: (id) => {
      setState((prev) => ({
        ...prev,
        holidays: (prev.holidays || []).filter((h) => h.id !== id),
      }));
    },

    updateOwnerAvailability: (patch) => {
      setState((prev) => ({
        ...prev,
        ownerAvailability: { ...(prev.ownerAvailability || DEFAULT_OWNER_AVAILABILITY), ...patch },
      }));
    },
  }), []);

  const value = useMemo(
    () => ({
      dateRange,
      setDateRange,
      activeTeacherId,
      setActiveTeacherId,
      activeChildId,
      setActiveChildId,
      guestUser,
      isGuest: !!guestUser,
      students: state.students,
      enquiries: state.enquiries,
      appointments,
      intakeStatus: state.intakeStatus,
      intakes: state.intakes || {},
      timetables: state.timetables,
      fees: state.fees || [],
      therapists: state.therapists || [],
      staffMembers: state.staffMembers || [],
      rooms: state.rooms || DEFAULT_ROOMS,
      specialities: state.specialities || DEFAULT_SPECIALITIES,
      attendanceLogs: state.attendanceLogs || [],
      staffLoginLogs: state.staffLoginLogs || [],
      qrProofs: state.qrProofs || [],
      receipts: state.receipts || [],
      leaveRequests: state.leaveRequests || [],
      feeSlabs: state.feeSlabs || feeSlabs,
      centreSettings: state.centreSettings || DEFAULT_CENTRE_SETTINGS,
      holidays: state.holidays || [],
      guestUsers: state.guestUsers || [],
      ownerAvailability: state.ownerAvailability || DEFAULT_OWNER_AVAILABILITY,
      ...actions,
    }),
    [dateRange, activeTeacherId, activeChildId, guestUser, state.students, state.enquiries, appointments, state.intakeStatus, state.intakes, state.timetables, state.fees, state.therapists, state.staffMembers, state.rooms, state.specialities, state.attendanceLogs, state.staffLoginLogs, state.qrProofs, state.receipts, state.leaveRequests, state.feeSlabs, state.centreSettings, state.holidays, state.guestUsers, state.ownerAvailability, actions]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useProtoStore = () => useContext(Ctx);