import { useParams } from 'react-router-dom';
import { IconCalendarCheck, IconNotes, IconPhone, IconCalendarX, IconCalendarOff, IconTargetArrow, IconLock, IconAlertTriangle, IconPill, IconStethoscope } from '@tabler/icons-react';
import useComingSoon from '@shared/hooks/useComingSoon';
import { Avatar, Badge, Button, ListRow, SectionTitle } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import { formatDate } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useTherapist from '../../../hooks/useTherapist';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-05', title: 'Student Detail', path: 'student', section: 'Students', header: 'stack', appTitle: 'Student', back: 'students', tabBar: false, states: ['default'] };
const icon = { Attended: IconCalendarCheck, Absent: IconCalendarX, Cancelled: IconCalendarOff };

export default function T05StudentDetail() {
  const { '*': id } = useParams();
  const go = useGo();
  const soon = useComingSoon();
  const { students } = useTherapist();
  const x = students.find((s) => s.id === id) || students[0];
  if (!x) {
    return (
      <MobileScreen sunken>
        <ListRow icon={IconCalendarOff} title="No student selected" subtitle="Assign a student to this teacher from Allocations." />
      </MobileScreen>
    );
  }
  const alerts = x.alerts || [];
  const yes = x.conditions || x.intake?.conditions || [];
  const medicines = x.medicines || x.intake?.medicines || 'None';
  const pct = x.plan ? Math.min(100, Math.round((x.done / x.plan) * 100)) : 0;
  return (
    <MobileScreen sunken cta={x.status === 'Active' ? <Button onClick={() => go(`mark/${x.id}`)}>Mark today's attendance</Button> : null}>
      <div className={c.head}>
        <Avatar id={x.avatar || x.id} name={x.name} size="lg" />
        <div><b>{x.name}</b><span>{x.adm} · {x.age} yrs · {x.concern}</span><div className={c.tags}>{x.mine.map((t) => <Badge key={t.id} tone="brand">{t.name}</Badge>)}<Badge>{x.status}</Badge></div></div>
      </div>
      {alerts.length > 0 && <div className={c.alert}><IconAlertTriangle size={22} /><span><b>Health alert: {alerts.join(', ')}</b>{x.allergyNote ? `Allergy: ${x.allergyNote}. ` : ''}Medicines: {medicines}</span></div>}
      <SectionTitle>Plan &amp; hours</SectionTitle>
      <div className={c.card}>
        <div className={c.kv}>Plan<b>{x.hours} hrs / day</b></div>
        <div className={c.kv}>Hours done<b>{x.done} of {x.plan} hrs</b></div>
        <div className={c.bar}><i style={{ width: `${pct}%` }} /></div>
      </div>
      <SectionTitle>Recent sessions</SectionTitle>
      {x.att.length ? [...x.att].reverse().slice(0, 6).map((a) => (
        <ListRow key={a.id || a.date} icon={icon[a.status] || IconCalendarCheck} tone={a.status === 'Attended' ? 'success' : a.status === 'Absent' ? 'error' : undefined} title={formatDate(a.date)} right={a.hours ? `${a.hours} hrs` : '—'} meta={<Badge>{a.status}</Badge>} />
      )) : <ListRow icon={IconCalendarOff} title="No sessions marked yet" subtitle="Mark attendance from Today or above." />}
      <SectionTitle>Intake &amp; health</SectionTitle>
      <ListRow icon={IconStethoscope} title={x.concern || 'Diagnosis'} subtitle={yes.length ? `Reported: ${yes.join(', ')}` : 'No conditions reported'} />
      <ListRow icon={IconPill} title="On-going medicines" subtitle={medicines} />
      <SectionTitle>More</SectionTitle>
      <ListRow icon={IconPhone} title={x.parent} subtitle={`${x.relation || 'Parent'} · contact via front desk`} />
      <ListRow icon={IconTargetArrow} tone="locked" title="Goals & monthly rating" subtitle="Coming in Phase 2" right={<IconLock size={16} />} onClick={() => soon({ title: 'Goals & monthly rating', phase: 2, note: "Rate each child's goals monthly and submit a progress report." })} />
      <ListRow icon={IconNotes} tone="locked" title="Session notes" subtitle="Coming in Phase 2" right={<IconLock size={16} />} onClick={() => soon({ title: 'Session notes', phase: 2, note: 'Write a short note after each session for the parent.' })} />
    </MobileScreen>
  );
}
