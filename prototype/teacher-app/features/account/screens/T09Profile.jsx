import { IconPhone, IconStethoscope, IconUsers, IconLock, IconCalendarCheck, IconBeach } from '@tabler/icons-react';
import { Avatar, Badge, ListRow, SectionTitle } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useGo from '../../../hooks/useGo';
import useTherapist from '../../../hooks/useTherapist';
import { leavePolicy } from '../../../data/content';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-09', title: 'Profile', path: 'profile', section: 'Account', header: 'root', tabBar: true, tab: 'profile', states: ['default'] };

export default function T09Profile() {
  const go = useGo();
  const { me, students, myLeaves } = useTherapist();
  const taken = myLeaves.filter((l) => l.status === 'Approved').reduce((acc, l) => {
    acc[l.type] = (acc[l.type] || 0) + (Number(l.days) || 1);
    return acc;
  }, {});
  const left = leavePolicy.types.reduce((n, t) => n + t.days - (taken[t.id] || 0), 0);
  return (
    <MobileScreen sunken>
      <div className={c.head}><Avatar id={me.avatar || me.id || 'th1'} name={me.name} size="lg" ring /><div><b>{me.name}</b><span>{me.speciality} · since {me.since}</span><Badge>{me.status}</Badge></div></div>
      <SectionTitle>Attendance & leave</SectionTitle>
      <ListRow icon={IconCalendarCheck} tone="success" title="My attendance" subtitle="Check-in times and days present this month" onClick={() => go('my-attendance')} />
      <ListRow icon={IconBeach} tone="accent" title="Leave" subtitle={`${left} days left this year · apply and track requests`} onClick={() => go('leave')} />
      <SectionTitle>Details</SectionTitle>
      <ListRow icon={IconPhone} title={me.phone} subtitle="Login mobile number" />
      <ListRow icon={IconStethoscope} title={me.speciality} subtitle="Speciality" />
      <ListRow icon={IconUsers} title={`${students.length} children`} subtitle="Assigned by the centre" />
      <SectionTitle>Security</SectionTitle>
      <ListRow icon={IconLock} title="Change password" onClick={() => go('change-password')} />
    </MobileScreen>
  );
}
