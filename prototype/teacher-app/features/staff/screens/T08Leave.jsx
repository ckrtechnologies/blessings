import { useState } from 'react';
import { IconCalendarEvent } from '@tabler/icons-react';
import { Badge, Button, Input, ListRow, SectionTitle, BottomSheet } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import useTherapist from '../../../hooks/useTherapist';
import { leavePolicy, leaveTaken, leaveRequests, leaveTypeName } from '../../../data/content';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-08', title: 'Leave & Balance', path: 'leave', section: 'Staff', header: 'stack', appTitle: 'Leave', back: 'profile', tabBar: false, states: ['default'] };
const tone = { Approved: 'success', Pending: 'warning', Rejected: 'error' };

export default function T08Leave() {
  const toast = useToast();
  const { me } = useTherapist();
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(leaveRequests.filter((l) => l.th === me.id));
  const taken = leaveTaken[me.id] || {};
  const [type, setType] = useState('cl');
  const t = leavePolicy.types.find((x) => x.id === type);
  const send = () => { setList([{ id: 'LV-032', th: me.id, type, from: '2026-12-21', to: '2026-12-21', days: 1, reason: 'Personal work', status: 'Pending' }, ...list]); setOpen(false); toast('Leave request sent to Ms Maninder Kaur'); };
  return (
    <MobileScreen sunken cta={<Button onClick={() => setOpen(true)}>Apply for leave</Button>}>
      <SectionTitle>Balance · {leavePolicy.year}</SectionTitle>
      <div className={c.stats}>
        {leavePolicy.types.map((x) => <div key={x.id} className={c.stat}><b>{x.days - (taken[x.id] || 0)}</b><span>{x.name} left of {x.days}</span></div>)}
      </div>
      <SectionTitle>My requests</SectionTitle>
      {list.length ? list.map((l) => (
        <ListRow key={l.id} icon={IconCalendarEvent} title={l.from === l.to ? formatDate(l.from) : `${formatDate(l.from)} – ${formatDate(l.to)}`} subtitle={`${leaveTypeName(l.type)} · ${l.days} day${l.days > 1 ? 's' : ''} · ${l.reason}`} meta={<Badge tone={tone[l.status]}>{l.status}</Badge>} />
      )) : <ListRow icon={IconCalendarEvent} title="No leave requests yet" subtitle="Your requests and their status appear here" />}
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Apply for leave">
        <div className={c.stack}>
          <Input label="Leave type" as="select" value={type} onChange={(e) => setType(e.target.value)}>{leavePolicy.types.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.days - (taken[x.id] || 0)} left</option>)}</Input>
          <div className={c.row2}><Input label="From" type="date" defaultValue="2026-12-21" /><Input label="To" type="date" defaultValue="2026-12-21" /></div>
          <Input as="textarea" label="Reason" placeholder="e.g. personal work" />
          <span className={c.label}>Notice needed: {t.notice}. Ms Maninder Kaur approves every request.</span>
          <Button onClick={send}>Send request</Button>
        </div>
      </BottomSheet>
    </MobileScreen>
  );
}
