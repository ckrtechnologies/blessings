// A-12 Attendance Report — matches prototype/admin-panel/features/attendance/screens/A12AttendanceReport.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, DataTable, Input } from '../../../shared/ui/index.js';
import { useGetAttendanceReportQuery } from '../api.js';

export default function A12AttendanceReport() {
  const navigate = useNavigate();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const { data, isLoading, isError, refetch } = useGetAttendanceReportQuery(month);

  const rows = (data?.data?.rows || []).map((r) => ({ ...r, id: r.studentId }));

  const columns = [
    { key: 'admissionNo', label: 'Adm No' },
    { key: 'studentName', label: 'Student', render: (r) => <strong>{r.studentName}</strong> },
    { key: 'hoursPerDay', label: 'Plan (hrs/day)' },
    { key: 'attendedHours', label: 'Attended Hrs' },
    { key: 'attendedSessions', label: 'Present' },
    { key: 'absentSessions', label: 'Absent' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 220 }}>
        <Input label="Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
      </div>

      {isError && (
        <div style={{ padding: 20 }}>
          Unable to load attendance report. <Button onClick={refetch}>Retry</Button>
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading attendance report…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          exportName={`blessings-attendance-${month}`}
          searchPlaceholder="Search student or admission no…"
          onRowClick={(r) => navigate(`/students/${r.studentId}`)}
          emptyText="No attendance records for this month."
        />
      )}
    </div>
  );
}
