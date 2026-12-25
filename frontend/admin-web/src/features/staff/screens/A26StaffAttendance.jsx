import { useMemo, useState } from 'react';
import { Badge } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import DataTable from '@shared/web/DataTable';
import Tabs from '@shared/web/Tabs';
import { useGetStaffAttendanceQuery, useGetStaffReportQuery } from '../../../store/adminApi';

export const meta = { id: 'A-26', title: 'Staff Shifts', path: 'staff-attendance', section: 'Staff', states: ['default', 'loading', 'error'] };

export default function A26StaffAttendance() {
  const toast = useToast();
  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [tab, setTab] = useState('daily');
  const [date, setDate] = useState(todayIst);
  const [month, setMonth] = useState(todayIst.slice(0, 7));

  const dailyQ = useGetStaffAttendanceQuery(date, { skip: tab !== 'daily' });
  const monthlyQ = useGetStaffReportQuery(month, { skip: tab !== 'monthly' });

  const dailyRows = useMemo(() => {
    const d = dailyQ.data;
    return Array.isArray(d) ? d : d?.rows || d?.items || [];
  }, [dailyQ.data]);

  const monthlyRows = useMemo(() => {
    const d = monthlyQ.data;
    return Array.isArray(d) ? d : d?.rows || d?.items || [];
  }, [monthlyQ.data]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '1 1 0%', minHeight: 0 }}>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'daily', label: `Daily Shift Board (${dailyRows.length})` },
          { value: 'monthly', label: `Monthly Report (${monthlyRows.length})` },
        ]}
      />

      {tab === 'daily' ? (
        <DataTable
          q={dailyQ}
          rows={dailyRows}
          title={`Staff Shifts — ${formatDate(date)}`}
          columns={[
            { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
            { key: 'name', label: 'Staff', render: (r) => <b>{r.name || r.userName || '—'}</b> },
            { key: 'role', label: 'Role', render: (r) => <Badge>{String(r.role || '').replace(/_/g, ' ')}</Badge> },
            { key: 'checkedInAt', label: 'Check In', render: (r) => (r.checkedInAt ? new Date(r.checkedInAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) : '—') },
            { key: 'checkedOutAt', label: 'Check Out', render: (r) => (r.checkedOutAt ? new Date(r.checkedOutAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) : 'Active') },
            { key: 'late', label: 'Punctuality', render: (r) => <Badge tone={r.late ? 'warn' : 'success'}>{r.late ? 'Late' : 'On time'}</Badge> },
          ]}
          toolbar={<input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ height: 34, padding: '0 10px', borderRadius: 8, border: '1px solid var(--color-border)' }} />}
          empty="No shifts recorded for this date"
          onExportCsv={() => { exportExcel(`staff-shifts-${date}.csv`, ['Name', 'Role', 'Late'], dailyRows.map((r) => [r.name, r.role, r.late ? 'Yes' : 'No'])); toast('Exported shifts'); }}
          onExportPdf={() => { exportPdf(`Staff Shifts (${date})`, ['Name', 'Role', 'Late'], dailyRows.map((r) => [r.name, r.role, r.late ? 'Yes' : 'No'])); }}
        />
      ) : (
        <DataTable
          q={monthlyQ}
          rows={monthlyRows}
          title={`Monthly Staff Report (${month})`}
          columns={[
            { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
            { key: 'name', label: 'Staff', render: (r) => <b>{r.name}</b> },
            { key: 'role', label: 'Role', render: (r) => <Badge>{String(r.role || '').replace(/_/g, ' ')}</Badge> },
            { key: 'daysPresent', label: 'Days Present', num: true, render: (r) => <b>{r.daysPresent ?? 0}</b> },
            { key: 'lateDays', label: 'Late Days', num: true, render: (r) => <Badge tone={r.lateDays > 0 ? 'warn' : 'success'}>{r.lateDays ?? 0}</Badge> },
          ]}
          toolbar={<input type="month" value={month} onChange={(e) => setMonth(e.target.value)} style={{ height: 34, padding: '0 10px', borderRadius: 8, border: '1px solid var(--color-border)' }} />}
          empty="No attendance data for this month"
          onExportCsv={() => { exportExcel(`staff-report-${month}.csv`, ['Name', 'Role', 'Days Present', 'Late Days'], monthlyRows.map((r) => [r.name, r.role, r.daysPresent, r.lateDays])); toast('Exported staff report'); }}
          onExportPdf={() => { exportPdf(`Staff Report (${month})`, ['Name', 'Role', 'Days Present', 'Late Days'], monthlyRows.map((r) => [r.name, r.role, r.daysPresent, r.lateDays])); }}
        />
      )}
    </div>
  );
}
