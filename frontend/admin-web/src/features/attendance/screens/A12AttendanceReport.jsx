import { useMemo, useState } from 'react';
import { IconSearch } from '@tabler/icons-react';
import { Badge } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import DataTable from '@shared/web/DataTable';
import { useGetAttendanceReportQuery } from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-12', title: 'Attendance Report', path: 'attendance', section: 'Students', states: ['default', 'loading', 'error'] };

export default function A12AttendanceReport() {
  const toast = useToast();
  const curMonth = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7);
  const [month, setMonth] = useState(curMonth);
  const [term, setTerm] = useState('');

  const repQ = useGetAttendanceReportQuery(month);

  const rows = useMemo(() => {
    const list = Array.isArray(repQ.data) ? repQ.data : repQ.data?.rows || repQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list.filter((r) => !q || `${r.studentName || r.name || ''} ${r.admissionNo || ''}`.toLowerCase().includes(q));
  }, [repQ.data, term]);

  const hdrs = ['S.No', 'Adm No', 'Student', 'Attended', 'Absent', 'Cancelled', 'Total Hours'];
  const rws = rows.map((r, i) => [
    i + 1,
    r.admissionNo || '—',
    r.studentName || r.name || '—',
    r.attendedSessions ?? r.attendedCount ?? r.attended ?? 0,
    r.absentSessions ?? r.absentCount ?? r.absent ?? 0,
    r.cancelledCount ?? r.cancelled ?? 0,
    Number(r.attendedHours ?? r.hours ?? 0),
  ]);

  return (
    <DataTable
      q={repQ}
      rows={rows}
      title={`Monthly Attendance Report (${rows.length})`}
      activeFilterCount={term.trim() ? 1 : 0}
      columns={[
        { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
        { key: 'admissionNo', label: 'Adm No', render: (r) => <b>{r.admissionNo || '—'}</b> },
        { key: 'studentName', label: 'Student', sortValue: (r) => r.studentName || r.name || '', render: (r) => <b>{r.studentName || r.name || '—'}</b> },
        { key: 'attended', label: 'Attended', num: true, render: (r) => <Badge tone="success">{r.attendedSessions ?? r.attendedCount ?? r.attended ?? 0}</Badge> },
        { key: 'absent', label: 'Absent', num: true, render: (r) => <Badge tone="danger">{r.absentSessions ?? r.absentCount ?? r.absent ?? 0}</Badge> },
        { key: 'cancelled', label: 'Cancelled', num: true, render: (r) => r.cancelledCount ?? r.cancelled ?? 0 },
        { key: 'hours', label: 'Hours Delivered', num: true, render: (r) => <b>{Number(r.attendedHours ?? r.hours ?? 0)} hrs</b> },
      ]}
      toolbar={
        <>
          <label className={s.search}>
            <IconSearch size={16} />
            <input placeholder="Search student or adm no…" value={term} onChange={(e) => setTerm(e.target.value)} />
          </label>
          <input className={s.select} type="month" aria-label="Select month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </>
      }
      empty="No attendance data for this month"
      emptyText="Session attendance records for the selected month will appear here."
      onExportCsv={() => { exportExcel(`blessings-attendance-${month}.csv`, hdrs, rws); toast('Exported attendance report to CSV'); }}
      onExportPdf={() => { if (!exportPdf(`Blessings — Attendance (${month})`, hdrs, rws)) toast.error('Allow popups to export PDF'); }}
    />
  );
}
