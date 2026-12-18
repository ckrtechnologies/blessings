import { useState } from 'react';
import { IconAlertTriangle, IconLogin2, IconLogout2 } from '@tabler/icons-react';
import { Badge, Button, ListRow, SectionTitle, StateView } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import avatars from '@shared/assets/avatars';
import useGo from '../../../hooks/useGo';
import useTherapist from '../../../hooks/useTherapist';
import { intakeFor, todaySessionsFor, studentById, therapyName, leavePolicy } from '../../../data/content';
import s from '../today.module.css';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-14', title: 'Today (Check-in & Sessions)', path: 'today', section: 'Today', header: 'root', tabBar: true, tab: 'today', states: ['default', 'loading', 'empty', 'error'] };

export default function T14Today() {
  const go = useGo();
  const toast = useToast();
  const { me } = useTherapist();
  const [punch, setPunch] = useState({ in: null, out: null });
  const q = useMockQuery(() => todaySessionsFor(me.id), [me.id]);
  const checkIn = () => { setPunch({ in: '9:24 am', out: null }); toast('Checked in at 9:24 am'); };
  const checkOut = () => { setPunch({ ...punch, out: '5:41 pm' }); toast('Checked out at 5:41 pm'); };
  return (
    <MobileScreen sunken>
      <div className={s.punch}>
        <div className={s.pTop}><div><b>My attendance · Mon 30 Nov</b><br /><span>Late after {leavePolicy.lateAfter}</span></div>
          <Badge tone={punch.out ? 'neutral' : punch.in ? 'success' : 'warning'}>{punch.out ? 'Checked out' : punch.in ? 'At centre' : 'Not checked in'}</Badge></div>
        <div className={s.times}><div className={s.t}><small>Check in</small><b>{punch.in || '—'}</b></div><div className={s.t}><small>Check out</small><b>{punch.out || '—'}</b></div></div>
        {!punch.in && <Button onClick={checkIn}><IconLogin2 size={20} />Check in</Button>}
        {punch.in && !punch.out && <Button variant="outline" onClick={checkOut}><IconLogout2 size={20} />Check out</Button>}
      </div>
      <SectionTitle action="Students" onAction={() => go('students')}>Today's sessions</SectionTitle>
      <StateView q={q} empty="No sessions today" emptyText="Your timetable is scheduled by the front desk. Ask them if this looks wrong.">{(list) => list.map((x, i) => {
        const k = studentById(x.child); const done = i < 1;
        return (
          <div key={x.child + x.start} className={s.sess}>
            <img src={avatars[k.id]} alt="" />
            <div className={s.sBody}><b>{x.start} – {x.end}</b><span>{k.name} · {therapyName(x.therapy)} · {x.room}</span>{(() => { const al = intakeFor({ ...k, date: k.since }).alerts; return al.length ? <span className={s.alertTxt}><IconAlertTriangle size={14} />{al.join(', ')}</span> : null; })()}</div>
            {done ? <Badge tone="success">Marked</Badge> : <Button size="sm" block={false} variant="secondary" onClick={() => go(`mark/${k.id}`)}>Mark</Button>}
          </div>
        );
      })}</StateView>
      <div className={c.pad} />
    </MobileScreen>
  );
}
