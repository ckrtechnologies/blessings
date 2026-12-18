import { useMemo, useState } from 'react';
import { IconSearch, IconEye, IconFileInvoice } from '@tabler/icons-react';
import { Avatar, Badge, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatINR, formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-06', title: 'Dues', path: 'dues', section: 'Fees', states: ['default', 'loading', 'empty', 'error'] };

export default function FD06Dues() {
  const go = useGo();
  const toast = useToast();
  const { students, timetables, therapists, specialities, fees } = useProtoStore();
  const [f, setF] = useState('All');
  const [term, setTerm] = useState('');

  const unpaid = useMemo(() => {
    const rowsOut = [];
    Object.entries(timetables || {}).forEach(([sId, days]) => {
      const st = students.find((s) => s.id === sId) || { id: sId, name: 'Student', adm: '—', parent: '—', phone: '—' };
      (days || []).forEach((dd) => {
        (dd.sessions || []).forEach((sess) => {
          const month = (sess.date || '').slice(0, 7);
          const fee = fees.find((fe) => fe.studentId === sId && (!month || fe.month === month)) || fees.find((fe) => fe.studentId === sId);
          if (!fee) return;
          const net = Math.max(0, fee.amount - (fee.discount || 0));
          const balance = Math.max(0, net - (fee.paid || 0));
          if (balance <= 0) return;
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
            dueDate: fee.dueDate,
            balance,
            status: fee.status || 'Due',
          });
        });
      });
    });
    return rowsOut.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.start || '').localeCompare(b.start || ''));
  }, [timetables, students, therapists, specialities, fees]);

  const q = useMockQuery(() => unpaid, [unpaid]);
  const rows = (q.data || []).filter((x) => (f === 'All' || x.status === f) && (x.st.name + x.st.parent + x.st.adm + x.therapyLabel + x.teacherLabel).toLowerCase().includes(term.toLowerCase()));

  const exportHeaders = ['Date', 'Student', 'Admission No', 'Parent', 'Phone', 'Therapy', 'Teacher', 'Time', 'Due Date', 'Plan Balance Due', 'Status'];
  const exportRows = rows.map((x) => [x.date ? formatDate(x.date) : x.day, x.st.name, x.st.adm, x.st.parent, x.st.phone, x.therapyLabel, x.teacherLabel, `${x.start}–${x.end}`, x.dueDate, x.balance, x.status]);
  const onCsv = () => { exportExcel('blessings-dues.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} dues to CSV`); };
  const onPdf = () => { if (!exportPdf('Pending Dues — Booked Sessions', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'date', label: 'Date', sortValue: (x) => x.date || '', render: (x) => <b>{x.date ? formatDate(x.date) : x.day}</b> },
    { key: 'name', label: 'Student', sortValue: (x) => x.st.name, render: (x) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={x.st.avatar || x.studentId} name={x.st.name} size="xs" /><span><b>{x.st.name}</b> <span className={p.muted}>({x.st.adm})</span></span></span> },
    { key: 'session', label: 'Therapy · Teacher', sortValue: (x) => x.therapyLabel, render: (x) => <span>{x.therapyLabel} <span className={p.muted}>· {x.teacherLabel}</span></span> },
    { key: 'time', label: 'Time', sortValue: (x) => x.start, render: (x) => `${x.start}–${x.end}` },
    { key: 'dueDate', label: 'Due Date', render: (x) => formatDate(x.dueDate) },
    { key: 'balance', label: 'Plan Balance', num: true, render: (x) => <span className={p.money}>{formatINR(x.balance)}</span> },
    { key: 'status', label: 'Status', render: (x) => <Badge>{x.status}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: () => <button type="button" className={[p.tblBtn, p.tblBtnSec].join(' ')} onClick={(ev) => { ev.stopPropagation(); go('ledger'); }}><IconFileInvoice size={14} />Ledger</button> },
  ];

  const activeFilters = (f !== 'All' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader title="Dues" desc="Pending or overdue booked sessions matching the Fee Ledger. Parents can pay in the Parent App or via Super Admin." actions={<span className={d.ro}><IconEye size={14} />View only</span>} />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(x) => go(`student/${x.studentId}`)}
        empty="No pending dues"
        emptyText="All booked sessions have settled fees."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search student, parent, therapy or teacher" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['All', 'Due', 'Part paid', 'Overdue'].map((x) => <Chip key={x} active={f === x} onClick={() => setF(x)}>{x}</Chip>)}
        </>}
      />
    </>
  );
}
