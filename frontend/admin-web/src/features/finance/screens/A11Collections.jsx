// A-11 Collections — matches prototype/admin-panel/features/finance/screens/A11Collections.jsx
import { useSelector } from 'react-redux';
import { IconBuildingBank, IconCash, IconCreditCard, IconQrcode } from '@tabler/icons-react';
import { Badge, DataTable, StatCard } from '../../../shared/ui/index.js';
import { formatDate, formatINR } from '../../../shared/utils/format.js';
import { useGetCollectionsQuery } from '../../dashboard/api.js';

export default function A11Collections() {
  const { startDate, endDate } = useSelector((st) => st.filters);
  const { data, isLoading } = useGetCollectionsQuery({ from: startDate, to: endDate });

  const c = data?.data || {};
  const bySource = c.bySource || {};
  const rows = (c.byDay || []).map((r, i) => ({ id: `${r.receivedOn}-${r.source}-${i}`, ...r }));

  const columns = [
    { key: 'receivedOn', label: 'Date', render: (r) => formatDate(r.receivedOn) },
    { key: 'source', label: 'Mode', render: (r) => <Badge>{r.source}</Badge> },
    { key: 'totalPaise', label: 'Total Collected', render: (r) => <strong>{formatINR(r.totalPaise)}</strong> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        <StatCard title="Total Collected" value={formatINR(c.totalPaise || 0)} icon={IconCash} />
        <StatCard title="Online Gateway" value={formatINR(bySource.gateway || 0)} icon={IconCreditCard} />
        <StatCard title="UPI QR" value={formatINR(bySource.upi_qr || 0)} icon={IconQrcode} />
        <StatCard title="Cash & Bank" value={formatINR((bySource.cash || 0) + (bySource.other || 0))} icon={IconBuildingBank} />
      </div>

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading collections…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          exportName="blessings-collections"
          searchPlaceholder="Search date or payment mode…"
          emptyText="No collections in this date range."
        />
      )}
    </div>
  );
}
