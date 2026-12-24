// A-32 Holiday Calendar — matches prototype/admin-panel/features/appointments/screens/A32Holidays.jsx
import { useState } from 'react';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { Badge, Button, DataTable, Input, SearchableSelect } from '../../../shared/ui/index.js';
import { formatDate } from '../../../shared/utils/format.js';
import { useCreateHolidayMutation, useDeleteHolidayMutation, useGetHolidaysQuery } from '../api.js';

const CATEGORIES = [
  { value: 'National Holiday', label: 'National Holiday' },
  { value: 'Festival', label: 'Festival' },
  { value: 'Centre Closure', label: 'Centre Closure' },
  { value: 'Half Day', label: 'Half Day' },
];

export default function A32Holidays() {
  const { data, isLoading } = useGetHolidaysQuery();
  const [createHoliday, { isLoading: creating }] = useCreateHolidayMutation();
  const [deleteHoliday] = useDeleteHolidayMutation();

  const [holidayDate, setHolidayDate] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Festival');
  const [note, setNote] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!holidayDate || !name.trim()) return;
    await createHoliday({
      holidayDate,
      name: name.trim(),
      category,
      note: note.trim() || null,
    }).unwrap();
    setHolidayDate('');
    setName('');
    setNote('');
  };

  const columns = [
    { key: 'code', label: 'Code' },
    { key: 'holidayDate', label: 'Date', render: (r) => formatDate(r.holidayDate) },
    { key: 'name', label: 'Holiday', render: (r) => <strong>{r.name}</strong> },
    { key: 'category', label: 'Category', render: (r) => <Badge tone="warning">{r.category}</Badge> },
    { key: 'appliesTo', label: 'Applies To' },
    {
      key: 'actions',
      label: 'Remove',
      render: (r) => (
        <Button
          variant="secondary"
          style={{ height: 28, padding: '0 8px' }}
          onClick={(e) => {
            e.stopPropagation();
            deleteHoliday(r.id);
          }}
        >
          <IconTrash size={14} />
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
        }}
      >
        <Input label="Date" type="date" required value={holidayDate} onChange={(e) => setHolidayDate(e.target.value)} />
        <Input label="Holiday Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Diwali" />
        <SearchableSelect label="Category" allLabel="Festival" options={CATEGORIES} value={category} onChange={(v) => v && setCategory(v)} />
        <Input label="Note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
        <Button type="submit" loading={creating}>
          <IconPlus size={16} /> Add Holiday
        </Button>
      </form>

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading holidays…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={data?.data || []}
          exportName="blessings-holidays"
          searchPlaceholder="Search holiday…"
          emptyText="No holidays configured yet."
        />
      )}
    </div>
  );
}
