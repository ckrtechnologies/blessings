import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconCalendarPlus, IconCash, IconCopy, IconEdit, IconFileTypePdf, IconKey, IconSearch, IconTrash } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, formatIntakeStatus, monthLabel } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import Tabs from '@shared/web/Tabs';
import { Section } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { useGetEnquiryIntakeQuery, useGetStudentAttendanceQuery, useGetStudentLedgerQuery } from '../../../store/deskApi';
import { toMin } from '../../../data/content';
import DuplicateSessionModal from '../../sessions/components/DuplicateSessionModal';
import RecordFeeModal from '../components/RecordFeeModal';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-04', title: 'Student 360', path: 'student', section: 'Students', navId: 'FD-02', states: ['default'] };

export default function FD04Student360() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { students, therapists, specialities, rooms, holidays, enquiries, intakes, intakeStatus, timetables, fees, feeSlabs, attendanceLogs, updateStudent, scheduleSessions, updateSessionSlot, cancelSessionSlot } = useProtoStore();
  const therapistById = (thId) => (thId ? therapists.find((t) => t.id === thId) : null) || { id: thId, name: 'Unassigned' };
  const therapyName = (tId) => (specialities.find((sp) => sp.id === tId) || {}).name || tId;
  const x = students.find((c) => c.id === id) || students[0];
  const accessToken = useSelector((st) => st.auth?.accessToken);
  const { data: liveIntake } = useGetEnquiryIntakeQuery(x?.enquiryId, { skip: !x?.enquiryId });
  const { data: ledgerData, isLoading: ledgerLoading, isError: ledgerError } = useGetStudentLedgerQuery(x?.id, { skip: !x?.id });
  const { data: studentAttendanceRaw, isLoading: attLoading, isError: attError } = useGetStudentAttendanceQuery(x?.id, { skip: !x?.id });
  const [tab, setTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [sessEdit, setSessEdit] = useState(null);
  const [sessForm, setSessForm] = useState(null);
  const [sessBusy, setSessBusy] = useState(false);
  const [dupSource, setDupSource] = useState(null);
  const [recordFeeTarget, setRecordFeeTarget] = useState(null);
  const [selectedSessKeys, setSelectedSessKeys] = useState([]);
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkForm, setBulkForm] = useState({ start24: '', end24: '', therapist: '', room: '' });
  const [schedSearch, setSchedSearch] = useState('');
  const [schedDate, setSchedDate] = useState('');
  const [schedRange, setSchedRange] = useState('all');
  const [schedTherapy, setSchedTherapy] = useState('all');
  const [schedTeacher, setSchedTeacher] = useState('all');
  const [schedDay, setSchedDay] = useState('all');
  const sessRowKey = (z) => `${z.id || 'slot'}|${z.sessionDate || z.day}|${z.start}`;
  const to24h = (t) => { const m = toMin(t || '10:00 am'); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const from24h = (hhmm) => { const [h0, m] = (hhmm || '10:00').split(':').map(Number); const ap = h0 >= 12 ? 'pm' : 'am'; const h = h0 % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; };
  const toIstIso = (val) => {
    if (!val) return '';
    const str = String(val);
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    const dt = new Date(val);
    return Number.isNaN(dt.getTime()) ? str.slice(0, 10) : dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  };
  const studentFees = useMemo(() => {
    if (ledgerData?.fees) {
      const payByFee = new Map();
      for (const p of ledgerData.payments || []) {
        if (!payByFee.has(p.feeId)) payByFee.set(p.feeId, p);
      }
      const curMonth = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7);
      return ledgerData.fees.map((f) => {
        const pay = payByFee.get(f.id);
        const netPaise = Number(f.amountPaise || 0);
        const paidPaise = Number(f.paidPaise || 0);
        const net = Number((netPaise / 100).toFixed(2));
        const paid = Number((paidPaise / 100).toFixed(2));
        const balance = Number((Math.max(0, netPaise - paidPaise) / 100).toFixed(2));
        const monthIso = toIstIso(f.month);
        const ym = monthIso ? monthIso.slice(0, 7) : '';
        const rawStatus = f.displayStatus || (ym > curMonth && f.status === 'due' && paid === 0 ? 'upcoming' : f.status);
        return {
          id: f.id,
          month: ym,
          dueDate: toIstIso(f.dueOn),
          prorataNote: f.prorataNote || '',
          net,
          paid,
          balance,
          method: pay?.source ? String(pay.source).toUpperCase() : '—',
          ref: pay?.ref || '—',
          paidOn: pay?.receivedOn ? toIstIso(pay.receivedOn) : '',
          receiptNo: pay?.receiptNo || '',
          receiptId: pay?.receiptId || '',
          status: rawStatus ? String(rawStatus).replace(/_/g, ' ') : 'due',
        };
      });
    }
    return fees
      .filter((f) => f.studentId === (x?.id || ''))
      .map((f) => {
        const net = Math.max(0, f.amount - (f.discount || 0));
        const balance = Math.max(0, net - (f.paid || 0));
        return { ...f, net, balance };
      });
  }, [ledgerData, fees, x?.id]);
  const openReceiptPdf = async (receiptId, receiptNo) => {
    if (!receiptId) return;
    try {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';
      const res = await fetch(`${base}/receipts/${receiptId}/pdf`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      });
      if (!res.ok) throw new Error('Unable to load receipt');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener');
    } catch {
      toast.error(`Unable to open receipt ${receiptNo || ''}`);
    }
  };

  const tt = x ? (timetables[x.id] || []) : [];
  const feeQuery = { data: studentFees, isLoading: ledgerLoading, isError: ledgerError };
  const sessionHours = (z) => z.hours ?? Math.max(0.5, Math.round(((toMin(z.end) - toMin(z.start)) / 60) * 10) / 10);
  const expandedSessions = useMemo(() => {
    const dayOrder = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const out = [];
    for (const dd of tt) {
      for (const z of dd.sessions || []) {
        const day = z.day || dd.day;
        const hrs = sessionHours(z);
        if (z.date) {
          out.push({ ...z, day, sessionDate: z.date, hrs });
          continue;
        }
        const targetWd = dayOrder[day];
        if (!z.validFrom || !targetWd) {
          out.push({ ...z, day, sessionDate: z.validFrom || '', hrs });
          continue;
        }
        const startD = new Date(`${z.validFrom}T12:00:00Z`);
        const maxEnd = z.validTo
          ? new Date(`${z.validTo}T12:00:00Z`)
          : new Date(startD.getTime() + 90 * 86400000);
        const cur = new Date(startD.getTime());
        let guard = 0;
        while (cur <= maxEnd && guard < 100) {
          guard += 1;
          const wd = cur.getUTCDay() === 0 ? 7 : cur.getUTCDay();
          if (wd === targetWd) {
            out.push({ ...z, day, sessionDate: cur.toISOString().slice(0, 10), hrs });
          }
          cur.setUTCDate(cur.getUTCDate() + 1);
        }
      }
    }
    return out.sort(
      (a, b) =>
        (a.sessionDate || '').localeCompare(b.sessionDate || '') ||
        (dayOrder[a.day] || 9) - (dayOrder[b.day] || 9) ||
        toMin(a.start) - toMin(b.start)
    );
  }, [tt]);
  if (!x) return <PageHeader root="Front desk" crumbs={['Students']} title="No students admitted yet" desc="Admit a student from Enquiries or Students to view Student 360." />;
  const totalSessionsCount = expandedSessions.length;
  const weeklyPlanHrs = Math.round(expandedSessions.reduce((sum, z) => sum + z.hrs, 0) * 10) / 10;
  const exactSlab = feeSlabs?.find((sl) => Number(sl.hours) === Number(x.hours));
  const unitSlab = feeSlabs?.find((sl) => Number(sl.hours) === 1) || feeSlabs?.[0];
  const slabFee = exactSlab ? exactSlab.fee : unitSlab ? Math.round(unitSlab.fee * Number(x.hours || 1)) : 0;
  const netMonthlyFee = Math.max(0, slabFee - (Number(x.discount) || 0));
  const att = x.attendance || [];
  const done = att.filter((a) => a.status === 'Attended').reduce((n, a) => n + a.hours, 0);
  const enq = x.enquiryId ? enquiries.find((e) => e.id === x.enquiryId) : null;
  const hasIntakeData = Boolean(x.reportUrl || x.conditions?.length || x.father?.name || x.mother?.name || x.weight || x.height || x.aadhaar);
  const life = [
    ...(enq ? [['Enquiry logged', `${enq.code || ''} · ${enq.date ? formatDate(enq.date) : formatDate(x.since)} · ${enq.source || 'Walk-in'}`, true]] : []),
    ['Intake & consent', hasIntakeData ? 'Questionnaire & consent recorded' : 'Not filled yet', hasIntakeData],
    ['Admitted', `${x.adm} · ${formatDate(x.since)}`, true],
    ['Therapies allocated', x.therapies?.length ? `${x.therapies.length} therapy allocation${x.therapies.length === 1 ? '' : 's'}` : 'Pending allocation', Boolean(x.therapies?.length)],
    ['Sessions scheduled', totalSessionsCount ? `${totalSessionsCount} session${totalSessionsCount === 1 ? '' : 's'} · ${weeklyPlanHrs} hrs` : 'No sessions booked yet', totalSessionsCount > 0],
    [x.status === 'Active' ? 'Active now' : x.status, x.status === 'Active' ? 'Attending regularly' : `Status: ${x.status}`, x.status === 'Active'],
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
      <PageHeader
        root="Front desk"
        crumbs={['Students', x.name]}
        title={x.name}
        leading={<Avatar id={x.avatar || x.id} name={x.name} size="xl" ring />}
        desc={`${x.adm} · ${x.age} yrs${x.concern ? ` · ${x.concern}` : ''} · since ${formatDate(x.since)}`}
        actions={<span className={s.btnRow}><Button size="sm" block={false} variant="outline" onClick={() => go('students')}><IconArrowLeft size={16} />Back to Students</Button><Button size="sm" block={false} variant="outline" onClick={() => go(`student-edit/${x.id}`)}><IconEdit size={16} />Edit student</Button><Button size="sm" block={false} variant="outline" onClick={() => go('allocations')}>Edit teacher allocation</Button><Button size="sm" block={false} onClick={() => go('sessions')}><IconCalendarPlus size={18} />Book sessions</Button></span>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'overview', label: 'Overview' }, { value: 'profile', label: 'Intake & Profile' }, { value: 'fees', label: `Fee ledger (${studentFees.length})` }, { value: 'receipts', label: `Receipts (${(ledgerData?.payments || []).length})` }, { value: 'schedule', label: 'Schedule' }, { value: 'attendance', label: 'Attendance & hours' }, { value: 'journey', label: 'Lifecycle' }]} />
      {tab === 'overview' && (
        <div className={s.half}>
          <div className={s.panel}>
            <h3 className={s.pTitle}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><Avatar id={x.avatar || x.id} name={x.name} size="md" ring />Therapy &amp; Fee Plan</span> <Badge>{x.status}</Badge></h3>
            <div className={s.kv}>Admission Date<b>{formatDate(x.since)}</b></div>
            <div className={s.kv}>Hours per day<b>{x.hours} hrs/day ({formatINR(slabFee)}/mo)</b></div>
            <div className={s.kv}>Discount / Net Fee<b>{formatINR(x.discount || 0)} · {formatINR(netMonthlyFee)}/mo</b></div>
            {x.therapies.map((t, idx) => <div key={`${t.t}-${t.th}-${idx}`} className={s.kv}>{therapyName(t.t)}<b>{therapistById(t.th).name}</b></div>)}
            <div className={s.kv}>Diagnosis / Concern<b>{x.concern || '—'}</b></div>
            <div className={s.kv}>Booked sessions<b>{totalSessionsCount} ({weeklyPlanHrs} hrs)</b></div>
          </div>
          <div className={s.panel}>
            <h3 className={s.pTitle}>Parent &amp; Alerts</h3>
            <div className={s.kv}>{x.relation}<b>{x.parent}</b></div>
            <div className={s.kv}>Mobile (app login)<b>{x.phone}</b></div>
            <div className={s.kv}>Email<b>{x.email || '—'}</b></div>
            <div className={s.kv}>Area / Address<b>{x.address || x.area || '—'}</b></div>
            <div className={s.kv}>Medical Alerts<b>{(x.alerts || []).length ? x.alerts.join(', ') : 'None'}</b></div>
          </div>
        </div>
      )}
      {tab === 'profile' && (() => {
        const rawIn = liveIntake?.dataJson || liveIntake?.data || liveIntake || {};
        const intake = rawIn.id
          ? {
          gender: rawIn.gender,
          weight: rawIn.weightKg ?? '',
          height: rawIn.heightCm ?? '',
          aadhaar: rawIn.childAadhaarLast4 || '',
          diagnosis: rawIn.diagnosis || '',
          place: rawIn.place || '',
          fatherName: rawIn.father?.name || '',
          fatherOcc: rawIn.father?.occupation || '',
          fatherPhone: rawIn.father?.mobile || '',
          fatherAadhaar: rawIn.father?.aadhaarLast4 || '',
          motherName: rawIn.mother?.name || '',
          motherOcc: rawIn.mother?.occupation || '',
          motherPhone: rawIn.mother?.mobile || '',
          motherAadhaar: rawIn.mother?.aadhaarLast4 || '',
          conditions: rawIn.issues || [],
          allergyNote: rawIn.foodAllergyDetails || '',
          medicines: rawIn.medicines || '',
          reportUrl: rawIn.reportUrl || '',
        }
          : (x.enquiryId && intakes?.[x.enquiryId]) || {};
        const iStatus = (x.enquiryId && formatIntakeStatus(intakeStatus?.[x.enquiryId])) || (rawIn.id ? (rawIn.method === 'paper' ? 'Filled on paper' : 'Submitted online') : hasIntakeData ? 'Recorded' : 'Not filled');
        const father = x.father || {};
        const mother = x.mother || {};
        const reportLink = x.reportUrl || intake.reportUrl || '';
        const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/api\/v1\/?$/, '');
        return (
          <div className={s.half}>
            <div className={s.panel}>
              <h3 className={s.pTitle}>
                <span>Child &amp; Admission Details</span>
                <Button size="xs" block={false} variant="outline" onClick={() => go(`student-edit/${x.id}`)}>Edit Intake &amp; Profile</Button>
              </h3>
              <div className={s.kv}>Admission No.<b>{x.adm}</b></div>
              <div className={s.kv}>Admission Date<b>{formatDate(x.since)}</b></div>
              <div className={s.kv}>Full Name<b>{x.name}</b></div>
              <div className={s.kv}>Date of Birth / Age<b>{x.dob ? formatDate(x.dob) : '—'} · {x.age} yrs</b></div>
              <div className={s.kv}>Gender<b>{x.gender || intake.gender || '—'}</b></div>
              <div className={s.kv}>Weight / Height<b>{x.weight || intake.weight || '—'} kg · {x.height || intake.height || '—'} cm</b></div>
              <div className={s.kv}>Child Aadhaar (last 4)<b>{x.aadhaar || intake.aadhaar || '—'}</b></div>
              <div className={s.kv}>Diagnosis / Concern<b>{x.concern || intake.diagnosis || '—'}</b></div>
              <div className={s.kv}>Place / Area<b>{x.area || intake.place || '—'}</b></div>
              <div className={s.kv}>Full Address<b>{x.address || '—'}</b></div>
              <div className={s.kv}>Intake Status<b><Badge>{iStatus}</Badge></b></div>
            </div>

            <div className={s.panel}>
              <h3 className={s.pTitle}>
                <span>Parents &amp; Intake Questionnaire</span>
                {x.enquiryId && <Button size="xs" block={false} variant="outline" onClick={() => go(`intake/${x.enquiryId}`)}>Paper Intake Form</Button>}
              </h3>
              <div className={s.kv}>Father<b>{[father.name || intake.fatherName || '—', father.age ? `${father.age} yrs` : '', father.occ || intake.fatherOcc || ''].filter(Boolean).join(' · ')}</b></div>
              <div className={s.kv}>Father Contact / Place / Aadhaar<b>{[father.phone || intake.fatherPhone || '—', father.place || '—', father.aadhaar || intake.fatherAadhaar || '—'].join(' · ')}</b></div>
              <div className={s.kv}>Mother<b>{[mother.name || intake.motherName || (x.relation === 'Mother' ? x.parent : '—'), mother.age ? `${mother.age} yrs` : '', mother.occ || intake.motherOcc || ''].filter(Boolean).join(' · ')}</b></div>
              <div className={s.kv}>Mother Contact / Place / Aadhaar<b>{[mother.phone || intake.motherPhone || (x.relation === 'Mother' ? x.phone : '—'), mother.place || '—', mother.aadhaar || intake.motherAadhaar || '—'].join(' · ')}</b></div>
              <div className={s.kv}>Primary App Login<b>{x.relation} · {x.phone}{x.email ? ` · ${x.email}` : ''}</b></div>
              <div className={s.kv}>Medical Alerts<b>{(x.alerts || []).length ? x.alerts.join(', ') : 'None'}</b></div>
              <div className={s.kv}>Reported Conditions<b>{(x.conditions || intake.conditions || []).length ? (x.conditions || intake.conditions).join(', ') : 'None'}</b></div>
              <div className={s.kv}>Allergy Note<b>{x.allergyNote || intake.allergyNote || 'None'}</b></div>
              <div className={s.kv}>Current Medicines<b>{x.medicines || intake.medicines || 'None'}</b></div>
              {reportLink && (
                <div className={s.kv}>Diagnosis Report<b><a href={`${apiOrigin}${reportLink}`} target="_blank" rel="noreferrer">View uploaded report ↗</a></b></div>
              )}
            </div>
          </div>
        );
      })()}
      {tab === 'fees' && (() => {
        const feeCols = [
          { key: 'month', label: 'Month', sortValue: (f) => f.month || '', render: (f) => <span><b>{monthLabel(f.month)}</b>{f.prorataNote ? <span className={s.muted}> · {f.prorataNote}</span> : null}</span> },
          { key: 'dueDate', label: 'Due Date', render: (f) => (f.dueDate ? formatDate(f.dueDate) : '—') },
          { key: 'net', label: 'Monthly Fee', num: true, render: (f) => formatINR(f.net) },
          { key: 'paid', label: 'Paid', num: true, render: (f) => <span className={f.paid > 0 ? s.yes : s.muted}>{formatINR(f.paid || 0)}</span> },
          { key: 'balance', label: 'Balance', num: true, render: (f) => <span className={f.balance > 0 ? s.money : s.yes}>{f.balance ? formatINR(f.balance) : 'Nil'}</span> },
          { key: 'method', label: 'Payment Mode', render: (f) => f.method && f.method !== '—' ? <Badge>{f.method}</Badge> : <span className={s.muted}>—</span> },
          { key: 'ref', label: 'Ref / UTR', render: (f) => f.ref || '—' },
          { key: 'paidOn', label: 'Paid On', render: (f) => (f.paidOn ? formatDate(f.paidOn) : '—') },
          {
            key: 'receiptNo',
            label: 'Receipt',
            render: (f) =>
              f.receiptId ? (
                <Button size="xs" block={false} variant="outline" onClick={() => openReceiptPdf(f.receiptId, f.receiptNo)}>
                  {f.receiptNo || 'PDF'}
                </Button>
              ) : (
                f.receiptNo || '—'
              ),
          },
          { key: 'status', label: 'Status', render: (f) => <Badge>{f.status}</Badge> },
          {
            key: 'actions',
            label: 'Actions',
            sort: false,
            render: (f) => (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {f.balance > 0 && (
                  <Button
                    size="xs"
                    block={false}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setRecordFeeTarget(f);
                    }}
                  >
                    <IconCash size={13} />Record
                  </Button>
                )}
              </span>
            ),
          },
        ];
        const hdrs = ['Month', 'Due Date', 'Monthly Fee', 'Paid', 'Balance', 'Payment Mode', 'Ref / UTR', 'Paid On', 'Receipt', 'Status'];
        const rws = studentFees.map((f) => [monthLabel(f.month), f.dueDate, f.net, f.paid || 0, f.balance, f.method || '—', f.ref || '—', f.paidOn || '—', f.receiptNo || '—', f.status]);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '1 1 0%', minHeight: 0 }}>
            <div className={s.panel} style={{ flex: 'none', padding: '10px 16px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                <span><small className={s.muted}>Plan</small> <b>{x.hours} hrs/day</b></span>
                <span><small className={s.muted}>Slab</small> <b>{formatINR(slabFee)}/mo</b></span>
                <span><small className={s.muted}>Discount</small> <b>{formatINR(x.discount || 0)}</b></span>
                <span><small className={s.muted}>Net Monthly</small> <b>{formatINR(netMonthlyFee)}</b></span>
                <span><small className={s.muted}>Outstanding</small> <b style={{ color: 'var(--color-danger)' }}>{formatINR(Math.round(Number(ledgerData?.balancePaise || 0) / 100))}</b></span>
                <span><small className={s.muted}>Joined</small> <b>{formatDate(x.since)}</b></span>
              </div>
            </div>
            <DataTable
              q={feeQuery}
              title={`Fee Ledger & Pending Dues (${studentFees.length})`}
              columns={feeCols}
              rows={studentFees}
              empty="No invoices raised yet"
              emptyText="No monthly fee invoices or receipts recorded for this student yet. Monthly invoices are raised on the 1st of the month."
              onExportCsv={() => { exportExcel(`${x.adm}-fee-ledger.csv`, hdrs, rws); toast('Exported fee ledger to CSV'); }}
              onExportPdf={() => { if (!exportPdf(`${x.name} (${x.adm}) — Fee Ledger`, hdrs, rws)) toast.error('Allow popups to export PDF'); }}
            />
          </div>
        );
      })()}
      {tab === 'receipts' && (() => {
        const feeMonthById = new Map((ledgerData?.fees || []).map((f) => [f.id, toIstIso(f.month).slice(0, 7)]));
        const receiptRows = (ledgerData?.payments || []).map((p) => ({
          id: p.id,
          receiptId: p.receiptId,
          receiptNo: p.receiptNo || '—',
          month: feeMonthById.get(p.feeId) || '',
          amount: Math.round(Number(p.amountPaise || 0) / 100),
          source: p.source ? String(p.source).replace(/_/g, ' ').toUpperCase() : '—',
          ref: p.ref || '—',
          receivedOn: p.receivedOn ? toIstIso(p.receivedOn) : '',
        }));
        const recQ = { data: receiptRows, isLoading: ledgerLoading, isError: ledgerError };
        const recCols = [
          { key: 'sno', label: 'S.No', sort: false, render: (_r, idx) => idx + 1 },
          { key: 'receiptNo', label: 'Receipt No', sortValue: (r) => r.receiptNo, render: (r) => <b>{r.receiptNo}</b> },
          { key: 'month', label: 'Fee Month', sortValue: (r) => r.month, render: (r) => (r.month ? monthLabel(r.month) : '—') },
          { key: 'amount', label: 'Amount', num: true, sortValue: (r) => r.amount, render: (r) => <span className={s.yes}>{formatINR(r.amount)}</span> },
          { key: 'source', label: 'Payment Mode', sortValue: (r) => r.source, render: (r) => <Badge>{r.source}</Badge> },
          { key: 'ref', label: 'Ref / UTR', render: (r) => r.ref },
          { key: 'receivedOn', label: 'Date', sortValue: (r) => r.receivedOn, render: (r) => (r.receivedOn ? formatDate(r.receivedOn) : '—') },
          {
            key: 'action',
            label: 'Action',
            sort: false,
            render: (r) =>
              r.receiptId ? (
                <Button size="xs" block={false} onClick={() => openReceiptPdf(r.receiptId, r.receiptNo)}>
                  <IconFileTypePdf size={13} />Receipt
                </Button>
              ) : (
                '—'
              ),
          },
        ];
        const recHdrs = ['S.No', 'Receipt No', 'Fee Month', 'Amount', 'Payment Mode', 'Ref / UTR', 'Date'];
        const recRws = receiptRows.map((r, i) => [i + 1, r.receiptNo, r.month ? monthLabel(r.month) : '—', r.amount, r.source, r.ref, r.receivedOn ? formatDate(r.receivedOn) : '—']);
        return (
          <DataTable
            q={recQ}
            title={`Payment Receipts & Transactions (${receiptRows.length})`}
            columns={recCols}
            rows={receiptRows}
            empty="No receipts issued yet"
            emptyText="Recorded Cash, UPI-QR, and Online payments for this student will appear here with downloadable receipts."
            onExportCsv={() => { exportExcel(`${x.adm}-receipts.csv`, recHdrs, recRws); toast('Exported receipts to CSV'); }}
            onExportPdf={() => { if (!exportPdf(`${x.name} (${x.adm}) — Payment Receipts`, recHdrs, recRws)) toast.error('Allow popups to export PDF'); }}
          />
        );
      })()}
      {tab === 'schedule' && (() => {
        const dayOrder = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
        const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
        const todayDt = new Date(`${todayIst}T12:00:00Z`);
        const dow = (todayDt.getUTCDay() + 6) % 7;
        const wkStartDt = new Date(todayDt);
        wkStartDt.setUTCDate(todayDt.getUTCDate() - dow);
        const wkEndDt = new Date(wkStartDt);
        wkEndDt.setUTCDate(wkStartDt.getUTCDate() + 6);
        const wkStart = wkStartDt.toISOString().slice(0, 10);
        const wkEnd = wkEndDt.toISOString().slice(0, 10);
        const curYm = todayIst.slice(0, 7);

        const therapyOpts = Array.from(new Set(expandedSessions.map((z) => z.therapy).filter(Boolean)))
          .map((tId) => ({ value: tId, label: therapyName(tId) }));
        const teacherOpts = Array.from(new Set(expandedSessions.map((z) => z.therapist).filter(Boolean)))
          .map((thId) => {
            const th = therapistById(thId);
            return { value: thId, label: th.name, sub: th.speciality };
          });
        const dayOpts = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
          .filter((dy) => expandedSessions.some((z) => z.day === dy))
          .map((dy) => ({ value: dy, label: dy }));

        const term = schedSearch.trim().toLowerCase();
        const filteredSessions = expandedSessions.filter((z) => {
          const dIso = z.sessionDate || '';
          if (schedDate && dIso !== schedDate) return false;
          if (schedRange === 'today' && dIso !== todayIst) return false;
          if (schedRange === 'week' && (!dIso || dIso < wkStart || dIso > wkEnd)) return false;
          if (schedRange === 'month' && (!dIso || dIso.slice(0, 7) !== curYm)) return false;
          if (schedRange === 'upcoming' && (!dIso || dIso < todayIst)) return false;
          if (schedTherapy !== 'all' && z.therapy !== schedTherapy) return false;
          if (schedTeacher !== 'all' && z.therapist !== schedTeacher) return false;
          if (schedDay !== 'all' && z.day !== schedDay) return false;
          if (term) {
            const hay = `${z.day} ${dIso} ${z.start} ${z.end} ${therapyName(z.therapy)} ${therapistById(z.therapist).name} ${z.room || ''}`.toLowerCase();
            if (!hay.includes(term)) return false;
          }
          return true;
        });

        const activeSchedFilters =
          (term ? 1 : 0) +
          (schedDate ? 1 : 0) +
          (schedRange !== 'all' ? 1 : 0) +
          (schedTherapy !== 'all' ? 1 : 0) +
          (schedTeacher !== 'all' ? 1 : 0) +
          (schedDay !== 'all' ? 1 : 0);

        const clearSchedFilters = () => {
          setSchedSearch('');
          setSchedDate('');
          setSchedRange('all');
          setSchedTherapy('all');
          setSchedTeacher('all');
          setSchedDay('all');
        };

        const schedQ = { data: filteredSessions, isLoading: false, isError: false };
        const hdrs = ['Day', 'Date', 'Time', 'Duration', 'Therapy', 'Teacher', 'Room'];
        const rws = filteredSessions.map((z) => [z.day, z.sessionDate ? formatDate(z.sessionDate) : '—', `${z.start} – ${z.end}`, `${z.hrs} hr${z.hrs === 1 ? '' : 's'}`, therapyName(z.therapy), therapistById(z.therapist).name, z.room || '—']);
        const allKeys = filteredSessions.map(sessRowKey);
        const selectedSet = new Set(selectedSessKeys);
        const selectedRows = filteredSessions.filter((z) => selectedSet.has(sessRowKey(z)));
        const toggleOne = (key) => setSelectedSessKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
        const togglePage = (visibleRows) => {
          const pageKeys = visibleRows.map(sessRowKey);
          const pageChecked = pageKeys.length > 0 && pageKeys.every((k) => selectedSet.has(k));
          setSelectedSessKeys((prev) => {
            if (pageChecked) {
              const pSet = new Set(pageKeys);
              return prev.filter((k) => !pSet.has(k));
            }
            return Array.from(new Set([...prev, ...pageKeys]));
          });
        };

        const bulkCancel = async () => {
          if (!selectedRows.length || sessBusy) return;
          setSessBusy(true);
          try {
            const seenIds = new Set();
            for (const z of selectedRows) {
              if (z.id && seenIds.has(z.id)) continue;
              if (z.id) seenIds.add(z.id);
              await cancelSessionSlot({
                id: z.id,
                childId: x.id,
                day: z.day,
                date: z.sessionDate || z.validFrom,
                start: z.start,
              });
            }
            setSelectedSessKeys([]);
            toast(`Cancelled ${selectedRows.length} selected session${selectedRows.length === 1 ? '' : 's'}`);
          } catch (err) {
            toast.error(getApiErrorMessage(err, 'Unable to cancel selected sessions'));
          } finally {
            setSessBusy(false);
          }
        };

        return (
          <DataTable
            q={schedQ}
            rows={filteredSessions}
            rowKey={(z, i) => `${sessRowKey(z)}-${i}`}
            title={`Booked sessions (${filteredSessions.length}${activeSchedFilters ? ` of ${expandedSessions.length}` : ''} · ${weeklyPlanHrs} hrs)`}
            activeFilterCount={activeSchedFilters}
            columns={[
              {
                key: 'select',
                label: '',
                headerRender: (visibleRows) => {
                  const pageKeys = visibleRows.map(sessRowKey);
                  const pageChecked = pageKeys.length > 0 && pageKeys.every((k) => selectedSet.has(k));
                  return (
                    <input
                      type="checkbox"
                      checked={pageChecked}
                      onChange={() => togglePage(visibleRows)}
                      aria-label="Select sessions on this page"
                      onClick={(ev) => ev.stopPropagation()}
                    />
                  );
                },
                sort: false,
                render: (z) => {
                  const k = sessRowKey(z);
                  return (
                    <input
                      type="checkbox"
                      checked={selectedSet.has(k)}
                      onChange={() => toggleOne(k)}
                      aria-label={`Select ${z.day} ${z.start}`}
                      onClick={(ev) => ev.stopPropagation()}
                    />
                  );
                },
              },
              { key: 'day', label: 'Day', sortValue: (z) => dayOrder[z.day] || 9, render: (z) => <b>{z.day}</b> },
              { key: 'sessionDate', label: 'Date', sortValue: (z) => z.sessionDate || '', render: (z) => (z.sessionDate ? formatDate(z.sessionDate) : '—') },
              { key: 'time', label: 'Time', sortValue: (z) => toMin(z.start), render: (z) => `${z.start} – ${z.end}` },
              { key: 'hrs', label: 'Duration', sortValue: (z) => z.hrs, render: (z) => `${z.hrs} hr${z.hrs === 1 ? '' : 's'}` },
              { key: 'therapy', label: 'Therapy', sortValue: (z) => therapyName(z.therapy), render: (z) => <b>{therapyName(z.therapy)}</b> },
              {
                key: 'therapist',
                label: 'Teacher',
                sortValue: (z) => therapistById(z.therapist).name,
                render: (z) => {
                  const th = therapistById(z.therapist);
                  return (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Avatar id={th.avatar || th.id} name={th.name} size="xs" />
                      <span>{th.name}</span>
                    </span>
                  );
                },
              },
              { key: 'room', label: 'Room', render: (z) => z.room || '—' },
              {
                key: 'actions',
                label: 'Actions',
                sort: false,
                render: (z) => (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Button
                      size="xs"
                      block={false}
                      variant="outline"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setSessEdit(z);
                        setSessForm({
                          date: z.sessionDate || z.validFrom || new Date().toISOString().slice(0, 10),
                          start24: to24h(z.start),
                          end24: to24h(z.end),
                          therapist: z.therapist,
                          room: z.room || 'Room 1',
                        });
                      }}
                    >
                      <IconEdit size={13} />Edit
                    </Button>
                    <Button
                      size="xs"
                      block={false}
                      variant="outline"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setDupSource({ ...z, c: x, date: z.sessionDate || z.validFrom });
                      }}
                    >
                      <IconCopy size={13} />Duplicate
                    </Button>
                    <Button
                      size="xs"
                      block={false}
                      variant="danger"
                      disabled={sessBusy}
                      onClick={async (ev) => {
                        ev.stopPropagation();
                        setSessBusy(true);
                        try {
                          await cancelSessionSlot({
                            id: z.id,
                            childId: x.id,
                            day: z.day,
                            date: z.sessionDate || z.validFrom,
                            start: z.start,
                          });
                          toast(`Cancelled ${z.day} ${z.start} session`);
                        } catch (err) {
                          toast.error(getApiErrorMessage(err, 'Unable to cancel session'));
                        } finally {
                          setSessBusy(false);
                        }
                      }}
                    >
                      <IconTrash size={13} />Cancel
                    </Button>
                  </span>
                ),
              },
            ]}
            toolbar={
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Button size="sm" block={false} onClick={() => go('sessions')}><IconCalendarPlus size={15} />Schedule / edit</Button>
                <label className={s.search}>
                  <IconSearch size={16} />
                  <input placeholder="Search therapy, teacher, room…" value={schedSearch} onChange={(e) => setSchedSearch(e.target.value)} />
                </label>
                <input className={s.select} type="date" aria-label="Filter by date" value={schedDate} onChange={(e) => setSchedDate(e.target.value)} title="Filter by date" />
                <SearchSelect
                  compact
                  allowAll
                  allLabel="All Days"
                  value={schedDay}
                  onChange={setSchedDay}
                  options={dayOpts}
                  searchPlaceholder="Filter day…"
                />
                <SearchSelect
                  compact
                  allowAll
                  allLabel="All Therapies"
                  value={schedTherapy}
                  onChange={setSchedTherapy}
                  options={therapyOpts}
                  searchPlaceholder="Filter therapy…"
                />
                <SearchSelect
                  compact
                  allowAll
                  allLabel="All Teachers"
                  value={schedTeacher}
                  onChange={setSchedTeacher}
                  options={teacherOpts}
                  searchPlaceholder="Filter teacher…"
                />
                {[
                  ['all', 'All'],
                  ['today', 'Today'],
                  ['week', 'This Week'],
                  ['month', 'This Month'],
                  ['upcoming', 'Upcoming'],
                ].map(([val, lbl]) => (
                  <Chip key={val} active={schedRange === val} onClick={() => setSchedRange(val)}>{lbl}</Chip>
                ))}
                {activeSchedFilters > 0 && (
                  <Button size="sm" block={false} variant="ghost" onClick={clearSchedFilters}>Reset</Button>
                )}
                {selectedRows.length > 0 && (
                  <>
                    <Badge tone="brand">{selectedRows.length} selected</Badge>
                    {selectedRows.length < allKeys.length && (
                      <Button size="sm" block={false} variant="outline" disabled={sessBusy} onClick={() => setSelectedSessKeys(allKeys)}>
                        Select all ({allKeys.length})
                      </Button>
                    )}
                    <Button
                      size="sm"
                      block={false}
                      variant="outline"
                      disabled={sessBusy}
                      onClick={() => {
                        setBulkForm({ start24: '', end24: '', therapist: '', room: '' });
                        setBulkEditOpen(true);
                      }}
                    >
                      <IconEdit size={14} />Bulk edit
                    </Button>
                    <Button size="sm" block={false} variant="danger" disabled={sessBusy} onClick={bulkCancel}>
                      <IconTrash size={14} />Cancel selected ({selectedRows.length})
                    </Button>
                    <Button size="sm" block={false} variant="ghost" disabled={sessBusy} onClick={() => setSelectedSessKeys([])}>Clear</Button>
                  </>
                )}
              </span>
            }
            emptyText={`No sessions scheduled for ${x.name} yet.`}
            onExportCsv={() => { exportExcel(`${x.adm}-sessions.csv`, hdrs, rws); toast('Exported sessions to CSV'); }}
            onExportPdf={() => { if (!exportPdf(`${x.name} (${x.adm}) — Booked Sessions`, hdrs, rws)) toast.error('Allow popups to export PDF'); }}
          />
        );
      })()}
      {tab === 'attendance' && (() => {
        const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
        const attList = Array.isArray(studentAttendanceRaw) ? studentAttendanceRaw : studentAttendanceRaw?.items || [];
        const markedMap = new Map();
        for (const a of attList) {
          const dIso = toIstIso(a.sessionDate);
          markedMap.set(`${a.slotId || ''}|${dIso}`, a);
        }
        const rows = [];
        const usedKeys = new Set();
        for (const z of expandedSessions) {
          const dIso = z.sessionDate || '';
          const k = `${z.id || ''}|${dIso}`;
          const m = markedMap.get(k);
          if (m) usedKeys.add(k);
          let statusLabel = 'Upcoming';
          let tone = 'neutral';
          if (m?.mark === 'attended') { statusLabel = 'Attended'; tone = 'success'; }
          else if (m?.mark === 'absent') { statusLabel = 'Absent'; tone = 'danger'; }
          else if (m?.mark === 'cancelled') { statusLabel = 'Cancelled'; tone = 'neutral'; }
          else if (dIso && dIso < todayIst) { statusLabel = 'Not marked'; tone = 'warning'; }
          else if (dIso === todayIst) { statusLabel = 'Today · Pending'; tone = 'brand'; }
          const th = therapistById(z.therapist);
          rows.push({
            id: `${k}-${z.start}`,
            date: dIso,
            day: z.day,
            time: `${z.start} – ${z.end}`,
            therapy: therapyName(z.therapy),
            teacherName: th.name,
            teacherAvatar: th.avatar || th.id,
            hours: m?.hours != null ? Number(m.hours) : z.hrs,
            status: statusLabel,
            tone,
            note: m?.note || '—',
          });
        }
        for (const a of attList) {
          const dIso = toIstIso(a.sessionDate);
          const k = `${a.slotId || ''}|${dIso}`;
          if (usedKeys.has(k)) continue;
          const statusLabel = a.mark === 'attended' ? 'Attended' : a.mark === 'absent' ? 'Absent' : 'Cancelled';
          const tone = a.mark === 'attended' ? 'success' : a.mark === 'absent' ? 'danger' : 'neutral';
          rows.push({
            id: a.id,
            date: dIso,
            day: dIso ? new Date(`${dIso}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' }) : '—',
            time: a.startAt && a.endAt ? `${from24h(String(a.startAt).slice(0, 5))} – ${from24h(String(a.endAt).slice(0, 5))}` : '—',
            therapy: a.therapyName || '—',
            teacherName: a.therapistName || '—',
            teacherAvatar: a.therapistName || '',
            hours: Number(a.hours || 0),
            status: statusLabel,
            tone,
            note: a.note || '—',
          });
        }
        rows.sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.time.localeCompare(b.time));
        const completedHrs = Math.round(rows.filter((r) => r.status === 'Attended').reduce((sum, r) => sum + Number(r.hours || 0), 0) * 10) / 10;
        const attQ = { data: rows, isLoading: attLoading, isError: attError };
        const hdrs = ['S.No', 'Date', 'Day', 'Time', 'Therapy', 'Teacher', 'Hours', 'Status', 'Note'];
        const rws = rows.map((r, i) => [i + 1, r.date ? formatDate(r.date) : '—', r.day, r.time, r.therapy, r.teacherName, `${r.hours} hr${r.hours === 1 ? '' : 's'}`, r.status, r.note]);
        return (
          <DataTable
            q={attQ}
            rows={rows}
            rowKey={(r, i) => `${r.id}-${i}`}
            columns={[
              { key: 'sno', label: 'S.No', sort: false, render: (_r, idx) => idx + 1 },
              { key: 'date', label: 'Date', sortValue: (r) => r.date || '', render: (r) => (r.date ? formatDate(r.date) : '—') },
              { key: 'day', label: 'Day', render: (r) => <b>{r.day}</b> },
              { key: 'time', label: 'Time', render: (r) => r.time },
              { key: 'therapy', label: 'Therapy', sortValue: (r) => r.therapy, render: (r) => <b>{r.therapy}</b> },
              {
                key: 'teacher',
                label: 'Teacher',
                sortValue: (r) => r.teacherName,
                render: (r) => (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Avatar id={r.teacherAvatar} name={r.teacherName} size="xs" />
                    <span>{r.teacherName}</span>
                  </span>
                ),
              },
              { key: 'hours', label: 'Hours', num: true, render: (r) => `${r.hours} hr${r.hours === 1 ? '' : 's'}` },
              { key: 'status', label: 'Status', sortValue: (r) => r.status, render: (r) => <Badge tone={r.tone}>{r.status}</Badge> },
              { key: 'note', label: 'Note', render: (r) => r.note },
            ]}
            toolbar={
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <b>Attendance &amp; hours</b>
                <Badge tone="brand">{completedHrs} hrs completed · {weeklyPlanHrs} hrs scheduled</Badge>
              </span>
            }
            empty="No sessions or attendance recorded yet"
            emptyText={`No sessions or attendance recorded for ${x.name} yet.`}
            onExportCsv={() => { exportExcel(`${x.adm}-attendance.csv`, hdrs, rws); toast('Exported attendance to CSV'); }}
            onExportPdf={() => { if (!exportPdf(`${x.name} (${x.adm}) — Attendance`, hdrs, rws)) toast.error('Allow popups to export PDF'); }}
          />
        );
      })()}
      {tab === 'journey' && (
        <div className={s.panel}>
          <h3 className={s.pTitle}>Student lifecycle<small>{enq ? `came in through enquiry ${enq.code || enq.child} · ${enq.source}` : 'Direct admission at Front Desk'}</small></h3>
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

      <Modal
        open={!!sessEdit}
        onClose={() => !sessBusy && setSessEdit(null)}
        title={sessEdit ? `Edit session · ${sessEdit.day} ${sessEdit.start}` : 'Edit session'}
        width="md"
        footer={
          <>
            <Button size="sm" block={false} variant="outline" disabled={sessBusy} onClick={() => setSessEdit(null)}>Cancel</Button>
            <Button
              size="sm"
              block={false}
              disabled={sessBusy}
              onClick={async () => {
                if (!sessEdit || !sessForm) return;
                setSessBusy(true);
                try {
                  await updateSessionSlot({
                    id: sessEdit.id,
                    childId: x.id,
                    day: sessEdit.day,
                    date: sessEdit.sessionDate || sessEdit.validFrom,
                    oldStart: sessEdit.start,
                    newDate: sessForm.date,
                    newStart: from24h(sessForm.start24),
                    newEnd: from24h(sessForm.end24),
                    therapistId: sessForm.therapist,
                    room: sessForm.room,
                  });
                  setSessEdit(null);
                  toast('Session updated');
                } catch (err) {
                  toast.error(getApiErrorMessage(err, 'Unable to update session'));
                } finally {
                  setSessBusy(false);
                }
              }}
            >
              {sessBusy ? 'Saving…' : 'Save change'}
            </Button>
          </>
        }
      >
        {sessForm && (
          <Section title="Update session">
            <Input label="Date" type="date" value={sessForm.date} onChange={(e) => setSessForm((f) => ({ ...f, date: e.target.value }))} />
            <Input label="Start time" type="time" value={sessForm.start24} onChange={(e) => setSessForm((f) => ({ ...f, start24: e.target.value }))} />
            <Input label="End time" type="time" value={sessForm.end24} onChange={(e) => setSessForm((f) => ({ ...f, end24: e.target.value }))} />
            <SearchSelect label="Teacher / Therapist" value={sessForm.therapist} onChange={(v) => setSessForm((f) => ({ ...f, therapist: v }))} options={therapists.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))} />
            <SearchSelect label="Room" value={sessForm.room} onChange={(v) => setSessForm((f) => ({ ...f, room: v }))} options={rooms.map((r) => ({ value: r.name, label: r.name, sub: r.type }))} />
          </Section>
        )}
      </Modal>

      <RecordFeeModal
        open={!!recordFeeTarget}
        onClose={() => setRecordFeeTarget(null)}
        fee={recordFeeTarget}
        student={x}
        onOpenReceipt={openReceiptPdf}
      />
      <DuplicateSessionModal
        open={!!dupSource}
        onClose={() => setDupSource(null)}
        initialSession={dupSource}
        students={students}
        therapists={therapists}
        specialities={specialities}
        rooms={rooms}
        timetables={timetables}
        holidays={holidays}
        scheduleSessions={scheduleSessions}
        onSuccess={(msg) => toast(msg)}
      />

      <Modal
        open={bulkEditOpen}
        onClose={() => !sessBusy && setBulkEditOpen(false)}
        title={`Bulk edit ${selectedSessKeys.length} selected session${selectedSessKeys.length === 1 ? '' : 's'}`}
        width="md"
        footer={
          <>
            <Button size="sm" block={false} variant="outline" disabled={sessBusy} onClick={() => setBulkEditOpen(false)}>Cancel</Button>
            <Button
              size="sm"
              block={false}
              disabled={sessBusy || (!bulkForm.start24 && !bulkForm.end24 && !bulkForm.therapist && !bulkForm.room)}
              onClick={async () => {
                const selectedSet = new Set(selectedSessKeys);
                const targets = expandedSessions.filter((z) => selectedSet.has(sessRowKey(z)));
                if (!targets.length) return;
                setSessBusy(true);
                try {
                  const seenIds = new Set();
                  for (const z of targets) {
                    if (z.id && seenIds.has(z.id)) continue;
                    if (z.id) seenIds.add(z.id);
                    await updateSessionSlot({
                      id: z.id,
                      childId: x.id,
                      day: z.day,
                      date: z.sessionDate || z.validFrom,
                      oldStart: z.start,
                      newDate: z.sessionDate || z.validFrom,
                      newStart: bulkForm.start24 ? from24h(bulkForm.start24) : z.start,
                      newEnd: bulkForm.end24 ? from24h(bulkForm.end24) : z.end,
                      therapistId: bulkForm.therapist || z.therapist,
                      room: bulkForm.room || z.room,
                    });
                  }
                  setBulkEditOpen(false);
                  setSelectedSessKeys([]);
                  toast(`Updated ${targets.length} selected session${targets.length === 1 ? '' : 's'}`);
                } catch (err) {
                  toast.error(getApiErrorMessage(err, 'Unable to update selected sessions'));
                } finally {
                  setSessBusy(false);
                }
              }}
            >
              {sessBusy ? 'Applying…' : 'Apply to selected'}
            </Button>
          </>
        }
      >
        <Section title="Leave any field blank to keep its existing value">
          <Input label="Start time" type="time" value={bulkForm.start24} onChange={(e) => setBulkForm((f) => ({ ...f, start24: e.target.value }))} />
          <Input label="End time" type="time" value={bulkForm.end24} onChange={(e) => setBulkForm((f) => ({ ...f, end24: e.target.value }))} />
          <SearchSelect label="Teacher / Therapist" value={bulkForm.therapist} onChange={(v) => setBulkForm((f) => ({ ...f, therapist: v }))} placeholder="Keep existing" options={therapists.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))} />
          <SearchSelect label="Room" value={bulkForm.room} onChange={(v) => setBulkForm((f) => ({ ...f, room: v }))} placeholder="Keep existing" options={rooms.map((r) => ({ value: r.name, label: r.name, sub: r.type }))} />
        </Section>
      </Modal>
    </>
  );
}
