import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconCash, IconDownload, IconEdit, IconKey } from '@tabler/icons-react';
import { Avatar, Badge, Button } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import useMockQuery from '@shared/hooks/useMockQuery';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { exportExcel, exportPdf, exportReceiptPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import Tabs from '@shared/web/Tabs';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-06', title: 'Student 360', path: 'student', section: 'Students', navId: 'A-05', states: ['default'] };

export default function A06StudentDetail() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { students, therapists, specialities, enquiries, intakes, intakeStatus, timetables, fees, receipts, attendanceLogs } = useProtoStore();

  const x = students.find((c) => c.id === id) || students[0];
  const [tab, setTab] = useState('overview');
  const [tempPw, setTempPw] = useState('Blessings@26');

  const therapistById = (thId) => (thId ? therapists.find((t) => t.id === thId) : null) || { id: thId, name: 'Unassigned' };
  const therapyName = (tId) => (specialities.find((sp) => sp.id === tId) || {}).name || tId;

  const studentFees = fees
    .filter((f) => f.studentId === (x?.id || ''))
    .map((f) => {
      const net = Math.max(0, f.amount - (f.discount || 0));
      const balance = Math.max(0, net - (f.paid || 0));
      return { ...f, net, balance };
    });

  const tt = x ? (timetables[x.id] || []) : [];
  const flatSessions = tt
    .flatMap((dd) => (dd.sessions || []).map((z) => ({ ...z, day: z.day || dd.day })))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.start || '').localeCompare(b.start || ''));

  const studentReceipts = receipts.filter((r) => r.studentId === (x?.id || ''));
  const studentLogs = attendanceLogs.filter((l) => l.studentId === (x?.id || ''));
  const doneHrs = Math.round(studentLogs.filter((l) => l.status === 'Present').reduce((sum, l) => sum + (Number(l.durationHrs) || Number(l.hours) || 0), 0) * 10) / 10;
  const totalScheduledHrs = Math.round(flatSessions.reduce((sum, z) => sum + (Number(z.hours) || 0), 0) * 10) / 10;
  const enq = enquiries.find((e) => e.status === 'Converted' && (e.child === x?.name || e.phone === x?.phone)) || null;

  const feeQuery = useMockQuery(() => studentFees, [studentFees.length, x?.id]);

  if (!x) return <PageHeader crumbs={['Students']} title="No students admitted yet" desc="Admit a student from Front Desk to view Student 360." />;

  const life = [
    ['Enquiry logged', enq ? `${enq.id} · ${enq.source}` : 'Registered at Front Desk', true],
    ['Admission completed', `${x.adm} · ${formatDate(x.since)}`, true],
    ['Teachers & plan allocated', `${(x.therapies || []).length} therapies · ${x.hours} hrs/day`, true],
    ['Sessions booked', flatSessions.length ? `${flatSessions.length} sessions scheduled (${totalScheduledHrs} hrs)` : 'Pending scheduling', flatSessions.length > 0],
    ['Attendance logged', studentLogs.length ? `${studentLogs.length} session logs (${doneHrs} hrs delivered)` : 'Awaiting first check-in', studentLogs.length > 0],
  ];

  return (
    <>
      <PageHeader
        crumbs={['Students', x.name]}
        title={x.name}
        desc={`${x.adm} · ${x.age} yrs · ${x.concern} · since ${formatDate(x.since)}`}
        actions={<span className={s.btnRow}><Button size="sm" block={false} variant="outline" onClick={() => go('students')}><IconArrowLeft size={16} />Back to Students</Button><Button size="sm" block={false} variant="outline" onClick={() => go(`student-edit/${x.id}`)}><IconEdit size={16} />Edit student</Button><Button size="sm" block={false} onClick={() => go('record-payment')}><IconCash size={16} />Record payment</Button></span>}
      />

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'overview', label: 'Overview & Health' },
          { value: 'profile', label: 'Intake & Profile' },
          { value: 'fees', label: `Fee ledger (${studentFees.length})` },
          { value: 'schedule', label: `Schedule (${flatSessions.length})` },
          { value: 'attendance', label: `Attendance & hours (${studentLogs.length})` },
          { value: 'journey', label: 'Lifecycle' },
        ]}
      />

      {tab === 'overview' && (
        <div className={s.half}>
          <div className={s.panel}>
            <h3 className={s.pTitle}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Avatar id={x.avatar || x.id} name={x.name} size="md" ring />
                Therapy plan
              </span>
              <Badge>{x.status}</Badge>
            </h3>
            <div className={s.kv}>Admission Date<b>{formatDate(x.since)}</b></div>
            <div className={s.kv}>Hours per day<b>{x.hours} hrs</b></div>
            <div className={s.kv}>Monthly discount<b>{x.discount ? formatINR(x.discount) : '₹0'}</b></div>
            {(x.therapies || []).map((t) => <div key={`${t.t}-${t.th}`} className={s.kv}>{therapyName(t.t)}<b>{therapistById(t.th).name}</b></div>)}
            <div className={s.kv}>Concern<b>{x.concern}</b></div>
            <div className={s.kv}>Scheduled sessions<b>{flatSessions.length} ({totalScheduledHrs} hrs)</b></div>
            <div className={s.kv}>Delivered hours<b>{doneHrs} hrs ({studentLogs.length} logs)</b></div>
          </div>

          <div className={s.panel}>
            <h3 className={s.pTitle}>Parent &amp; Health (Owner access)</h3>
            <div className={s.kv}>{x.relation || 'Parent'}<b>{x.parent}</b></div>
            <div className={s.kv}>Mobile (app login)<b>{x.phone}</b></div>
            <div className={s.kv}>Area<b>{x.area || 'Karnal'}</b></div>
            <div className={s.kv}>Parent App temp password<b>{tempPw} <Button size="sm" block={false} variant="ghost" onClick={() => { const p2 = `Bl@${Math.floor(1000 + Math.random() * 9000)}`; setTempPw(p2); toast(`Password reset to ${p2}`); }}><IconKey size={14} />Reset</Button></b></div>
            <div className={s.kv}>Medical alerts<b>{(x.alerts || []).length ? x.alerts.join(', ') : 'None'}</b></div>
            <div className={s.kv}>All conditions<b>{(x.conditions || []).length ? x.conditions.join(', ') : 'None reported'}</b></div>
            <div className={s.kv}>Medicines<b>{x.medicines || 'None'}</b></div>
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
                {x.enquiryId && <Button size="sm" block={false} variant="outline" onClick={() => go(`intake/${x.enquiryId}`)}>View Intake</Button>}
              </h3>
              <div className={s.kv}>Admission No.<b>{x.adm}</b></div>
              <div className={s.kv}>Admission Date<b>{formatDate(x.since)}</b></div>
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
              <div className={s.kv}>Primary App Login<b>{x.relation || 'Parent'} · {x.phone}</b></div>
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
          { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => <span className={s.muted}>{i + 1}</span> },
          { key: 'month', label: 'Month', sortValue: (f) => f.month || '', render: (f) => <span><b>{monthLabel(f.month)}</b>{f.prorataNote ? <span className={s.muted}> · {f.prorataNote}</span> : null}</span> },
          { key: 'dueDate', label: 'Due Date', render: (f) => formatDate(f.dueDate) },
          { key: 'net', label: 'Monthly Fee', num: true, render: (f) => formatINR(f.net) },
          { key: 'paid', label: 'Paid', num: true, render: (f) => <span className={f.paid > 0 ? s.yes : s.muted}>{formatINR(f.paid || 0)}</span> },
          { key: 'balance', label: 'Balance', num: true, render: (f) => <span className={f.balance > 0 ? s.money : s.yes}>{f.balance ? formatINR(f.balance) : 'Nil'}</span> },
          { key: 'method', label: 'Payment Mode', render: (f) => f.method && f.method !== '—' ? <Badge>{f.method}</Badge> : <span className={s.muted}>—</span> },
          { key: 'receiptNo', label: 'Receipt', render: (f) => {
            if (!f.receiptNo) return '—';
            const rec = studentReceipts.find((r) => r.no === f.receiptNo) || { no: f.receiptNo, date: f.paidOn || f.dueDate, mode: f.method, ref: f.ref, amount: f.paid };
            return (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span>{f.receiptNo}</span>
                <button type="button" className={s.tblBtn} onClick={() => { if (!exportReceiptPdf(rec, x)) toast('Allow popups to download receipt PDF'); }}><IconDownload size={13} />PDF</button>
              </span>
            );
          } },
          { key: 'status', label: 'Status', render: (f) => <Badge>{f.status}</Badge> },
        ];
        const hdrs = ['S.No', 'Month', 'Due Date', 'Monthly Fee', 'Paid', 'Balance', 'Payment Mode', 'Receipt', 'Status'];
        const rws = studentFees.map((f, i) => [i + 1, monthLabel(f.month), f.dueDate, f.net, f.paid || 0, f.balance, f.method || '—', f.receiptNo || '—', f.status]);
        return (
          <>
            <DataTable
              q={feeQuery}
              columns={feeCols}
              rows={studentFees}
              empty="No monthly fee invoices yet"
              onExportCsv={() => { exportExcel(`${x.adm}-ledger.csv`, hdrs, rws); toast('Exported fee ledger to CSV'); }}
              onExportPdf={() => { if (!exportPdf(`${x.name} — Fee Ledger`, hdrs, rws)) toast('Allow popups to export PDF'); }}
            />
            {studentReceipts.length > 0 && (
              <div className={s.panel} style={{ marginTop: 12 }}>
                <h3 className={s.pTitle}>Receipts Issued ({studentReceipts.length})</h3>
                {studentReceipts.map((r) => (
                  <div key={r.id} className={s.kv}>
                    <span><b>{r.no}</b> · {formatDate(r.date)} · {r.mode}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <b className={s.yes}>{formatINR(r.amount)}</b>
                      <Button size="sm" block={false} variant="outline" onClick={() => { if (!exportReceiptPdf(r, x)) toast('Allow popups to download receipt PDF'); }}><IconDownload size={14} />Download PDF</Button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        );
      })()}

      {tab === 'schedule' && (
        <div className={s.panel}>
          <h3 className={s.pTitle}>Booked sessions ({flatSessions.length} · {totalScheduledHrs} hrs)</h3>
          {flatSessions.length ? (
            <div className={s.files}>
              {flatSessions.map((z, idx) => (
                <div key={z.id || idx} className={s.kv}>
                  <span><b>{z.date ? formatDate(z.date) : z.day}</b> · {z.start} – {z.end} ({z.hours}h) · {therapyName(z.therapy)}</span>
                  <b>{therapistById(z.therapist).name} · {z.room}</b>
                </div>
              ))}
            </div>
          ) : <p className={s.muted}>No sessions scheduled yet.</p>}
        </div>
      )}

      {tab === 'attendance' && (
        <div className={s.panel}>
          <h3 className={s.pTitle}>Attendance &amp; hours<small>{doneHrs} hrs delivered · {totalScheduledHrs} hrs scheduled</small></h3>
          {studentLogs.length ? studentLogs.map((l) => (
            <div key={l.id} className={s.kv}>
              <span><b>{formatDate(l.date)}</b> · {therapyName(l.therapy)} ({therapistById(l.therapistId).name}) <Badge>{l.status}</Badge></span>
              <b>{l.checkInAt ? `${l.checkInAt}${l.checkOutAt ? ` → ${l.checkOutAt}` : ' (In)'}` : '—'}</b>
            </div>
          )) : <p className={s.muted}>No check-ins or attendance marked yet.</p>}
        </div>
      )}

      {tab === 'journey' && (
        <div className={s.panel}>
          <h3 className={s.pTitle}>Student lifecycle</h3>
          <div className={s.files}>
            {life.map(([t, sub, on]) => (
              <div key={t} className={s.kv}>
                <span><Badge>{on ? 'Done' : 'Pending'}</Badge> <b>{t}</b></span>
                <span className={s.muted}>{sub}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
