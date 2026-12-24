// FD-09 Session Calendar — 1:1 prototype TimeGrid + Book Slot Modal with 409 SLOT_CLASH handling
import { useMemo, useState } from 'react';
import { IconAlertTriangle, IconPlus } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal, Segmented, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import PageHeader from '@shared/web/PageHeader';
import { Full, Section } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import TimeGrid from '@shared/web/TimeGrid/TimeGrid';
import DataTable from '@shared/web/DataTable';
import {
  useBookSessionSlotsMutation,
  useGetRoomsQuery,
  useGetStudentsQuery,
  useGetStudent360Query,
  useGetTimetableQuery,
} from '../deskApi';
import s from '../desk.module.css';

const WEEKDAYS = [
  { day: 1, label: 'Mon' },
  { day: 2, label: 'Tue' },
  { day: 3, label: 'Wed' },
  { day: 4, label: 'Thu' },
  { day: 5, label: 'Fri' },
  { day: 6, label: 'Sat' },
];

const WEEKDAY_MAP = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };

const hhmmToMin = (hhmm) => {
  const [h, m] = (hhmm || '10:00').split(':').map(Number);
  return (h || 10) * 60 + (m || 0);
};

export function FD09Sessions() {
  const toast = useToast();
  const [view, setView] = useState('week');
  const [therapistFilter, setTherapistFilter] = useState('');
  const [open, setOpen] = useState(false);

  const [studentId, setStudentId] = useState('');
  const [enrolmentId, setEnrolmentId] = useState('');
  const [weekdays, setWeekdays] = useState([1, 2, 3, 4, 5, 6]);
  const [startAt, setStartAt] = useState('10:00');
  const [hours, setHours] = useState('1');
  const [room, setRoom] = useState('');
  const [validFrom, setValidFrom] = useState(new Date().toISOString().slice(0, 10));
  const [formErr, setFormErr] = useState('');

  const { data: slots = [], isLoading, error, refetch } = useGetTimetableQuery({});
  const { data: students = [] } = useGetStudentsQuery({});
  const { data: rooms = [] } = useGetRoomsQuery();
  const { data: student360 } = useGetStudent360Query(studentId, { skip: !studentId });
  const [bookSlots, { isLoading: booking }] = useBookSessionSlotsMutation();

  const therapistOptions = useMemo(() => {
    const names = new Set();
    slots.forEach((x) => {
      if (x.therapistName) names.add(x.therapistName);
    });
    return [{ value: '', label: 'All teachers' }, ...Array.from(names).map((n) => ({ value: n, label: n }))];
  }, [slots]);

  const filteredSlots = useMemo(() => {
    if (!therapistFilter) return slots;
    return slots.filter((x) => x.therapistName === therapistFilter);
  }, [slots, therapistFilter]);

  const columns = useMemo(() => {
    return WEEKDAYS.map((w) => {
      const daySlots = filteredSlots.filter((x) => Number(x.weekday) === w.day);
      return {
        key: String(w.day),
        title: w.label,
        sub: `${daySlots.length} session${daySlots.length === 1 ? '' : 's'}`,
        events: daySlots.map((sl) => {
          const st = hhmmToMin(sl.startAt);
          const dur = Math.round(Number(sl.hours || 1) * 60);
          return {
            id: sl.id,
            startMin: st,
            endMin: st + dur,
            title: `${sl.studentName || 'Student'} · ${sl.therapyName || ''}`,
            sub: `${sl.therapistName || ''} · ${sl.room || 'Room'}`,
            tone: 'green',
            meta: sl,
          };
        }),
      };
    });
  }, [filteredSlots]);

  const studentOptions = useMemo(
    () =>
      students.map((st) => ({
        value: st.id,
        label: `${st.fullName} (${st.admissionNo || 'Active'})`,
      })),
    [students]
  );

  const enrolmentOptions = useMemo(() => {
    const list = student360?.enrolments || [];
    return list.map((e) => ({
      value: e.id,
      label: `${e.therapyName || e.therapyTypeName || 'Therapy'} — ${e.therapistName || 'Therapist'}`,
    }));
  }, [student360]);

  const roomOptions = useMemo(
    () => rooms.filter((r) => r.active !== false).map((r) => ({ value: r.name, label: r.name })),
    [rooms]
  );

  const toggleDay = (d) => {
    setWeekdays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
  };

  const openBookAt = (dayNum, timeStr) => {
    setFormErr('');
    if (dayNum) setWeekdays([dayNum]);
    if (timeStr) {
      const m = timeStr.match(/(\d+):(\d+)\s*(am|pm)/i);
      if (m) {
        let h = Number(m[1]);
        const min = m[2];
        const ap = m[3].toLowerCase();
        if (ap === 'pm' && h < 12) h += 12;
        if (ap === 'am' && h === 12) h = 0;
        setStartAt(`${String(h).padStart(2, '0')}:${min}`);
      }
    }
    setOpen(true);
  };

  const handleBook = async () => {
    setFormErr('');
    if (!studentId || !enrolmentId) return setFormErr('Select a student and an active enrolment.');
    if (weekdays.length === 0) return setFormErr('Select at least one weekday.');
    try {
      await bookSlots({
        studentId,
        enrolmentId,
        weekdays,
        startAt,
        hours: Number(hours) || 1,
        room: room || undefined,
        validFrom,
      }).unwrap();
      toast('Session slots booked');
      setOpen(false);
    } catch (err) {
      setFormErr(err?.data?.error?.message || 'Unable to book session slots (possible clash).');
    }
  };

  const listCols = [
    { key: 'weekday', label: 'Day', render: (r) => <Badge>{WEEKDAY_MAP[r.weekday] || r.weekday}</Badge> },
    { key: 'startAt', label: 'Time', render: (r) => <b>{r.startAt} ({r.hours || 1}h)</b> },
    { key: 'studentName', label: 'Student', render: (r) => r.studentName || '—' },
    { key: 'therapyName', label: 'Therapy', render: (r) => r.therapyName || '—' },
    { key: 'therapistName', label: 'Teacher', render: (r) => r.therapistName || '—' },
    { key: 'room', label: 'Room', render: (r) => r.room || '—' },
  ];

  return (
    <>
      <PageHeader
        title="Session Calendar"
        desc="Weekly Mon–Sat recurring therapy timetable. Double-booking a therapist or room is blocked."
        actions={
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ width: 180 }}>
              <SearchSelect
                compact
                value={therapistFilter}
                onChange={setTherapistFilter}
                options={therapistOptions}
              />
            </div>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'week', label: 'Week' },
                { value: 'list', label: 'List' },
              ]}
            />
            <Button size="sm" block={false} onClick={() => openBookAt(null, null)}>
              <IconPlus size={16} /> Book slots
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <StateView status="loading" />
      ) : error ? (
        <StateView
          status="error"
          title="Could not load session timetable"
          text={error?.data?.error?.message}
          onRetry={refetch}
        />
      ) : view === 'list' ? (
        <DataTable q={{ status: 'ready' }} columns={listCols} rows={filteredSlots} />
      ) : (
        <TimeGrid
          columns={columns}
          slotMinutes={60}
          onSlotClick={(col, timeStr) => openBookAt(Number(col.key), timeStr)}
          onEventClick={() => toast('Slot is active in weekly timetable')}
        />
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Book weekly session slots"
        width="lg"
        footer={
          <>
            <Button size="sm" block={false} variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" block={false} loading={booking} disabled={booking} onClick={handleBook}>
              Save slots
            </Button>
          </>
        }
      >
        <Section title="Student &amp; Schedule">
          {formErr ? (
            <Full>
              <div className={s.clash}>
                <IconAlertTriangle size={16} /> {formErr}
              </div>
            </Full>
          ) : null}
          <SearchSelect
            label="Student *"
            value={studentId}
            onChange={(val) => {
              setStudentId(val);
              setEnrolmentId('');
            }}
            options={studentOptions}
            searchPlaceholder="Search student…"
          />
          <SearchSelect
            label="Therapy enrolment *"
            value={enrolmentId}
            onChange={setEnrolmentId}
            options={enrolmentOptions}
            searchPlaceholder={studentId ? 'Select enrolment…' : 'Pick student first'}
          />
          <SearchSelect
            label="Room"
            value={room}
            onChange={setRoom}
            options={roomOptions}
            searchPlaceholder="Select room…"
          />
          <Input label="Start time *" type="time" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
          <Input
            label="Hours *"
            type="number"
            min="1"
            max="6"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
          <Input label="Valid from *" type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
          <Full>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 8 }}>
              Weekdays
            </div>
            <div className={s.days}>
              {WEEKDAYS.map((w) => (
                <Chip key={w.day} active={weekdays.includes(w.day)} onClick={() => toggleDay(w.day)}>
                  {w.label}
                </Chip>
              ))}
            </div>
          </Full>
        </Section>
      </Modal>
    </>
  );
}

export default FD09Sessions;
