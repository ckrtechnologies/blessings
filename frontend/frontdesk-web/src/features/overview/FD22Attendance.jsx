// FD-22 Attendance — 1:1 prototype PageHeader + DataTable + day filter wired to deskApi
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Chip } from '@shared/ui';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useGetMyShiftsQuery, useGetTimetableQuery } from '../deskApi';

const WEEKDAY_NAMES = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };

export function FD22Attendance() {
  const navigate = useNavigate();
  const todayDow = useMemo(() => {
    const d = new Date().getDay();
    return d === 0 ? 1 : d;
  }, []);
  const [dayFilter, setDayFilter] = useState(String(todayDow));

  const { data: slots = [], isLoading, error, refetch } = useGetTimetableQuery({});
  const { data: shiftData } = useGetMyShiftsQuery();

  const rows = useMemo(() => {
    if (dayFilter === 'all') return slots;
    return slots.filter((s) => String(s.weekday) === dayFilter);
  }, [slots, dayFilter]);

  const cols = [
    { key: 'weekday', label: 'Day', render: (r) => <Badge>{WEEKDAY_NAMES[r.weekday] || r.weekday}</Badge> },
    { key: 'startAt', label: 'Time', render: (r) => <b>{r.startAt} ({r.hours || 1}h)</b> },
    { key: 'studentName', label: 'Student', render: (r) => <b>{r.studentName || '—'}</b> },
    { key: 'therapyName', label: 'Therapy', render: (r) => r.therapyName || '—' },
    { key: 'therapistName', label: 'Teacher', render: (r) => r.therapistName || '—' },
    { key: 'room', label: 'Room', render: (r) => r.room || '—' },
  ];

  const todayShift = shiftData?.today;

  return (
    <>
      <PageHeader
        title="Attendance"
        desc="Scheduled therapy sessions for reception coordination (attendance is marked by assigned therapists)."
        actions={
          todayShift?.checkedInAt ? (
            <Badge tone="green">
              Desk Checked In ·{' '}
              {new Date(todayShift.checkedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </Badge>
          ) : (
            <Badge tone="amber">Desk Not Punched In</Badge>
          )
        }
      />

      <DataTable
        q={{ status: isLoading ? 'loading' : error ? 'error' : 'ready', error, refetch }}
        columns={cols}
        rows={rows}
        onRow={(r) => navigate(`/students/${r.studentId}`)}
        empty="No sessions scheduled"
        emptyText="No recurring sessions match this day."
        onExportCsv={() =>
          exportExcel(
            'blessings-fd-attendance.csv',
            ['Day', 'Time', 'Student', 'Therapy', 'Teacher', 'Room'],
            rows.map((r) => [WEEKDAY_NAMES[r.weekday] || r.weekday, r.startAt, r.studentName, r.therapyName, r.therapistName, r.room])
          )
        }
        onExportPdf={() =>
          exportPdf(
            'Scheduled Sessions',
            ['Day', 'Time', 'Student', 'Therapy', 'Teacher', 'Room'],
            rows.map((r) => [WEEKDAY_NAMES[r.weekday] || r.weekday, r.startAt, r.studentName, r.therapyName, r.therapistName, r.room])
          )
        }
        toolbar={
          <>
            {[1, 2, 3, 4, 5, 6].map((d) => (
              <Chip key={d} active={dayFilter === String(d)} onClick={() => setDayFilter(String(d))}>
                {WEEKDAY_NAMES[d]}
              </Chip>
            ))}
            <Chip active={dayFilter === 'all'} onClick={() => setDayFilter('all')}>
              All
            </Chip>
          </>
        }
      />
    </>
  );
}

export default FD22Attendance;
