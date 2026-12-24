// A-26 Staff Shifts — matches prototype/admin-panel/features/staff/screens/A26StaffAttendance.jsx
import { useState } from 'react';
import { Badge, DataTable, Input } from '../../../shared/ui/index.js';
import { useGetStaffBoardQuery } from '../api.js';

export default function A26StaffAttendance() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const { data, isLoading } = useGetStaffBoardQuery(date);

  const rows = (data?.data?.staff || []).map((r) => ({ ...r, id: r.userId }));

  const formatTime = (iso) =>
    iso
      ? new Date(iso).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Kolkata',
        })
      : '—';

  const columns = [
    { key: 'name', label: 'Staff Member', render: (r) => <strong>{r.name}</strong> },
    { key: 'role', label: 'Role' },
    { key: 'shift', label: 'Shift', render: (r) => r.shift || '09:00-18:00' },
    { key: 'checkInAt', label: 'Punch In', render: (r) => formatTime(r.checkInAt) },
    { key: 'checkOutAt', label: 'Punch Out', render: (r) => formatTime(r.checkOutAt) },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 220 }}>
        <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading staff attendance…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          exportName={`blessings-staff-shifts-${date}`}
          searchPlaceholder="Search staff or role…"
          emptyText="No staff records found for this date."
        />
      )}
    </div>
  );
}
