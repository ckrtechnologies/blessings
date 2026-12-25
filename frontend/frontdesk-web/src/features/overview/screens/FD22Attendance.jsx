import { useMemo, useState } from 'react';
import { IconCalendarCheck, IconCheck, IconClock, IconEye, IconSearch, IconUserX, IconBan } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { useGetAttendanceListQuery } from '../../../store/deskApi';
import { toMin } from '../../../data/content';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import Tabs from '@shared/web/Tabs';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-22', title: 'Attendance', path: 'attendance', section: 'Overview', states: ['default', 'loading', 'empty'] };

const DAY_ORDER = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

const toIstIso = (val) => {
  if (!val) return '';
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dt = new Date(val);
  return Number.isNaN(dt.getTime()) ? str.slice(0, 10) : dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

const from24h = (hhmm) => {
  const [h0, m] = String(hhmm || '10:00').split(':').map(Number);
  const ap = h0 >= 12 ? 'pm' : 'am';
  const h = h0 % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
};

export default function FD22Attendance() {
  const go = useGo();
  const toast = useToast();
  const { students, therapists, specialities, timetables } = useProtoStore();
  const { data: attendanceRaw, isLoading: attLoading, isError: attError } = useGetAttendanceListQuery({});

  const [tab, setTab] = useState('daily');
  const [dateFilter, setDateFilter] = useState('');
  const [studentId, setStudentId] = useState('all');
  const [teacherId, setTeacherId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');

  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const therapistById = (id) => therapists.find((t) => t.id === id) || { id, name: 'Teacher' };
  const therapyName = (id) => specialities.find((sp) => sp.id === id || sp.name === id)?.name || id || '—';

  const attList = useMemo(
    () => (Array.isArray(attendanceRaw) ? attendanceRaw : attendanceRaw?.items || []),
    [attendanceRaw]
  );

  const markedMap = useMemo(() => {
    const map = new Map();
    for (const a of attList) {
      const dIso = toIstIso(a.sessionDate);
      map.set(`${a.slotId || ''}|${dIso}`, a);
    }
    return map;
  }, [attList]);

  const dailySessions = useMemo(() => {
    const out = [];
    Object.entries(timetables || {}).forEach(([sId, days]) => {
      const st = students.find((s) => s.id === sId);
      if (!st) return;
      (days || []).forEach((dd) => {
        (dd.sessions || []).forEach((sess) => {
          const day = sess.day || dd.day;
          const hrs = sess.hours ?? Math.max(0.5, Math.round(((toMin(sess.end) - toMin(sess.start)) / 60) * 10) / 10);
          const dates = [];
          if (sess.date) {
            dates.push(sess.date);
          } else if (sess.validFrom && DAY_ORDER[day]) {
            const targetWd = DAY_ORDER[day];
            const startD = new Date(`${sess.validFrom}T12:00:00Z`);
            const maxEnd = sess.validTo
              ? new Date(`${sess.validTo}T12:00:00Z`)
              : new Date(startD.getTime() + 90 * 86400000);
            const cur = new Date(startD.getTime());
            let guard = 0;
            while (cur <= maxEnd && guard < 100) {
              guard += 1;
              const wd = cur.getUTCDay() === 0 ? 7 : cur.getUTCDay();
              if (wd === targetWd) dates.push(cur.toISOString().slice(0, 10));
              cur.setUTCDate(cur.getUTCDate() + 1);
            }
          } else {
            dates.push(sess.validFrom || '');
          }

          const th = therapistById(sess.therapist);
          for (const dIso of dates) {
            const m = markedMap.get(`${sess.id || ''}|${dIso}`);
            let status = 'Upcoming';
            let tone = 'neutral';
            if (m?.mark === 'attended') { status = 'Attended'; tone = 'success'; }
            else if (m?.mark === 'absent') { status = 'Absent'; tone = 'danger'; }
            else if (m?.mark === 'cancelled') { status = 'Cancelled'; tone = 'neutral'; }
            else if (dIso && dIso < todayIst) { status = 'Not marked'; tone = 'warning'; }
            else if (dIso === todayIst) { status = 'Pending'; tone = 'brand'; }

            out.push({
              id: `${sess.id || sId}-${dIso}-${sess.start}`,
              slotId: sess.id,
              studentId: sId,
              st,
              date: dIso,
              day,
              therapistId: sess.therapist,
              th,
              therapy: therapyName(sess.therapy),
              scheduledStart: sess.start,
              scheduledEnd: sess.end,
              hours: m?.hours != null ? Number(m.hours) : hrs,
              status,
              tone,
              note: m?.note || '—',
            });
          }
        });
      });
    });
    return out.sort((a, b) => (a.date || '').localeCompare(b.date || '') || toMin(a.scheduledStart) - toMin(b.scheduledStart));
  }, [timetables, students, therapists, specialities, markedMap, todayIst]);

  const historyRows = useMemo(() => {
    return attList.map((a) => {
      const st = students.find((s) => s.id === a.studentId) || { id: a.studentId, name: a.studentName || 'Student' };
      const th = therapistById(a.therapistId);
      const dIso = toIstIso(a.sessionDate);
      const status = a.mark === 'attended' ? 'Attended' : a.mark === 'absent' ? 'Absent' : 'Cancelled';
      const tone = a.mark === 'attended' ? 'success' : a.mark === 'absent' ? 'danger' : 'neutral';
      return {
        id: a.id,
        studentId: a.studentId,
        st,
        date: dIso,
        day: dIso ? new Date(`${dIso}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' }) : '—',
        therapistId: a.therapistId,
        th: th.name !== 'Teacher' ? th : { id: a.therapistId, name: a.therapistName || 'Teacher' },
        therapy: a.therapyName || '—',
        scheduledStart: a.startAt ? from24h(String(a.startAt).slice(0, 5)) : '—',
        scheduledEnd: a.endAt ? from24h(String(a.endAt).slice(0, 5)) : '',
        hours: Number(a.hours || 0),
        status,
        tone,
        note: a.note || '—',
      };
    });
  }, [attList, students, therapists]);

  const activeSource = tab === 'daily' ? dailySessions : historyRows;
  const q = { data: activeSource, isLoading: attLoading, isError: attError };

  const filtered = useMemo(() => {
    return activeSource.filter((r) => {
      if (dateFilter && r.date !== dateFilter) return false;
      if (studentId !== 'all' && r.studentId !== studentId) return false;
      if (teacherId !== 'all' && r.therapistId !== teacherId) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (term && !(r.st.name + r.th.name + r.therapy).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [activeSource, dateFilter, studentId, teacherId, statusFilter, term]);

  const kpis = [
    { label: 'Booked Sessions', value: dailySessions.length, sub: 'Scheduled total', icon: IconCalendarCheck, onClick: () => { setTab('daily'); setStatusFilter('All'); } },
    { label: 'Attended', value: dailySessions.filter((r) => r.status === 'Attended').length, sub: 'Marked attended', icon: IconCheck, onClick: () => { setTab('daily'); setStatusFilter('Attended'); } },
    { label: 'Absent', value: dailySessions.filter((r) => r.status === 'Absent').length, sub: 'Marked absent', icon: IconUserX, onClick: () => { setTab('daily'); setStatusFilter('Absent'); } },
    { label: 'Pending / Cancelled', value: dailySessions.filter((r) => r.status === 'Pending' || r.status === 'Not marked' || r.status === 'Cancelled').length, sub: 'Pending or cancelled', icon: IconBan, onClick: () => { setTab('daily'); setStatusFilter('Pending'); } },
  ];

  const exportHeaders = ['S.No', 'Date', 'Day', 'Student', 'Teacher', 'Therapy', 'Scheduled', 'Hours', 'Status', 'Note'];
  const exportRows = filtered.map((r, i) => [
    i + 1,
    r.date ? formatDate(r.date) : '—',
    r.day,
    r.st.name,
    r.th.name,
    r.therapy,
    r.scheduledEnd ? `${r.scheduledStart} – ${r.scheduledEnd}` : r.scheduledStart,
    `${r.hours} hr${r.hours === 1 ? '' : 's'}`,
    r.status,
    r.note,
  ]);
  const onCsv = () => { exportExcel(`blessings-attendance-${tab}.csv`, exportHeaders, exportRows); toast(`Exported ${filtered.length} rows to CSV`); };
  const onPdf = () => { if (!exportPdf(tab === 'daily' ? 'Daily Attendance' : 'Attendance History', exportHeaders, exportRows)) toast.error('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_r, idx) => idx + 1 },
    { key: 'date', label: 'Date', sortValue: (r) => r.date || '', render: (r) => <b>{r.date ? formatDate(r.date) : '—'}</b> },
    { key: 'day', label: 'Day', render: (r) => r.day },
    { key: 'student', label: 'Student', sortValue: (r) => r.st.name, render: (r) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={r.st.avatar || r.studentId} name={r.st.name} size="xs" /><b>{r.st.name}</b></span> },
    { key: 'teacher', label: 'Teacher', sortValue: (r) => r.th.name, render: (r) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={r.th.avatar || r.therapistId} name={r.th.name} role="teacher" size="xs" /><span>{r.th.name}</span></span> },
    { key: 'therapy', label: 'Therapy', sortValue: (r) => r.therapy, render: (r) => r.therapy },
    { key: 'time', label: 'Scheduled', sortValue: (r) => toMin(r.scheduledStart), render: (r) => (r.scheduledEnd ? `${r.scheduledStart} – ${r.scheduledEnd}` : r.scheduledStart) },
    { key: 'hours', label: 'Hours', num: true, render: (r) => `${r.hours} hr${r.hours === 1 ? '' : 's'}` },
    { key: 'status', label: 'Status', sortValue: (r) => r.status, render: (r) => <Badge tone={r.tone}>{r.status}</Badge> },
    { key: 'note', label: 'Note', render: (r) => r.note },
  ];

  const activeFilters = (dateFilter ? 1 : 0) + (studentId !== 'all' ? 1 : 0) + (teacherId !== 'all' ? 1 : 0) + (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Attendance"
        desc="View student session attendance recorded by teachers."
        actions={<span className={d.ro}><IconEye size={14} />View only</span>}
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
          { value: 'daily', label: `Schedule & Attendance (${dailySessions.length})` },
          { value: 'history', label: `Marked History (${historyRows.length})` },
        ]}
      />

      <DataTable
        q={q}
        columns={cols}
        rows={filtered}
        rowKey={(r, i) => `${r.id}-${i}`}
        onRow={(r) => go(`student/${r.studentId}`)}
        empty={tab === 'daily' ? 'No booked sessions yet' : 'No marked attendance yet'}
        emptyText={tab === 'daily' ? 'Book sessions from the Sessions calendar first.' : 'Attendance marked by teachers will appear here.'}
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search student, teacher, therapy…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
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
          {(tab === 'daily'
            ? ['All', 'Attended', 'Absent', 'Cancelled', 'Pending', 'Not marked', 'Upcoming']
            : ['All', 'Attended', 'Absent', 'Cancelled']
          ).map((x) => (
            <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>
          ))}
        </>}
      />
    </>
  );
}
