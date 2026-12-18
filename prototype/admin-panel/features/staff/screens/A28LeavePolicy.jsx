import { useState } from 'react';
import { IconEdit } from '@tabler/icons-react';
import { Button, Input, Modal } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { leavePolicy as defaultPolicy } from '../../../data/content';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-28', title: 'Leave Policy', path: 'leave-policy', section: 'Staff', states: ['default'] };

export default function A28LeavePolicy() {
  const toast = useToast();
  const [policy, setPolicy] = useState(() => (defaultPolicy?.types || [
    { id: 'cl', name: 'Casual Leave (CL)', days: 12, note: 'Max 2 consecutive days with 24h notice' },
    { id: 'sl', name: 'Sick Leave (SL)', days: 8, note: 'Medical certificate for > 2 days' },
    { id: 'el', name: 'Earned Leave (EL)', days: 10, note: 'Accrued after 6 months probation' },
  ]));
  const [editItem, setEditItem] = useState(null);
  const [days, setDays] = useState('');

  const q = useMockQuery(() => policy, [policy]);

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_x, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'name', label: 'Leave Type', render: (x) => <b>{x.name}</b> },
    { key: 'days', label: 'Annual Allowance', num: true, render: (x) => `${x.days} days / yr` },
    { key: 'note', label: 'Rule', render: (x) => x.note || '—' },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (x) => (
      <button type="button" className={p.tblBtn} onClick={() => { setEditItem(x); setDays(String(x.days)); }}><IconEdit size={14} />Edit</button>
    ) },
  ];

  const save = () => {
    if (!editItem) return;
    setPolicy((prev) => prev.map((x) => (x.id === editItem.id ? { ...x, days: Number(days) || 0 } : x)));
    toast(`Updated ${editItem.name} to ${days} days/year`);
    setEditItem(null);
  };

  return (
    <>
      <PageHeader title="Leave Policy" desc="Annual leave allowances and rules for therapists and staff." />
      <DataTable q={q} columns={cols} rows={q.data || []} empty="No leave types configured" />
      <Modal
        open={!!editItem}
        onClose={() => setEditItem(null)}
        title={`Edit · ${editItem?.name || ''}`}
        width="sm"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setEditItem(null)}>Cancel</Button><Button size="sm" block={false} onClick={save}>Save</Button></>}
      >
        <Input label="Annual days" type="number" value={days} onChange={(e) => setDays(e.target.value)} />
      </Modal>
    </>
  );
}
