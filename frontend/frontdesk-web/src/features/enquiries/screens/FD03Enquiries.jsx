import { useMemo, useState } from 'react';
import { IconPlus, IconSearch, IconCalendarPlus, IconClipboardText, IconHistory, IconTrash, IconUserPlus } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatIntakeStatus } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { Section, Full } from '@shared/web/FormGrid';
import { useGetEnquiryInteractionsQuery } from '../../../store/deskApi';
import OwnerSlotPicker from '../../appointments/OwnerSlotPicker';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-03', title: 'Enquiries', path: 'enquiries', section: 'Enquiries', states: ['default', 'loading', 'empty', 'error'] };
const STAGES = ['Working', 'Won', 'Lost'];
const stageOf = (e) => e.stage || (e.status === 'Converted' ? 'Won' : e.status === 'Not interested' ? 'Lost' : 'Working');
const todayIso = () => new Date().toISOString().slice(0, 10);
const DEFAULT_FORM = { child: '', age: '', parent: '', phone: '', concern: 'Speech delay', source: 'Walk-in', notes: '' };

export default function FD03Enquiries() {
  const toast = useToast();
  const go = useGo();
  const { enquiries: list, appointments, intakeStatus, ownerAvailability, specialities: therapyTypes, therapists, feeSlabs, addEnquiry, updateEnquiryStage, deleteEnquiry, addEnquiryInteraction, bookEnquiryAppointment, admitStudent } = useProtoStore();
  const [stageFilter, setStageFilter] = useState('Working');
  const [term, setTerm] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [bookTarget, setBookTarget] = useState(null); // enquiry being booked onto Manpreet Ma'am's timetable
  const [slotPick, setSlotPick] = useState({ date: todayIso(), time: '12:30 pm' });
  const [admitTarget, setAdmitTarget] = useState(null);
  const [admitForm, setAdmitForm] = useState({ hours: '1', therapy: 'st', therapistId: 'th1', area: 'Model Town', relation: 'Mother' });
  const [logId, setLogId] = useState(null);
  const [logForm, setLogForm] = useState({ channel: 'Call', note: '' });

  const q = useMockQuery(() => list, [list]);
  const rows = (q.data || []).filter((e) => {
    if (stageFilter !== 'All' && stageOf(e) !== stageFilter) return false;
    if (!(e.child + e.parent + e.phone).toLowerCase().includes(term.toLowerCase())) return false;
    const dVal = e.date || '';
    if (fromDate && (!dVal || dVal < fromDate)) return false;
    if (toDate && (!dVal || dVal > toDate)) return false;
    return true;
  });
  const activeLog = useMemo(() => list.find((e) => e.id === logId) || null, [list, logId]);
  const { data: activeLogInteractionsRaw } = useGetEnquiryInteractionsQuery(activeLog?.id, { skip: !activeLog?.id });
  const activeLogInteractions = Array.isArray(activeLogInteractionsRaw) ? activeLogInteractionsRaw : activeLog?.interactions || [];

  const openNewEnquiry = () => {
    setForm(DEFAULT_FORM);
    setNewOpen(true);
  };

  const openBookModal = (enq) => {
    const d0 = todayIso();
    const firstFree = ownerAvailability.slots.find((x) => !appointments.some((a) => a.date === d0 && a.time === x && !['Cancelled', 'No-show'].includes(a.status))) || ownerAvailability.slots[0];
    setSlotPick({ date: d0, time: firstFree });
    setBookTarget(enq);
  };

  const setField = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const saveNewEnquiry = async () => {
    if (!form.child.trim() || !form.parent.trim()) {
      toast('Enter child name and parent name');
      return;
    }
    const digits = String(form.phone || '').replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      toast('Enter a valid 10-digit Indian mobile number');
      return;
    }
    const dup = list.find((x) => x.phone === digits);
    try {
      const newId = await addEnquiry({ ...form, phone: digits }, null);
      setNewOpen(false);
      if (dup) {
        toast(`Enquiry ${newId} logged · Note: ${digits} already exists for ${dup.child}`);
      } else {
        toast(`Enquiry ${newId} logged · you can book Manpreet Ma'am's OPD or log interactions`);
      }
    } catch (err) {
      toast(err?.data?.error?.message || 'Unable to save enquiry');
    }
  };

  const confirmBookSlot = async () => {
    if (!bookTarget || !slotPick?.date || !slotPick?.time) return;
    try {
      await bookEnquiryAppointment(bookTarget.id, slotPick);
      toast(`Booked ${bookTarget.child} with Manpreet Ma'am · ${formatDate(slotPick.date)} ${slotPick.time}`);
      setBookTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to book slot'));
    }
  };

  const submitInteraction = async () => {
    if (!activeLog || !logForm.note.trim()) return;
    try {
      await addEnquiryInteraction(activeLog.id, logForm);
      setLogForm({ channel: 'Call', note: '' });
      toast('Interaction added to timeline');
    } catch (err) {
      toast(err?.data?.error?.message || 'Unable to add interaction');
    }
  };

  const confirmAdmit = async () => {
    if (!admitTarget) return;
    try {
      const admCode = await admitStudent({
        enquiryId: admitTarget.id,
        name: admitTarget.child,
        age: admitTarget.age,
        concern: admitTarget.concern,
        parent: admitTarget.parent,
        relation: admitForm.relation,
        phone: admitTarget.phone,
        area: admitForm.area,
        hours: admitForm.hours,
        therapy: admitForm.therapy,
        therapistId: admitForm.therapistId,
      });
      toast(`Admitted ${admitTarget.child} as ${admCode} · moved to Won`);
      setAdmitTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to admit student'));
    }
  };

  const exportHeaders = ['ID', 'Child', 'Age', 'Concern', 'Parent', 'Phone', 'Source', 'Date', 'Stage', 'Last Interaction', 'Questionnaire'];
  const exportRows = rows.map((e) => [e.id, e.child, e.age, e.concern, e.parent, e.phone, e.source, e.date || '', stageOf(e), e.interactions?.[0]?.note || '', formatIntakeStatus(intakeStatus[e.id])]);
  const onExcel = () => { exportExcel('blessings-enquiries.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} enquiries to Excel (CSV)`); };
  const onPdf = () => { if (!exportPdf('Enquiries', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_e, idx) => <span className={p.muted}>{idx + 1}</span> },
    { key: 'date', label: 'Date', render: (e) => (e.date ? formatDate(e.date) : '—') },
    { key: 'child', label: 'Child', sortValue: (e) => e.child, render: (e) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={e.avatar || e.id} name={e.child} size="xs" /><span><b>{e.child}</b> <span className={p.muted}>({e.age}y · {e.concern})</span></span></span> },
    { key: 'parent', label: 'Parent', render: (e) => <span>{e.parent} <span className={p.muted}>· {e.phone}</span></span> },
    { key: 'stage', label: 'Stage', render: (e) => (
      <SearchSelect
        compact
        value={stageOf(e)}
        options={STAGES.map((st) => ({ value: st, label: st }))}
        onChange={async (val) => {
          try {
            await updateEnquiryStage(e.id, val);
            toast(`${e.child} moved to ${val}`);
          } catch (err) {
            toast(err?.data?.error?.message || err?.message || 'Unable to update stage');
          }
        }}
        searchPlaceholder="Stage…"
      />
    ) },
    { key: 'intake', label: 'Intake', sort: false, render: (e) => <button className={p.linkBtn} onClick={(ev) => { ev.stopPropagation(); go(`intake/${e.id}`); }}><IconClipboardText size={15} /><Badge>{formatIntakeStatus(intakeStatus[e.id])}</Badge></button> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (e) => <span className={p.tblGrid3} style={{ gridTemplateColumns: 'auto auto auto auto' }} onClick={(ev) => ev.stopPropagation()}>
      <button type="button" className={p.tblBtn} title="View interaction timeline" onClick={() => setLogId(e.id)}><IconHistory size={14} />{e.interactionCount ?? (e.interactions || []).length}</button>
      {stageOf(e) === 'Working' && e.status !== 'Appointment booked'
        ? <button type="button" className={[p.tblBtn, p.tblBtnSec].join(' ')} onClick={() => openBookModal(e)}><IconCalendarPlus size={14} />OPD</button>
        : <span className={p.tblBooked}>{e.status === 'Appointment booked' ? 'OPD set' : '—'}</span>}
      {e.status !== 'Converted'
        ? <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={() => go(`admission/${e.id}`)}><IconUserPlus size={14} />Admit</button>
        : e.studentId
          ? <button type="button" className={p.tblBtn} onClick={() => go(`student/${e.studentId}`)}>Student 360</button>
          : <span className={p.tblBooked}>Admitted</span>}
      {e.status !== 'Converted' && (
        <button type="button" className={p.tblBtn} style={{ color: '#DC2626' }} title="Delete enquiry" onClick={() => setDeleteTarget(e)}><IconTrash size={14} /></button>
      )}
    </span> },
  ];

  const activeFilters = (stageFilter !== 'Working' ? 1 : 0) + (term ? 1 : 0) + (fromDate ? 1 : 0) + (toDate ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Enquiries"
        desc="Log enquiries, track interaction timelines (Working / Won / Lost), book OPD, or admit students."
        actions={<Button size="sm" block={false} onClick={openNewEnquiry}><IconPlus size={18} />New enquiry</Button>}
      />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(e) => go(`enquiry/${e.id}`)}
        empty="No enquiries yet"
        emptyText="Log a new call or walk-in to start."
        onExportCsv={onExcel}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search child, parent or phone" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          <input className={p.select} type="date" aria-label="From date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} title="From date" />
          <input className={p.select} type="date" aria-label="To date" value={toDate} onChange={(e) => setToDate(e.target.value)} title="To date" />
          {(fromDate || toDate) && <Button size="sm" block={false} variant="ghost" onClick={() => { setFromDate(''); setToDate(''); }}>Clear</Button>}
          {['Working', 'Won', 'Lost', 'All'].map((x) => <Chip key={x} active={stageFilter === x} onClick={() => setStageFilter(x)} count={x === 'All' ? list.length : list.filter((e) => stageOf(e) === x).length}>{x}</Chip>)}
        </>}
      />
        <Modal open={!!admitTarget} onClose={() => setAdmitTarget(null)} title={admitTarget ? `Admit student · ${admitTarget.child}` : ''} width="md" footer={<><Button size="sm" block={false} variant="outline" onClick={() => setAdmitTarget(null)}>Cancel</Button><Button size="sm" block={false} onClick={confirmAdmit}>Confirm admission</Button></>}>
        {admitTarget && (
          <Section title="Admission details" desc={`${admitTarget.child} (${admitTarget.age} yrs) · ${admitTarget.parent} · ${admitTarget.phone}`}>
            <SearchSelect label="Primary therapy" value={admitForm.therapy} onChange={(v) => setAdmitForm((f) => ({ ...f, therapy: v }))} options={therapyTypes.map((t) => ({ value: t.id, label: t.name }))} />
            <SearchSelect label="Assigned therapist" value={admitForm.therapistId} onChange={(v) => setAdmitForm((f) => ({ ...f, therapistId: v }))} options={therapists.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))} />
            <SearchSelect label="Hours per day" value={admitForm.hours} onChange={(v) => setAdmitForm((f) => ({ ...f, hours: v }))} options={(feeSlabs.length ? feeSlabs : [{ hours: 1 }]).map((sl) => ({ value: String(sl.hours), label: `${sl.hours} hrs/day` }))} />
            <SearchSelect label="Parent relation" value={admitForm.relation} onChange={(v) => setAdmitForm((f) => ({ ...f, relation: v }))} options={['Mother', 'Father', 'Guardian'].map((r) => ({ value: r, label: r }))} />
            <Full><Input label="Area" value={admitForm.area} onChange={(e) => setAdmitForm((f) => ({ ...f, area: e.target.value }))} /></Full>
          </Section>
        )}
      </Modal>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New enquiry" width="lg" footer={<><Button size="sm" block={false} variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button><Button size="sm" block={false} onClick={saveNewEnquiry}>Save enquiry</Button></>}>
        <Section title="Child & parent">
          <Input label="Child's name *" value={form.child} onChange={setField('child')} />
          <Input label="Age *" type="number" value={form.age} onChange={setField('age')} />
          <Input label="Parent's name *" value={form.parent} onChange={setField('parent')} />
          <Input label="Mobile *" prefix="+91" value={form.phone} onChange={setField('phone')} />
          <SearchSelect label="Concern" value={form.concern} onChange={(v) => setForm((x) => ({ ...x, concern: v }))} options={['Speech delay', 'Attention difficulty', 'Learning difficulty', 'Developmental delay', 'Sensory needs', 'Other'].map((c) => ({ value: c, label: c }))} />
          <SearchSelect label="Source" value={form.source} onChange={(v) => setForm((x) => ({ ...x, source: v }))} options={['Walk-in', 'Phone call', 'YouTube', 'Instagram', 'Referral (doctor)', 'Referral (parent)'].map((c) => ({ value: c, label: c }))} />
          <Full><Input as="textarea" label="Initial note" value={form.notes} onChange={setField('notes')} placeholder="e.g. school reports concentration issues; mother prefers mornings" /></Full>
        </Section>
      </Modal>

      <Modal open={!!bookTarget} onClose={() => setBookTarget(null)} title={bookTarget ? `Book Manpreet Ma'am · ${bookTarget.child}` : ''} width="lg" footer={<><Button size="sm" block={false} variant="outline" onClick={() => setBookTarget(null)}>Cancel</Button><Button size="sm" block={false} disabled={!slotPick?.date || !slotPick?.time} onClick={confirmBookSlot}>Confirm booking</Button></>}>
        {bookTarget && (
          <Section title="Pick a free slot on Manpreet Ma'am's timetable" desc={`${ownerAvailability.days.join(', ')} · ${ownerAvailability.mins}-min slots · ${bookTarget.parent} (${bookTarget.phone})`}>
            <OwnerSlotPicker appointments={appointments} value={slotPick} onChange={setSlotPick} />
          </Section>
        )}
      </Modal>

      <Modal open={!!activeLog} onClose={() => setLogId(null)} title={activeLog ? `${activeLog.code ? `${activeLog.code} · ` : ''}${activeLog.child}` : ''} width="lg" footer={<Button size="sm" block={false} variant="outline" onClick={() => setLogId(null)}>Close</Button>}>
        {activeLog && <>
          <Section title="Stage" desc={`${activeLog.parent} · ${activeLog.phone} · Status: ${activeLog.status}`}>
            <Full><div className={d.days}>{STAGES.map((st) => <Chip key={st} active={stageOf(activeLog) === st} onClick={() => { updateEnquiryStage(activeLog.id, st); toast(`${activeLog.child} moved to ${st}`); }}>{st}</Chip>)}</div></Full>
          </Section>
          <Section title="Log interaction">
            <Full><Input label="Channel" as="select" value={logForm.channel} onChange={(e) => setLogForm((x) => ({ ...x, channel: e.target.value }))}><option>Call</option><option>Walk-in</option><option>WhatsApp</option><option>Note</option></Input></Full>
            <Full><Input as="textarea" label="Interaction note *" value={logForm.note} onChange={(e) => setLogForm((x) => ({ ...x, note: e.target.value }))} placeholder="e.g. Spoke with mother, will visit on Friday morning" /></Full>
            <Full><Button size="sm" block={false} disabled={!logForm.note.trim()} onClick={submitInteraction}><IconPlus size={16} />Add to timeline</Button></Full>
          </Section>
          <Section title={`Timeline (${activeLogInteractions.length})`}>
            <Full><div className={p.files}>
              {activeLogInteractions.map((item) => (
                <div key={item.id} className={p.kv}>
                  <span><Badge>{item.channel}</Badge> <span className={p.muted}>{item.at || (item.createdAt ? `${formatDate(item.createdAt)}, ${new Date(item.createdAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase()}` : '')} · {item.by || item.loggedByName || 'Front Desk'}</span></span>
                  <b>{item.note}</b>
                </div>
              ))}
            </div></Full>
          </Section>
        </>}
      </Modal>
      <Modal open={!!admitTarget} onClose={() => setAdmitTarget(null)} title={admitTarget ? `Admit student · ${admitTarget.child}` : ''} width="md" footer={<><Button size="sm" block={false} variant="outline" onClick={() => setAdmitTarget(null)}>Cancel</Button><Button size="sm" block={false} onClick={confirmAdmit}>Confirm admission</Button></>}>
        {admitTarget && (
          <Section title="Admission details" desc={`${admitTarget.child} (${admitTarget.age} yrs) · ${admitTarget.parent} · ${admitTarget.phone}`}>
            <SearchSelect label="Primary therapy" value={admitForm.therapy} onChange={(v) => setAdmitForm((f) => ({ ...f, therapy: v }))} options={therapyTypes.map((t) => ({ value: t.id, label: t.name }))} />
            <SearchSelect label="Assigned therapist" value={admitForm.therapistId} onChange={(v) => setAdmitForm((f) => ({ ...f, therapistId: v }))} options={therapists.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))} />
            <SearchSelect label="Hours per day" value={admitForm.hours} onChange={(v) => setAdmitForm((f) => ({ ...f, hours: v }))} options={(feeSlabs.length ? feeSlabs : [{ hours: 1 }]).map((sl) => ({ value: String(sl.hours), label: `${sl.hours} hrs/day` }))} />
            <SearchSelect label="Parent relation" value={admitForm.relation} onChange={(v) => setAdmitForm((f) => ({ ...f, relation: v }))} options={['Mother', 'Father', 'Guardian'].map((r) => ({ value: r, label: r }))} />
            <Full><Input label="Area" value={admitForm.area} onChange={(e) => setAdmitForm((f) => ({ ...f, area: e.target.value }))} /></Full>
          </Section>
        )}
      </Modal>
      <Modal
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        title={deleteTarget ? `Delete enquiry · ${deleteTarget.child}` : 'Delete enquiry'}
        width="sm"
        footer={
          <>
            <Button size="sm" block={false} variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button
              size="sm"
              block={false}
              variant="danger"
              disabled={deleting}
              onClick={async () => {
                if (!deleteTarget) return;
                setDeleting(true);
                try {
                  await deleteEnquiry(deleteTarget.id);
                  toast(`Deleted enquiry for ${deleteTarget.child}`);
                  setDeleteTarget(null);
                } catch (err) {
                  toast(err?.data?.error?.message || 'Unable to delete enquiry');
                } finally {
                  setDeleting(false);
                }
              }}
            >
              {deleting ? 'Deleting…' : 'Delete enquiry'}
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <p className={p.muted} style={{ margin: 0 }}>
            This will permanently remove <b>{deleteTarget.child}</b> ({deleteTarget.parent} · {deleteTarget.phone}), along with its interaction timeline, intake form, and OPD appointments.
          </p>
        )}
      </Modal>
    </>
  );
}
