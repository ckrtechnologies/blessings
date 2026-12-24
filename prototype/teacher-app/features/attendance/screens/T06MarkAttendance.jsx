import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconCalendarOff, IconMinus, IconPlus } from '@tabler/icons-react';
import { Avatar, Button, Input, ListRow, Segmented } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import useGo from '../../../hooks/useGo';
import useTherapist from '../../../hooks/useTherapist';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-06', title: 'Mark Attendance', path: 'mark', section: 'Attendance', header: 'flow', appTitle: 'Mark attendance', step: 'Today', back: 'today', tabBar: false, states: ['default'] };

export default function T06MarkAttendance() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { me, students, todaySessions, todayIso, checkInSession, checkOutSession, markSessionAbsent } = useTherapist();
  const x = students.find((s) => s.id === id) || students[0];
  const [status, setStatus] = useState('Attended');
  const [hrs, setHrs] = useState(x?.hours || 1);
  const [therapy, setTherapy] = useState(x?.mine?.[0]?.id || 'speech');
  const [note, setNote] = useState('');

  if (!x) {
    return (
      <MobileScreen>
        <ListRow icon={IconCalendarOff} title="No student assigned" subtitle="Assign a student to this teacher first." />
      </MobileScreen>
    );
  }

  const sess = todaySessions.find((s) => s.child === x.id && s.therapy === therapy) || todaySessions.find((s) => s.child === x.id);
  const sessionId = sess?.sessionId || `${x.id}-${todayIso}-${me.id || 'th'}`;

  const save = () => {
    if (status === 'Attended') {
      checkInSession({
        sessionId,
        studentId: x.id,
        date: todayIso,
        therapy,
        therapistId: me.id,
        room: sess?.room || me.room || 'Room 1',
        scheduledStart: sess?.start || '10:00 am',
        scheduledEnd: sess?.end || '11:00 am',
        hours: hrs,
        note,
      });
      checkOutSession({ sessionId, studentId: x.id, date: todayIso, note });
    } else {
      markSessionAbsent({
        sessionId,
        studentId: x.id,
        date: todayIso,
        therapy,
        therapistId: me.id,
        room: sess?.room || me.room || 'Room 1',
        scheduledStart: sess?.start || '10:00 am',
        scheduledEnd: sess?.end || '11:00 am',
        hours: 0,
        note: note || status,
      });
    }
    toast(`${x.name}: ${status}${status === 'Attended' ? ` · ${hrs} hrs` : ''}`);
    setTimeout(() => go('today'), 600);
  };

  return (
    <MobileScreen cta={<Button onClick={save}>Save attendance</Button>}>
      <div className={c.head}><Avatar id={x.avatar || x.id} name={x.name} size="md" /><div><b>{x.name}</b><span>Plan {x.hours} hrs/day · {x.adm}</span></div></div>
      <div className={[c.pad, c.stack].join(' ')}>
        <div><span className={c.label}>Session status</span>
          <Segmented value={status} onChange={setStatus} options={[{ value: 'Attended', label: 'Attended', tone: 'success' }, { value: 'Absent', label: 'Absent', tone: 'error' }, { value: 'Cancelled', label: 'Cancelled', tone: 'neutral' }]} />
        </div>
        {status === 'Attended' && (
          <div><span className={c.label}>Duration</span>
            <div className={c.stepper}>
              <button onClick={() => setHrs(Math.max(0.5, hrs - 0.5))} aria-label="Less"><IconMinus size={22} /></button>
              <b>{hrs} hrs</b>
              <button onClick={() => setHrs(Math.min(6, hrs + 0.5))} aria-label="More"><IconPlus size={22} /></button>
            </div>
          </div>
        )}
        <Input as="select" label="Therapy" value={therapy} onChange={(e) => setTherapy(e.target.value)}>
          {x.mine.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </Input>
        {status !== 'Attended' && <Input as="textarea" label="Reason (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. child unwell, parent informed" />}
      </div>
    </MobileScreen>
  );
}
