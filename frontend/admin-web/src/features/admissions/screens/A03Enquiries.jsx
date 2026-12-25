import { useMemo, useState } from 'react';
import { IconPlus, IconSearch, IconUserPlus } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { CreateEnquirySchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import { useCreateEnquiryMutation, useGetEnquiriesQuery } from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-03', title: 'Enquiries', path: 'enquiries', section: 'Students', states: ['default', 'loading', 'error'] };

const TONE = {
  new: 'brand',
  follow_up: 'warn',
  appt_booked: 'info',
  visited: 'accent',
  admitted: 'success',
  converted: 'success',
  not_interested: 'neutral',
};

const SOURCE_OPTS = [
  { value: 'walk_in', label: 'Walk-in' },
  { value: 'phone_call', label: 'Phone Call' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'referral', label: 'Referral' },
  { value: 'website', label: 'Website' },
];

export default function A03Enquiries() {
  const go = useGo();
  const toast = useToast();
  const [term, setTerm] = useState('');
  const [status, setStatus] = useState('all');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ childName: '', childAge: '', parentName: '', mobile: '', concern: '', source: 'walk_in', followUpOn: '', notes: '' });
  const [errs, setErrs] = useState({});

  const enqQ = useGetEnquiriesQuery();
  const [createEnquiry, { isLoading: saving }] = useCreateEnquiryMutation();

  const rows = useMemo(() => {
    const list = Array.isArray(enqQ.data) ? enqQ.data : enqQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list.filter((e) => {
      if (status !== 'all') {
        if (status === 'converted') {
          if (e.status !== 'converted' && e.status !== 'admitted') return false;
        } else if (e.status !== status) {
          return false;
        }
      }
      if (q) {
        const hay = `${e.code || ''} ${e.childName || ''} ${e.parentName || ''} ${e.mobile || ''} ${e.concern || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enqQ.data, status, term]);

  const handleCreate = async (ev) => {
    ev.preventDefault();
    const cleanedMobile = form.mobile.replace(/\D/g, '').slice(-10);
    const payload = {
      childName: form.childName,
      childAge: form.childAge === '' ? -1 : Number(form.childAge),
      parentName: form.parentName,
      mobile: cleanedMobile,
      concern: form.concern,
      source: form.source || 'walk_in',
      notes: form.notes || null,
      followUpOn: form.followUpOn || null,
    };
    const v = validateWithZod(CreateEnquirySchema, payload);
    if (!v.ok) {
      setErrs(v.errors);
      toast.error(v.firstError || 'Check enquiry fields');
      return;
    }
    setErrs({});
    try {
      const created = await createEnquiry(v.data).unwrap();
      toast(`Logged enquiry ${created?.code || v.data.childName}`);
      setOpen(false);
      setForm({ childName: '', childAge: '', parentName: '', mobile: '', concern: '', source: 'walk_in', followUpOn: '', notes: '' });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to log enquiry'));
    }
  };

  const hdrs = ['Code', 'Child', 'Age', 'Parent', 'Mobile', 'Concern', 'Source', 'Status', 'Logged'];
  const rws = rows.map((e) => [e.code, e.childName, e.childAge, e.parentName, e.mobile, e.concern, e.source, e.status, formatDate(e.createdAt)]);

  return (
    <>
      <DataTable
        q={enqQ}
        rows={rows}
        title={`Enquiries (${rows.length})`}
        activeFilterCount={(term.trim() ? 1 : 0) + (status !== 'all' ? 1 : 0)}
        onRow={(e) => go(`enquiry/${e.id}`)}
        columns={[
          { key: 'code', label: 'Code', sortValue: (e) => e.code || '', render: (e) => <b>{e.code}</b> },
          { key: 'childName', label: 'Child', sortValue: (e) => e.childName || '', render: (e) => <span><b>{e.childName}</b> <span className={s.muted}>· {e.childAge} yrs</span></span> },
          { key: 'parentName', label: 'Parent', sortValue: (e) => e.parentName || '', render: (e) => e.parentName },
          { key: 'mobile', label: 'Mobile', render: (e) => e.mobile },
          { key: 'concern', label: 'Concern', render: (e) => e.concern },
          { key: 'source', label: 'Source', render: (e) => <Badge tone="neutral">{String(e.source || '').replace(/_/g, ' ')}</Badge> },
          { key: 'status', label: 'Stage', sortValue: (e) => e.status || '', render: (e) => <Badge tone={TONE[e.status] || 'brand'}>{e.status === 'admitted' ? 'Converted' : String(e.status || '').replace(/_/g, ' ')}</Badge> },
          {
            key: 'actions',
            label: 'Actions',
            sort: false,
            render: (e) => (
              <span style={{ display: 'inline-flex', gap: 6 }}>
                <Button size="xs" block={false} variant="outline" onClick={(ev) => { ev.stopPropagation(); go(`enquiry/${e.id}`); }}>
                  Open
                </Button>
                {e.status !== 'admitted' && e.status !== 'converted' && (
                  <Button size="xs" block={false} onClick={(ev) => { ev.stopPropagation(); go(`admit?enquiryId=${e.id}`); }}>
                    <IconUserPlus size={13} />Admit
                  </Button>
                )}
              </span>
            ),
          },
        ]}
        toolbar={
          <>
            <Button size="sm" block={false} onClick={() => setOpen(true)}>
              <IconPlus size={15} />Log enquiry
            </Button>
            <label className={s.search}>
              <IconSearch size={16} />
              <input placeholder="Search child, parent, mobile or code…" value={term} onChange={(e) => setTerm(e.target.value)} />
            </label>
            {[
              ['all', 'All'],
              ['new', 'New'],
              ['follow_up', 'Follow Up'],
              ['appt_booked', 'OPD Booked'],
              ['visited', 'Visited'],
              ['converted', 'Converted'],
              ['not_interested', 'Not Interested'],
            ].map(([val, lbl]) => (
              <Chip key={val} active={status === val} onClick={() => setStatus(val)}>{lbl}</Chip>
            ))}
          </>
        }
        empty="No enquiries yet"
        emptyText="Log a new enquiry or adjust filters."
        onExportCsv={() => { exportExcel('blessings-enquiries.csv', hdrs, rws); toast('Exported enquiries to CSV'); }}
        onExportPdf={() => { if (!exportPdf('Blessings — Enquiries', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Log New Enquiry" size="md">
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
            <Input label="Child Name" value={form.childName} onChange={(e) => setForm({ ...form, childName: e.target.value })} error={errs.childName} required />
            <Input label="Age (yrs)" type="number" min="0" max="25" value={form.childAge} onChange={(e) => setForm({ ...form, childAge: e.target.value })} error={errs.childAge} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Input label="Parent Name" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} error={errs.parentName} required />
            <Input label="Mobile (10 digits)" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} error={errs.mobile} required />
          </div>
          <Input label="Primary Concern" value={form.concern} onChange={(e) => setForm({ ...form, concern: e.target.value })} error={errs.concern} required />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <SearchSelect label="Source" value={form.source} onChange={(val) => setForm({ ...form, source: val })} options={SOURCE_OPTS} />
            <Input label="Follow-up Date (optional)" type="date" value={form.followUpOn} onChange={(e) => setForm({ ...form, followUpOn: e.target.value })} error={errs.followUpOn} />
          </div>
          <Input label="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} error={errs.notes} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button type="button" size="sm" block={false} variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" block={false} loading={saving} disabled={saving}>Save Enquiry</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
