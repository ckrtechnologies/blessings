import { useMemo } from 'react';
import { IconCash, IconQrcode, IconReportMoney } from '@tabler/icons-react';
import { StatCard } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatINR, monthLabel } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-11', title: 'Collections', path: 'collections', section: 'Fees', states: ['default', 'loading', 'empty'] };

export default function A11Collections() {
  const toast = useToast();
  const { receipts } = useProtoStore();

  const summary = useMemo(() => {
    const byMonth = {};
    let online = 0;
    let qr = 0;
    let offline = 0;
    (receipts || []).forEach((r) => {
      const m = (r.date || '2026-12').slice(0, 7);
      if (!byMonth[m]) byMonth[m] = { id: m, month: m, count: 0, online: 0, qr: 0, offline: 0, total: 0 };
      const amt = Number(r.amount) || 0;
      byMonth[m].count += 1;
      byMonth[m].total += amt;
      if (r.mode === 'Online Gateway') { byMonth[m].online += amt; online += amt; }
      else if (r.mode === 'UPI QR') { byMonth[m].qr += amt; qr += amt; }
      else { byMonth[m].offline += amt; offline += amt; }
    });
    return {
      rows: Object.values(byMonth).sort((a, b) => b.month.localeCompare(a.month)),
      online,
      qr,
      offline,
      total: online + qr + offline,
    };
  }, [receipts]);

  const q = useMockQuery(() => summary.rows, [summary.rows]);

  const exportHeaders = ['S.No', 'Month', 'Receipts', 'Online Gateway', 'UPI QR', 'Cash / Bank', 'Total Collected'];
  const exportRows = summary.rows.map((r, i) => [i + 1, monthLabel(r.month), r.count, r.online, r.qr, r.offline, r.total]);
  const onCsv = () => { exportExcel('blessings-collections.csv', exportHeaders, exportRows); toast('Exported collections report to CSV'); };
  const onPdf = () => { if (!exportPdf('Collection Report', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => <span className={s.muted}>{i + 1}</span> },
    { key: 'month', label: 'Month', render: (r) => <b>{monthLabel(r.month)}</b> },
    { key: 'count', label: 'Receipts', num: true, render: (r) => r.count },
    { key: 'online', label: 'Online', num: true, render: (r) => formatINR(r.online) },
    { key: 'qr', label: 'UPI QR', num: true, render: (r) => formatINR(r.qr) },
    { key: 'offline', label: 'Cash / Bank', num: true, render: (r) => formatINR(r.offline) },
    { key: 'total', label: 'Total', num: true, render: (r) => <b className={s.yes}>{formatINR(r.total)}</b> },
  ];

  return (
    <>
      <PageHeader title="Collection Report" desc="Monthly breakdown of fee collections across Online Gateway, UPI QR, and Cash / Bank." />
      <div className={s.kpis}>
        <StatCard icon={IconReportMoney} tone="accent" label="Total collected" value={formatINR(summary.total)} trend={`${(receipts || []).length} receipts`} />
        <StatCard icon={IconCash} tone="info" label="Online gateway" value={formatINR(summary.online)} trend="Razorpay / Cashfree" />
        <StatCard icon={IconQrcode} label="UPI QR verified" value={formatINR(summary.qr)} trend="Verified by Super Admin" />
        <StatCard icon={IconCash} label="Cash / Cheque / Bank" value={formatINR(summary.offline)} trend="Recorded by Super Admin" />
      </div>
      <DataTable
        q={q}
        columns={cols}
        rows={summary.rows}
        empty="No collections yet"
        emptyText="Recorded payments and verified QR proofs will summarize here by month."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
      />
    </>
  );
}
