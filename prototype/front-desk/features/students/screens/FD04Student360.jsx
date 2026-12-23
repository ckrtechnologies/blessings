import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconCalendarPlus, IconEdit, IconKey, IconLock } from '@tabler/icons-react';
import { Avatar, Badge, Button, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import useMockQuery from '@shared/hooks/useMockQuery';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import Tabs from '@shared/web/Tabs';
import { Section } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { timetableFor, toMin } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-04', title: 'Student 360', path: 'student', section: 'Students', navId: 'FD-02', states: ['default'] };

export default function FD04Student360() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { students, therapists, specialities, enquiries, intakes, intakeStatus, timetables, fees, attendanceLogs, updateStudent } = useProtoStore();
  const therapistById = (thId) => (thId ? therapists.find((t) => t.id === thId) : null) || { id: thId, name: 'Unassigned' };
  const therapyName = (tId) => (specialities.find((sp) => sp.id === tId) || {}).name || tId;
  const x = students.find((c) => c.id === id) || students[0];
  const [tab, setTab] = useState('overview');
  const [tempPw, setTempPw] = useState('Blessings@26');
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const studentFees = fees
    .filter((f) => f.studentId === (x?.id || ''))
    .map((f) => {
      const net = Math.max(0, f.amount - (f.discount || 0));
      const balance = Math.max(0, net - (f.paid || 0));
      return { ...f, net, balance };
    });
  const tt = x ? (timetables[x.id] || timetableFor(x)) : [];
  const studentSessionLedger = tt
    .flatMap((dd) => (dd.sessions || []).map((z) => {
      const month = (z.date || '').slice(0, 7);
      const fee = studentFees.find((f) => !month || f.month === month) || studentFees[0];
      return {
        id: z.id || `${x?.id}-${z.date || dd.day}-${z.start}`,
        date: z.date || '',
        day: z.day || dd.day,
        therapyLabel: therapyName(z.therapy),
        teacherLabel: therapistById(z.therapist).name,
        start: z.start,
        end: z.end,
        hours: z.hours || 1,
        room: z.room || '—',
        method: fee?.method || '—',
        receiptNo: fee?.receiptNo || '—',
        status: fee?.status || 'Due',
      };
    }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || toMin(a.start) - toMin(b.start));
  const feeQuery = useMockQuery(() => studentSessionLedger, [studentSessionLedger.length, x?.id]);
  if (!x) return <PageHeader root="Front desk" crumbs={['Students']} title="No students admitted yet" desc="Admit a student from Enquiries or Students to view Student 360." />;
  const weeklyPlanHrs = Math.round(tt.reduce((sum, dd) => sum + (dd.sessions || []).reduce((n, z) => n + (z.hours || 0), 0), 0) * 10) / 10;
  const att = x.attendance || [];
  const done = att.filter((a) => a.status === 'Attended').reduce((n, a) => n + a.hours, 0);
  const enq = enquiries.find((e) => e.status === 'Converted') || enquiries[0];
  const life = [
    ['Enquiry logged', `${formatDate(x.since).slice(0, 6)} · by front desk`, true],
    ["Met Manpreet Ma'am", 'Owner appointment · attended', true],
    ['Admitted', `${x.adm} · ${formatDate(x.since)}`, true],
    ['Sessions scheduled', `${x.hours} hrs/day · Mon – Sat`, true],
    [x.status === 'Active' ? 'Active now' : x.status, x.status === 'Active' ? 'Attending regularly' : 'Set by super admin', x.status === 'Active'],
  ];
  const openEdit = () => {
    setEditForm({
      name: x.name || '',
      age: String(x.age || ''),
      concern: x.concern || 'Speech delay',
      parent: x.parent || '',
      relation: x.relation || 'Mother',
      phone: (x.phone || '').replace('+91 ', ''),
      area: x.area || '',
      since: x.since || '',
      status: x.status || 'Active',
    });
    setEditOpen(true);
  };

  const saveEdit = () => {
    if (!editForm.name.trim()) return;
    updateStudent(x.id, {
      name: editForm.name.trim(),
      age: Number(editForm.age) || x.age,
      concern: editForm.concern,
      parent: editForm.parent.trim(),
      relation: editForm.relation,
      phone: editForm.phone.startsWith('+91') ? editForm.phone : `+91 ${editForm.phone.trim()}`,
      area: editForm.area.trim(),
      since: editForm.since,
      status: editForm.status,
    });
    setEditOpen(false);
    toast(`Updated student ${editForm.name}`);
  };

  return (
    <>
      <PageHeader root="Front desk" crumbs={['Students', x.name]} title={x.name} desc={`${x.adm} · ${x.age} yrs · ${x.concern} · since ${formatDate(x.since)}`}
        actions={<span className={s.btnRow}><Button size="sm" block={false} variant="outline" onClick={() => go('students')}><IconArrowLeft size={16} />Back to Students</Button><Button size="sm" block={false} variant="outline" onClick={() => go(`student-edit/${x.id}`)}><IconEdit size={16} />Edit student</Button><Button size="sm" block={false} variant="outline" onClick={() => go('allocations')}>Edit teacher allocation</Button><Button size="sm" block={false} onClick={() => go('sessions')}><IconCalendarPlus size={18} />Book sessions</Button></span>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'overview', label: 'Overview' }, { value: 'profile', label: 'Intake & Profile' }, { value: 'fees', label: `Fee ledger (${studentSessionLedger.length})` }, { value: 'schedule', label: 'Schedule' }, { value: 'attendance', label: 'Attendance & hours' }, { value: 'journey', label: 'Lifecycle' }]} />
      {tab === 'overview' && (
        <div className={s.half}>
          <div className={s.panel}>
            <h3 className={s.pTitle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><Avatar id={x.avatar || x.id} name={x.name} size="md" ring />Therapy plan</span> <Badge>{x.status}</Badge></h3>
            <div className={s.kv}>Hours per day<b>{x.hours} hrs</b></div>
            {x.therapies.map((t) => <div key={t.t} className={s.kv}>{therapyName(t.t)}<b>{therapistById(t.th).name}</b></div>)}
            <div className={s.kv}>Concern<b>{x.concern}</b></div>
            <div className={s.kv}>Scheduled / week<b>{weeklyPlanHrs} hrs</b></div>
            <div className={s.kv}>Attended hours<b>{done} hrs ({att.length} sessions marked)</b></div>
          </div>
          <div className={s.panel}>
            <h3 className={s.pTitle}>Parent</h3>
            <div className={s.kv}>{x.relation}<b>{x.parent}</b></div>
            <div className={s.kv}>Mobile (app login)<b>{x.phone}</b></div>
            <div className={s.kv}>Parent App temp password<b>{tempPw} <Button size="sm" block={false} variant="ghost" onClick={() => { const p2 = `Bl@${Math.floor(1000 + Math.random() * 9000)}`; setTempPw(p2); toast(`Temp password reset to ${p2} for ${x.parent}`); }}><IconKey size={14} />Reset</Button></b></div>
            <div className={s.kv}>Area<b>{x.area?.toLowerCase().includes('karnal') ? x.area : `${x.area || 'Karnal'}, Karnal`}</b></div>
            <div className={[s.kv, s.muted].join(' ')}><span><IconLock size={14} /> Health & questionnaire</span><b>Owner and therapists only</b></div>
          </div>
        </div>
      )}
      {tab === 'profile' && (() => {
        const intake = (x.enquiryId && intakes?.[x.enquiryId]) || {};
        const iStatus = (x.enquiryId && intakeStatus?.[x.enquiryId]) || (x.conditions?.length ? 'Filled at admission' : 'Not filled');
        const father = x.father || {};
        const mother = x.mother || {};
        return (
          <div className={s.half}>
            <div className={s.panel}>
              <h3 className={s.pTitle}>
                Child &amp; Admission Details
                {x.enquiryId && <Button size="sm" block={false} variant="outline" onClick={() => go(`intake/${x.enquiryId}`)}>Edit Intake</Button>}
              </h3>
              <div className={s.kv}>Admission No.<b>{x.adm}</b></div>
              <div className={s.kv}>Full Name<b>{x.name}</b></div>
              <div className={s.kv}>Date of Birth / Age<b>{x.dob ? formatDate(x.dob) : '—'} · {x.age} yrs</b></div>
              <div className={s.kv}>Gender<b>{x.gender || intake.gender || '—'}</b></div>
              <div className={s.kv}>Weight / Height<b>{x.weight || intake.weight || '—'} kg · {x.height || intake.height || '—'} cm</b></div>
              <div className={s.kv}>Child Aadhaar (last 4)<b>{x.aadhaar || intake.aadhaar || '—'}</b></div>
              <div className={s.kv}>Diagnosis / Concern<b>{x.concern || intake.diagnosis || '—'}</b></div>
              <div className={s.kv}>Address<b>{x.address || x.area || intake.place || '—'}</b></div>
              <div className={s.kv}>Intake Status<b><Badge>{iStatus}</Badge></b></div>
            </div>

            <div className={s.panel}>
              <h3 className={s.pTitle}>Parents &amp; Intake Questionnaire</h3>
              <div className={s.kv}>Father<b>{father.name || intake.fatherName || '—'}{father.occ || intake.fatherOcc ? ` (${father.occ || intake.fatherOcc})` : ''}</b></div>
              <div className={s.kv}>Father Contact / Aadhaar<b>{father.phone || intake.fatherPhone || '—'} · {father.aadhaar || intake.fatherAadhaar || '—'}</b></div>
              <div className={s.kv}>Mother<b>{mother.name || intake.motherName || (x.relation === 'Mother' ? x.parent : '—')}{mother.occ || intake.motherOcc ? ` (${mother.occ || intake.motherOcc})` : ''}</b></div>
              <div className={s.kv}>Mother Contact / Aadhaar<b>{mother.phone || intake.motherPhone || (x.relation === 'Mother' ? x.phone : '—')} · {mother.aadhaar || intake.motherAadhaar || '—'}</b></div>
              <div className={s.kv}>Primary App Login<b>{x.relation} · {x.phone}</b></div>
              <div className={s.kv}>Medical Alerts<b>{(x.alerts || []).length ? x.alerts.join(', ') : 'None'}</b></div>
              <div className={s.kv}>Reported Conditions<b>{(x.conditions || intake.conditions || []).length ? (x.conditions || intake.conditions).join(', ') : 'None'}</b></div>
              <div className={s.kv}>Allergy Note<b>{x.allergyNote || 'None'}</b></div>
              <div className={s.kv}>Current Medicines<b>{x.medicines || intake.medicines || 'None'}</b></div>
            </div>
          </div>
        );
      })()}
      {tab === 'fees' && (() => {
        const feeCols = [
          { key: 'date', label: 'Date', sortValue: (r) => r.date || '', render: (r) => <b>{r.date ? formatDate(r.date) : r.day}</b> },
          { key: 'therapy', label: 'Therapy', sortValue: (r) => r.therapyLabel, render: (r) => r.therapyLabel },
          { key: 'teacher', label: 'Teacher', sortValue: (r) => r.teacherLabel, render: (r) => r.teacherLabel },
          { key: 'time', label: 'Time', sortValue: (r) => r.start, render: (r) => `${r.start} – ${r.end}` },
          { key: 'hours', label: 'Hrs', num: true, sortValue: (r) => r.hours, render: (r) => `${r.hours}h` },
          { key: 'room', label: 'Room', render: (r) => r.room },
          { key: 'method', label: 'Payment Mode', render: (r) => r.method && r.method !== '—' ? <Badge>{r.method}</Badge> : <span className={s.muted}>—</span> },
          { key: 'receiptNo', label: 'Receipt', render: (r) => r.receiptNo },
          { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
        ];
        const hdrs = ['Date', 'Therapy', 'Teacher', 'Time', 'Hours', 'Room', 'Payment Mode', 'Receipt', 'Status'];
        const rws = studentSessionLedger.map((r) => [r.date ? formatDate(r.date) : r.day, r.therapyLabel, r.teacherLabel, `${r.start} – ${r.end}`, r.hours, r.room, r.method, r.receiptNo, r.status]);
        return (
          <DataTable
            q={feeQuery}
            columns={feeCols}
            rows={studentSessionLedger}
            empty="No sessions booked yet"
            emptyText="Book sessions from the Sessions calendar or Book sessions button to see them in the fee ledger."
            onExportCsv={() => { exportExcel(`${x.adm}-session-ledger.csv`, hdrs, rws); toast('Exported fee ledger to CSV'); }}
            onExportPdf={() => { if (!exportPdf(`${x.name} (${x.adm}) — Fee Ledger`, hdrs, rws)) toast('Allow popups to export PDF'); }}
          />
        );
      })()}
      {tab === 'schedule' && (() => {
        const flatSessions = tt
          .flatMap((dd) => (dd.sessions || []).map((z) => ({ ...z, day: z.day || dd.day })))
          .sort((a, b) => (a.date || '').localeCompare(b.date || '') || toMin(a.start) - toMin(b.start));
        return (
          <div className={s.panel}>
            <h3 className={s.pTitle}>
              Booked sessions ({flatSessions.length} · {weeklyPlanHrs} hrs)
              <Button size="sm" block={false} variant="outline" onClick={() => go('sessions')}><IconCalendarPlus size={15} />Schedule / edit</Button>
            </h3>
            {flatSessions.length ? (
              <div className={s.files}>
                {flatSessions.map((z, idx) => (
                  <div key={z.id || `${z.date}-${z.start}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 8, background: '#ecfdf5', borderLeft: '3px solid #064e3b' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <b style={{ fontSize: 13, color: '#064e3b' }}>{z.date ? formatDate(z.date) : z.day} · {z.start} – {z.end} ({z.hours}h)</b>
                      <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-primary)' }}>{therapyName(z.therapy)}</span>
                      {z.assignment && <span style={{ fontSize: 12, color: '#047857' }}>Assignment: {z.assignment}</span>}
                    </div>
                    <div style={{ textAlign: 'right', fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                      <div>{therapistById(z.therapist).name}</div>
                      <div>{z.room}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0' }}>
                <span className={s.muted}>No sessions scheduled for {x.name} yet.</span>
                <Button size="sm" block={false} onClick={() => go('sessions')}><IconCalendarPlus size={15} />Book first session</Button>
              </div>
            )}
          </div>
        );
      })()}
      {tab === 'attendance' && (() => {
        const logs = (attendanceLogs || []).filter((l) => l.studentId === x.id);
        return (
          <div className={s.panel}>
            <h3 className={s.pTitle}>Attendance &amp; hours<small>{done} hrs completed · {weeklyPlanHrs} hrs scheduled</small></h3>
            {logs.length ? logs.map((l) => (
              <div key={l.id} className={s.kv}>
                <span>{formatDate(l.date)} · {therapyName(l.therapy)} ({therapistById(l.therapistId).name}) <Badge>{l.status}</Badge></span>
                <b>{l.checkInAt ? `${l.checkInAt}${l.checkOutAt ? ` – ${l.checkOutAt}` : ' (In)'}` : '—'}</b>
              </div>
            )) : att.length ? [...att].reverse().map((a) => (
              <div key={a.date} className={s.kv}><span>{formatDate(a.date)} <Badge>{a.status}</Badge></span><b>{a.hours ? `${a.hours} hrs` : '—'}</b></div>
            )) : <p className={s.muted}>No check-ins or sessions marked yet. Use Attendance in the sidebar to check students in &amp; out.</p>}
          </div>
        );
      })()}
      {tab === 'journey' && (
        <div className={s.panel}>
          <h3 className={s.pTitle}>Student lifecycle<small>{enq ? `came in through enquiry ${enq.id} · ${enq.source}` : 'Direct admission at Front Desk'}</small></h3>
          <ol className={d.life}>{life.map(([t, sub, on]) => <li key={t} className={on ? d.lifeOn : ''}><b>{t}</b><span>{sub}</span></li>)}</ol>
        </div>
      )}

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title={`Edit student · ${x.name}`} width="md"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button><Button size="sm" block={false} disabled={!editForm?.name?.trim()} onClick={saveEdit}>Save changes</Button></>}>
        {editForm && (
          <Section title="Student & parent details">
            <Input label="Student name *" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
            <Input label="Age (yrs)" type="number" value={editForm.age} onChange={(e) => setEditForm((f) => ({ ...f, age: e.target.value }))} />
            <SearchSelect label="Concern" value={editForm.concern} onChange={(v) => setEditForm((f) => ({ ...f, concern: v }))} options={['Speech delay', 'Attention difficulty', 'Learning difficulty', 'Developmental delay', 'Sensory needs', 'Other'].map((c) => ({ value: c, label: c }))} />
            <SearchSelect label="Status" value={editForm.status} onChange={(v) => setEditForm((f) => ({ ...f, status: v }))} options={['Active', 'Paused'].map((st) => ({ value: st, label: st }))} />
            <Input label="Parent name" value={editForm.parent} onChange={(e) => setEditForm((f) => ({ ...f, parent: e.target.value }))} />
            <SearchSelect label="Relation" value={editForm.relation} onChange={(v) => setEditForm((f) => ({ ...f, relation: v }))} options={['Mother', 'Father', 'Guardian'].map((r) => ({ value: r, label: r }))} />
            <Input label="Mobile (login)" prefix="+91" value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} />
            <Input label="Area" value={editForm.area} onChange={(e) => setEditForm((f) => ({ ...f, area: e.target.value }))} />
            <Input label="Admission date" type="date" value={editForm.since} onChange={(e) => setEditForm((f) => ({ ...f, since: e.target.value }))} />
          </Section>
        )}
      </Modal>
    </>
  );
}
