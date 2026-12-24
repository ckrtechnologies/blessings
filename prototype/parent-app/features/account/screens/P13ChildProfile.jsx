import { IconShieldCheck, IconPhone, IconMapPin, IconCalendar, IconId, IconStethoscope, IconPill, IconAlertTriangle, IconEdit } from '@tabler/icons-react';
import { Avatar, Badge, Button, SectionTitle, ListRow } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import { formatDate, formatINR } from '@shared/utils/format';
import useChild from '../../../hooks/useChild';
import useToast from '@shared/hooks/useToast';
import avatars from '@shared/assets/avatars';
import s from '../account.module.css';

export const meta = { id: 'P-13', title: 'Child Profile & Therapy Plan', path: 'profile', section: 'Account', header: 'stack', appTitle: 'Child profile', back: 'home', tabBar: false, states: ['default'] };

export default function P13ChildProfile() {
  const { child, therapies, intake } = useChild();
  const toast = useToast();
  return (
    <MobileScreen sunken>
      <div className={s.head}>
        <Avatar id={child.avatar || child.id} name={child.name} size="lg" ring />
        <div><b>{child.name}</b><span>{child.age} yrs · {child.gender} · since {formatDate(child.since)}</span><Badge>{child.status}</Badge></div>
      </div>
      <SectionTitle>Therapy plan</SectionTitle>
      <ListRow icon={IconCalendar} title={`${child.hours} hrs per day`} subtitle="Monday to Saturday" right={formatINR(child.fee)} meta="per month" />
      {therapies.map((t) => <ListRow key={`${t.id}-${t.therapist.id}`} avatar={avatars[t.therapist.avatar] || avatars[t.therapist.id]} title={t.name} subtitle={t.therapist.name} />)}
      <SectionTitle>Health &amp; intake</SectionTitle>
      <ListRow icon={IconStethoscope} title={intake.diagnosis} subtitle={`${intake.weight} · ${intake.height} · ${intake.yes.length ? `Yes: ${intake.yes.join(', ')}` : 'No conditions reported'}`} />
      <ListRow icon={IconPill} title="On-going medicines" subtitle={intake.medicines} />
      {intake.alerts.length > 0 && <ListRow icon={IconAlertTriangle} tone="error" title={intake.alerts.join(', ')} subtitle="Shown to your child's therapists as an alert" />}
      <div className={s.req}><Button size="sm" variant="outline" onClick={() => toast('Correction request sent to the centre')}><IconEdit size={18} />Request a correction</Button></div>
      <SectionTitle>Admission details</SectionTitle>
      <ListRow icon={IconId} title={child.adm} subtitle="Admission number" />
      <ListRow icon={IconPhone} title={child.parent} subtitle={`${child.relation} · ${child.phone}`} />
      <ListRow icon={IconMapPin} title={child.area} subtitle="Karnal, Haryana" />
      <ListRow icon={IconShieldCheck} tone="success" title="Consent recorded" subtitle={`Declaration by ${child.parent} · ${formatDate(intake.declaration.date)}, ${intake.declaration.time} · ${intake.declaration.via}`} />
      <p className={s.note}>To change any detail, please contact the centre. Records are visible only to authorised staff and your child's therapists.</p>
    </MobileScreen>
  );
}
