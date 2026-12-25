import { useMemo, useState } from 'react';
import { IconPlus, IconSearch, IconTrash } from '@tabler/icons-react';
import { Badge, Button, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import DataTable from '@shared/web/DataTable';
import { HolidaySchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import { useCreateHolidayMutation, useDeleteHolidayMutation, useGetHolidaysQuery } from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-32', title: 'Holiday Calendar', path: 'holidays', section: 'Calendars', states: ['default', 'loading', 'error'] };

const toIso = (v) => {
  if (!v) return '';
  if (v instanceof Date) return v.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const str = String(v);
  return /^\d{4}-\d{2}-\d{2}/.test(str) ? str.slice(0, 10) : str;
};

export default function A32Holidays() {
  const toast = useToast();
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ holidayDate: '', name: '', category: 'Festival', appliesTo: 'All (Centre Closed)', note: '' });
  const [errs, setErrs] = useState({});

  const holQ = useGetHolidaysQuery();
  const [createHoliday, { isLoading: saving }] = useCreateHolidayMutation();
  const [deleteHoliday, { isLoading: deleting }] = useDeleteHolidayMutation();

  const rows = useMemo(() => {
    const list = Array.isArray(holQ.data) ? holQ.data : holQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list
      .map((h) => ({ ...h, dateIso: toIso(h.holidayDate) }))
      .filter((h) => !q || `${h.code || ''} ${h.name || ''} ${h.category || ''}`.toLowerCase().includes(q));
  }, [holQ.data, term]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const v = validateWithZod(HolidaySchema, {
      holidayDate: form.holidayDate,
      name: form.name,
      category: form.category || 'Festival',
      appliesTo: form.appliesTo || 'All (Centre Closed)',
      note: form.note.trim() || null,
    });
    if (!v.ok) {
      setErrs(v.errors);
      toast.error(v.firstError || 'Check holiday fields');
      return;
    }
    setErrs({});
    try {
      await createHoliday(v.data).unwrap();
      toast(`Added holiday ${v.data.name}`);
      setOpen(false);
      setForm({ holidayDate: '', name: '', category: 'Festival', appliesTo: 'All (Centre Closed)', note: '' });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to add holiday'));
    }
  };

  const hdrs = ['Code', 'Date', 'Holiday', 'Category', 'Applies To'];
  const rws = rows.map((h) => [h.code || '—', formatDate(h.dateIso), h.name, h.category || 'Festival', h.appliesTo || 'All']);

  return (
    <>
      <DataTable
        q={holQ}
        rows={rows}
        title={`Centre Holidays (${rows.length})`}
        activeFilterCount={term.trim() ? 1 : 0}
        columns={[
          { key: 'code', label: 'Code', sortValue: (h) => h.code || '', render: (h) => <b>{h.code || '—'}</b> },
          { key: 'dateIso', label: 'Date', sortValue: (h) => h.dateIso, render: (h) => <b>{formatDate(h.dateIso)}</b> },
          { key: 'name', label: 'Holiday', sortValue: (h) => h.name || '', render: (h) => h.name },
          { key: 'category', label: 'Category', render: (h) => <Badge tone="brand">{h.category || 'Festival'}</Badge> },
          { key: 'appliesTo', label: 'Applies To', render: (h) => h.appliesTo || 'All (Centre Closed)' },
          {
            key: 'actions',
            label: 'Action',
            sort: false,
            render: (h) => (
              <Button
                size="xs"
                block={false}
                variant="danger"
                disabled={deleting}
                onClick={async () => {
                  try {
                    await deleteHoliday(h.id).unwrap();
                    toast(`Removed holiday ${h.name}`);
                  } catch (err) {
                    toast.error(getApiErrorMessage(err, 'Unable to remove holiday'));
                  }
                }}
              >
                <IconTrash size={13} />Remove
              </Button>
            ),
          },
        ]}
        toolbar={
          <>
            <Button size="sm" block={false} onClick={() => setOpen(true)}>
              <IconPlus size={15} />Add holiday
            </Button>
            <label className={s.search}>
              <IconSearch size={16} />
              <input placeholder="Search holiday…" value={term} onChange={(e) => setTerm(e.target.value)} />
            </label>
          </>
        }
        empty="No holidays configured"
        emptyText="Add centre holidays to automatically block OPD & PTM booking slots."
        onExportCsv={() => { exportExcel('blessings-holidays.csv', hdrs, rws); toast('Exported holidays to CSV'); }}
        onExportPdf={() => { if (!exportPdf('Blessings — Holidays', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Add Centre Holiday" size="sm">
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input label="Holiday Date" type="date" value={form.holidayDate} onChange={(e) => setForm({ ...form, holidayDate: e.target.value })} error={errs.holidayDate} required />
          <Input label="Holiday Name" placeholder="e.g. Republic Day" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errs.name} required />
          <Input label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <Input label="Note (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button type="button" size="sm" block={false} variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" block={false} loading={saving} disabled={saving}>Save Holiday</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
