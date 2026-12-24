import { IconAlertTriangle, IconLogin2, IconLogout2 } from '@tabler/icons-react';
import { Avatar, Badge, Button, SectionTitle, StateView } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useTherapist from '../../../hooks/useTherapist';
import { leavePolicy } from '../../../data/content';
import s from '../today.module.css';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-14', title: 'Today (Check-in & Sessions)', path: 'today', section: 'Today', header: 'root', tabBar: true, tab: 'today', states: ['default', 'loading', 'empty', 'error'] };

export default function T14Today() {
  const go = useGo();
  const toast = useToast();
  const { me, todaySessions, todayShift, todayIso, staffLogin, staffLogout } = useTherapist();
  const q = useMockQuery(() => todaySessions, [me.id, todaySessions.length]);
  const checkIn = () => {
    if (!me.id) return toast('Create a teacher in Admin / Front Desk first');
    staffLogin({ staffId: me.id, name: me.name, email: me.email, role: 'Teacher' });
    toast('Checked in for today');
  };
  const checkOut = () => {
    if (!me.id) return;
    staffLogout(me.id);
    toast('Checked out for today');
  };
  const checkedIn = !!todayShift?.loginAt;
  const checkedOut = todayShift?.status === 'Logged Out';
  return (
    <MobileScreen sunken>
      <div className={s.punch}>
        <div className={s.pTop}><div><b>My attendance · {formatDate(todayIso)}</b><br /><span>Late after {leavePolicy.lateAfter}</span></div>
          <Badge tone={checkedOut ? 'neutral' : checkedIn ? 'success' : 'warning'}>{checkedOut ? 'Checked out' : checkedIn ? 'At centre' : 'Not checked in'}</Badge></div>
        <div className={s.times}><div className={s.t}><small>Check in</small><b>{todayShift?.loginAt || '—'}</b></div><div className={s.t}><small>Check out</small><b>{todayShift?.logoutAt || '—'}</b></div></div>
        {!checkedIn && <Button disabled={!me.id} onClick={checkIn}><IconLogin2 size={20} />Check in</Button>}
        {checkedIn && !checkedOut && <Button variant="outline" onClick={checkOut}><IconLogout2 size={20} />Check out</Button>}
      </div>
      <SectionTitle action="Students" onAction={() => go('students')}>Today's sessions</SectionTitle>
      <StateView q={q} empty="No sessions today" emptyText="Your timetable is scheduled by the front desk. Ask them if this looks wrong.">{(list) => list.map((x) => {
        const k = x.student;
        const alerts = k.alerts || [];
        return (
          <div key={x.sessionId} className={s.sess}>
            <Avatar id={k.avatar || k.id} name={k.name} size="sm" />
            <div className={s.sBody}><b>{x.start} – {x.end}</b><span>{k.name} · {x.therapyName} · {x.room}</span>{alerts.length > 0 && <span className={s.alertTxt}><IconAlertTriangle size={14} />{alerts.join(', ')}</span>}</div>
            {x.marked ? <Badge tone="success">{x.attStatus === 'Absent' ? 'Absent' : 'Marked'}</Badge> : <Button size="sm" block={false} variant="secondary" onClick={() => go(`mark/${k.id}`)}>Mark</Button>}
          </div>
        );
      })}</StateView>
      <div className={c.pad} />
    </MobileScreen>
  );
}
