import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconCalendarTime, IconEdit } from '@tabler/icons-react';
import { Avatar, Badge, Button } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import Tabs from '@shared/web/Tabs';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { useGetAttendanceListQuery } from '../../../store/deskApi';
import { toMin } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'FD-26', title: 'Teacher 360', path: 'teacher', section: 'Management', navId: 'FD-16', states: ['default'] };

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

export default function FD26Teacher360() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { therapists, students, specialities, timetables } = useProtoStore();
  const t = therapists.find((x) => x.id === id) || therapists[0];
  const { data: attendanceRaw, isLoading: attLoading, isError: attError } = useGetAttendanceListQuery(
    t?.id ? { therapistId: t.id } : {},
    { skip: !t?.id }
  );
  const [tab, setTab] = useState('overview');

  const therapyName = (tid) => (specialities.find((sp) => sp.id === tid || sp.name === tid) || {}).name || tid || '—';

  const assignedStudents = useMemo(() => {
    if (!t) return [];
    return students
      .filter((st) => (st.therapies || []).some((x) => x.th === t.id))
      .map((st) => {
        const matchedTherapies = (st.therapies || [])
          .filter((x) => x.th === t.id)
          .map((x) => x.therapyName || therapyName(x.t))
          .join(', ');
        return { ...st, matchedTherapies };
      });
  }, [t, students, specialities]);

  const expandedSessions = useMemo(() => {
    if (!t) return [];
    const out = [];
    for (const st of students) {
      for (const dd of timetables[st.id] || []) {
        for (const z of dd.sessions || []) {
          if (z.therapist !== t.id) continue;
          const day = z.day || dd.day;
          const hrs = z.hours ?? Math.max(0.5, Math.round(((toMin(z.end) - toMin(z.start)) / 60) * 10) / 10);
          if (z.date) {
            out.push({ ...z, st, day, sessionDate: z.date, hrs });
            continue;
          }
          const targetWd = DAY_ORDER[day];
          if (!z.validFrom || !targetWd) {
            out.push({ ...z, st, day, sessionDate: z.validFrom || '', hrs });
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
              out.push({ ...z, st, day, sessionDate: cur.toISOString().slice(0, 10), hrs });
            }
            cur.setUTCDate(cur.getUTCDate() + 1);
          }
        }
      }
    }
    return out.sort(
      (a, b) =>
        (a.sessionDate || '').localeCompare(b.sessionDate || '') ||
        (DAY_ORDER[a.day] || 9) - (DAY_ORDER[b.day] || 9) ||
        toMin(a.start) - toMin(b.start)
    );
  }, [t, students, timetables]);

  if (!t) {
    return (
      <PageHeader
        root="Front desk"
        crumbs={['Teachers']}
        title="No teachers added yet"
        desc="Add a teacher to view Teacher 360."
      />
    );
  }

  const totalScheduledHrs = Math.round(expandedSessions.reduce((sum, z) => sum + z.hrs, 0) * 10) / 10;
  const specs = t.specialities?.length ? t.specialities.join(', ') : (t.speciality || '—');

  return (
    <>
      <PageHeader
        root="Front desk"
        crumbs={['Teachers', t.name]}
        title={t.name}
        leading={<Avatar id={t.avatar || t.id} name={t.name} size="xl" ring />}
        desc={`${t.empCode || t.id} · ${specs} · ${t.room || 'Room 1'}`}
        actions={
          <span className={s.btnRow}>
            <Button size="sm" block={false} variant="outline" onClick={() => go('teachers')}>
              <IconArrowLeft size={16} />Back to Teachers
            </Button>
            <Button size="sm" block={false} variant="outline" onClick={() => go(`teacher-edit/${t.id}`)}>
              <IconEdit size={16} />Edit teacher
            </Button>
            <Button size="sm" block={false} onClick={() => go(`sessions/${t.id}`)}>
              <IconCalendarTime size={18} />Teacher Calendar
            </Button>
          </span>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'overview', label: 'Overview' },
          { value: 'students', label: `Assigned Students (${assignedStudents.length})` },
          { value: 'schedule', label: `Schedule (${expandedSessions.length})` },
          { value: 'attendance', label: 'Attendance & hours' },
        ]}
      />

      {tab === 'overview' && (
        <div className={s.half}>
          <div className={s.panel}>
            <h3 className={s.pTitle}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Avatar id={t.avatar || t.id} name={t.name} role="teacher" size="md" ring />
                Professional Profile
              </span>
              <Badge>{t.status || 'Active'}</Badge>
            </h3>
            <div className={s.kv}>Employee Code<b>{t.empCode || '—'}</b></div>
            <div className={s.kv}>Specialities<b>{specs}</b></div>
            <div className={s.kv}>Assigned Room<b>{t.room || 'Room 1'}</b></div>
            <div className={s.kv}>Designation<b>{t.designation || 'Therapist'}</b></div>
            <div className={s.kv}>Qualification<b>{t.qualification || '—'}</b></div>
            <div className={s.kv}>Experience<b>{(t.experienceYears ?? t.experienceYrs) ? `${t.experienceYears ?? t.experienceYrs} yrs` : '—'}</b></div>
            <div className={s.kv}>Joining Date<b>{t.joiningDate ? formatDate(t.joiningDate) : '—'}</b></div>
          </div>

          <div className={s.panel}>
            <h3 className={s.pTitle}>Contact &amp; Workload</h3>
            <div className={s.kv}>Mobile<b>{t.phone || '—'}</b></div>
            <div className={s.kv}>Email<b>{t.email || '—'}</b></div>
            <div className={s.kv}>Shift<b>{t.shift || '09:00 AM - 06:00 PM'}</b></div>
            <div className={s.kv}>City / Area<b>{t.city || '—'}</b></div>
            <div className={s.kv}>Assigned Students<b>{assignedStudents.length}</b></div>
            <div className={s.kv}>Booked Sessions<b>{expandedSessions.length} ({totalScheduledHrs} hrs)</b></div>
          </div>
        </div>
      )}

      {tab === 'students' && (() => {
        const stuQ = { data: assignedStudents, isLoading: false, isError: false };
        const hdrs = ['S.No', 'Student', 'Age', 'Therapies', 'Plan', 'Admitted', 'Status'];
        const rws = assignedStudents.map((st, i) => [i + 1, st.name, st.age, st.matchedTherapies, `${st.hours} hrs/day`, st.since ? formatDate(st.since) : '—', st.status]);
        return (
          <DataTable
            q={stuQ}
            rows={assignedStudents}
            onRow={(st) => go(`student/${st.id}`)}
            columns={[
              { key: 'sno', label: 'S.No', sort: false, render: (_st, idx) => idx + 1 },
              {
                key: 'name',
                label: 'Student',
                sortValue: (st) => st.name,
                render: (st) => (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Avatar id={st.avatar || st.id} name={st.name} size="xs" />
                    <span><b>{st.name}</b> <span className={s.muted}>· {st.age}y</span></span>
                  </span>
                ),
              },
              { key: 'therapies', label: 'Therapy', render: (st) => st.matchedTherapies },
              { key: 'hours', label: 'Plan', num: true, render: (st) => `${st.hours} hrs/day` },
              { key: 'since', label: 'Admitted', render: (st) => (st.since ? formatDate(st.since) : '—') },
              { key: 'status', label: 'Status', render: (st) => <Badge>{st.status}</Badge> },
            ]}
            empty="No students assigned yet"
            emptyText={`Assign students to ${t.name} in Student Allocations.`}
            onExportCsv={() => { exportExcel(`${t.name}-students.csv`, hdrs, rws); toast('Exported assigned students to CSV'); }}
            onExportPdf={() => { if (!exportPdf(`${t.name} — Assigned Students`, hdrs, rws)) toast.error('Allow popups to export PDF'); }}
          />
        );
      })()}

      {tab === 'schedule' && (() => {
        const schedQ = { data: expandedSessions, isLoading: false, isError: false };
        const hdrs = ['S.No', 'Date', 'Day', 'Time', 'Duration', 'Student', 'Therapy', 'Room'];
        const rws = expandedSessions.map((z, i) => [i + 1, z.sessionDate ? formatDate(z.sessionDate) : '—', z.day, `${z.start} – ${z.end}`, `${z.hrs} hr${z.hrs === 1 ? '' : 's'}`, z.st.name, therapyName(z.therapy), z.room || '—']);
        return (
          <DataTable
            q={schedQ}
            rows={expandedSessions}
            rowKey={(z, i) => `${z.id || 'slot'}-${z.sessionDate || z.day}-${z.start}-${i}`}
            onRow={(z) => go(`student/${z.st.id}`)}
            columns={[
              { key: 'sno', label: 'S.No', sort: false, render: (_z, idx) => idx + 1 },
              { key: 'sessionDate', label: 'Date', sortValue: (z) => z.sessionDate || '', render: (z) => (z.sessionDate ? formatDate(z.sessionDate) : '—') },
              { key: 'day', label: 'Day', sortValue: (z) => DAY_ORDER[z.day] || 9, render: (z) => <b>{z.day}</b> },
              { key: 'time', label: 'Time', sortValue: (z) => toMin(z.start), render: (z) => `${z.start} – ${z.end}` },
              { key: 'hrs', label: 'Duration', sortValue: (z) => z.hrs, render: (z) => `${z.hrs} hr${z.hrs === 1 ? '' : 's'}` },
              {
                key: 'student',
                label: 'Student',
                sortValue: (z) => z.st.name,
                render: (z) => (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Avatar id={z.st.avatar || z.st.id} name={z.st.name} size="xs" />
                    <b>{z.st.name}</b>
                  </span>
                ),
              },
              { key: 'therapy', label: 'Therapy', sortValue: (z) => therapyName(z.therapy), render: (z) => therapyName(z.therapy) },
              { key: 'room', label: 'Room', render: (z) => z.room || '—' },
            ]}
            toolbar={
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Button size="sm" block={false} onClick={() => go(`sessions/${t.id}`)}><IconCalendarTime size={15} />Open calendar</Button>
                <Badge tone="brand">{expandedSessions.length} sessions · {totalScheduledHrs} hrs</Badge>
              </span>
            }
            empty="No sessions scheduled yet"
            emptyText={`No therapy sessions booked for ${t.name} yet.`}
            onExportCsv={() => { exportExcel(`${t.name}-schedule.csv`, hdrs, rws); toast('Exported schedule to CSV'); }}
            onExportPdf={() => { if (!exportPdf(`${t.name} — Schedule`, hdrs, rws)) toast.error('Allow popups to export PDF'); }}
          />
        );
      })()}

      {tab === 'attendance' && (() => {
        const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
        const attList = Array.isArray(attendanceRaw) ? attendanceRaw : attendanceRaw?.items || [];
        const markedMap = new Map();
        for (const a of attList) {
          markedMap.set(`${a.slotId || ''}|${toIstIso(a.sessionDate)}`, a);
        }
        const rows = [];
        const usedKeys = new Set();
        for (const z of expandedSessions) {
          const dIso = z.sessionDate || '';
          const k = `${z.id || ''}|${dIso}`;
          const m = markedMap.get(k);
          if (m) usedKeys.add(k);
          let status = 'Upcoming';
          let tone = 'neutral';
          if (m?.mark === 'attended') { status = 'Attended'; tone = 'success'; }
          else if (m?.mark === 'absent') { status = 'Absent'; tone = 'danger'; }
          else if (m?.mark === 'cancelled') { status = 'Cancelled'; tone = 'neutral'; }
          else if (dIso && dIso < todayIst) { status = 'Not marked'; tone = 'warning'; }
          else if (dIso === todayIst) { status = 'Pending'; tone = 'brand'; }
          rows.push({
            id: `${k}-${z.start}`,
            date: dIso,
            day: z.day,
            time: `${z.start} – ${z.end}`,
            studentId: z.st.id,
            studentName: z.st.name,
            studentAvatar: z.st.avatar || z.st.id,
            therapy: therapyName(z.therapy),
            hours: m?.hours != null ? Number(m.hours) : z.hrs,
            status,
            tone,
          });
        }
        for (const a of attList) {
          const dIso = toIstIso(a.sessionDate);
          const k = `${a.slotId || ''}|${dIso}`;
          if (usedKeys.has(k)) continue;
          const status = a.mark === 'attended' ? 'Attended' : a.mark === 'absent' ? 'Absent' : 'Cancelled';
          const tone = a.mark === 'attended' ? 'success' : a.mark === 'absent' ? 'danger' : 'neutral';
          rows.push({
            id: a.id,
            date: dIso,
            day: dIso ? new Date(`${dIso}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' }) : '—',
            time: a.startAt && a.endAt ? `${from24h(String(a.startAt).slice(0, 5))} – ${from24h(String(a.endAt).slice(0, 5))}` : '—',
            studentId: a.studentId,
            studentName: a.studentName || 'Student',
            studentAvatar: a.studentId,
            therapy: a.therapyName || '—',
            hours: Number(a.hours || 0),
            status,
            tone,
          });
        }
        rows.sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.time.localeCompare(b.time));
        const completedHrs = Math.round(rows.filter((r) => r.status === 'Attended').reduce((sum, r) => sum + Number(r.hours || 0), 0) * 10) / 10;
        const attQ = { data: rows, isLoading: attLoading, isError: attError };
        const hdrs = ['S.No', 'Date', 'Day', 'Time', 'Student', 'Therapy', 'Hours', 'Status'];
        const rws = rows.map((r, i) => [i + 1, r.date ? formatDate(r.date) : '—', r.day, r.time, r.studentName, r.therapy, `${r.hours} hr${r.hours === 1 ? '' : 's'}`, r.status]);
        return (
          <DataTable
            q={attQ}
            rows={rows}
            rowKey={(r, i) => `${r.id}-${i}`}
            onRow={(r) => r.studentId && go(`student/${r.studentId}`)}
            columns={[
              { key: 'sno', label: 'S.No', sort: false, render: (_r, idx) => idx + 1 },
              { key: 'date', label: 'Date', sortValue: (r) => r.date || '', render: (r) => (r.date ? formatDate(r.date) : '—') },
              { key: 'day', label: 'Day', render: (r) => <b>{r.day}</b> },
              { key: 'time', label: 'Time', render: (r) => r.time },
              {
                key: 'student',
                label: 'Student',
                sortValue: (r) => r.studentName,
                render: (r) => (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Avatar id={r.studentAvatar} name={r.studentName} size="xs" />
                    <b>{r.studentName}</b>
                  </span>
                ),
              },
              { key: 'therapy', label: 'Therapy', sortValue: (r) => r.therapy, render: (r) => r.therapy },
              { key: 'hours', label: 'Hours', num: true, render: (r) => `${r.hours} hr${r.hours === 1 ? '' : 's'}` },
              { key: 'status', label: 'Status', sortValue: (r) => r.status, render: (r) => <Badge tone={r.tone}>{r.status}</Badge> },
            ]}
            toolbar={
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <b>Attendance &amp; hours</b>
                <Badge tone="brand">{completedHrs} hrs completed · {totalScheduledHrs} hrs scheduled</Badge>
              </span>
            }
            empty="No sessions or attendance recorded yet"
            emptyText={`No sessions or attendance recorded for ${t.name} yet.`}
            onExportCsv={() => { exportExcel(`${t.name}-attendance.csv`, hdrs, rws); toast('Exported attendance to CSV'); }}
            onExportPdf={() => { if (!exportPdf(`${t.name} — Attendance`, hdrs, rws)) toast.error('Allow popups to export PDF'); }}
          />
        );
      })()}
    </>
  );
}
