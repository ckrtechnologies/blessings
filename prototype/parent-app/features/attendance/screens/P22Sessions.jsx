import { useMemo, useState } from 'react';
import { IconCalendarCheck, IconCalendarOff } from '@tabler/icons-react';
import { ListRow, SectionTitle, StateView } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import { monthLabel } from '@shared/utils/format';
import avatars from '@shared/assets/avatars';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import s from '../sessions.module.css';

export const meta = { id: 'P-22', title: 'Sessions (Weekly Schedule)', path: 'sessions', section: 'Sessions', header: 'root', tabBar: true, tab: 'sessions', states: ['default', 'loading', 'empty', 'error'] };

export default function P22Sessions() {
  const go = useGo();
  const b = useChild();
  const [day, setDay] = useState(0);
  const q = useMockQuery(() => b, [b.child.id, b.timetable.length]);
  const weekDates = useMemo(() => {
    const base = new Date(`${b.todayIso}T00:00:00`);
    const offset = (base.getDay() + 6) % 7; // Mon=0
    const mon = new Date(base);
    mon.setDate(base.getDate() - offset);
    return Array.from({ length: 6 }, (_, i) => {
      const dt = new Date(mon);
      dt.setDate(mon.getDate() + i);
      return String(dt.getDate()).padStart(2, '0');
    });
  }, [b.todayIso]);

  return (
    <MobileScreen sunken>
      <StateView q={q} empty="No sessions scheduled" emptyText="The centre will share your child's timetable after admission.">{(d) => (
        <>
          <ListRow icon={IconCalendarCheck} tone="success" title="Attendance & hours" subtitle={`${d.summary.hoursDone} of ${d.summary.hoursPlan} plan hours in ${monthLabel(d.todayIso.slice(0, 7))}`} onClick={() => go('attendance')} />
          <SectionTitle>Weekly schedule · {d.child.hours} hrs/day</SectionTitle>
          <div className={s.days}>
            {d.timetable.map((x, i) => <button key={x.day} className={[s.day, day === i ? s.dayOn : ''].join(' ')} onClick={() => setDay(i)}><small>{x.day}</small><b>{weekDates[i]}</b></button>)}
          </div>
          {(d.timetable[day]?.sessions || []).length ? d.timetable[day].sessions.map((x) => (
            <div key={`${x.start}-${x.therapy}-${x.date || ''}`} className={s.slot}>
              <div className={s.time}><b>{x.start}</b><small>to {x.end}</small></div>
              <div className={s.info}><img src={avatars[x.therapistObj?.avatar] || avatars[x.therapist]} alt="" /><div><b>{x.therapyName}</b><span>{x.therapistObj.name} · {x.room}</span></div></div>
            </div>
          )) : <ListRow icon={IconCalendarOff} title="No sessions on this day" subtitle="Booked sessions from Front Desk appear here." />}
        </>
      )}</StateView>
    </MobileScreen>
  );
}
