import { useMemo, useState } from 'react';
import { IconEye, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-11', title: 'Ledger', path: 'ledger', section: 'Fees', states: ['default', 'loading', 'empty'] };
const METHODS = ['Online Gateway', 'UPI QR', 'Cash', 'Cheque', 'Bank Transfer'].map((m) => ({ value: m, label: m }));

export default function FD11FeeLedger() {
  const go = useGo();
  const toast = useToast();
  const { students, timetables, therapists, specialities, fees } = useProtoStore();
  const [studentId, setStudentId] = useState('all');
  const [method, setMethod] = useState('all');
  const [status, setStatus] = useState('All');
  const [term, setTerm] = useState('');

  const enriched = useMemo(() => {
    const rowsOut = [];
    Object.entries(timetables || {}).forEach(([sId, days]) => {
      const st = students.find((s) => s.id === sId) || { id: sId, name: 'Student', adm: '—', parent: '—', phone: '—' };
      (days || []).forEach((dd) => {
        (dd.sessions || []).forEach((sess) => {
          const month = (sess.date || '').slice(0, 7);
          const fee = fees.find((f) => f.studentId === sId && (!month || f.month === month)) || fees.find((f) => f.studentId === sId);
          const net = fee ? Math.max(0, fee.amount - (fee.discount || 0)) : 0;
          const balance = fee ? Math.max(0, net - (fee.paid || 0)) : 0;
          const therapyLabel = (specialities.find((sp) => sp.id === sess.therapy) || {}).name || sess.therapy || '—';
          const teacherLabel = (therapists.find((t) => t.id === sess.therapist) || {}).name || sess.therapist || '—';
          rowsOut.push({
            id: sess.id || `${sId}-${sess.date || dd.day}-${sess.start}`,
            studentId: sId,
            st,
            date: sess.date || '',
            day: sess.day || dd.day,
            start: sess.start,
            end: sess.end,
            hours: sess.hours || 1,
            room: sess.room || '—',
            therapyLabel,
            teacherLabel,
            net,
            balance,
            method: fee?.method || '—',
            receiptNo: fee?.receiptNo || '—',
            status: fee?.status || 'Due',
          });
        });
      });
    });
    return rowsOut.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.start || '').localeCompare(b.start || ''));
  }, [timetables, students, therapists, specialities, fees]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((r) => {
      if (studentId !== 'all' && r.studentId !== studentId) return false;
      if (method !== 'all' && r.method !== method) return false;
      if (status !== 'All' && r.status !== status) return false;
      if (term && !(r.st.name + r.st.adm + r.therapyLabel + r.teacherLabel + r.room + r.receiptNo).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, studentId, method, status, term]);

  const exportHeaders = ['Date', 'Student', 'Admission No', 'Therapy', 'Teacher', 'Time', 'Hours', 'Room', 'Monthly Fee', 'Balance', 'Payment Mode', 'Receipt', 'Status'];
  const exportRows = rows.map((r) => [r.date ? formatDate(r.date) : r.day, r.st.name, r.st.adm, r.therapyLabel, r.teacherLabel, `${r.start} – ${r.end}`, r.hours, r.room, r.net, r.balance, r.method, r.receiptNo, r.status]);
  const onCsv = () => { exportExcel('blessings-session-fee-ledger.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} ledger rows to CSV`); };
  const onPdf = () => { if (!exportPdf('Fee Ledger — Booked Sessions', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'date', label: 'Date', sortValue: (r) => r.date || '', render: (r) => <b>{r.date ? formatDate(r.date) : r.day}</b> },
    { key: 'student', label: 'Student', sortValue: (r) => r.st.name, render: (r) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={r.st.avatar || r.studentId} name={r.st.name} size="xs" /><span><b>{r.st.name}</b> <span className={p.muted}>({r.st.adm})</span></span></span> },
    { key: 'session', label: 'Therapy · Teacher', sortValue: (r) => r.therapyLabel, render: (r) => <span>{r.therapyLabel} <span className={p.muted}>· {r.teacherLabel}</span></span> },
    { key: 'time', label: 'Time', sortValue: (r) => r.start, render: (r) => <span>{r.start}–{r.end} <span className={p.muted}>({r.hours}h · {r.room})</span></span> },
    { key: 'balance', label: 'Plan Balance', num: true, sortValue: (r) => r.balance, render: (r) => <span className={r.balance > 0 ? p.money : p.yes}>{r.balance > 0 ? formatINR(r.balance) : 'Paid'}</span> },
    { key: 'method', label: 'Payment Mode', render: (r) => r.method && r.method !== '—' ? <Badge>{r.method}</Badge> : <span className={p.muted}>—</span> },
    { key: 'receiptNo', label: 'Receipt', render: (r) => r.receiptNo },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
  ];

  const activeFilters = (studentId !== 'all' ? 1 : 0) + (method !== 'all' ? 1 : 0) + (status !== 'All' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Ledger"
        desc="All booked sessions with date, therapy, teacher, plan balance, payment mode, and fee status. Payments are recorded by Super Admin."
        actions={<span className={d.ro}><IconEye size={14} />View only</span>}
      />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(r) => go(`student/${r.studentId}`)}
        empty="No booked sessions yet"
        emptyText="Book sessions from the Sessions calendar or Student 360 to see them in the fee ledger."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search student, therapy, teacher, receipt…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          <SearchSelect
            compact
            allowAll
            allLabel="All Students"
            value={studentId}
            onChange={setStudentId}
            options={students.map((s) => ({ value: s.id, label: `${s.name} · ${s.adm}`, sub: s.parent }))}
            searchPlaceholder="Filter student…"
          />
          <SearchSelect
            compact
            allowAll
            allLabel="All Modes"
            value={method}
            onChange={setMethod}
            options={METHODS}
            searchPlaceholder="Payment mode…"
          />
          {['All', 'Due', 'Part paid', 'Paid', 'Overdue'].map((x) => <Chip key={x} active={status === x} onClick={() => setStatus(x)}>{x}</Chip>)}
        </>}
      />
    </>
  );
}
