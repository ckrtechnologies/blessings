import { useState } from 'react';
import { IconCalendarEvent } from '@tabler/icons-react';
import { Badge, Button, Input, ListRow, SectionTitle, BottomSheet } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import useTherapist from '../../../hooks/useTherapist';
import { leavePolicy, leaveTypeName } from '../../../data/content';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-08', title: 'Leave & Balance', path: 'leave', section: 'Staff', header: 'stack', appTitle: 'Leave', back: 'profile', tabBar: false, states: ['default'] };
const tone = { Approved: 'success', Pending: 'warning', Rejected: 'error' };

export default function T08Leave() {
  const toast = useToast();
  const { me, myLeaves, todayIso, addLeaveRequest } = useTherapist();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('cl');
  const [from, setFrom] = useState(todayIso);
  const [to, setTo] = useState(todayIso);
  const [reason, setReason] = useState('');

  const taken = myLeaves.filter((l) => l.status === 'Approved').reduce((acc, l) => {
    acc[l.type] = (acc[l.type] || 0) + (Number(l.days) || 1);
    return acc;
  }, {});

  const t = leavePolicy.types.find((x) => x.id === type);
  const send = () => {
    if (!me.id) return toast('Create a teacher in Admin / Front Desk first');
    const d1 = new Date(from);
    const d2 = new Date(to);
    const days = Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
    addLeaveRequest({
      therapistId: me.id,
      therapistName: me.name,
      type,
      from,
      to,
      days,
      reason: reason || 'Personal work',
    });
    setOpen(false);
    setReason('');
    toast('Leave request sent to Ms Maninder Kaur');
  };
  return (
    <MobileScreen sunken cta={<Button disabled={!me.id} onClick={() => setOpen(true)}>Apply for leave</Button>}>
      <SectionTitle>Balance · {leavePolicy.year}</SectionTitle>
      <div className={c.stats}>
        {leavePolicy.types.map((x) => <div key={x.id} className={c.stat}><b>{x.days - (taken[x.id] || 0)}</b><span>{x.name} left of {x.days}</span></div>)}
      </div>
      <SectionTitle>My requests</SectionTitle>
      {myLeaves.length ? myLeaves.map((l) => (
        <ListRow key={l.id} icon={IconCalendarEvent} title={l.from === l.to ? formatDate(l.from) : `${formatDate(l.from)} – ${formatDate(l.to)}`} subtitle={`${leaveTypeName(l.type)} · ${l.days} day${l.days > 1 ? 's' : ''} · ${l.reason}`} meta={<Badge tone={tone[l.status]}>{l.status}</Badge>} />
      )) : <ListRow icon={IconCalendarEvent} title="No leave requests yet" subtitle="Your requests and their status appear here" />}
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Apply for leave">
        <div className={c.stack}>
          <Input label="Leave type" as="select" value={type} onChange={(e) => setType(e.target.value)}>{leavePolicy.types.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.days - (taken[x.id] || 0)} left</option>)}</Input>
          <div className={c.row2}><Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /><Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          <Input as="textarea" label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. personal work" />
          <span className={c.label}>Notice needed: {t.notice}. Ms Maninder Kaur approves every request.</span>
          <Button onClick={send}>Send request</Button>
        </div>
      </BottomSheet>
    </MobileScreen>
  );
}
