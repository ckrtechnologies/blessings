import { useMemo, useState } from 'react';
import { IconCalendarCheck, IconCheck, IconLogin, IconSearch, IconUserX } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, StatCard } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-12', title: 'Attendance Report', path: 'attendance', section: 'Sessions', states: ['default', 'loading', 'empty'] };

const formatElapsed = (ms) => {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  const totalMin = Math.floor(ms / 60000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
};

export default function A12AttendanceReport() {
  const go = useGo();
  const toast = useToast();
  const { students, therapists, attendanceLogs } = useProtoStore();

  const [studentId, setStudentId] = useState('all');
  const [teacherId, setTeacherId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [term, setTerm] = useState('');

  const therapistById = (id) => therapists.find((t) => t.id === id) || { id, name: 'Teacher' };

  const enriched = useMemo(() => {
    return (attendanceLogs || []).map((l) => {
      const st = students.find((x) => x.id === l.studentId) || { id: l.studentId, name: 'Student', adm: '—' };
      const th = therapistById(l.therapistId);
      const duration = l.checkInMs && l.checkOutMs ? formatElapsed(l.checkOutMs - l.checkInMs) : (l.status === 'Absent' ? '0h 00m' : 'Active');
      return { ...l, st, th, duration };
    }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.checkInMs || 0) - (a.checkInMs || 0));
  }, [attendanceLogs, students, therapists]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((r) => {
      if (dateFilter && r.date !== dateFilter) return false;
      if (studentId !== 'all' && r.studentId !== studentId) return false;
      if (teacherId !== 'all' && r.therapistId !== teacherId) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (term && !(r.st.name + r.th.name + (r.date || '')).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, dateFilter, studentId, teacherId, statusFilter, term]);

  const exportHeaders = ['S.No', 'Date', 'Student', 'Teacher', 'Scheduled', 'Check In', 'Check Out', 'Logged Time', 'Status'];
  const exportRows = rows.map((r, i) => [i + 1, r.date ? formatDate(r.date) : '—', r.st.name, r.th.name, `${r.scheduledStart}–${r.scheduledEnd}`, r.checkInAt || '—', r.checkOutAt || '—', r.duration, r.status]);
  const onCsv = () => { exportExcel('blessings-admin-attendance.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} attendance rows to CSV`); };
  const onPdf = () => { if (!exportPdf('Student Attendance Report', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'date', label: 'Date', sortValue: (r) => r.date || '', render: (r) => <b>{r.date ? formatDate(r.date) : '—'}</b> },
    { key: 'student', label: 'Student', sortValue: (r) => r.st.name, render: (r) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={r.st.avatar || r.studentId} name={r.st.name} size="xs" /><b>{r.st.name}</b></span> },
    { key: 'teacher', label: 'Teacher', sortValue: (r) => r.th.name, render: (r) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={r.th.avatar || r.therapistId} name={r.th.name} role="teacher" size="xs" /><span>{r.th.name}</span></span> },
    { key: 'time', label: 'Scheduled', render: (r) => `${r.scheduledStart}–${r.scheduledEnd}` },
    { key: 'inout', label: 'Check In / Out', render: (r) => r.checkInAt ? <span><span className={p.yes}>{r.checkInAt}</span>{r.checkOutAt ? <> → <b>{r.checkOutAt}</b></> : ''}</span> : '—' },
    { key: 'duration', label: 'Logged Time', render: (r) => <b>{r.duration}</b> },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
  ];

  const activeFilters = (dateFilter ? 1 : 0) + (studentId !== 'all' ? 1 : 0) + (teacherId !== 'all' ? 1 : 0) + (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader title="Attendance Report" desc="Complete student check-in, check-out, and delivered therapy hours marked by teachers." />
      <div className={p.kpis}>
        <StatCard icon={IconCalendarCheck} label="Total Logs" value={enriched.length} trend="All marked sessions" />
        <StatCard icon={IconLogin} tone="info" label="Checked In" value={enriched.filter((r) => r.status === 'Checked In').length} trend="Currently in session" />
        <StatCard icon={IconCheck} tone="accent" label="Present" value={enriched.filter((r) => r.status === 'Present').length} trend="Completed" />
        <StatCard icon={IconUserX} tone="error" label="Absent" value={enriched.filter((r) => r.status === 'Absent').length} trend="Missed sessions" />
      </div>
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(r) => go(`student/${r.studentId}`)}
        empty="No attendance records yet"
        emptyText="Check-in and check-out logs marked by teachers will appear here."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search student or teacher…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          <input className={p.select} type="date" aria-label="Filter date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
          {dateFilter && <Button size="sm" block={false} variant="ghost" onClick={() => setDateFilter('')}>Clear</Button>}
          <SearchSelect compact allowAll allLabel="All Students" value={studentId} onChange={setStudentId} options={students.map((st) => ({ value: st.id, label: st.name }))} />
          <SearchSelect compact allowAll allLabel="All Teachers" value={teacherId} onChange={setTeacherId} options={therapists.map((t) => ({ value: t.id, label: t.name }))} />
          {['All', 'Checked In', 'Present', 'Absent'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />
    </>
  );
}
