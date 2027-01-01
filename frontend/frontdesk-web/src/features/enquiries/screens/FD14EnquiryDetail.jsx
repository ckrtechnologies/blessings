import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconCalendarPlus, IconClipboardText, IconPlus, IconUserPlus } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatIntakeStatus } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { useGetEnquiryInteractionsQuery } from '../../../store/deskApi';
import OwnerSlotPicker from '../../appointments/OwnerSlotPicker';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-14', title: 'Enquiry Detail', path: 'enquiry', section: 'Enquiries', navId: 'FD-03', states: ['default'] };

const STAGES = ['Working', 'Won', 'Lost'];
const CHANNELS = ['Call', 'Walk-in', 'WhatsApp', 'Note'].map((c) => ({ value: c, label: c }));

export default function FD14EnquiryDetail() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { enquiries, appointments, intakeStatus, ownerAvailability, specialities: therapyTypes, therapists, feeSlabs, updateEnquiryStage, addEnquiryInteraction, bookEnquiryAppointment, admitStudent } = useProtoStore();

  const e = useMemo(() => enquiries.find((x) => x.id === id) || enquiries[0], [enquiries, id]);
  const { data: liveInteractions } = useGetEnquiryInteractionsQuery(e?.id, { skip: !e?.id });
  const interactions = Array.isArray(liveInteractions) ? liveInteractions : e?.interactions || [];
  const [channel, setChannel] = useState('Call');
  const [note, setNote] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [slotPick, setSlotPick] = useState({ date: new Date().toISOString().slice(0, 10), time: '11:00 am' });
  const [admitOpen, setAdmitOpen] = useState(false);
  const [admitForm, setAdmitForm] = useState({ hours: '1', therapy: 'st', therapistId: 'th1', area: 'Model Town', relation: 'Mother' });

  if (!e) {
    return (
      <PageHeader
        root="Front desk"
        crumbs={['Enquiries']}
        title="Enquiry not found"
        desc="Select an enquiry from the Enquiries list."
        actions={<Button size="sm" block={false} variant="outline" onClick={() => go('enquiries')}><IconArrowLeft size={16} />Back to Enquiries</Button>}
      />
    );
  }

  const stage = e.stage || 'Working';

  const submitInteraction = async () => {
    if (!note.trim()) return;
    try {
      await addEnquiryInteraction(e.id, { channel, note });
      setNote('');
      toast('Interaction added to timeline');
    } catch (err) {
      toast(err?.data?.error?.message || 'Unable to add interaction');
    }
  };

  const confirmBook = async () => {
    try {
      await bookEnquiryAppointment(e.id, slotPick);
      setBookOpen(false);
      toast(`Booked OPD for ${e.child} (${formatDate(slotPick.date)} · ${slotPick.time})`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to book slot'));
    }
  };

  const confirmAdmit = async () => {
    try {
      const code = await admitStudent({
        enquiryId: e.id,
        name: e.child,
        age: e.age,
        concern: e.concern,
        parent: e.parent,
        relation: admitForm.relation,
        phone: e.phone,
        area: admitForm.area,
        hours: admitForm.hours,
        therapy: admitForm.therapy,
        therapistId: admitForm.therapistId,
      });
      setAdmitOpen(false);
      toast(`Admitted ${e.child} as ${code} · moved to Won`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to admit student'));
    }
  };

  return (
    <>
      <PageHeader
        root="Front desk"
        crumbs={['Enquiries', e.code || e.child]}
        title={`${e.child} (${e.age} yrs)`}
        desc={`${e.parent} · ${e.phone} · ${e.concern} · ${e.source}`}
        actions={<span className={p.btnRow}>
          <Button size="sm" block={false} variant="outline" onClick={() => go('enquiries')}><IconArrowLeft size={16} />Back to Enquiries</Button>
          <Button size="sm" block={false} variant="outline" onClick={() => go(`intake/${e.id}`)}><IconClipboardText size={16} />Paper Intake</Button>
          {e.status !== 'Appointment booked' && stage === 'Working' && (
            <Button size="sm" block={false} variant="secondary" onClick={() => setBookOpen(true)}><IconCalendarPlus size={16} />Book OPD</Button>
          )}
          {e.status !== 'Converted' && (
            <Button size="sm" block={false} onClick={() => go(`admission/${e.id}`)}><IconUserPlus size={16} />Admit Student</Button>
          )}
        </span>}
      />

      <div className={p.half}>
        <div className={d.panelCard}>
          <div className={d.panelHead}><b>Enquiry Summary & Stage</b><Badge>{stage}</Badge></div>
          <div className={d.days} style={{ marginBottom: 12 }}>
            {STAGES.map((st) => (
              <Chip
                key={st}
                active={stage === st}
                onClick={async () => {
                  try {
                    await updateEnquiryStage(e.id, st);
                    toast(`${e.child} moved to ${st}`);
                  } catch (err) {
                    toast(err?.data?.error?.message || err?.message || 'Unable to update stage');
                  }
                }}
              >
                {st}
              </Chip>
            ))}
          </div>
          <div className={p.kv}>Enquiry<b>{e.code || e.child}</b></div>
          <div className={p.kv}>Child<b>{e.child} · {e.age} yrs</b></div>
          <div className={p.kv}>Concern<b>{e.concern}</b></div>
          <div className={p.kv}>Parent<b>{e.parent} · {e.phone}</b></div>
          <div className={p.kv}>Source<b>{e.source} · logged {formatDate(e.date)}</b></div>
          <div className={p.kv}>Questionnaire<b><Badge>{formatIntakeStatus(intakeStatus[e.id])}</Badge></b></div>
        </div>

        <div className={d.panelCard}>
          <div className={d.panelHead}><b>Log Interaction</b></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SearchSelect label="Channel" value={channel} onChange={setChannel} options={CHANNELS} searchPlaceholder="Channel…" />
            <Input as="textarea" label="Interaction note *" value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="e.g. Spoke with mother, confirmed OPD visit" />
            <div><Button size="sm" block={false} disabled={!note.trim()} onClick={submitInteraction}><IconPlus size={16} />Add to timeline</Button></div>
          </div>
        </div>
      </div>

      <div className={d.panelCard} style={{ marginTop: 16 }}>
        <div className={d.panelHead}><b>Interaction Timeline (Newest First · {interactions.length})</b></div>
        <div className={p.files}>
          {interactions.map((item) => (
            <div key={item.id} className={p.kv}>
              <span><Badge>{item.channel}</Badge> <span className={p.muted}>{item.at || (item.createdAt ? `${formatDate(item.createdAt)}, ${new Date(item.createdAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase()}` : '')} · {item.by || item.loggedByName || 'Front Desk'}</span></span>
              <b>{item.note}</b>
            </div>
          ))}
        </div>
      </div>

      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title={`Book Manpreet Ma'am OPD · ${e.child}`} width="lg" footer={<><Button size="sm" block={false} variant="outline" onClick={() => setBookOpen(false)}>Cancel</Button><Button size="sm" block={false} onClick={confirmBook}>Confirm booking</Button></>}>
        <Section title="Pick a free slot on Manpreet Ma'am's timetable" desc={`${ownerAvailability.days.join(', ')} · ${ownerAvailability.mins}-min slots`}>
          <OwnerSlotPicker appointments={appointments} value={slotPick} onChange={setSlotPick} />
        </Section>
      </Modal>

      <Modal open={admitOpen} onClose={() => setAdmitOpen(false)} title={`Admit student · ${e.child}`} width="md" footer={<><Button size="sm" block={false} variant="outline" onClick={() => setAdmitOpen(false)}>Cancel</Button><Button size="sm" block={false} onClick={confirmAdmit}>Confirm admission</Button></>}>
        <Section title="Admission details" desc={`${e.child} (${e.age} yrs) · ${e.parent} · ${e.phone}`}>
          <SearchSelect label="Primary therapy" value={admitForm.therapy} onChange={(v) => setAdmitForm((f) => ({ ...f, therapy: v }))} options={therapyTypes.map((t) => ({ value: t.id, label: t.name }))} />
          <SearchSelect label="Assigned therapist" value={admitForm.therapistId} onChange={(v) => setAdmitForm((f) => ({ ...f, therapistId: v }))} options={therapists.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))} />
          <SearchSelect label="Hours per day" value={admitForm.hours} onChange={(v) => setAdmitForm((f) => ({ ...f, hours: v }))} options={(feeSlabs.length ? feeSlabs : [{ hours: 1 }]).map((sl) => ({ value: String(sl.hours), label: `${sl.hours} hrs/day` }))} />
          <SearchSelect label="Parent relation" value={admitForm.relation} onChange={(v) => setAdmitForm((f) => ({ ...f, relation: v }))} options={['Mother', 'Father', 'Guardian'].map((r) => ({ value: r, label: r }))} />
          <Full><Input label="Area" value={admitForm.area} onChange={(ev) => setAdmitForm((f) => ({ ...f, area: ev.target.value }))} /></Full>
        </Section>
      </Modal>
    </>
  );
}
