// A-28 Leave Policy — matches prototype/admin-panel/features/staff/screens/A28LeavePolicy.jsx
import { useEffect, useState } from 'react';
import { IconDeviceFloppy, IconPlus } from '@tabler/icons-react';
import { Badge, Button, DataTable, Input } from '../../../shared/ui/index.js';
import { useGetLeavePolicyQuery, usePutLeavePolicyMutation } from '../api.js';

export default function A28LeavePolicy() {
  const { data, isLoading } = useGetLeavePolicyQuery();
  const [putPolicy, { isLoading: saving }] = usePutLeavePolicyMutation();

  const [types, setTypes] = useState([]);
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newDays, setNewDays] = useState('12');
  const [newNotice, setNewNotice] = useState('1');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (data?.data?.types) {
      setTypes(data.data.types);
    }
  }, [data]);

  const addCategory = async (e) => {
    e.preventDefault();
    if (!newId.trim() || !newName.trim()) return;
    setMsg('');
    const next = [
      ...types,
      {
        id: newId.trim().toLowerCase(),
        name: newName.trim(),
        daysPerYear: Number(newDays || 0),
        noticeDays: Number(newNotice || 0),
        carryForwardDays: 0,
        halfDayAllowed: true,
        active: true,
      },
    ];
    await putPolicy({ types: next }).unwrap();
    setNewId('');
    setNewName('');
    setMsg('Leave category saved.');
  };

  const columns = [
    { key: 'id', label: 'Code' },
    { key: 'name', label: 'Category', render: (r) => <strong>{r.name}</strong> },
    { key: 'daysPerYear', label: 'Days / Year' },
    { key: 'noticeDays', label: 'Notice (Days)' },
    {
      key: 'active',
      label: 'Status',
      render: (r) => <Badge tone={r.active ? 'success' : 'neutral'}>{r.active ? 'Active' : 'Inactive'}</Badge>,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {msg && (
        <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: 12, borderRadius: 8, fontWeight: 600 }}>
          {msg}
        </div>
      )}

      <form
        onSubmit={addCategory}
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 16,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 12,
          alignItems: 'end',
        }}
      >
        <Input label="Code (e.g. cl)" required value={newId} onChange={(e) => setNewId(e.target.value)} />
        <Input label="Category Name" required value={newName} onChange={(e) => setNewName(e.target.value)} />
        <Input label="Days / Year" type="number" min="0" value={newDays} onChange={(e) => setNewDays(e.target.value)} />
        <Input label="Notice Days" type="number" min="0" value={newNotice} onChange={(e) => setNewNotice(e.target.value)} />
        <Button type="submit" loading={saving}>
          <IconPlus size={16} /> Add Category
        </Button>
      </form>

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading leave policy…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={types}
          exportName="blessings-leave-policy"
          searchPlaceholder="Search leave category…"
          emptyText="No leave categories defined yet."
        />
      )}
    </div>
  );
}
