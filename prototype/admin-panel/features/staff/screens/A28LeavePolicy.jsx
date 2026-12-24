import { useState } from 'react';
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react';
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
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [name, setName] = useState('');
  const [days, setDays] = useState('');
  const [note, setNote] = useState('');

  const q = useMockQuery(() => policy, [policy]);

  const openAdd = () => {
    setEditItem(null);
    setName('');
    setDays('6');
    setNote('');
    setModalOpen(true);
  };

  const openEdit = (x) => {
    setEditItem(x);
    setName(x.name || '');
    setDays(String(x.days ?? ''));
    setNote(x.note || '');
    setModalOpen(true);
  };

  const remove = (x) => {
    setPolicy((prev) => prev.filter((item) => item.id !== x.id));
    toast(`Removed ${x.name}`);
  };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_x, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'name', label: 'Leave Type', render: (x) => <b>{x.name}</b> },
    { key: 'days', label: 'Annual Allowance', num: true, render: (x) => `${x.days} days / yr` },
    { key: 'note', label: 'Rule', render: (x) => x.note || '—' },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (x) => (
      <span className={p.tblActs}>
        <button type="button" className={p.tblBtn} onClick={() => openEdit(x)}><IconEdit size={14} />Edit</button>
        <button type="button" className={p.tblBtn} onClick={() => remove(x)}><IconTrash size={14} />Delete</button>
      </span>
    ) },
  ];

  const save = () => {
    const cleanName = name.trim();
    if (!cleanName) return;
    const cleanDays = Math.max(0, Number(days) || 0);
    const cleanNote = note.trim();
    if (editItem) {
      setPolicy((prev) => prev.map((x) => (x.id === editItem.id ? { ...x, name: cleanName, days: cleanDays, note: cleanNote } : x)));
      toast(`Updated ${cleanName} (${cleanDays} days/year)`);
    } else {
      const id = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `lv-${Date.now()}`;
      setPolicy((prev) => [...prev, { id: `${id}-${Date.now()}`, name: cleanName, days: cleanDays, note: cleanNote }]);
      toast(`Added leave category ${cleanName}`);
    }
    setModalOpen(false);
    setEditItem(null);
  };

  return (
    <>
      <PageHeader
        title="Leave Policy"
        desc="Annual leave allowances and rules for therapists and staff."
        actions={<Button size="sm" block={false} onClick={openAdd}><IconPlus size={18} />Add leave category</Button>}
      />
      <DataTable q={q} columns={cols} rows={q.data || []} empty="No leave types configured" />
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditItem(null); }}
        title={editItem ? `Edit · ${editItem.name}` : 'Add leave category'}
        width="sm"
        footer={
          <>
            <Button size="sm" block={false} variant="outline" onClick={() => { setModalOpen(false); setEditItem(null); }}>Cancel</Button>
            <Button size="sm" block={false} disabled={!name.trim()} onClick={save}>{editItem ? 'Save changes' : 'Add category'}</Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input label="Leave category name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bereavement Leave / Maternity Leave" />
          <Input label="Annual allowance (days / yr) *" type="number" value={days} onChange={(e) => setDays(e.target.value)} />
          <Input label="Rule / notice requirement" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. 2 days prior notice required" />
        </div>
      </Modal>
    </>
  );
}
