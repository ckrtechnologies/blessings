import { useState } from 'react';
import { IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Chip, Input, ListRow, SectionTitle, StateView } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import avatars from '@shared/assets/avatars';
import { formatDate } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useTherapist from '../../../hooks/useTherapist';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-04', title: 'My Students', path: 'students', section: 'Students', header: 'root', tabBar: true, tab: 'students', states: ['default', 'loading', 'empty', 'error'] };

export default function T04Home() {
  const go = useGo();
  const { me, students, todayIso } = useTherapist();
  const [term, setTerm] = useState('');
  const [f, setF] = useState('All');
  const q = useMockQuery(() => students, [me.id, students.length]);
  const pending = students.filter((x) => x.today === 'Pending' && x.status === 'Active').length;
  return (
    <MobileScreen sunken>
      <div className={c.hello}><Avatar id={me.avatar || me.id || 'th1'} name={me.name} size="md" ring /><div><b>{me.isPlaceholder ? 'No teacher selected' : `Hello, ${me.name}`}</b><span>{formatDate(todayIso)} · {me.speciality}</span></div></div>
      <div className={c.stats}>
        <div className={c.stat}><b>{students.length}</b><span>Assigned</span></div>
        <div className={c.stat}><b>{pending}</b><span>To mark today</span></div>
        <div className={c.stat}><b>{me.hoursMonth}</b><span>Hrs this month</span></div>
      </div>
      <SectionTitle>My students</SectionTitle>
      <div className={c.search}><Input icon={IconSearch} placeholder="Search child or admission no." value={term} onChange={(e) => setTerm(e.target.value)} /></div>
      <div className={c.chips}>{['All', 'To mark', 'Marked', 'Paused'].map((x) => <Chip key={x} active={f === x} onClick={() => setF(x)}>{x}</Chip>)}</div>
      <StateView q={q} empty="No students assigned" emptyText="The centre admin or front desk assigns children to you from Allocations.">{(list) => {
        const rows = list.filter((x) => (x.name + x.adm).toLowerCase().includes(term.toLowerCase()) && (f === 'All' || (f === 'Paused' ? x.status === 'Paused' : x.status === 'Active' && (f === 'To mark' ? x.today === 'Pending' : x.today === 'Marked'))));
        if (!rows.length) return <ListRow icon={IconSearch} title="No matching students" subtitle="Try another filter" />;
        return rows.map((x) => (
          <ListRow key={x.id} avatar={avatars[x.avatar] || avatars[x.id]} title={x.name} subtitle={`${x.mine.map((t) => t.name).join(', ')} · ${x.hours} hrs/day`}
            meta={<Badge tone={x.status === 'Paused' ? 'warning' : x.today === 'Marked' ? 'success' : 'info'}>{x.status === 'Paused' ? 'Paused' : x.today === 'Marked' ? 'Marked' : 'To mark'}</Badge>}
            onClick={() => go(`student/${x.id}`)} />
        ));
      }}</StateView>
    </MobileScreen>
  );
}
