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
                  View
                </Button>
              </span>
            ),
          },
        ]}
        toolbar={
          <>
            <Badge>View only</Badge>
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
    </>
  );
}
