import { useState } from 'react';
import { IconCalendarCheck } from '@tabler/icons-react';
import { ListRow, SectionTitle, StateView } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import avatars from '@shared/assets/avatars';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import s from '../sessions.module.css';

export const meta = { id: 'P-22', title: 'Sessions (Weekly Schedule)', path: 'sessions', section: 'Sessions', header: 'root', tabBar: true, tab: 'sessions', states: ['default', 'loading', 'empty', 'error'] };
const DATES = ['30', '01', '02', '03', '04', '05'];

export default function P22Sessions() {
  const go = useGo();
  const b = useChild();
  const [day, setDay] = useState(0);
  const q = useMockQuery(() => b, [b.child.id]);
  return (
    <MobileScreen sunken>
      <StateView q={q} empty="No sessions scheduled" emptyText="The centre will share your child's timetable after admission.">{(d) => (
        <>
          <ListRow icon={IconCalendarCheck} tone="success" title="Attendance & hours" subtitle={`${d.summary.hoursDone} of ${d.summary.hoursPlan} plan hours in November`} onClick={() => go('attendance')} />
          <SectionTitle>Weekly schedule · {d.child.hours} hrs/day</SectionTitle>
          <div className={s.days}>
            {d.timetable.map((x, i) => <button key={x.day} className={[s.day, day === i ? s.dayOn : ''].join(' ')} onClick={() => setDay(i)}><small>{x.day}</small><b>{DATES[i]}</b></button>)}
          </div>
          {d.timetable[day].sessions.map((x) => (
            <div key={x.start} className={s.slot}>
              <div className={s.time}><b>{x.start}</b><small>to {x.end}</small></div>
              <div className={s.info}><img src={avatars[x.therapist]} alt="" /><div><b>{x.therapyName}</b><span>{x.therapistObj.name} · {x.room}</span></div></div>
            </div>
          ))}
        </>
      )}</StateView>
    </MobileScreen>
  );
}
