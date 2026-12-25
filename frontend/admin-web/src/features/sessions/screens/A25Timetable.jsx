import { useMemo, useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconPlus } from '@tabler/icons-react';
import { Badge, Button, Input, Modal, Segmented, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import TimeGrid from '@shared/web/TimeGrid/TimeGrid';
import {
  useCreateTimetableSlotsMutation,
  useGetRoomsQuery,
  useGetStudentsQuery,
  useGetTeachersQuery,
  useGetTherapyTypesQuery,
  useGetTimetableQuery,
  usePatchTimetableSlotMutation,
} from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-25', title: 'Session Calendar', path: 'timetable', section: 'Calendars', states: ['default', 'loading', 'error'] };

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const toIstIso = (v) => {
  if (!v) return '';
  if (v instanceof Date) return v.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const str = String(v);
  return /^\d{4}-\d{2}-\d{2}/.test(str) ? str.slice(0, 10) : str;
};
const toMin = (hhmm) => {
  const [h, m] = String(hhmm || '09:00').slice(0, 5).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
const to24h = (label) => {
  const m = String(label || '').trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  if (!m) return '10:00';
  let h = Number(m[1]);
  const min = m[2];
  const ap = (m[3] || '').toLowerCase();
  if (ap === 'pm' && h < 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${min}`;
};
const addDays = (iso, n) => {
  const dt = new Date(`${iso}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
};
const mondayOf = (iso) => {
  const dt = new Date(`${iso}T12:00:00Z`);
  const dow = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - dow);
  return dt.toISOString().slice(0, 10);
};
const weekdayOf = (iso) => {
  const dow = new Date(`${iso}T12:00:00Z`).getUTCDay();
  return dow === 0 ? 7 : dow;
};
const slotMatchesDate = (sl, dateIso) => {
  const explicit = toIstIso(sl.sessionDate || sl.date);
  if (explicit) return explicit === dateIso;
  if (Number(sl.weekday) !== weekdayOf(dateIso)) return false;
  const vf = toIstIso(sl.validFrom);
  const vt = toIstIso(sl.validTo);
  if (vf && vf > dateIso) return false;
  if (vt && vt < dateIso) return false;
  return true;
};

export default function A25Timetable() {
  const toast = useToast();
  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [view, setView] = useState('week');
  const [anchor, setAnchor] = useState(todayIst);
  const [thFilter, setThFilter] = useState('all');
  const [stFilter, setStFilter] = useState('all');
  const [spFilter, setSpFilter] = useState('all');
  const [rmFilter, setRmFilter] = useState('all');

  const [bookOpen, setBookOpen] = useState(false);
  const [bookForm, setBookForm] = useState({ studentId: '', therapyTypeId: '', therapistId: '', roomId: '', sessionDate: todayIst, startAt: '10:00', endAt: '11:00' });
  const [selectedSlot, setSelectedSlot] = useState(null);

  const weekDates = useMemo(() => {
    const mon = mondayOf(anchor);
    return Array.from({ length: 6 }, (_, i) => addDays(mon, i));
  }, [anchor]);

  const from = view === 'day' ? anchor : weekDates[0];
  const to = view === 'day' ? anchor : weekDates[5];

  const ttQ = useGetTimetableQuery({ from, to });
  const thQ = useGetTeachersQuery();
  const stQ = useGetStudentsQuery();
  const spQ = useGetTherapyTypesQuery();
  const rmQ = useGetRoomsQuery();
  const [createSlots, { isLoading: creating }] = useCreateTimetableSlotsMutation();
  const [patchSlot, { isLoading: patching }] = usePatchTimetableSlotMutation();

  const teachers = Array.isArray(thQ.data) ? thQ.data : thQ.data?.items || [];
  const students = Array.isArray(stQ.data) ? stQ.data : stQ.data?.items || [];
  const therapies = Array.isArray(spQ.data) ? spQ.data : spQ.data?.items || [];
  const rooms = Array.isArray(rmQ.data) ? rmQ.data : rmQ.data?.items || [];
  const rawSlots = Array.isArray(ttQ.data) ? ttQ.data : ttQ.data?.items || [];

  const studentAvatarMap = useMemo(() => new Map(students.map((st) => [st.id, st.avatarUrl || st.id])), [students]);
  const teacherAvatarMap = useMemo(() => new Map(teachers.map((t) => [t.id, t.avatarUrl || t.id])), [teachers]);

  const filteredSlots = useMemo(() => {
    return rawSlots.filter((sl) => {
      if (thFilter !== 'all' && sl.therapistId !== thFilter) return false;
      if (stFilter !== 'all' && sl.studentId !== stFilter) return false;
      if (spFilter !== 'all' && sl.therapyTypeId !== spFilter) return false;
      if (rmFilter !== 'all' && (sl.roomName || sl.room || '') !== rmFilter) return false;
      return true;
    });
  }, [rawSlots, thFilter, stFilter, spFilter, rmFilter]);

  const columns = useMemo(() => {
    if (view === 'day' && thFilter === 'all' && teachers.length > 0) {
      return teachers.map((th) => ({
        key: th.id,
        date: anchor,
        therapistId: th.id,
        title: th.name,
        sub: th.speciality || 'Therapist',
        isToday: anchor === todayIst,
        events: filteredSlots
          .filter((sl) => sl.therapistId === th.id && slotMatchesDate(sl, anchor))
          .map((sl) => ({
            id: sl.id,
            startMin: toMin(sl.startAt),
            endMin: Math.max(toMin(sl.startAt) + 15, toMin(sl.endAt)),
            title: sl.studentName || 'Student',
            sub: `${sl.therapyName || 'Therapy'} · ${sl.roomName || sl.room || 'Room'}`,
            avatarId: studentAvatarMap.get(sl.studentId) || sl.studentId,
            avatarName: sl.studentName || 'S',
            secondaryAvatarId: th.avatarUrl || th.id,
            secondaryAvatarName: th.name,
            tone: 'green',
            meta: sl,
          })),
      }));
    }

    const dates = view === 'day' ? [anchor] : weekDates;
    return dates.map((d, i) => ({
      key: d,
      date: d,
      title: `${WEEKDAYS[i] || new Date(`${d}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short' })} · ${formatDate(d).slice(0, 6)}`,
      sub: d === todayIst ? 'Today · Sessions' : 'Sessions',
      isToday: d === todayIst,
      events: filteredSlots
        .filter((sl) => slotMatchesDate(sl, d))
        .map((sl) => ({
          id: sl.id,
          startMin: toMin(sl.startAt),
          endMin: Math.max(toMin(sl.startAt) + 15, toMin(sl.endAt)),
          title: sl.studentName || 'Student',
          sub: `${sl.therapyName || 'Therapy'} · ${sl.therapistName || 'Teacher'} · ${sl.roomName || sl.room || 'Room'}`,
          avatarId: studentAvatarMap.get(sl.studentId) || sl.studentId,
          avatarName: sl.studentName || 'S',
          secondaryAvatarId: teacherAvatarMap.get(sl.therapistId) || sl.therapistId,
          secondaryAvatarName: sl.therapistName || 'T',
          tone: 'green',
          meta: sl,
        })),
    }));
  }, [view, anchor, weekDates, thFilter, teachers, filteredSlots, todayIst, studentAvatarMap, teacherAvatarMap]);

  const openBook = (dateIso, startLabel, presetTh = '') => {
    const start24 = to24h(startLabel);
    const [h, m] = start24.split(':').map(Number);
    const endH = Math.min(18, h + 1);
    const end24 = `${String(endH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    setBookForm({
      studentId: '',
      therapyTypeId: therapies[0]?.id || '',
      therapistId: presetTh || (thFilter !== 'all' ? thFilter : ''),
      roomId: rooms[0]?.id || '',
      sessionDate: dateIso,
      startAt: start24,
      endAt: end24,
    });
    setBookOpen(true);
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!bookForm.studentId || !bookForm.therapistId || !bookForm.therapyTypeId) {
      toast.error('Select student, therapy, and teacher');
      return;
    }
    const dow = new Date(`${bookForm.sessionDate}T12:00:00Z`).getUTCDay() || 7;
    try {
      await createSlots([
        {
          studentId: bookForm.studentId,
          therapistId: bookForm.therapistId,
          therapyTypeId: bookForm.therapyTypeId,
          roomId: bookForm.roomId || null,
          sessionDate: bookForm.sessionDate,
          weekday: dow,
          startAt: bookForm.startAt,
          endAt: bookForm.endAt,
        },
      ]).unwrap();
      toast('Booked session');
      setBookOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to book session'));
    }
  };

  const handleCancelSlot = async () => {
    if (!selectedSlot) return;
    try {
      await patchSlot({ id: selectedSlot.id, status: 'cancelled' }).unwrap();
      toast('Cancelled session');
      setSelectedSlot(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to cancel session'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '1 1 0%', minHeight: 0 }}>
      <div className={s.calBar}>
        <div className={s.calNav}>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(addDays(anchor, view === 'day' ? -1 : -7))}><IconChevronLeft size={16} /></Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(todayIst)}>Today</Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(addDays(anchor, view === 'day' ? 1 : 7))}><IconChevronRight size={16} /></Button>
          <span className={s.calTitle}>{view === 'day' ? formatDate(anchor) : `${formatDate(weekDates[0])} – ${formatDate(weekDates[5])}`}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Button size="sm" block={false} onClick={() => openBook(anchor, '10:00 am')}>
            <IconPlus size={15} />Book session
          </Button>
          <SearchSelect compact allowAll allLabel="All Students" value={stFilter} onChange={setStFilter} options={students.map((st) => ({ value: st.id, label: st.name, sub: st.admissionNo }))} />
          <SearchSelect compact allowAll allLabel="All Therapies" value={spFilter} onChange={setSpFilter} options={therapies.map((sp) => ({ value: sp.id, label: sp.name }))} />
          <SearchSelect compact allowAll allLabel="All Teachers" value={thFilter} onChange={setThFilter} options={teachers.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))} />
          <SearchSelect compact allowAll allLabel="All Rooms" value={rmFilter} onChange={setRmFilter} options={rooms.map((rm) => ({ value: rm.name, label: rm.name }))} />
          {(thFilter !== 'all' || stFilter !== 'all' || spFilter !== 'all' || rmFilter !== 'all') && (
            <Button size="sm" block={false} variant="ghost" onClick={() => { setThFilter('all'); setStFilter('all'); setSpFilter('all'); setRmFilter('all'); }}>
              Reset
            </Button>
          )}
          <Segmented value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]} />
        </div>
      </div>

      <StateView q={ttQ} rows={5}>
        {() => (
          <TimeGrid
            columns={columns}
            slotMinutes={30}
            minColWidth={view === 'day' && thFilter === 'all' ? 210 : 250}
            onSlotClick={(col, timeStr) => openBook(col.date || col.key, timeStr, col.therapistId || '')}
            onEventClick={(ev) => setSelectedSlot(ev)}
          />
        )}
      </StateView>

      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title="Book Session" size="md">
        <form onSubmit={handleBook} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <SearchSelect label="Student" value={bookForm.studentId} onChange={(val) => setBookForm({ ...bookForm, studentId: val })} options={students.map((st) => ({ value: st.id, label: st.name, sub: st.admissionNo }))} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <SearchSelect label="Therapy" value={bookForm.therapyTypeId} onChange={(val) => setBookForm({ ...bookForm, therapyTypeId: val })} options={therapies.map((sp) => ({ value: sp.id, label: sp.name }))} />
            <SearchSelect label="Teacher" value={bookForm.therapistId} onChange={(val) => setBookForm({ ...bookForm, therapistId: val })} options={teachers.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <Input label="Date" type="date" value={bookForm.sessionDate} onChange={(e) => setBookForm({ ...bookForm, sessionDate: e.target.value })} required />
            <Input label="Start" type="time" value={bookForm.startAt} onChange={(e) => setBookForm({ ...bookForm, startAt: e.target.value })} required />
            <Input label="End" type="time" value={bookForm.endAt} onChange={(e) => setBookForm({ ...bookForm, endAt: e.target.value })} required />
          </div>
          <SearchSelect label="Room" value={bookForm.roomId} onChange={(val) => setBookForm({ ...bookForm, roomId: val })} options={rooms.map((r) => ({ value: r.id, label: r.name }))} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button type="button" size="sm" block={false} variant="outline" onClick={() => setBookOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" block={false} loading={creating} disabled={creating}>Book Session</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!selectedSlot} onClose={() => setSelectedSlot(null)} title="Session Details" size="sm">
        {selectedSlot && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className={s.kv}>Student<b>{selectedSlot.studentName || '—'}</b></div>
            <div className={s.kv}>Therapy<b>{selectedSlot.therapyName || '—'}</b></div>
            <div className={s.kv}>Teacher<b>{selectedSlot.therapistName || '—'}</b></div>
            <div className={s.kv}>Date<b>{formatDate(toIstIso(selectedSlot.sessionDate || selectedSlot.date))}</b></div>
            <div className={s.kv}>Time<b>{String(selectedSlot.startAt || '').slice(0, 5)} – {String(selectedSlot.endAt || '').slice(0, 5)}</b></div>
            <div className={s.kv}>Room<Badge>{selectedSlot.roomName || selectedSlot.room || '—'}</Badge></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button size="sm" block={false} variant="outline" onClick={() => setSelectedSlot(null)}>Close</Button>
              <Button size="sm" block={false} variant="danger" loading={patching} disabled={patching} onClick={handleCancelSlot}>Cancel Session</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
