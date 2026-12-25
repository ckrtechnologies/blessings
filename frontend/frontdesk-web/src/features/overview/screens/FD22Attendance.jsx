import { useEffect, useMemo, useState } from 'react';
import { IconCalendarCheck, IconCheck, IconClock, IconEye, IconLogin, IconSearch, IconUserX } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import Tabs from '@shared/web/Tabs';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-22', title: 'Attendance', path: 'attendance', section: 'Overview', states: ['default', 'loading', 'empty'] };

const formatElapsed = (ms, withSeconds = false) => {
  if (!Number.isFinite(ms) || ms < 0) return '0m';
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (withSeconds) {
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}h ${pad(mins)}m ${pad(secs)}s` : `${pad(mins)}m ${pad(secs)}s`;
  }
  const decHrs = (ms / 3600000).toFixed(2);
  if (hrs > 0) return `${hrs}h ${mins}m (${decHrs} hrs)`;
  return `${mins}m (${decHrs} hrs)`;
};

export default function FD22Attendance() {
  const go = useGo();
  const toast = useToast();
  const { students, therapists, timetables, attendanceLogs } = useProtoStore();

  const [tab, setTab] = useState('daily');
  const [dateFilter, setDateFilter] = useState('');
  const [studentId, setStudentId] = useState('all');
  const [teacherId, setTeacherId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const therapistById = (id) => therapists.find((t) => t.id === id) || { id, name: 'Teacher' };

  const dailySessions = useMemo(() => {
    const out = [];
    Object.entries(timetables || {}).forEach(([sId, days]) => {
      const st = students.find((s) => s.id === sId);
      if (!st) return;
      (days || []).forEach((dd) => {
        (dd.sessions || []).forEach((sess) => {
          const sDate = sess.date || '';
          const sessionId = sess.id || `${sId}-${sDate || dd.day}-${sess.start}`;
          const log = attendanceLogs.find((l) => l.sessionId === sessionId && l.date === sDate);
          const th = therapistById(sess.therapist);
          out.push({
            id: `${sessionId}-${sDate}`,
            sessionId,
            studentId: sId,
            st,
            date: sDate,
            day: sess.day || dd.day,
            therapistId: sess.therapist,
            th,
            scheduledStart: sess.start,
            scheduledEnd: sess.end,
            hours: sess.hours || 1,
            checkInAt: log?.checkInAt || '—',
            checkInMs: log?.checkInMs || null,
            checkOutAt: log?.checkOutAt || '—',
            checkOutMs: log?.checkOutMs || null,
            status: log?.status || 'Pending',
          });
        });
      });
    });
    return out.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.scheduledStart || '').localeCompare(b.scheduledStart || ''));
  }, [timetables, students, therapists, attendanceLogs]);

  const historyRows = useMemo(() => {
    return (attendanceLogs || []).map((l) => {
      const st = students.find((s) => s.id === l.studentId) || { id: l.studentId, name: 'Student' };
      const th = therapistById(l.therapistId);
      return { ...l, st, th };
    }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.checkInMs || 0) - (a.checkInMs || 0));
  }, [attendanceLogs, students, therapists]);

  const activeSource = tab === 'daily' ? dailySessions : historyRows;
  const q = useMockQuery(() => activeSource, [activeSource]);

  const filtered = useMemo(() => {
    return (q.data || []).filter((r) => {
      if (dateFilter && r.date !== dateFilter) return false;
      if (studentId !== 'all' && r.studentId !== studentId) return false;
      if (teacherId !== 'all' && r.therapistId !== teacherId) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (term && !(r.st.name + r.th.name).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, dateFilter, studentId, teacherId, statusFilter, term]);

  const kpis = [
    { label: 'Booked Sessions', value: dailySessions.length, sub: 'Marked by teacher', icon: IconCalendarCheck, onClick: () => { setTab('daily'); setStatusFilter('All'); } },
    { label: 'Checked In', value: dailySessions.filter((r) => r.status === 'Checked In').length, sub: 'Live timer running', icon: IconLogin, onClick: () => { setTab('daily'); setStatusFilter('Checked In'); } },
    { label: 'Present / Done', value: dailySessions.filter((r) => r.status === 'Present').length, sub: 'Checked out', icon: IconCheck, onClick: () => { setTab('daily'); setStatusFilter('Present'); } },
    { label: 'Absent', value: dailySessions.filter((r) => r.status === 'Absent').length, sub: 'Marked absent', icon: IconUserX, onClick: () => { setTab('daily'); setStatusFilter('Absent'); } },
  ];

  const renderDuration = (r) => {
    if (r.status === 'Checked In' && r.checkInMs) {
      return (
        <span className={p.yes} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>
          <IconClock size={14} /> {formatElapsed(nowMs - r.checkInMs, true)}
        </span>
      );
    }
    if (r.status === 'Present' && r.checkInMs && r.checkOutMs) {
      return <b style={{ fontVariantNumeric: 'tabular-nums' }}>{formatElapsed(r.checkOutMs - r.checkInMs, false)}</b>;
    }
    if (r.status === 'Absent') return <span className={p.muted}>0 hrs</span>;
    return <span className={p.muted}>—</span>;
  };

  const exportHeaders = ['Date', 'Student', 'Teacher', 'Scheduled', 'Check In', 'Check Out', 'Logged Time', 'Status'];
  const exportRows = filtered.map((r) => [
    r.date ? formatDate(r.date) : r.day,
    r.st.name,
    r.th.name,
    `${r.scheduledStart}–${r.scheduledEnd}`,
    r.checkInAt || '—',
    r.checkOutAt || '—',
    r.checkInMs && r.checkOutMs ? formatElapsed(r.checkOutMs - r.checkInMs, false) : (r.status === 'Checked In' && r.checkInMs ? formatElapsed(nowMs - r.checkInMs, true) : '—'),
    r.status,
  ]);
  const onCsv = () => { exportExcel(`blessings-attendance-${tab}.csv`, exportHeaders, exportRows); toast(`Exported ${filtered.length} rows to CSV`); };
  const onPdf = () => { if (!exportPdf(tab === 'daily' ? 'Daily Attendance' : 'Attendance History', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'date', label: 'Date', sortValue: (r) => r.date || '', render: (r) => <b>{r.date ? formatDate(r.date) : r.day}</b> },
    { key: 'student', label: 'Student', sortValue: (r) => r.st.name, render: (r) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={r.st.avatar || r.studentId} name={r.st.name} size="xs" /><b>{r.st.name}</b></span> },
    { key: 'teacher', label: 'Teacher', sortValue: (r) => r.th.name, render: (r) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={r.th.avatar || r.therapistId} name={r.th.name} role="teacher" size="xs" /><span>{r.th.name}</span></span> },
    { key: 'time', label: 'Scheduled', sortValue: (r) => r.scheduledStart, render: (r) => `${r.scheduledStart}–${r.scheduledEnd}` },
    { key: 'inout', label: 'Check In / Out', render: (r) => (
      r.checkInAt && r.checkInAt !== '—'
        ? <span><span className={p.yes}>{r.checkInAt}</span>{r.checkOutAt && r.checkOutAt !== '—' ? <> → <b>{r.checkOutAt}</b></> : ''}</span>
        : <span className={p.muted}>—</span>
    ) },
    { key: 'duration', label: 'Logged Time', sort: false, render: renderDuration },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
  ];

  const activeFilters = (dateFilter ? 1 : 0) + (studentId !== 'all' ? 1 : 0) + (teacherId !== 'all' ? 1 : 0) + (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);
  const liveClock = new Date(nowMs).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

  return (
    <>
      <PageHeader
        title="Attendance"
        desc="View student check-in, check-out, and attendance history recorded by teachers."
        actions={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span className={d.ro} style={{ fontVariantNumeric: 'tabular-nums' }}><IconClock size={14} />{liveClock}</span><span className={d.ro}><IconEye size={14} />View only</span></span>}
      />

      <div className={d.kpiGrid}>
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button key={k.label} type="button" className={d.kpiCard} onClick={k.onClick}>
              <div className={d.kpiTop}><span>{k.label}</span><Icon size={18} /></div>
              <b className={d.kpiVal}>{k.value}</b>
              <small className={d.kpiSub}>{k.sub}</small>
            </button>
          );
        })}
      </div>

      <Tabs
        value={tab}
        onChange={(v) => { setTab(v); setStatusFilter('All'); }}
        tabs={[
          { value: 'daily', label: `Daily Attendance (${dailySessions.length})` },
          { value: 'history', label: `Attendance History (${historyRows.length})` },
        ]}
      />

      <DataTable
        q={q}
        columns={cols}
        rows={filtered}
        onRow={(r) => go(`student/${r.studentId}`)}
        empty={tab === 'daily' ? 'No booked sessions yet' : 'No attendance history yet'}
        emptyText={tab === 'daily' ? 'Book sessions from the Sessions calendar first.' : 'Attendance marked by teachers will appear here.'}
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search student or teacher…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          <input className={p.select} type="date" aria-label="Filter by date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} title="Filter by date" />
          {dateFilter && <Button size="sm" block={false} variant="ghost" onClick={() => setDateFilter('')}>All dates</Button>}
          <SearchSelect
            compact
            allowAll
            allLabel="All Students"
            value={studentId}
            onChange={setStudentId}
            options={students.map((st) => ({ value: st.id, label: st.name }))}
            searchPlaceholder="Filter student…"
          />
          <SearchSelect
            compact
            allowAll
            allLabel="All Teachers"
            value={teacherId}
            onChange={setTeacherId}
            options={therapists.map((t) => ({ value: t.id, label: t.name }))}
            searchPlaceholder="Filter teacher…"
          />
          {(tab === 'daily' ? ['All', 'Pending', 'Checked In', 'Present', 'Absent'] : ['All', 'Checked In', 'Present', 'Absent']).map((x) => (
            <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>
          ))}
        </>}
      />
    </>
  );
}
