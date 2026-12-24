// A-25 Session Calendar — matches prototype/admin-panel/features/sessions/screens/A25Timetable.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, DataTable, SearchableSelect } from '../../../shared/ui/index.js';
import { useGetStudentsQuery, useGetTherapistsQuery } from '../../students/api.js';
import { useGetTimetableQuery } from '../api.js';

const WEEKDAY_MAP = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };
const WEEKDAY_OPTS = Object.entries(WEEKDAY_MAP).map(([value, label]) => ({ value, label }));

export default function A25Timetable() {
  const navigate = useNavigate();
  const [weekday, setWeekday] = useState('');
  const [therapistId, setTherapistId] = useState('');
  const [studentId, setStudentId] = useState('');

  const { data: thRes } = useGetTherapistsQuery();
  const { data: stRes } = useGetStudentsQuery({ status: 'active' });
  const { data, isLoading, isError, refetch } = useGetTimetableQuery({
    weekday: weekday || undefined,
    therapistId: therapistId || undefined,
    studentId: studentId || undefined,
  });

  const therapists = (thRes?.data || []).map((t) => ({ value: t.id, label: t.name }));
  const students = (stRes?.data || []).map((s) => ({
    value: s.id,
    label: `${s.name} (${s.admissionNo})`,
  }));

  const columns = [
    {
      key: 'weekday',
      label: 'Day',
      render: (r) => <Badge tone="info">{WEEKDAY_MAP[r.weekday] || r.weekday}</Badge>,
    },
    {
      key: 'startAt',
      label: 'Time',
      render: (r) => `${String(r.startAt).slice(0, 5)} – ${String(r.endAt).slice(0, 5)}`,
    },
    {
      key: 'studentName',
      label: 'Student',
      render: (r) => <strong>{r.studentName}</strong>,
    },
    { key: 'therapyName', label: 'Therapy' },
    { key: 'therapistName', label: 'Teacher' },
    { key: 'room', label: 'Room', render: (r) => r.room || '—' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <SearchableSelect
          label="Weekday"
          allLabel="All Days (Mon–Sat)"
          options={WEEKDAY_OPTS}
          value={weekday}
          onChange={setWeekday}
        />
        <SearchableSelect
          label="Teacher"
          allLabel="All Teachers"
          options={therapists}
          value={therapistId}
          onChange={setTherapistId}
        />
        <SearchableSelect
          label="Student"
          allLabel="All Students"
          options={students}
          value={studentId}
          onChange={setStudentId}
        />
      </div>

      {isError && (
        <div style={{ padding: 20 }}>
          Unable to load session calendar. <Button onClick={refetch}>Retry</Button>
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading session calendar…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={data?.data || []}
          exportName="blessings-sessions"
          searchPlaceholder="Search student, teacher, therapy, or room…"
          onRowClick={(r) => navigate(`/students/${r.studentId}`)}
          emptyText="No timetable sessions match these filters."
        />
      )}
    </div>
  );
}
