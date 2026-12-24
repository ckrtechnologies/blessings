import { useMemo, useState } from 'react';
import { IconCalendarEvent, IconCircleCheck, IconNotes } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, ListRow, SectionTitle } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import useChild from '../../../hooks/useChild';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-30', title: 'Book PTM', path: 'book-ptm', section: 'Sessions', header: 'stack', appTitle: 'Book PTM', back: 'home', tabBar: false, states: ['default'] };

export default function P30BookPtm() {
  const toast = useToast();
  const { child, todayIso, appointments, getFreeOwnerSlots, bookPtmAppointment } = useChild();
  const [date, setDate] = useState(todayIso);
  const [time, setTime] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const slotInfo = useMemo(() => getFreeOwnerSlots(date, 'PTM'), [getFreeOwnerSlots, date]);
  const myPtms = useMemo(
    () => (appointments || []).filter((a) => a.kind === 'PTM' && a.studentId === child.id),
    [appointments, child.id]
  );

  const submit = () => {
    if (!child.id) return toast('No active student found');
    if (!date || !time) return setErr('Select an available PTM time slot');
    const id = bookPtmAppointment({ studentId: child.id, date, time, note: note.trim() });
    setTime('');
    setNote('');
    setErr('');
    toast(`PTM ${id} booked for ${formatDate(date)} · ${time}`);
  };

  return (
    <MobileScreen sunken cta={<Button onClick={submit} disabled={!child.id}>Book PTM with Manpreet Ma&apos;am</Button>}>
      <div className={c.hero}>
        <span className={c.heroLabel}>{child.name} · {child.adm}</span>
        <span className={c.heroValue} style={{ fontSize: 22 }}>Parent–Teacher Meeting</span>
        <span className={c.heroSub}>Live slots synced with Super Admin Availability.</span>
      </div>

      <div className={[c.pad, c.stack].join(' ')}>
        <Input
          label="Select PTM date *"
          icon={IconCalendarEvent}
          type="date"
          min={todayIso}
          value={date}
          onChange={(e) => { setDate(e.target.value); setTime(''); setErr(''); }}
        />

        {slotInfo.holiday ? (
          <p style={{ margin: 0, fontSize: 13, color: '#DC2626', fontWeight: 600 }}>Centre closed on {formatDate(date)} ({slotInfo.holiday.name}).</p>
        ) : !slotInfo.availableDay ? (
          <p style={{ margin: 0, fontSize: 13, color: '#DC2626', fontWeight: 600 }}>Ms Maninder Kaur is unavailable on this day.</p>
        ) : slotInfo.freeSlots.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: '#D97706', fontWeight: 600 }}>All slots are booked on {formatDate(date)}. Please try another date.</p>
        ) : (
          <div>
            <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>Available slots ({slotInfo.freeSlots.length}) *</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {slotInfo.freeSlots.map((sl) => (
                <Chip key={sl} active={time === sl} onClick={() => { setTime(sl); setErr(''); }}>{sl}</Chip>
              ))}
            </div>
          </div>
        )}
        {err && <span style={{ fontSize: 12, color: '#DC2626', fontWeight: 600 }}>{err}</span>}

        <Input
          as="textarea"
          icon={IconNotes}
          label="Discussion topic (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Monthly therapy progress review"
        />
      </div>

      <SectionTitle>My PTM bookings ({myPtms.length})</SectionTitle>
      {myPtms.length ? myPtms.map((p) => (
        <ListRow
          key={p.id}
          icon={IconCircleCheck}
          tone={p.status === 'Cancelled' ? 'error' : 'success'}
          title={`${formatDate(p.date)} · ${p.time}`}
          subtitle={`${p.id}${p.note ? ` · ${p.note}` : ''}`}
          meta={<Badge tone={p.status === 'Cancelled' ? 'error' : 'success'}>{p.status}</Badge>}
        />
      )) : <ListRow icon={IconCalendarEvent} title="No PTMs booked yet" subtitle="Pick a date and free slot above to book." />}
    </MobileScreen>
  );
}
