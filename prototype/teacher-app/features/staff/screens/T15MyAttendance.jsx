import { useState } from 'react';
import { IconCalendarCheck, IconClockExclamation, IconCalendarX, IconBeach } from '@tabler/icons-react';
import { Badge, Chip, ListRow, StateView } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import { formatDate } from '@shared/utils/format';
import useTherapist from '../../../hooks/useTherapist';
import { myAttendanceDays } from '../../../data/content';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-15', title: 'My Attendance (Self)', path: 'my-attendance', section: 'Staff', header: 'stack', appTitle: 'My attendance · Nov 2026', back: 'profile', tabBar: false, states: ['default', 'loading', 'empty', 'error'] };
const look = { Present: [IconCalendarCheck, 'success'], Late: [IconClockExclamation, 'accent'], Absent: [IconCalendarX, 'error'], 'On leave': [IconBeach, 'locked'] };

export default function T15MyAttendance() {
  const { me } = useTherapist();
  const [f, setF] = useState('All');
  const q = useMockQuery(() => myAttendanceDays(me.id), [me.id]);
  const days = myAttendanceDays(me.id);
  const n = (st) => days.filter((d) => d.status === st).length;
  return (
    <MobileScreen sunken>
      <div className={c.stats}>
        <div className={c.stat}><b>{n('Present') + n('Late')}</b><span>Days present</span></div>
        <div className={c.stat}><b>{n('Late')}</b><span>Late</span></div>
        <div className={c.stat}><b>{n('On leave')}</b><span>On leave</span></div>
      </div>
      <div className={c.chips}>{['All', 'Present', 'Late', 'Absent', 'On leave'].map((x) => <Chip key={x} active={f === x} onClick={() => setF(x)}>{x}</Chip>)}</div>
      <StateView q={q} empty="No attendance yet" emptyText="Check in from the Today tab when you arrive.">{(list) => list.filter((d) => f === 'All' || d.status === f).map((d) => {
        const [Icon, tone] = look[d.status];
        return <ListRow key={d.date} icon={Icon} tone={tone} title={formatDate(d.date)} subtitle={d.in ? `In ${d.in} · Out ${d.out || 'not yet'}` : d.status} right={d.hours ? `${d.hours} hrs` : '—'} meta={<Badge tone={tone === 'locked' ? 'locked' : tone === 'accent' ? 'warning' : tone}>{d.status}</Badge>} />;
      })}</StateView>
    </MobileScreen>
  );
}
