// A-13 Specialities (Therapy Types) — matches prototype/admin-panel/features/setup/screens/A13TherapyTypes.jsx
import { useState } from 'react';
import { IconPlus } from '@tabler/icons-react';
import { Badge, Button, DataTable, Input } from '../../../shared/ui/index.js';
import { useGetTherapyTypesQuery } from '../../students/api.js';
import { useCreateTherapyTypeMutation, useUpdateTherapyTypeMutation } from '../api.js';

export default function A13TherapyTypes() {
  const { data, isLoading } = useGetTherapyTypesQuery();
  const [createType, { isLoading: creating }] = useCreateTherapyTypeMutation();
  const [updateType] = useUpdateTherapyTypeMutation();

  const [name, setName] = useState('');
  const [short, setShort] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim() || !short.trim()) return;
    await createType({ name: name.trim(), short: short.trim().toUpperCase() }).unwrap();
    setName('');
    setShort('');
  };

  const columns = [
    { key: 'short', label: 'Code', render: (r) => <Badge tone="info">{r.short}</Badge> },
    { key: 'name', label: 'Therapy Speciality', render: (r) => <strong>{r.name}</strong> },
    {
      key: 'active',
      label: 'Status',
      render: (r) => <Badge tone={r.active ? 'success' : 'neutral'}>{r.active ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      key: 'actions',
      label: 'Toggle',
      render: (r) => (
        <Button
          variant="secondary"
          style={{ height: 28, padding: '0 8px', fontSize: 11 }}
          onClick={(e) => {
            e.stopPropagation();
            updateType({ id: r.id, active: !r.active });
          }}
        >
          {r.active ? 'Deactivate' : 'Activate'}
        </Button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form
        onSubmit={handleAdd}
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 16,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 12,
          alignItems: 'end',
          maxWidth: 640,
        }}
      >
        <Input label="Speciality Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. ABA Therapy" />
        <Input label="Short Code" required value={short} onChange={(e) => setShort(e.target.value)} placeholder="ABA" />
        <Button type="submit" loading={creating}>
          <IconPlus size={16} /> Add Speciality
        </Button>
      </form>

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading specialities…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={data?.data || []}
          exportName="blessings-specialities"
          searchPlaceholder="Search therapy type…"
          emptyText="No therapy specialities configured."
        />
      )}
    </div>
  );
}
