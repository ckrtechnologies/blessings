// FD-03 Enquiries + Book Owner Appointment — 1:1 prototype layout wired to deskApi
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconCalendarPlus, IconClipboardText, IconPlus, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { Full, Section } from '@shared/web/FormGrid';
import OwnerSlotPicker from '../appointments/OwnerSlotPicker';
import { useBookOpdMutation, useCreateEnquiryMutation, useGetEnquiriesQuery } from '../deskApi';
import p from '@shared/web/page.module.css';

const DEFAULT_FORM = {
  childName: '',
  childAgeYears: '4',
  parentName: '',
  parentPhone: '',
  concern: 'Speech delay',
  source: 'Walk-in',
  notes: '',
};

export default function FD03Enquiries() {
  const navigate = useNavigate();
  const toast = useToast();
  const [stageFilter, setStageFilter] = useState('All');
  const [term, setTerm] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [formErr, setFormErr] = useState('');
  const [bookTarget, setBookTarget] = useState(null);
  const [slotPick, setSlotPick] = useState(null);

  const { data: list = [], isLoading, error, refetch } = useGetEnquiriesQuery();
  const [createEnquiry, { isLoading: creating }] = useCreateEnquiryMutation();
  const [bookOpd, { isLoading: booking }] = useBookOpdMutation();

  const stageLabel = (e) => {
    const st = (e.stage || e.status || 'working').toLowerCase();
    if (st === 'won' || st === 'converted') return 'Won';
    if (st === 'lost' || st === 'not_interested') return 'Lost';
    return 'Working';
  };

  const rows = useMemo(() => {
    return list.filter((e) => {
      if (stageFilter !== 'All' && stageLabel(e) !== stageFilter) return false;
      const phone = e.mobile || e.parentPhone || '';
      const hay = `${e.code || ''} ${e.childName || ''} ${e.parentName || ''} ${phone}`.toLowerCase();
      if (term && !hay.includes(term.toLowerCase())) return false;
      const dVal = (e.createdAt || '').slice(0, 10);
      if (fromDate && (!dVal || dVal < fromDate)) return false;
      if (toDate && (!dVal || dVal > toDate)) return false;
      return true;
    });
  }, [list, stageFilter, term, fromDate, toDate]);

  const setField = (k) => (ev) => {
    setFormErr('');
    setForm((prev) => ({ ...prev, [k]: ev.target.value }));
  };

  const saveNewEnquiry = async () => {
    setFormErr('');
    const mob = form.parentPhone.trim().replace(/\s+/g, '');
    if (form.childName.trim().length < 2 || form.parentName.trim().length < 2) {
      return setFormErr('Child name and parent name must be at least 2 characters.');
    }
    if (!/^[6-9]\d{9}$/.test(mob)) {
      return setFormErr('Enter a valid 10-digit Indian mobile number starting with 6–9.');
    }
    try {
      await createEnquiry({
        childName: form.childName.trim(),
        childAge: Number(form.childAgeYears) || 4,
        parentName: form.parentName.trim(),
        mobile: mob,
        concern: form.concern,
        source: form.source,
        notes: form.notes.trim() || undefined,
      }).unwrap();
      setNewOpen(false);
      setForm(DEFAULT_FORM);
      toast('Enquiry logged');
    } catch (err) {
      const msg = err?.data?.error?.details?.[0]?.message || err?.data?.error?.message || 'Failed to log enquiry';
      setFormErr(msg);
      toast(msg);
    }
  };

  const confirmBookSlot = async () => {
    if (!bookTarget || !slotPick?.date || !slotPick?.hhmm) return;
    try {
      await bookOpd({
        enquiryId: bookTarget.id,
        startsAt: `${slotPick.date}T${slotPick.hhmm}:00+05:30`,
      }).unwrap();
      toast(`Booked ${bookTarget.childName} with Manpreet Ma'am · ${formatDate(slotPick.date)} ${slotPick.label}`);
      setBookTarget(null);
    } catch (err) {
      toast(err?.data?.error?.message || 'Could not book OPD slot');
    }
  };

  const exportHeaders = ['Code', 'Child', 'Age', 'Concern', 'Parent', 'Phone', 'Source', 'Date', 'Stage', 'Intake'];
  const exportRows = rows.map((e) => [
    e.code || e.id,
    e.childName,
    e.childAge ?? e.childAgeYears ?? '',
    e.concern || '',
    e.parentName,
    e.mobile || e.parentPhone || '',
    e.source || '',
    (e.createdAt || '').slice(0, 10),
    stageLabel(e),
    e.intakeStatus || 'pending',
  ]);
  const onExcel = () => {
    exportExcel('blessings-enquiries.csv', exportHeaders, exportRows);
    toast(`Exported ${rows.length} enquiries to CSV`);
  };
  const onPdf = () => {
    if (!exportPdf('Enquiries', exportHeaders, exportRows)) toast('Allow popups to export PDF');
  };

  const cols = [
    {
      key: 'childName',
      label: 'Child',
      sortValue: (e) => e.childName,
      render: (e) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Avatar id={e.id} name={e.childName} size="xs" />
          <span>
            <b>{e.childName}</b>{' '}
            <span className={p.muted}>
              ({e.childAge ?? e.childAgeYears ?? '—'}y · {e.concern || 'General'})
            </span>
          </span>
        </span>
      ),
    },
    {
      key: 'parentName',
      label: 'Parent',
      render: (e) => (
        <span>
          {e.parentName} <span className={p.muted}>· {e.mobile || e.parentPhone || '—'}</span>
        </span>
      ),
    },
    {
      key: 'createdAt',
      label: 'Date',
      render: (e) => (e.createdAt ? formatDate(e.createdAt) : '—'),
    },
    {
      key: 'stage',
      label: 'Stage',
      render: (e) => <Badge tone={stageLabel(e) === 'Won' ? 'green' : stageLabel(e) === 'Lost' ? 'red' : 'amber'}>{stageLabel(e)}</Badge>,
    },
    {
      key: 'intakeStatus',
      label: 'Intake',
      sort: false,
      render: (e) => (
        <button
          type="button"
          className={p.linkBtn}
          onClick={(ev) => {
            ev.stopPropagation();
            navigate(`/enquiries/${e.id}/intake`);
          }}
        >
          <IconClipboardText size={15} />
          <Badge>{e.intakeStatus || 'Not started'}</Badge>
        </button>
      ),
    },
    {
      key: 'act',
      label: 'Actions',
      num: true,
      sort: false,
      render: (e) => (
        <span className={p.btnRow} onClick={(ev) => ev.stopPropagation()}>
          {stageLabel(e) === 'Working' ? (
            <button
              type="button"
              className={[p.tblBtn, p.tblBtnSec].join(' ')}
              onClick={() => {
                setSlotPick(null);
                setBookTarget(e);
              }}
            >
              <IconCalendarPlus size={14} />
              OPD
            </button>
          ) : (
            <span className={p.tblBooked}>{stageLabel(e)}</span>
          )}
        </span>
      ),
    },
  ];

  const activeFilters = (stageFilter !== 'All' ? 1 : 0) + (term ? 1 : 0) + (fromDate ? 1 : 0) + (toDate ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Enquiries"
        desc="Log enquiries, manage intake questionnaires, and book Manpreet Ma'am's OPD."
        actions={
          <Button size="sm" block={false} onClick={() => setNewOpen(true)}>
            <IconPlus size={18} />
            New enquiry
          </Button>
        }
      />

      <DataTable
        q={{ status: isLoading ? 'loading' : error ? 'error' : 'ready', error, refetch }}
        columns={cols}
        rows={rows}
        onRow={(e) => navigate(`/enquiries/${e.id}`)}
        empty="No enquiries yet"
        emptyText="Log a new call or walk-in to start."
        onExportCsv={onExcel}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={
          <>
            <label className={p.search}>
              <IconSearch size={18} />
              <input
                placeholder="Search child, parent or phone"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </label>
            <input
              className={p.select}
              type="date"
              aria-label="From date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <input
              className={p.select}
              type="date"
              aria-label="To date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
            {(fromDate || toDate) && (
              <Button
                size="sm"
                block={false}
                variant="ghost"
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                }}
              >
                Clear
              </Button>
            )}
            {['All', 'Working', 'Won', 'Lost'].map((x) => (
              <Chip
                key={x}
                active={stageFilter === x}
                onClick={() => setStageFilter(x)}
                count={x === 'All' ? list.length : list.filter((e) => stageLabel(e) === x).length}
              >
                {x}
              </Chip>
            ))}
          </>
        }
      />

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="New enquiry"
        width="lg"
        footer={
          <>
            <Button size="sm" block={false} variant="outline" onClick={() => setNewOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" block={false} loading={creating} disabled={creating} onClick={saveNewEnquiry}>
              Save enquiry
            </Button>
          </>
        }
      >
        <Section title="Child & parent">
          {formErr ? (
            <Full>
              <div style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--red-50)', color: 'var(--red-700)', fontSize: 13, fontWeight: 600 }}>
                {formErr}
              </div>
            </Full>
          ) : null}
          <Input label="Child's name *" value={form.childName} onChange={setField('childName')} />
          <Input label="Age *" type="number" value={form.childAgeYears} onChange={setField('childAgeYears')} />
          <Input label="Parent's name *" value={form.parentName} onChange={setField('parentName')} />
          <Input label="Mobile *" prefix="+91" value={form.parentPhone} onChange={setField('parentPhone')} />
          <SearchSelect
            label="Concern"
            value={form.concern}
            onChange={(v) => setForm((x) => ({ ...x, concern: v }))}
            options={[
              'Speech delay',
              'Attention difficulty',
              'Learning difficulty',
              'Developmental delay',
              'Sensory needs',
              'Other',
            ].map((c) => ({ value: c, label: c }))}
          />
          <SearchSelect
            label="Source"
            value={form.source}
            onChange={(v) => setForm((x) => ({ ...x, source: v }))}
            options={[
              'Walk-in',
              'Phone call',
              'YouTube',
              'Instagram',
              'Referral (doctor)',
              'Referral (parent)',
            ].map((c) => ({ value: c, label: c }))}
          />
          <Full>
            <Input
              as="textarea"
              label="Initial note"
              value={form.notes}
              onChange={setField('notes')}
              placeholder="e.g. school reports concentration issues; mother prefers mornings"
            />
          </Full>
        </Section>
      </Modal>

      <Modal
        open={!!bookTarget}
        onClose={() => setBookTarget(null)}
        title={bookTarget ? `Book Manpreet Ma'am · ${bookTarget.childName}` : ''}
        width="lg"
        footer={
          <>
            <Button size="sm" block={false} variant="outline" onClick={() => setBookTarget(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              block={false}
              loading={booking}
              disabled={!slotPick?.date || !slotPick?.hhmm || booking}
              onClick={confirmBookSlot}
            >
              Confirm booking
            </Button>
          </>
        }
      >
        {bookTarget && (
          <Section
            title="Pick a free slot on Manpreet Ma'am's timetable"
            desc={`${bookTarget.parentName} (${bookTarget.parentPhone})`}
          >
            <Full>
              <OwnerSlotPicker value={slotPick} onChange={setSlotPick} kind="opd" />
            </Full>
          </Section>
        )}
      </Modal>
    </>
  );
}
