import { useMemo, useState } from 'react';
import { IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-26', title: 'Staff Shifts', path: 'staff-attendance', section: 'Staff', states: ['default', 'loading', 'empty'] };

const formatElapsed = (ms) => {
  if (!Number.isFinite(ms) || ms <= 0) return 'Active';
  const totalMin = Math.floor(ms / 60000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m (${(ms / 3600000).toFixed(2)} hrs)`;
};

export default function A26StaffAttendance() {
  const toast = useToast();
  const { staffLoginLogs } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [term, setTerm] = useState('');

  const q = useMockQuery(() => staffLoginLogs || [], [staffLoginLogs]);
  const rows = useMemo(() => {
    return (q.data || []).filter((l) => {
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (dateFilter && l.date !== dateFilter) return false;
      if (term && !((l.staffName || '') + (l.date || '') + (l.loginAt || '')).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, dateFilter, term]);

  const exportHeaders = ['S.No', 'Date', 'Staff', 'Login Time', 'Logout Time', 'Total Hours', 'Status'];
  const exportRows = rows.map((l, i) => [
    i + 1,
    l.date ? formatDate(l.date) : '—',
    l.staffName,
    l.loginAt || '—',
    l.logoutAt || '—',
    l.logoutMs && l.loginMs ? formatElapsed(l.logoutMs - l.loginMs) : 'Active',
    l.status,
  ]);
  const onCsv = () => { exportExcel('blessings-staff-shifts.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} shift logs to CSV`); };
  const onPdf = () => { if (!exportPdf('Staff Shift Logs', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_l, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'date', label: 'Date', sortValue: (l) => l.date || '', render: (l) => <b>{l.date ? formatDate(l.date) : '—'}</b> },
    { key: 'staff', label: 'Staff', sortValue: (l) => l.staffName, render: (l) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id="frontdesk" name={l.staffName} size="xs" /><b>{l.staffName}</b></span> },
    { key: 'loginAt', label: 'Punch In', render: (l) => <span className={p.yes}>{l.loginAt || '—'}</span> },
    { key: 'logoutAt', label: 'Punch Out', render: (l) => (l.logoutAt ? <b>{l.logoutAt}</b> : <span className={p.muted}>Active now</span>) },
    { key: 'duration', label: 'Total Hours', render: (l) => <b>{l.logoutMs && l.loginMs ? formatElapsed(l.logoutMs - l.loginMs) : 'In progress'}</b> },
    { key: 'status', label: 'Status', render: (l) => <Badge>{l.status}</Badge> },
  ];

  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (dateFilter ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader title="Staff Shifts" desc="Oversee Front Desk & staff daily punch-in, punch-out, and hours worked." />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        empty="No staff shifts logged yet"
        emptyText="Front Desk login and logout times will appear here."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search staff or date…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          <input className={p.select} type="date" aria-label="Filter date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
          {dateFilter && <Button size="sm" block={false} variant="ghost" onClick={() => setDateFilter('')}>Clear</Button>}
          {['All', 'Logged In', 'Logged Out'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />
    </>
  );
}
