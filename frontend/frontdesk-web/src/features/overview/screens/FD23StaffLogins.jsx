import { useEffect, useMemo, useState } from 'react';
import { IconClock, IconLogin, IconLogout, IconSearch } from '@tabler/icons-react';
import { Badge, Button, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { receptionist } from '../../../data/nav';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-23', title: 'My Shifts', path: 'logins', section: 'Overview', states: ['default', 'loading', 'empty'] };

const formatElapsed = (ms) => {
  if (!Number.isFinite(ms) || ms < 0) return '0h 00m';
  const totalMin = Math.floor(ms / 60000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  const decHrs = (ms / 3600000).toFixed(2);
  return `${hrs}h ${String(mins).padStart(2, '0')}m (${decHrs} hrs)`;
};

export default function FD23StaffLogins() {
  const toast = useToast();
  const { staffLoginLogs, checkInShift, checkOutShift } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [term, setTerm] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const todayIso = new Date(nowMs).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const todayLog = useMemo(() => (staffLoginLogs || []).find((l) => l.date === todayIso) || null, [staffLoginLogs, todayIso]);
  const activeSession = useMemo(() => (staffLoginLogs || []).find((l) => l.status === 'Logged In') || null, [staffLoginLogs]);

  const todayMs = useMemo(() => {
    if (!todayLog || !todayLog.loginMs) return 0;
    return Math.max(0, (todayLog.status === 'Logged In' ? nowMs : (todayLog.logoutMs || nowMs)) - todayLog.loginMs);
  }, [todayLog, nowMs]);

  const totalMs = useMemo(() => {
    return (staffLoginLogs || [])
      .reduce((sum, l) => sum + (l.status === 'Logged In' && l.loginMs ? Math.max(0, nowMs - l.loginMs) : (l.logoutMs && l.loginMs ? Math.max(0, l.logoutMs - l.loginMs) : 0)), 0);
  }, [staffLoginLogs, nowMs]);

  const q = useMockQuery(() => staffLoginLogs || [], [staffLoginLogs]);

  const rows = useMemo(() => {
    return (q.data || []).filter((l) => {
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (dateFilter && l.date !== dateFilter) return false;
      if (term && !((l.date || '') + (l.loginAt || '') + (l.logoutAt || '')).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, dateFilter, term]);

  const kpis = [
    { label: 'Today Status', value: activeSession ? 'Punched In' : todayLog ? 'Completed' : 'Not Started', sub: activeSession ? `Since ${activeSession.loginAt}` : todayLog ? `Out at ${todayLog.logoutAt}` : '1 punch-in / day', icon: IconLogin, onClick: () => setStatusFilter('All') },
    { label: "Today's Hours", value: formatElapsed(todayMs), sub: formatDate(todayIso), icon: IconClock, onClick: () => setDateFilter(todayIso) },
    { label: 'Total Shifts', value: (staffLoginLogs || []).length, sub: 'All logged days', icon: IconLogout, onClick: () => { setDateFilter(''); setStatusFilter('All'); } },
    { label: 'Cumulative Hours', value: formatElapsed(totalMs), sub: 'Across all shifts', icon: IconClock, onClick: () => setDateFilter('') },
  ];

  const exportHeaders = ['Date', 'Login Time', 'Logout Time', 'Total Hours', 'Status'];
  const exportRows = rows.map((l) => [
    l.date ? formatDate(l.date) : '—',
    l.loginAt || '—',
    l.logoutAt || '—',
    l.status === 'Logged In' && l.loginMs ? formatElapsed(nowMs - l.loginMs) : (l.logoutMs && l.loginMs ? formatElapsed(l.logoutMs - l.loginMs) : '—'),
    l.status,
  ]);
  const onCsv = () => { exportExcel('blessings-my-shifts.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} shift records to CSV`); };
  const onPdf = () => { if (!exportPdf('My Shifts — Login & Logout History', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'date', label: 'Date', sortValue: (l) => l.date || '', render: (l) => <b>{l.date ? formatDate(l.date) : '—'}</b> },
    { key: 'loginAt', label: 'Login Time', render: (l) => <span className={p.yes}>{l.loginAt || '—'}</span> },
    { key: 'logoutAt', label: 'Logout Time', render: (l) => (l.logoutAt ? <b>{l.logoutAt}</b> : <span className={p.muted}>Active now</span>) },
    { key: 'duration', label: 'Total Hours', sort: false, render: (l) => (
      l.status === 'Logged In' && l.loginMs
        ? <span className={p.yes} style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>{formatElapsed(nowMs - l.loginMs)}</span>
        : <b>{l.logoutMs && l.loginMs ? formatElapsed(l.logoutMs - l.loginMs) : '—'}</b>
    ) },
    { key: 'status', label: 'Status', render: (l) => <Badge>{l.status}</Badge> },
  ];

  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (dateFilter ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="My Shifts"
        desc="Your personal login & logout history (one punch-in and punch-out allowed per day)."
        actions={activeSession ? (
          <Button size="sm" block={false} variant="danger" style={{ background: '#DC2626', color: '#FFFFFF' }} onClick={async () => { try { await checkOutShift(); toast('Punched out · shift completed for today'); } catch (err) { toast(err?.data?.error?.message || 'Unable to punch out'); } }}>
            <IconLogout size={16} />Out
          </Button>
        ) : todayLog ? (
          <span className={d.ro}>Shift completed for today</span>
        ) : (
          <Button size="sm" block={false} onClick={async () => { try { await checkInShift(); toast('Punched in · shift started'); } catch (err) { toast(err?.data?.error?.message || 'Unable to punch in'); } }}>
            <IconLogin size={16} />Punch in now
          </Button>
        )}
      />

      <div className={d.kpiGrid}>
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button key={k.label} type="button" className={d.kpiCard} onClick={k.onClick}>
              <div className={d.kpiTop}><span>{k.label}</span><Icon size={18} /></div>
              <b className={d.kpiVal} style={{ fontSize: 22 }}>{k.value}</b>
              <small className={d.kpiSub}>{k.sub}</small>
            </button>
          );
        })}
      </div>

      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        empty="No shift history yet"
        emptyText="Punch in once per day to start logging your shift hours."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search date or time…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          <input className={p.select} type="date" aria-label="Filter by date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
          {dateFilter && <Button size="sm" block={false} variant="ghost" onClick={() => setDateFilter('')}>All dates</Button>}
          {['All', 'Logged In', 'Logged Out'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />
    </>
  );
}
