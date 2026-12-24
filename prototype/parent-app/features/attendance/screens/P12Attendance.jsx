import { useState } from 'react';
import { IconCalendarCheck, IconCalendarX, IconCalendarOff, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { Badge, Segmented, StateView, ListRow } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import { formatDate, monthLabel } from '@shared/utils/format';
import useChild from '../../../hooks/useChild';
import s from '../attendance.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-12', title: 'Attendance & Monthly Hours', path: 'attendance', section: 'Sessions', header: 'stack', appTitle: 'Attendance & hours', back: 'sessions', tabBar: false, states: ['default', 'loading', 'empty', 'error'] };
const icon = { Attended: IconCalendarCheck, Absent: IconCalendarX, Cancelled: IconCalendarOff };
const tone = { Attended: 'success', Absent: 'error', Cancelled: undefined };
const day = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long' });

export default function P12Attendance() {
  const b = useChild();
  const [f, setF] = useState('All');
  const q = useMockQuery(() => b, [b.child.id, b.attendance.length]);
  return (
    <MobileScreen>
      <div className={s.month}><button disabled aria-label="Previous month"><IconChevronLeft size={20} /></button><b>{monthLabel(b.todayIso.slice(0, 7))}</b><button disabled aria-label="Next month"><IconChevronRight size={20} /></button></div>
      <StateView q={q} empty="No sessions this month" emptyText="Attendance appears here once the therapist marks a session.">{(d) => (
        <>
          <div className={c.hero}>
            <span className={c.heroLabel}>Hours attended vs plan</span>
            <span className={c.heroValue}>{d.summary.hoursDone} / {d.summary.hoursPlan} hrs</span>
            <span className={c.heroSub}>Plan {d.child.hours} hrs/day × {d.summary.days} working days</span>
          </div>
          <div className={s.stats}>
            <div className={s.stat}><b>{d.summary.attended}</b><span>Attended</span></div>
            <div className={s.stat}><b>{d.summary.absent}</b><span>Absent</span></div>
            <div className={s.stat}><b>{d.summary.cancelled}</b><span>Cancelled</span></div>
          </div>
          <div className={c.pad}><Segmented value={f} onChange={setF} options={['All', 'Attended', 'Absent', 'Cancelled'].map((x) => ({ value: x, label: x }))} /></div>
          {d.attendance.filter((a) => f === 'All' || a.status === f).map((a) => (
            <ListRow key={a.id || a.date} icon={icon[a.status] || IconCalendarCheck} tone={tone[a.status]} title={formatDate(a.date)} subtitle={day(a.date)} right={a.hours ? `${a.hours} hrs` : '—'} meta={<Badge>{a.status}</Badge>} />
          ))}
        </>
      )}</StateView>
    </MobileScreen>
  );
}
