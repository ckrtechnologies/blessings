import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import { IconAlertTriangle, IconArrowLeft, IconCheck, IconEdit, IconFileTypePdf, IconTrash } from '@tabler/icons-react';
import { Avatar, Badge, Button, Input, Modal, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import DataTable from '@shared/web/DataTable';
import PageHeader from '@shared/web/PageHeader';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import Tabs from '@shared/web/Tabs';
import {
  useDeleteStudentMutation,
  useGetFeeSlabsQuery,
  useGetStudentAttendanceQuery,
  useGetStudentLedgerQuery,
  useGetStudentQuery,
  useGetTimetableQuery,
  useUpdateStudentMutation,
} from '../../../store/adminApi';
import { openReceiptPdf } from '../../finance/utils/openReceiptPdf';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-06', title: 'Student 360', path: 'student', section: 'Students', navId: 'A-05', states: ['default'] };

const toRs = (paise) => Math.round(Number(paise || 0) / 100);
const toIso = (val) => {
  if (!val) return '';
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dt = val instanceof Date ? val : new Date(str);
  return Number.isNaN(dt.getTime()) ? str.slice(0, 10) : dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

export default function A06Student360() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const accessToken = useSelector((st) => st.auth.accessToken);
  const [tab, setTab] = useState('overview');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmWord, setConfirmWord] = useState('');
  const [planOpen, setPlanOpen] = useState(false);
  const [editDiscountRs, setEditDiscountRs] = useState('0');
  const [studentStatus, setStudentStatus] = useState('active');

  const stQ = useGetStudentQuery({ id, view: 'full' }, { skip: !id });
  const [deleteStudent, { isLoading: deleting }] = useDeleteStudentMutation();
  const [updateStudent, { isLoading: savingPlan }] = useUpdateStudentMutation();
  const ledgerQ = useGetStudentLedgerQuery(id, { skip: !id });
  const attQ = useGetStudentAttendanceQuery(id, { skip: !id });
  const ttQ = useGetTimetableQuery({ studentId: id, from: '2020-01-01', to: '2099-12-31' }, { skip: !id });
  const slabsQ = useGetFeeSlabsQuery();

  const st = stQ.data || {};
  const slabs = Array.isArray(slabsQ.data) ? slabsQ.data : slabsQ.data?.items || [];
  const hoursPerDay = st.plan?.hoursPerDay ?? st.hoursPerDay ?? 1;
  const slabMatch = slabs.find((sl) => Number(sl.hours) === Number(hoursPerDay));
  const slabRs = slabMatch ? toRs(slabMatch.monthlyPaise) : 0;
  const discountRs = toRs(st.plan?.discountPaise ?? st.discountPaise);
  const netMonthlyRs = Math.max(0, slabRs - discountRs);
  const parentName = st.parent?.name || st.parentName || '—';
  const parentMobile = st.parent?.mobile || st.parentMobile || '—';
  const parentEmail = st.parent?.email || st.parentEmail || '—';
  const parentRelation = st.parent?.relation || st.parentRelation || 'Parent';

  const feeRows = useMemo(() => {
    const fees = ledgerQ.data?.fees || [];
    const payByFee = new Map();
    for (const p of ledgerQ.data?.payments || []) {
      if (!payByFee.has(p.feeId)) payByFee.set(p.feeId, p);
    }
    return fees.map((f) => {
      const pay = payByFee.get(f.id);
      const net = toRs(f.amountPaise);
      const paid = toRs(f.paidPaise);
      const ym = toIso(f.month).slice(0, 7);
      return {
        id: f.id,
        monthYm: ym,
        dueDate: toIso(f.dueOn),
        prorataNote: f.prorataNote || '',
        net,
        paid,
        balance: Math.max(0, net - paid),
        method: pay?.source ? String(pay.source).replace(/_/g, ' ').toUpperCase() : '—',
        ref: pay?.ref || '—',
        paidOn: pay?.receivedOn ? toIso(pay.receivedOn) : '',
        recordedByName: pay?.recordedByName || '—',
        receiptNo: pay?.receiptNo || '',
        receiptId: pay?.receiptId || '',
        status: String(f.displayStatus || f.status || 'due').replace(/_/g, ' '),
      };
    });
  }, [ledgerQ.data]);

  const receiptRows = useMemo(() => {
    const feeMonthById = new Map((ledgerQ.data?.fees || []).map((f) => [f.id, toIso(f.month).slice(0, 7)]));
    return (ledgerQ.data?.payments || []).map((p) => ({
      id: p.id,
      receiptId: p.receiptId,
      receiptNo: p.receiptNo || '—',
      monthYm: feeMonthById.get(p.feeId) || '',
      amountRs: toRs(p.amountPaise),
      source: p.source ? String(p.source).replace(/_/g, ' ').toUpperCase() : '—',
      ref: p.ref || '—',
      receivedOn: p.receivedOn ? toIso(p.receivedOn) : '',
      recordedByName: p.recordedByName || '—',
    }));
  }, [ledgerQ.data]);

  const attRows = useMemo(() => {
    const list = Array.isArray(attQ.data) ? attQ.data : attQ.data?.items || [];
    return list;
  }, [attQ.data]);

  const ttRows = useMemo(() => {
    const list = Array.isArray(ttQ.data) ? ttQ.data : ttQ.data?.items || [];
    return list;
  }, [ttQ.data]);

  return (
    <StateView q={stQ} rows={6}>
      {() => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '1 1 0%', minHeight: 0 }}>
          <PageHeader
            root="Admin"
            crumbs={['Students', st.name || 'Student']}
            leading={<Avatar id={st.avatarUrl || st.id} name={st.name} size="xl" ring />}
            desc={`${st.admissionNo || ''} · ${st.hoursPerDay || 1} hrs/day · since ${formatDate(st.joinedOn)}`}
            actions={
              <span className={s.btnRow}>
                <Button size="sm" block={false} variant="outline" onClick={() => go('students')}>
                  <IconArrowLeft size={15} />Back
                </Button>
                <Button
                  size="sm"
                  block={false}
                  variant="outline"
                  onClick={() => {
                    setEditDiscountRs(String(discountRs));
                    setStudentStatus(st.status || 'active');
                    setPlanOpen(true);
                  }}
                >
                  <IconEdit size={15} />Discount &amp; Status
                </Button>
                <Button size="sm" block={false} variant="danger" onClick={() => { setConfirmWord(''); setDeleteOpen(true); }}>
                  <IconTrash size={15} />Delete
                </Button>
              </span>
            }
          />

          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'overview', label: 'Overview & Health' },
              { value: 'intake', label: 'Intake & Profile' },
              { value: 'fees', label: `Fee ledger (${feeRows.length})` },
              { value: 'receipts', label: `Receipts (${receiptRows.length})` },
              { value: 'schedule', label: `Schedule (${ttRows.length})` },
              { value: 'attendance', label: `Attendance (${attRows.length})` },
            ]}
          />

          {tab === 'overview' && (
            <div className={s.half}>
              <div className={s.panel}>
                <h3 className={s.pTitle}><span>Plan &amp; Enrolments</span><Badge tone={st.status === 'active' ? 'success' : 'neutral'}>{st.status}</Badge></h3>
                <div className={s.kv}>Admission No<b>{st.admissionNo}</b></div>
                <div className={s.kv}>Joined On<b>{formatDate(st.joinedOn)}</b></div>
                <div className={s.kv}>Hours / Day<b>{hoursPerDay} hrs/day ({formatINR(slabRs)}/mo)</b></div>
                <div className={s.kv}>Admin Discount<b>{formatINR(discountRs)}</b></div>
                <div className={s.kv}>Net Monthly Fee<b>{formatINR(netMonthlyRs)}/mo</b></div>
                {(st.enrolments || []).map((e, i) => (
                  <div key={`${e.therapyTypeId}-${i}`} className={s.kv}>{e.therapyName || 'Therapy'}<b>{e.therapistName || 'Unassigned'}</b></div>
                ))}
              </div>
              <div className={s.panel}>
                <h3 className={s.pTitle}>Parent &amp; Health</h3>
                <div className={s.kv}>Parent ({parentRelation})<b>{parentName}</b></div>
                <div className={s.kv}>Mobile<b>{parentMobile}</b></div>
                <div className={s.kv}>Email<b>{parentEmail}</b></div>
                <div className={s.kv}>Address<b>{st.address || '—'}</b></div>
                <div className={s.kv}>Diagnosis<b>{st.intake?.diagnosis || '—'}</b></div>
                <div className={s.kv}>Medicines<b>{st.intake?.medicines || '—'}</b></div>
              </div>
            </div>
          )}

          {tab === 'intake' && (() => {
            const ind = st.intake || {};
            const father = ind.father || {};
            const mother = ind.mother || {};
            const issues = Array.isArray(ind.issues) ? ind.issues : [];
            const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/api\/v1\/?$/, '');
            const reportHref = ind.reportUrl ? (ind.reportUrl.startsWith('http') ? ind.reportUrl : `${apiOrigin}${ind.reportUrl}`) : '';
            const fmtParent = (p, fallbackName, fallbackContact) => {
              const nm = p.name || fallbackName;
              const mob = p.mobile || p.phone || fallbackContact;
              const parts = [nm, p.age ? `${p.age} yrs` : '', p.occupation || p.occ, p.place, mob].filter(Boolean);
              return parts.length ? parts.join(' · ') : '—';
            };
            return (
              <div className={s.half}>
                <div className={s.panel}>
                  <h3 className={s.pTitle}>
                    <span>1. Child &amp; Health Intake</span>
                    <Badge>View only</Badge>
                  </h3>
                  <div className={s.kv}>Child Name<b>{ind.childName || st.name || '—'}</b></div>
                  <div className={s.kv}>Gender<b>{st.gender || '—'}</b></div>
                  <div className={s.kv}>Date of Birth<b>{formatDate(st.dob)}</b></div>
                  <div className={s.kv}>Place / Address<b>{ind.place || st.address || '—'}</b></div>
                  <div className={s.kv}>Weight / Height<b>{ind.weightKg ? `${ind.weightKg} kg` : '—'} / {ind.heightCm ? `${ind.heightCm} cm` : '—'}</b></div>
                  <div className={s.kv}>Child Aadhaar (last 4)<b>{ind.childAadhaarLast4 || ind.aadhaarLast4 || '—'}</b></div>
                  <div className={s.kv}>Diagnosis<b>{ind.diagnosis || '—'}</b></div>
                  <div className={s.kv}>Medicines<b>{ind.medicines || '—'}</b></div>
                  <div className={s.kv}>Food Allergy Details<b>{ind.foodAllergyDetails || '—'}</b></div>
                  <div className={s.kv}>
                    Reported Conditions
                    <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {issues.length ? issues.map((c) => <Badge key={c} tone={['Fits', 'Seizures', 'Food Allergy'].includes(c) ? 'danger' : 'brand'}>{c}</Badge>) : 'None reported'}
                    </span>
                  </div>
                  <div className={s.kv}>
                    Diagnosis Report
                    <b>{reportHref ? <a href={reportHref} target="_blank" rel="noreferrer" style={{ color: '#065f46', textDecoration: 'underline' }}>View PDF / Image</a> : '—'}</b>
                  </div>
                </div>

                <div className={s.panel}>
                  <h3 className={s.pTitle}>
                    <span>2. Parents &amp; Declaration</span>
                    <Badge>{ind.method === 'paper' ? 'Filled on paper' : ind.method === 'online' ? 'Submitted online' : 'Recorded'}</Badge>
                  </h3>
                  <div className={s.kv}>Father<b>{fmtParent(father, ind.fatherName, ind.fatherContact)}</b></div>
                  <div className={s.kv}>Father Aadhaar (last 4)<b>{father.aadhaarLast4 || father.aadhaar || '—'}</b></div>
                  <div className={s.kv}>Mother<b>{fmtParent(mother, ind.motherName, ind.motherContact)}</b></div>
                  <div className={s.kv}>Mother Aadhaar (last 4)<b>{mother.aadhaarLast4 || mother.aadhaar || '—'}</b></div>
                  <div className={s.kv}>Primary Login ({parentRelation})<b>{parentName} · {parentMobile}</b></div>
                  <div className={s.kv}>Email<b>{parentEmail}</b></div>
                </div>
              </div>
            );
          })()}

          {tab === 'fees' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '1 1 0%', minHeight: 0 }}>
              <div className={s.panel} style={{ flex: 'none', padding: '10px 16px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                  <span><small className={s.muted}>Plan</small> <b>{st.hoursPerDay} hrs/day</b></span>
                  <span><small className={s.muted}>Slab</small> <b>{formatINR(slabRs)}/mo</b></span>
                  <span><small className={s.muted}>Discount</small> <b>{formatINR(discountRs)}</b></span>
                  <span><small className={s.muted}>Net Monthly</small> <b>{formatINR(netMonthlyRs)}</b></span>
                  <span><small className={s.muted}>Outstanding</small> <b style={{ color: 'var(--color-error)' }}>{formatINR(toRs(ledgerQ.data?.balancePaise))}</b></span>
                </div>
              </div>
              <DataTable
                q={ledgerQ}
                rows={feeRows}
                title={`Fee Ledger (${feeRows.length})`}
                columns={[
                  { key: 'monthYm', label: 'Month', sortValue: (f) => f.monthYm, render: (f) => <span><b>{monthLabel(f.monthYm)}</b>{f.prorataNote ? <span className={s.muted}> · {f.prorataNote}</span> : null}</span> },
                  { key: 'dueDate', label: 'Due Date', render: (f) => formatDate(f.dueDate) },
                  { key: 'net', label: 'Net Fee', num: true, render: (f) => formatINR(f.net) },
                  { key: 'paid', label: 'Paid', num: true, render: (f) => formatINR(f.paid) },
                  { key: 'balance', label: 'Balance', num: true, render: (f) => <b>{f.balance ? formatINR(f.balance) : 'Nil'}</b> },
                  { key: 'method', label: 'Mode', render: (f) => f.method },
                  { key: 'recordedByName', label: 'Recorded By', render: (f) => f.recordedByName },
                  { key: 'receiptNo', label: 'Receipt', render: (f) => f.receiptId ? <Button size="xs" block={false} variant="outline" onClick={() => openReceiptPdf(accessToken, f.receiptId, f.receiptNo, toast)}>{f.receiptNo}</Button> : '—' },
                  { key: 'status', label: 'Status', render: (f) => <Badge>{f.status}</Badge> },
                ]}
                onExportCsv={() => { exportExcel(`${st.admissionNo}-ledger.csv`, ['Month', 'Due', 'Net', 'Paid', 'Balance', 'Status'], feeRows.map((f) => [monthLabel(f.monthYm), f.dueDate, f.net, f.paid, f.balance, f.status])); }}
                onExportPdf={() => { exportPdf(`${st.name} — Fee Ledger`, ['Month', 'Due', 'Net', 'Paid', 'Balance', 'Status'], feeRows.map((f) => [monthLabel(f.monthYm), f.dueDate, f.net, f.paid, f.balance, f.status])); }}
              />
            </div>
          )}

          {tab === 'receipts' && (
            <DataTable
              q={ledgerQ}
              rows={receiptRows}
              title={`Receipts (${receiptRows.length})`}
              columns={[
                { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
                { key: 'receiptNo', label: 'Receipt No', render: (r) => <b>{r.receiptNo}</b> },
                { key: 'monthYm', label: 'Month', render: (r) => monthLabel(r.monthYm) },
                { key: 'amountRs', label: 'Amount', num: true, render: (r) => <b style={{ color: 'var(--color-success)' }}>{formatINR(r.amountRs)}</b> },
                { key: 'source', label: 'Mode', render: (r) => <Badge>{r.source}</Badge> },
                { key: 'ref', label: 'Ref / UTR', render: (r) => r.ref },
                { key: 'recordedByName', label: 'Recorded By', render: (r) => r.recordedByName },
                { key: 'receivedOn', label: 'Date', render: (r) => formatDate(r.receivedOn) },
                {
                  key: 'pdf',
                  label: 'Action',
                  sort: false,
                  render: (r) => r.receiptId ? <Button size="xs" block={false} onClick={() => openReceiptPdf(accessToken, r.receiptId, r.receiptNo, toast)}><IconFileTypePdf size={13} />Receipt</Button> : '—',
                },
              ]}
            />
          )}

          {tab === 'schedule' && (
            <DataTable
              q={ttQ}
              rows={ttRows}
              title={`Booked Sessions (${ttRows.length})`}
              columns={[
                {
                  key: 'sessionDate',
                  label: 'Day / Valid Range',
                  render: (r) => {
                    const explicit = toIso(r.sessionDate || r.date);
                    if (explicit) return formatDate(explicit);
                    const days = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                    const day = days[Number(r.weekday)] || '—';
                    const vf = toIso(r.validFrom);
                    const vt = toIso(r.validTo);
                    return `${day}${vf ? ` · ${formatDate(vf)}` : ''}${vt ? ` – ${formatDate(vt)}` : ''}`;
                  },
                },
                { key: 'startAt', label: 'Time', render: (r) => `${String(r.startAt || '').slice(0, 5)} – ${String(r.endAt || '').slice(0, 5)}` },
                { key: 'therapyName', label: 'Therapy', render: (r) => r.therapyName || '—' },
                { key: 'therapistName', label: 'Teacher', render: (r) => r.therapistName || '—' },
                { key: 'roomName', label: 'Room', render: (r) => r.roomName || r.room || '—' },
              ]}
            />
          )}

          {tab === 'attendance' && (
            <DataTable
              q={attQ}
              rows={attRows}
              title={`Attendance Logs (${attRows.length})`}
              columns={[
                { key: 'sessionDate', label: 'Date', render: (r) => formatDate(toIso(r.sessionDate)) },
                { key: 'therapyName', label: 'Therapy', render: (r) => r.therapyName || '—' },
                { key: 'therapistName', label: 'Teacher', render: (r) => r.therapistName || '—' },
                { key: 'mark', label: 'Status', render: (r) => <Badge>{r.mark || '—'}</Badge> },
                { key: 'note', label: 'Note', render: (r) => r.note || '—' },
              ]}
            />
          )}

          <Modal open={planOpen} onClose={() => !savingPlan && setPlanOpen(false)} title={`Discount & Status · ${st.name}`} size="sm">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Input
                label="Admin Monthly Discount (₹)"
                type="number"
                min="0"
                step="1"
                value={editDiscountRs}
                onChange={(e) => setEditDiscountRs(e.target.value)}
              />
              <SearchSelect
                label="Student Status"
                value={studentStatus}
                onChange={setStudentStatus}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'paused', label: 'Paused' },
                  { value: 'discharged', label: 'Discharged' },
                ]}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <Button size="sm" block={false} variant="outline" disabled={savingPlan} onClick={() => setPlanOpen(false)}>Cancel</Button>
                <Button
                  size="sm"
                  block={false}
                  loading={savingPlan}
                  disabled={savingPlan}
                  onClick={async () => {
                    try {
                      await updateStudent({
                        id: st.id,
                        discountPaise: Math.max(0, Math.round(Number(editDiscountRs || 0) * 100)),
                        status: studentStatus,
                      }).unwrap();
                      toast('Updated discount & status');
                      setPlanOpen(false);
                    } catch (err) {
                      toast.error(getApiErrorMessage(err, 'Unable to update student'));
                    }
                  }}
                >
                  <IconCheck size={14} />Save
                </Button>
              </div>
            </div>
          </Modal>

          <Modal open={deleteOpen} onClose={() => !deleting && setDeleteOpen(false)} title="Permanently Delete Student" size="sm">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 10, padding: '12px 14px', borderRadius: 10, background: 'var(--color-error-bg)', color: 'var(--color-error)', border: '1px solid #fecaca' }}>
                <IconAlertTriangle size={20} style={{ flex: 'none', marginTop: 2 }} />
                <div style={{ fontSize: 13, lineHeight: 1.45 }}>
                  <b>Warning — Irreversible Action:</b> Permanently deleting <b>{st.name}</b> ({st.admissionNo}) will remove their enrolments, timetable sessions, attendance logs, fee invoices, <b>recorded payments, and issued receipts</b>.
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                If you only want to stop future billing while keeping records, set status to <b>Discharged</b> in Edit Student instead.
              </div>
              <Input
                label='Type DELETE to confirm'
                placeholder="DELETE"
                value={confirmWord}
                onChange={(e) => setConfirmWord(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <Button size="sm" block={false} variant="outline" disabled={deleting} onClick={() => setDeleteOpen(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  block={false}
                  variant="danger"
                  loading={deleting}
                  disabled={deleting || confirmWord.trim().toUpperCase() !== 'DELETE'}
                  onClick={async () => {
                    try {
                      await deleteStudent(st.id).unwrap();
                      toast(`Permanently deleted ${st.name}`);
                      setDeleteOpen(false);
                      go('students');
                    } catch (err) {
                      toast.error(getApiErrorMessage(err, 'Unable to delete student'));
                    }
                  }}
                >
                  <IconTrash size={14} />Delete Permanently
                </Button>
              </div>
            </div>
          </Modal>
        </div>
      )}
    </StateView>
  );
}
