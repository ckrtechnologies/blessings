import { useParams } from 'react-router-dom';
import { IconCalendarCheck, IconNotes, IconPhone, IconCalendarX, IconCalendarOff, IconTargetArrow, IconLock, IconAlertTriangle, IconPill, IconStethoscope, IconFileTypePdf } from '@tabler/icons-react';
import useComingSoon from '@shared/hooks/useComingSoon';
import { Avatar, Badge, Button, ListRow, SectionTitle } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import { formatDate } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useTherapist from '../../../hooks/useTherapist';
import { intakeFor } from '../../../data/content';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-05', title: 'Student Detail', path: 'student', section: 'Students', header: 'stack', appTitle: 'Student', back: 'students', tabBar: false, states: ['default'] };
const icon = { Attended: IconCalendarCheck, Absent: IconCalendarX, Cancelled: IconCalendarOff };

export default function T05StudentDetail() {
  const { '*': id } = useParams();
  const go = useGo();
  const soon = useComingSoon();
  const { students } = useTherapist();
  const x = students.find((s) => s.id === id) || students[0];
  const h = intakeFor({ ...x, date: x.since });
  return (
    <MobileScreen sunken cta={x.status === 'Active' ? <Button onClick={() => go(`mark/${x.id}`)}>Mark today's attendance</Button> : null}>
      <div className={c.head}>
        <Avatar id={x.id} size="lg" />
        <div><b>{x.name}</b><span>{x.adm} · {x.age} yrs · {x.concern}</span><div className={c.tags}>{x.mine.map((t) => <Badge key={t.id} tone="brand">{t.name}</Badge>)}<Badge>{x.status}</Badge></div></div>
      </div>
      {h.alerts.length > 0 && <div className={c.alert}><IconAlertTriangle size={22} /><span><b>Health alert: {h.alerts.join(', ')}</b>{h.allergy ? `Allergy: ${h.allergy}. ` : ''}Medicines: {h.medicines}</span></div>}
      <SectionTitle>Plan & hours (Nov 2026)</SectionTitle>
      <div className={c.card}>
        <div className={c.kv}>Plan<b>{x.hours} hrs / day</b></div>
        <div className={c.kv}>Hours done<b>{x.done} of {x.plan} hrs</b></div>
        <div className={c.bar}><i style={{ width: `${Math.round((x.done / x.plan) * 100)}%` }} /></div>
      </div>
      <SectionTitle>Recent sessions</SectionTitle>
      {[...x.att].reverse().slice(0, 6).map((a) => (
        <ListRow key={a.date} icon={icon[a.status]} tone={a.status === 'Attended' ? 'success' : a.status === 'Absent' ? 'error' : undefined} title={formatDate(a.date)} right={a.hours ? `${a.hours} hrs` : '—'} meta={<Badge>{a.status}</Badge>} />
      ))}
      <SectionTitle>Intake & health</SectionTitle>
      <ListRow icon={IconStethoscope} title={h.diagnosis} subtitle={`Yes: ${h.yes.join(', ')}`} />
      <ListRow icon={IconPill} title="On-going medicines" subtitle={h.medicines} />
      {h.report && <ListRow icon={IconFileTypePdf} title="Diagnosis report" subtitle={h.report} />}
      <SectionTitle>More</SectionTitle>
      <ListRow icon={IconPhone} title={x.parent} subtitle={`${x.relation} · contact via front desk`} />
      <ListRow icon={IconTargetArrow} tone="locked" title="Goals & monthly rating" subtitle="Coming in Phase 2" right={<IconLock size={16} />} onClick={() => soon({ title: 'Goals & monthly rating', phase: 2, note: "Rate each child's goals monthly and submit a progress report." })} />
      <ListRow icon={IconNotes} tone="locked" title="Session notes" subtitle="Coming in Phase 2" right={<IconLock size={16} />} onClick={() => soon({ title: 'Session notes', phase: 2, note: 'Write a short note after each session for the parent.' })} />
    </MobileScreen>
  );
}
