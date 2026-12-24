// A-10 Receipts — matches prototype/admin-panel/features/finance/screens/A10Receipts.jsx
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { IconDownload } from '@tabler/icons-react';
import { Badge, Button, DataTable, SearchableSelect } from '../../../shared/ui/index.js';
import { formatDate, formatINR } from '../../../shared/utils/format.js';
import { useGetReceiptsQuery } from '../api.js';

const MODES = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi_qr', label: 'UPI QR' },
  { value: 'gateway', label: 'Gateway' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'transfer', label: 'Bank Transfer' },
];

export default function A10Receipts() {
  const token = useSelector((st) => st.auth.accessToken);
  const { startDate, endDate } = useSelector((st) => st.filters);
  const [source, setSource] = useState('');
  const { data, isLoading, isError, refetch } = useGetReceiptsQuery({
    source: source || undefined,
    from: startDate || undefined,
    to: endDate || undefined,
  });

  const downloadPdf = async (row) => {
    const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';
    const res = await fetch(`${apiBase}/receipts/${row.id}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(row.no).replace(/\//g, '-')}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns = [
    { key: 'no', label: 'Receipt No', render: (r) => <strong>{r.no}</strong> },
    { key: 'receivedOn', label: 'Date', render: (r) => formatDate(r.receivedOn) },
    { key: 'studentName', label: 'Student' },
    { key: 'admissionNo', label: 'Adm No' },
    { key: 'source', label: 'Mode', render: (r) => <Badge>{r.source}</Badge> },
    { key: 'amountPaise', label: 'Amount', render: (r) => <strong style={{ color: 'var(--success)' }}>{formatINR(r.amountPaise)}</strong> },
    {
      key: 'pdf',
      label: 'PDF',
      render: (r) => (
        <Button
          variant="secondary"
          style={{ height: 28, padding: '0 8px', fontSize: 11 }}
          onClick={(e) => {
            e.stopPropagation();
            downloadPdf(r);
          }}
        >
          <IconDownload size={13} /> PDF
        </Button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 240 }}>
        <SearchableSelect
          label="Payment Mode"
          allLabel="All Modes"
          options={MODES}
          value={source}
          onChange={setSource}
        />
      </div>

      {isError && (
        <div style={{ padding: 20 }}>
          Unable to load receipts. <Button onClick={refetch}>Retry</Button>
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading receipts…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={data?.data || []}
          exportName="blessings-receipts"
          searchPlaceholder="Search receipt no or student…"
          emptyText="No receipts found for this period."
        />
      )}
    </div>
  );
}
