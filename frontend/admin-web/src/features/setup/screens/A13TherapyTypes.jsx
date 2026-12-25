import { useMemo, useState } from 'react';
import { IconEdit, IconPlus, IconSearch } from '@tabler/icons-react';
import { Badge, Button, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import DataTable from '@shared/web/DataTable';
import { CreateTherapyTypeSchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import {
  useCreateTherapyTypeMutation,
  useGetTherapyTypesQuery,
  useUpdateTherapyTypeMutation,
} from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-13', title: 'Specialities', path: 'therapy-types', section: 'Setup', states: ['default', 'loading', 'error'] };

export default function A13TherapyTypes() {
  const toast = useToast();
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', short: '' });
  const [errs, setErrs] = useState({});

  const spQ = useGetTherapyTypesQuery();
  const [createSp, { isLoading: creating }] = useCreateTherapyTypeMutation();
  const [updateSp, { isLoading: updating }] = useUpdateTherapyTypeMutation();

  const rows = useMemo(() => {
    const list = Array.isArray(spQ.data) ? spQ.data : spQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list.filter((x) => !q || `${x.name || ''} ${x.short || ''}`.toLowerCase().includes(q));
  }, [spQ.data, term]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = validateWithZod(CreateTherapyTypeSchema, form);
    if (!v.ok) {
      setErrs(v.errors);
      toast.error(v.firstError || 'Check fields');
      return;
    }
    setErrs({});
    try {
      if (editing) {
        await updateSp({ id: editing.id, ...v.data }).unwrap();
        toast(`Updated ${v.data.name}`);
      } else {
        await createSp(v.data).unwrap();
        toast(`Added ${v.data.name}`);
      }
      setOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to save therapy type'));
    }
  };

  return (
    <>
      <DataTable
        q={spQ}
        rows={rows}
        title={`Therapy Specialities (${rows.length})`}
        columns={[
          { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
          { key: 'name', label: 'Therapy Name', render: (r) => <b>{r.name}</b> },
          { key: 'short', label: 'Short Code', render: (r) => <Badge tone="brand">{r.short}</Badge> },
          { key: 'active', label: 'Status', render: (r) => <Badge tone={r.active !== false ? 'success' : 'neutral'}>{r.active !== false ? 'Active' : 'Inactive'}</Badge> },
          {
            key: 'actions',
            label: 'Actions',
            sort: false,
            render: (r) => (
              <span style={{ display: 'inline-flex', gap: 6 }}>
                <Button size="xs" block={false} variant="outline" onClick={() => { setEditing(r); setForm({ name: r.name, short: r.short || '' }); setErrs({}); setOpen(true); }}>
                  <IconEdit size={13} />Edit
                </Button>
                <Button
                  size="xs"
                  block={false}
                  variant="outline"
                  onClick={async () => {
                    try {
                      await updateSp({ id: r.id, active: r.active === false }).unwrap();
                      toast(`${r.active === false ? 'Activated' : 'Deactivated'} ${r.name}`);
                    } catch (err) {
                      toast.error(getApiErrorMessage(err, 'Unable to toggle status'));
                    }
                  }}
                >
                  {r.active === false ? 'Activate' : 'Deactivate'}
                </Button>
              </span>
            ),
          },
        ]}
        toolbar={
          <>
            <Button size="sm" block={false} onClick={() => { setEditing(null); setForm({ name: '', short: '' }); setErrs({}); setOpen(true); }}>
              <IconPlus size={15} />Add Speciality
            </Button>
            <label className={s.search}>
              <IconSearch size={16} />
              <input placeholder="Search therapy…" value={term} onChange={(e) => setTerm(e.target.value)} />
            </label>
          </>
        }
        empty="No therapy types"
      />

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Speciality' : 'Add Speciality'} size="sm">
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input label="Therapy Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errs.name} required />
          <Input label="Short Code" placeholder="e.g. Speech" value={form.short} onChange={(e) => setForm({ ...form, short: e.target.value })} error={errs.short} required />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button type="button" size="sm" block={false} variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" block={false} loading={creating || updating} disabled={creating || updating}>Save</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
