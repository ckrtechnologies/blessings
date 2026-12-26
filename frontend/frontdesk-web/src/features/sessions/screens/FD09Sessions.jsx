import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconPlus, IconAlertTriangle, IconCircleCheck, IconChevronLeft, IconChevronRight, IconCopy } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Input, Modal, Segmented, StateView } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { useGetAttendanceListQuery } from '../../../store/deskApi';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import TimeGrid from '@shared/web/TimeGrid/TimeGrid';
import DuplicateSessionModal from '../components/DuplicateSessionModal';
import { WEEKDAYS, toMin } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import s from '../../desk.module.css';
import p from '@shared/web/page.module.css';

export const meta = { id: 'FD-09', title: 'Session Calendar', path: 'sessions', section: 'Sessions', states: ['default', 'loading', 'error'] };

const BASE_SLOTS = ['9:00 am', '10:00 am', '11:00 am', '12:00 pm', '2:00 pm', '3:00 pm', '4:00 pm', '5:00 pm'];
const TODAY_ISO = new Date().toISOString().slice(0, 10);

const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseIso = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseIso(iso); d.setDate(d.getDate() + n); return toIso(d); };
const mondayOf = (iso) => { const d = parseIso(iso); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return toIso(d); };
const to24h = (t) => { const m = toMin(t); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const from24h = (hhmm) => {
  const [h0, m] = (hhmm || '10:00').split(':').map(Number);
  const ap = h0 >= 12 ? 'pm' : 'am';
  const h = h0 % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
};
const fmtRange = (start, mins = 60) => {
  const st = toMin(start);
  const en = st + mins;
  const f = (m) => { let h = Math.floor(m / 60); const min = m % 60; const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}:${String(min).padStart(2, '0')} ${ap}`; };
  return `${start.replace(/ (am|pm)/, '')} – ${f(en)}`;
};

export default function FD09Sessions() {
  const { '*': paramTh } = useParams();
  const go = useGo();
  const toast = useToast();
  const { students, therapists, specialities, rooms, timetables, holidays, dateRange, dateBounds, scheduleSessions, updateSessionSlot, cancelSessionSlot } = useProtoStore();
  const [view, setView] = useState('week');
  const [anchor, setAnchor] = useState(TODAY_ISO);
  const [thFilter, setThFilter] = useState(paramTh || 'all');
  const [stFilter, setStFilter] = useState('all');
  const [spFilter, setSpFilter] = useState('all');
  const [rmFilter, setRmFilter] = useState('all');
  const [dupOpen, setDupOpen] = useState(false);
  const [dupSource, setDupSource] = useState(null);
  const didMountRange = useRef(false);

  useEffect(() => {
    if (!didMountRange.current) {
      didMountRange.current = true;
      return;
    }
    if (dateBounds?.from) setAnchor(dateBounds.from);
    if (dateRange === 'today') setView('day');
    else if (dateRange === 'this_week') setView('week');
    else if (dateRange === 'this_month') setView('month');
  }, [dateRange, dateBounds?.from, dateBounds?.to]);

  useEffect(() => {
    if (paramTh) setThFilter(paramTh);
  }, [paramTh]);

  const therapistById = (id) => therapists.find((t) => t.id === id) || { id, name: 'Teacher', speciality: '' };
  const therapyName = (id) => (specialities.find((sp) => sp.id === id) || {}).name || id;
  const activeTeacher = thFilter !== 'all' ? therapists.find((t) => t.id === thFilter) : null;
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ date: TODAY_ISO, start24: '10:00', end24: '11:00', therapist: 'th1', room: 'Room 1', assignment: '' });
  const [f, setF] = useState({ child: '', therapy: 'speech', th: 'th1', date: TODAY_ISO, start24: '10:00', end24: '11:00', room: 'Room 1', assignment: '' });

  const weekDates = useMemo(() => {
    const mon = mondayOf(anchor);
    return Array.from({ length: 6 }, (_, i) => addDays(mon, i));
  }, [anchor]);

  const attQ = useGetAttendanceListQuery({ from: weekDates[0], to: weekDates[5] });
  const attMap = useMemo(() => {
    const map = {};
    const list = Array.isArray(attQ.data) ? attQ.data : attQ.data?.items || [];
    for (const row of list) {
      if (!row.slotId || !row.sessionDate) continue;
      const dayKey = String(row.sessionDate).slice(0, 10);
      map[`${row.slotId}_${dayKey}`] = row;
    }
    return map;
  }, [attQ.data]);

  const badgeForSlot = (slotId, dateIso) => {
    const row = slotId ? attMap[`${slotId}_${dateIso}`] : null;
    if (!row) return {};
    if (row.mark === 'attended') return { badge: 'P', badgeTone: 'green', badgeTitle: 'Attendance marked: Present (locked)', attMark: row.mark };
    if (row.mark === 'absent') return { badge: 'A', badgeTone: 'red', badgeTitle: 'Attendance marked: Absent (locked)', attMark: row.mark };
    if (row.mark === 'cancelled') return { badge: 'C', badgeTone: 'amber', badgeTitle: 'Attendance marked: Cancelled (locked)', attMark: row.mark };
    return {};
  };

  const activeDayName = useMemo(() => {
    const dow = parseIso(anchor).getDay();
    return dow === 0 ? 'Mon' : WEEKDAYS[dow - 1];
  }, [anchor]);

  const allSlots = useMemo(() => {
    const out = [];
    for (const c of students.filter((k) => k.status === 'Active')) {
      if (stFilter !== 'all' && c.id !== stFilter) continue;
      for (const d of timetables[c.id] || []) {
        for (const x of d.sessions || []) {
          if (thFilter !== 'all' && x.therapist !== thFilter) continue;
          if (spFilter !== 'all' && x.therapyTypeId !== spFilter && x.therapy !== therapyName(spFilter)) continue;
          if (rmFilter !== 'all' && (x.room || '') !== rmFilter) continue;
          out.push({ ...x, day: d.day, c });
        }
      }
    }
    return out;
  }, [students, timetables, thFilter, stFilter, spFilter, rmFilter]);

  const timeRows = useMemo(() => {
    const custom = allSlots.map((x) => x.start);
    return Array.from(new Set([...BASE_SLOTS, ...custom])).sort((a, b) => toMin(a) - toMin(b));
  }, [allSlots]);

  const monthCells = useMemo(() => {
    const ref = parseIso(anchor);
    const first = new Date(ref.getFullYear(), ref.getMonth(), 1);
    const startIso = mondayOf(toIso(first));
    return Array.from({ length: 35 }, (_, i) => {
      const iso = addDays(startIso, i);
      const d = parseIso(iso);
      const dow = d.getDay();
      const dayName = dow === 0 ? null : WEEKDAYS[dow - 1];
      return { iso, dayNum: d.getDate(), inMonth: d.getMonth() === ref.getMonth(), isSun: dow === 0, dayName };
    });
  }, [anchor]);

  const headerTitle = useMemo(() => {
    if (view === 'day') return `${activeDayName} · ${formatDate(anchor)}`;
    if (view === 'week') return `${formatDate(weekDates[0]).slice(0, 6)} – ${formatDate(weekDates[5])}`;
    return parseIso(anchor).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  }, [view, weekDates, anchor, activeDayName]);

  const q = useMockQuery(() => allSlots, [allSlots]);

  const [saveError, setSaveError] = useState('');
  const [editError, setEditError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);

  const clash = useMemo(() => {
    if (!f.child || !f.date) return '';
    const st = toMin(from24h(f.start24));
    const en = toMin(from24h(f.end24));
    if (en <= st) return 'End time must be after start time.';
    if (st < 9 * 60 || en > 18 * 60) return 'Centre working hours are 9:00 AM – 6:00 PM.';
    const dow = parseIso(f.date).getDay();
    if (dow === 0) return 'Centre is closed on Sunday. Pick Mon–Sat.';
    const targetDay = WEEKDAYS[dow - 1];
    for (const c of students.filter((k) => k.status === 'Active')) {
      for (const d of timetables[c.id] || []) {
        if (d.day !== targetDay) continue;
        for (const x of d.sessions || []) {
          if (x.date && x.date !== f.date) continue;
          if (x.validFrom && f.date < x.validFrom) continue;
          if (x.validTo && f.date > x.validTo) continue;
          if (toMin(x.start) >= en || toMin(x.end) <= st) continue;
          if (c.id === f.child) {
            return `${c.name} already has ${therapyName(x.therapy) || x.therapyName || 'a session'} with ${therapistById(x.therapist).name} (${x.start} – ${x.end}) on ${formatDate(f.date)}.`;
          }
          if (x.therapist === f.th) {
            return `${therapistById(f.th).name} already has ${c.name} ${x.start} – ${x.end} on ${formatDate(f.date)}.`;
          }
        }
      }
    }
    return '';
  }, [f, timetables, students]);

  const startCreate = (dateIso = TODAY_ISO, slotTime = '10:00 am', presetTherapistId = '') => {
    if (!students.length) {
      toast('Admit a student first before booking a session');
      go('students');
      return;
    }
    const st24 = to24h(slotTime);
    const enMin = toMin(slotTime) + 60;
    const en24 = `${String(Math.floor(enMin / 60)).padStart(2, '0')}:${String(enMin % 60).padStart(2, '0')}`;
    const defaultTh = presetTherapistId || (thFilter !== 'all' ? thFilter : '');
    const thObj = defaultTh ? therapists.find((t) => t.id === defaultTh) : null;
    setF({
      child: '',
      therapy: '',
      th: defaultTh,
      date: dateIso,
      start24: st24,
      end24: en24,
      room: thObj?.room || '',
      assignment: '',
    });
    setSaveError('');
    setOpen(true);
  };

  const selectedStudent = useMemo(() => students.find((x) => x.id === f.child) || null, [students, f.child]);

  const therapyOptions = useMemo(() => {
    if (!selectedStudent) return [];
    const allocatedIds = [...new Set((selectedStudent.therapies || []).map((x) => x.t))];
    const active = specialities.filter((sp) => sp.active !== false);
    const prioritized = [
      ...active.filter((sp) => allocatedIds.includes(sp.id)),
      ...active.filter((sp) => !allocatedIds.includes(sp.id)),
    ];
    return prioritized.map((sp) => ({
      value: sp.id,
      label: sp.name,
      sub: allocatedIds.includes(sp.id) ? 'Allocated in student plan' : 'Therapy type',
    }));
  }, [selectedStudent, specialities]);

  const teacherOptions = useMemo(() => {
    if (!selectedStudent || !f.therapy) return [];
    const spName = therapyName(f.therapy);
    const allocThIds = [...new Set((selectedStudent.therapies || []).filter((x) => x.t === f.therapy).map((x) => x.th))];
    const activeTeachers = therapists.filter((t) => (t.status || 'Active') === 'Active');
    const matchesSpec = (t) => (t.specialities?.length ? t.specialities.includes(spName) : t.speciality === spName);
    const ordered = [
      ...activeTeachers.filter((t) => allocThIds.includes(t.id)),
      ...activeTeachers.filter((t) => !allocThIds.includes(t.id) && matchesSpec(t)),
      ...activeTeachers.filter((t) => !allocThIds.includes(t.id) && !matchesSpec(t)),
    ];
    return ordered.map((t) => ({
      value: t.id,
      label: t.name,
      sub: `${t.specialities?.length ? t.specialities.join(', ') : t.speciality}${allocThIds.includes(t.id) ? ' · Allocated' : ''} · ${t.room || 'Room 1'}`,
    }));
  }, [f.therapy, selectedStudent, therapists, specialities]);

  const onSelectStudent = (childId) => {
    const st = students.find((x) => x.id === childId);
    const firstAlloc = st?.therapies?.[0];
    const firstTh = firstAlloc?.th ? therapists.find((t) => t.id === firstAlloc.th) : null;
    setF((prev) => ({
      ...prev,
      child: childId,
      therapy: firstAlloc?.t || '',
      th: firstAlloc?.th || (thFilter !== 'all' ? thFilter : ''),
      room: firstTh?.room || rooms[0]?.name || 'Room 1',
    }));
  };

  const onSelectTherapy = (therapyId) => {
    const allocThId = selectedStudent?.therapies?.find((x) => x.t === therapyId)?.th;
    const spName = therapyName(therapyId);
    const matchesSpec = (t) => (t.specialities?.length ? t.specialities.includes(spName) : t.speciality === spName);
    const fallbackTh = therapists.find((t) => (t.status || 'Active') === 'Active' && matchesSpec(t))?.id || '';
    const nextTh = allocThId || (thFilter !== 'all' ? thFilter : fallbackTh);
    const thObj = therapists.find((t) => t.id === nextTh);
    setF((prev) => ({
      ...prev,
      therapy: therapyId,
      th: nextTh,
      room: thObj?.room || prev.room || rooms[0]?.name || 'Room 1',
    }));
  };

  const onSelectTeacher = (thId) => {
    const thObj = therapists.find((t) => t.id === thId);
    setF((prev) => ({
      ...prev,
      th: thId,
      room: thObj?.room || prev.room || rooms[0]?.name || 'Room 1',
    }));
  };

  const saveNew = async () => {
    setSaveError('');
    try {
      await scheduleSessions({
        childId: f.child,
        therapy: f.therapy,
        therapistId: f.th,
        date: f.date,
        start: from24h(f.start24),
        end: from24h(f.end24),
        room: f.room,
        assignment: f.assignment,
      });
      setOpen(false);
      toast(`Session booked for ${formatDate(f.date)} · Student 360 & Teacher Calendar updated`);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to book session');
      setSaveError(msg);
      toast.error(msg);
    }
  };

  const openDetail = (x) => {
    setEdit(x);
    setEditMode(false);
    setEditError('');
    setConfirmCancel(false);
    setEditForm({
      date: x.clickedDate || x.date || x.validFrom || TODAY_ISO,
      start24: to24h(x.start),
      end24: to24h(x.end),
      therapist: x.therapist,
      room: x.room || 'Room 1',
      assignment: x.assignment || '',
    });
  };

  const saveEdit = async () => {
    try {
      setEditError('');
      await updateSessionSlot({
        id: edit.id,
        childId: edit.c.id,
        day: edit.day,
        date: edit.clickedDate || edit.date || edit.validFrom,
        oldStart: edit.start,
        newDate: editForm.date,
        newStart: from24h(editForm.start24),
        newEnd: from24h(editForm.end24),
        therapistId: editForm.therapist,
        room: editForm.room,
        assignment: editForm.assignment,
      });
      setEdit(null);
      setEditMode(false);
      toast('Session updated · Student 360 & Teacher notified');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to update session');
      setEditError(msg);
      toast.error(msg);
    }
  };

  const cancelEdit = async () => {
    try {
      setEditError('');
      await cancelSessionSlot({ id: edit.id, childId: edit.c.id, day: edit.day, date: edit.clickedDate || edit.date || edit.validFrom, start: edit.start });
      setEdit(null);
      toast('Session cancelled');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to cancel session');
      setEditError(msg);
      toast.error(msg);
    }
  };

  const stepNav = (dir) => {
    if (view === 'day') setAnchor(addDays(anchor, dir));
    else if (view === 'week') setAnchor(addDays(anchor, dir * 7));
    else { const d = parseIso(anchor); d.setMonth(d.getMonth() + dir); setAnchor(toIso(d)); }
  };

  return (
    <>
      <PageHeader
        title={activeTeacher ? `${activeTeacher.name} · Session Calendar` : 'Session Calendar'}
        desc={activeTeacher ? `${activeTeacher.speciality} · ${activeTeacher.room || 'Room 1'} · click any free slot to book a session.` : 'Full timetable view for therapy classes & assignments. Click any free slot to book a session.'}
        actions={<span className={p.btnRow}>
          {activeTeacher && <Button size="sm" block={false} variant="outline" onClick={() => go('teachers')}><IconArrowLeft size={16} />All teachers</Button>}
          <Button size="sm" block={false} variant="outline" onClick={() => { setDupSource(null); setDupOpen(true); }}><IconCopy size={16} />Duplicate / Rules</Button>
          <Button size="sm" block={false} onClick={() => startCreate(TODAY_ISO, '10:00 am')}><IconPlus size={18} />Book session</Button>
        </span>}
      />

      <div className={s.calBar}>
        <div className={s.calNav}>
          <Button size="sm" block={false} variant="outline" onClick={() => stepNav(-1)} aria-label="Previous"><IconChevronLeft size={16} /></Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(TODAY_ISO)}>Today</Button>
          <Button size="sm" block={false} variant="outline" onClick={() => stepNav(1)} aria-label="Next"><IconChevronRight size={16} /></Button>
          <span className={s.calTitle}>{headerTitle}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <SearchSelect
            compact
            allowAll
            allLabel="All Students"
            value={stFilter}
            onChange={setStFilter}
            options={students.filter((k) => k.status === 'Active').map((st) => ({ value: st.id, label: st.name, sub: st.adm }))}
            searchPlaceholder="Filter student…"
          />
          <SearchSelect
            compact
            allowAll
            allLabel="All Therapies"
            value={spFilter}
            onChange={setSpFilter}
            options={specialities.map((sp) => ({ value: sp.id, label: sp.name }))}
            searchPlaceholder="Filter therapy…"
          />
          <SearchSelect
            compact
            allowAll
            allLabel="All Teachers"
            value={thFilter}
            onChange={setThFilter}
            options={therapists.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))}
            searchPlaceholder="Filter teacher…"
          />
          <SearchSelect
            compact
            allowAll
            allLabel="All Rooms"
            value={rmFilter}
            onChange={setRmFilter}
            options={rooms.map((rm) => ({ value: rm.name || rm.id, label: rm.name || rm.id }))}
            searchPlaceholder="Filter room…"
          />
          {(thFilter !== 'all' || stFilter !== 'all' || spFilter !== 'all' || rmFilter !== 'all') && (
            <Button
              size="sm"
              block={false}
              variant="ghost"
              onClick={() => { setThFilter('all'); setStFilter('all'); setSpFilter('all'); setRmFilter('all'); }}
            >
              Reset
            </Button>
          )}
          <Segmented value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
        </div>
      </div>

      <StateView q={q} rows={5}>{() => {
        const toCol = (d, dayName) => ({
          key: d,
          dayName,
          title: `${dayName} · ${formatDate(d).slice(0, 6)}`,
          sub: d === TODAY_ISO ? 'Today · Sessions' : 'Sessions',
          isToday: d === TODAY_ISO,
          events: allSlots
            .filter((x) => (x.date ? x.date === d : x.day === dayName && (!x.validFrom || x.validFrom <= d) && (!x.validTo || x.validTo >= d)))
            .map((x, idx) => {
              const th = therapistById(x.therapist);
              const att = badgeForSlot(x.id, d);
              return {
                id: x.id || `${x.c.id}-${x.day}-${x.start}-${x.therapy}-${idx}`,
                startMin: toMin(x.start),
                endMin: Math.max(toMin(x.start) + 15, toMin(x.end)),
                title: x.c.name,
                sub: `${therapyName(x.therapy)} · ${th.name} · ${x.room}`,
                avatarId: x.c.avatar || x.c.id,
                avatarName: x.c.name,
                secondaryAvatarId: th.avatar || th.id,
                secondaryAvatarName: th.name,
                tone: 'green',
                ...att,
                meta: { ...x, clickedDate: d, attMark: att.attMark || null },
              };
            }),
        });

        if (view === 'day' || view === 'week') {
          const activeTherapists = therapists.filter((t) => (t.status || 'Active') === 'Active');
          const dayTeacherCols = view === 'day' && thFilter === 'all' && activeTherapists.length > 0
            ? activeTherapists.map((th) => ({
                key: th.id,
                date: anchor,
                therapistId: th.id,
                dayName: activeDayName,
                title: th.name,
                sub: th.speciality || 'Therapist',
                isToday: anchor === TODAY_ISO,
                events: allSlots
                  .filter((x) => x.therapist === th.id && (x.date ? x.date === anchor : x.day === activeDayName && (!x.validFrom || x.validFrom <= anchor) && (!x.validTo || x.validTo >= anchor)))
                  .map((x, idx) => {
                    const att = badgeForSlot(x.id, anchor);
                    return {
                      id: x.id || `${x.c.id}-${x.day}-${x.start}-${x.therapy}-${idx}`,
                      startMin: toMin(x.start),
                      endMin: Math.max(toMin(x.start) + 15, toMin(x.end)),
                      title: x.c.name,
                      sub: `${therapyName(x.therapy)} · ${x.room}`,
                      avatarId: x.c.avatar || x.c.id,
                      avatarName: x.c.name,
                      secondaryAvatarId: th.avatar || th.id,
                      secondaryAvatarName: th.name,
                      tone: 'green',
                      ...att,
                      meta: { ...x, clickedDate: anchor, attMark: att.attMark || null },
                    };
                  }),
              }))
            : null;
          const cols = dayTeacherCols || (view === 'day'
            ? [toCol(anchor, activeDayName)]
            : weekDates.map((d, i) => toCol(d, WEEKDAYS[i])));
          return (
            <TimeGrid
              columns={cols}
              slotMinutes={30}
              minColWidth={dayTeacherCols ? 210 : 260}
              onSlotClick={(col, timeStr) => startCreate(col.date || col.key, timeStr, col.therapistId || '')}
              onEventClick={(x) => openDetail(x)}
              onEventDrop={async (x, newDate, newTime, col) => {
                const durMin = Math.max(30, toMin(x.end) - toMin(x.start));
                const endTotal = Math.min(18 * 60, toMin(newTime) + durMin);
                let eh = Math.floor(endTotal / 60);
                const em = endTotal % 60;
                const eap = eh >= 12 ? 'pm' : 'am';
                eh = eh % 12 || 12;
                const newEnd = `${eh}:${String(em).padStart(2, '0')} ${eap}`;
                const nextTherapistId = col?.therapistId || x.therapist;
                try {
                  await updateSessionSlot({
                    id: x.id,
                    childId: x.c.id,
                    day: x.day,
                    date: x.date || newDate,
                    oldStart: x.start,
                    newDate,
                    newStart: newTime,
                    newEnd,
                    therapistId: nextTherapistId,
                    room: x.room,
                  });
                  toast(`Rescheduled ${x.c.name} to ${formatDate(newDate)} · ${newTime}`);
                } catch (err) {
                  toast.error(getApiErrorMessage(err, 'Unable to move session'));
                }
              }}
              onResizeEnd={async (x, newEnd) => {
                try {
                  await updateSessionSlot({ id: x.id, childId: x.c.id, day: x.day, date: x.date, oldStart: x.start, newStart: x.start, newEnd, therapistId: x.therapist, room: x.room });
                  toast(`Updated ${x.c.name} session until ${newEnd}`);
                } catch (err) {
                  toast.error(getApiErrorMessage(err, 'Unable to resize session'));
                }
              }}
            />
          );
        }

        return (
          <div className={s.mGrid}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((dn) => <div key={dn} className={s.mHead}>{dn}</div>)}
            {monthCells.map((c) => {
              const hits = allSlots.filter((x) => (x.date ? x.date === c.iso : x.day === c.dayName && (!x.validFrom || x.validFrom <= c.iso) && (!x.validTo || x.validTo >= c.iso)));
              return (
                <div key={c.iso} role="button" tabIndex={0} className={[s.mCell, !c.inMonth || c.isSun ? s.mCellOut : ''].join(' ')} onClick={() => { setAnchor(c.iso); setView('day'); }} onKeyDown={(e) => { if (e.key === 'Enter') { setAnchor(c.iso); setView('day'); } }}>
                  <span className={[s.mNum, c.iso === TODAY_ISO ? s.mNumOn : ''].join(' ')}>
                    <span>{c.dayNum}</span>
                    {c.iso === TODAY_ISO && <Badge>Today</Badge>}
                  </span>
                  {hits.slice(0, 3).map((x, idx) => {
                    const th = therapistById(x.therapist);
                    return (
                      <span
                        key={x.id || `${x.c.id}-${x.start}-${idx}`}
                        className={s.appt}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          openDetail({ ...x, clickedDate: c.iso });
                        }}
                      >
                        <span className={s.apptRow}>
                          <span className={s.apptAvatars}>
                            <Avatar id={x.c.avatar || x.c.id} name={x.c.name} size="xs" />
                            <Avatar id={th.avatar || th.id} name={th.name} size="xs" />
                          </span>
                          <span className={s.apptTxt}>
                            <b>{x.start} · {x.c.name}</b>
                            <small>{th.name}</small>
                          </span>
                        </span>
                      </span>
                    );
                  })}
                  {hits.length > 3 && <small className={p.muted}>+{hits.length - 3} more</small>}
                </div>
              );
            })}
          </div>
        );
      }}</StateView>

      <Modal open={open} onClose={() => setOpen(false)} title="Book session" width="lg" footer={<>{(clash || saveError) && <span className={s.warn} style={{ marginRight: 'auto', padding: '6px 10px' }}><IconAlertTriangle size={15} /> {clash || saveError}</span>}<Button size="sm" block={false} variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button size="sm" block={false} disabled={!!clash || !f.date || !f.child || !f.therapy || !f.th || !f.room} onClick={saveNew}>Save session</Button></>}>
        <Section title="1. Select student">
          <SearchSelect
            label="Student *"
            value={f.child}
            onChange={onSelectStudent}
            placeholder="Choose an admitted student…"
            searchPlaceholder="Search student name or admission no…"
            options={students.map((x) => ({ value: x.id, label: `${x.name} · ${x.adm}`, sub: `${x.parent} · ${x.hours} hrs/day` }))}
          />
        </Section>

        {f.child && (
          <Section title="2. Therapy, teacher & room" desc="Allocated therapies & teachers appear first; all active therapy types are available.">
            <SearchSelect
              label="Therapy *"
              value={f.therapy}
              onChange={onSelectTherapy}
              placeholder="Choose therapy…"
              options={therapyOptions}
            />
            {f.therapy && (
              <>
                <SearchSelect
                  label="Therapist / Teacher *"
                  value={f.th}
                  onChange={onSelectTeacher}
                  placeholder="Choose teacher…"
                  options={teacherOptions}
                />
                <SearchSelect
                  label="Room *"
                  value={f.room}
                  onChange={(val) => setF((prev) => ({ ...prev, room: val }))}
                  placeholder="Choose room…"
                  options={rooms.filter((r) => r.status === 'Active').map((r) => ({ value: r.name, label: r.name, sub: `${r.floor} · ${r.type}` }))}
                />
              </>
            )}
          </Section>
        )}

        {f.child && f.therapy && f.th && (
          <Section title="3. Date, time & assignment">
            <Input label="Date *" type="date" value={f.date} onChange={(e) => setF((prev) => ({ ...prev, date: e.target.value }))} />
            <Input label="Start time *" type="time" value={f.start24} onChange={(e) => setF((prev) => ({ ...prev, start24: e.target.value }))} />
            <Input label="End time *" type="time" value={f.end24} onChange={(e) => setF((prev) => ({ ...prev, end24: e.target.value }))} />
            <Full><Input as="textarea" label="Class / Assignment note" value={f.assignment} onChange={(e) => setF((prev) => ({ ...prev, assignment: e.target.value }))} placeholder="e.g. Picture-card articulation + oral motor worksheet" /></Full>
            {(clash || saveError) ? <div className={s.warn}><IconAlertTriangle size={16} /> {clash || saveError}</div> : <div className={s.okNote}><IconCircleCheck size={16} /> Slot is free on {f.date ? formatDate(f.date) : '—'}.</div>}
          </Section>
        )}
      </Modal>

      <Modal open={!!edit} onClose={() => { setEdit(null); setEditMode(false); setEditError(''); setConfirmCancel(false); }} title={edit ? `${edit.c.name} · ${edit.day} ${edit.start}` : ''} width="md"
        footer={edit ? (editMode
          ? <>{editError && <span className={s.warn} style={{ marginRight: 'auto', padding: '6px 10px' }}><IconAlertTriangle size={15} /> {editError}</span>}<Button size="sm" block={false} variant="outline" onClick={() => setEditMode(false)}>Back</Button><Button size="sm" block={false} onClick={saveEdit}>Save change</Button></>
          : confirmCancel
            ? <><span style={{ marginRight: 'auto', fontSize: 13, fontWeight: 600, color: '#b91c1c' }}>Cancel this session?</span><Button size="sm" block={false} variant="outline" onClick={() => setConfirmCancel(false)}>Keep</Button><Button size="sm" block={false} variant="danger" onClick={cancelEdit}>Yes, cancel session</Button></>
            : <>{editError && <span className={s.warn} style={{ marginRight: 'auto', padding: '6px 10px' }}><IconAlertTriangle size={15} /> {editError}</span>}<Button size="sm" block={false} variant="danger" onClick={() => setConfirmCancel(true)}>Cancel session</Button><Button size="sm" block={false} variant="outline" onClick={() => { const src = edit; setEdit(null); setEditMode(false); setDupSource(src); setDupOpen(true); }}><IconCopy size={16} />Duplicate</Button><Button size="sm" block={false} onClick={() => setEditMode(true)}>Edit / Reschedule</Button></>) : null}>
        {edit && (editMode ? (
          <Section title="Update session">
            <Input label="Date" type="date" value={editForm.date} onChange={(e) => setEditForm((x) => ({ ...x, date: e.target.value }))} />
            <Input label="Start time" type="time" value={editForm.start24} onChange={(e) => setEditForm((x) => ({ ...x, start24: e.target.value }))} />
            <Input label="End time" type="time" value={editForm.end24} onChange={(e) => setEditForm((x) => ({ ...x, end24: e.target.value }))} />
            <SearchSelect label="Therapist / Teacher" value={editForm.therapist} onChange={(val) => setEditForm((x) => ({ ...x, therapist: val }))} options={therapists.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))} />
            <SearchSelect label="Room" value={editForm.room} onChange={(val) => setEditForm((x) => ({ ...x, room: val }))} options={rooms.map((r) => ({ value: r.name, label: r.name, sub: r.type }))} />
            <Full><Input as="textarea" label="Class / Assignment note" value={editForm.assignment} onChange={(e) => setEditForm((x) => ({ ...x, assignment: e.target.value }))} /></Full>
          </Section>
        ) : (
          <>
            <div className={p.kv}>Student<b>{edit.c.name} ({edit.c.adm})</b></div>
            <div className={p.kv}>Therapy<b>{therapyName(edit.therapy)}</b></div>
            <div className={p.kv}>Teacher<b>{therapistById(edit.therapist).name}</b></div>
            <div className={p.kv}>When<b>{edit.date ? `${formatDate(edit.date)} · ` : `${edit.day} · `}{edit.start} – {edit.end}</b></div>
            <div className={p.kv}>Room<b>{edit.room}</b></div>
            <div className={p.kv}>Assignment<b>{edit.assignment || '—'}</b></div>
          </>
        ))}
      </Modal>

      <DuplicateSessionModal
        open={dupOpen}
        onClose={() => { setDupOpen(false); setDupSource(null); }}
        initialSession={dupSource}
        students={students}
        therapists={therapists}
        specialities={specialities}
        rooms={rooms}
        timetables={timetables}
        holidays={holidays}
        scheduleSessions={scheduleSessions}
        onSuccess={(msg) => toast(msg)}
      />
    </>
  );
}
