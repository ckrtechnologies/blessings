// FD-23 My Shifts — 1:1 prototype KPI tiles + Check-in/out + Shift History DataTable
import { useEffect, useMemo, useState } from 'react';
import { IconClock, IconLogin, IconLogout } from '@tabler/icons-react';
import { Badge, Button } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { useCheckInMutation, useCheckOutMutation, useGetMyShiftsQuery } from '../deskApi';
import d from '../desk.module.css';

const formatElapsed = (ms) => {
  if (!Number.isFinite(ms) || ms <= 0) return '0h 00m';
  const totalMin = Math.floor(ms / 60000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
};

export function FD23MyShifts() {
  const toast = useToast();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const { data, isLoading, error, refetch } = useGetMyShiftsQuery();
  const [checkIn, { isLoading: checkingIn }] = useCheckInMutation();
  const [checkOut, { isLoading: checkingOut }] = useCheckOutMutation();

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const today = data?.today || null;
  const rows = data?.items || [];
  const activeSession = Boolean(today?.checkedInAt && !today?.checkedOutAt);

  const todayMs = useMemo(() => {
    if (!today?.checkedInAt) return 0;
    const start = new Date(today.checkedInAt).getTime();
    const end = today.checkedOutAt ? new Date(today.checkedOutAt).getTime() : nowMs;
    return Math.max(0, end - start);
  }, [today, nowMs]);

  const kpis = [
    {
      label: 'Today Status',
      value: activeSession ? 'Punched In' : today?.checkedOutAt ? 'Completed' : 'Not Started',
      sub: '1 punch-in / day',
      icon: IconLogin,
    },
    {
      label: "Today's Hours",
      value: formatElapsed(todayMs),
      sub: formatDate(new Date().toISOString().slice(0, 10)),
      icon: IconClock,
    },
    {
      label: 'Total Shifts',
      value: rows.length,
      sub: 'Logged shifts',
      icon: IconLogout,
    },
  ];

  const cols = [
    { key: 'shiftDate', label: 'Date', render: (r) => formatDate(r.shiftDate) },
    {
      key: 'checkedInAt',
      label: 'Login Time',
      render: (r) =>
        r.checkedInAt ? new Date(r.checkedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—',
    },
    {
      key: 'checkedOutAt',
      label: 'Logout Time',
      render: (r) =>
        r.checkedOutAt ? new Date(r.checkedOutAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—',
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <Badge tone={r.checkedOutAt ? 'green' : 'amber'}>{r.checkedOutAt ? 'Completed' : 'On shift'}</Badge>
      ),
    },
  ];

  const handleIn = async () => {
    try {
      await checkIn().unwrap();
      toast('Punched in · shift started');
    } catch (err) {
      toast(err?.data?.error?.message || 'Could not punch in');
    }
  };

  const handleOut = async () => {
    try {
      await checkOut().unwrap();
      toast('Punched out · shift completed');
    } catch (err) {
      toast(err?.data?.error?.message || 'Could not punch out');
    }
  };

  return (
    <>
      <PageHeader
        title="My Shifts"
        desc="Daily check-in &amp; check-out attendance log (1 shift per day)."
        actions={
          !today?.checkedInAt ? (
            <Button size="sm" block={false} loading={checkingIn} disabled={checkingIn} onClick={handleIn}>
              <IconLogin size={15} /> Punch in
            </Button>
          ) : !today?.checkedOutAt ? (
            <Button
              size="sm"
              block={false}
              variant="danger"
              loading={checkingOut}
              disabled={checkingOut}
              onClick={handleOut}
            >
              <IconLogout size={15} /> Punch out
            </Button>
          ) : (
            <Badge tone="green">Today&apos;s shift completed</Badge>
          )
        }
      />

      <div className={d.kpiGrid} style={{ marginBottom: 16 }}>
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={d.kpiCard}>
              <div className={d.kpiTop}>
                <span>{k.label}</span>
                <Icon size={18} />
              </div>
              <b className={d.kpiVal}>{k.value}</b>
              <small className={d.kpiSub}>{k.sub}</small>
            </div>
          );
        })}
      </div>

      <DataTable
        q={{ status: isLoading ? 'loading' : error ? 'error' : 'ready', error, refetch }}
        columns={cols}
        rows={rows}
        empty="No shifts recorded yet"
        onExportCsv={() =>
          exportExcel(
            'blessings-my-shifts.csv',
            ['Date', 'Check-in', 'Check-out'],
            rows.map((r) => [r.shiftDate, r.checkedInAt || '', r.checkedOutAt || ''])
          )
        }
        onExportPdf={() =>
          exportPdf(
            'My Shifts',
            ['Date', 'Check-in', 'Check-out'],
            rows.map((r) => [r.shiftDate, r.checkedInAt || '', r.checkedOutAt || ''])
          )
        }
      />
    </>
  );
}

export default FD23MyShifts;
