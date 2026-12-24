import { useState } from 'react';
import { IconCalendarCheck, IconCalendarX, IconCalendarOff } from '@tabler/icons-react';
import { Badge, Chip, ListRow, StateView } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import { formatDate } from '@shared/utils/format';
import useTherapist from '../../../hooks/useTherapist';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-07', title: 'My Month Log', path: 'log', section: 'Attendance', header: 'root', tabBar: true, tab: 'log', states: ['default', 'loading', 'empty', 'error'] };
const icon = { Attended: IconCalendarCheck, Absent: IconCalendarX, Cancelled: IconCalendarOff };

export default function T07MonthLog() {
  const { me, log } = useTherapist();
  const [f, setF] = useState('All');
  const q = useMockQuery(() => log, [me.id, log.length]);
  const done = log.filter((a) => a.status === 'Attended');
  return (
    <MobileScreen sunken>
      <div className={c.stats}>
        <div className={c.stat}><b>{done.length}</b><span>Sessions</span></div>
        <div className={c.stat}><b>{Math.round(done.reduce((n, a) => n + a.hours, 0) * 10) / 10}</b><span>Hours</span></div>
        <div className={c.stat}><b>{log.length - done.length}</b><span>Missed</span></div>
      </div>
      <div className={c.chips}>{['All', 'Attended', 'Absent', 'Cancelled'].map((x) => <Chip key={x} active={f === x} onClick={() => setF(x)}>{x}</Chip>)}</div>
      <StateView q={q} empty="No sessions marked yet" emptyText="Sessions you mark this month appear here.">{(list) => list.filter((a) => f === 'All' || a.status === f).map((a) => (
        <ListRow key={a.id || (a.date + a.studentId)} icon={icon[a.status] || IconCalendarCheck} tone={a.status === 'Attended' ? 'success' : a.status === 'Absent' ? 'error' : undefined} title={a.student} subtitle={`${formatDate(a.date)} · ${a.therapy}`} right={a.hours ? `${a.hours} hrs` : '—'} meta={<Badge>{a.status}</Badge>} />
      ))}</StateView>
    </MobileScreen>
  );
}
