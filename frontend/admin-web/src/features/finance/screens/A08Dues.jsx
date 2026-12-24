// A-08 Dues & Overdue — matches prototype/admin-panel/features/finance/screens/A08Dues.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconBell, IconCash } from '@tabler/icons-react';
import { Badge, Button, DataTable, SearchableSelect } from '../../../shared/ui/index.js';
import { formatDate, formatINR, monthLabel } from '../../../shared/utils/format.js';
import { useGetDuesQuery, useRemindFeeMutation } from '../api.js';

const FILTER_OPTS = [
  { value: 'due', label: 'Due' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'part_paid', label: 'Part Paid' },
  { value: 'awaiting_verification', label: 'Awaiting QR Verification' },
];

export default function A08Dues() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('');
  const [msg, setMsg] = useState('');
  const { data, isLoading, isError, refetch } = useGetDuesQuery(filter);
  const [remindFee] = useRemindFeeMutation();

  const rows = (data?.data || []).map((r) => ({
    ...r,
    balancePaise: Math.max(0, Number(r.amountPaise || 0) - Number(r.paidPaise || 0)),
  }));

  const columns = [
    { key: 'admissionNo', label: 'Adm No' },
    { key: 'studentName', label: 'Student', render: (r) => <strong>{r.studentName}</strong> },
    { key: 'month', label: 'Month', render: (r) => monthLabel(r.month) },
    { key: 'dueOn', label: 'Due Date', render: (r) => formatDate(r.dueOn) },
    { key: 'amountPaise', label: 'Total Fee', render: (r) => formatINR(r.amountPaise) },
    {
      key: 'balancePaise',
      label: 'Balance Due',
      render: (r) => <strong style={{ color: 'var(--error)' }}>{formatINR(r.balancePaise)}</strong>,
    },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button
            style={{ height: 28, padding: '0 8px', fontSize: 11 }}
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/record-payment?studentId=${r.studentId}&feeId=${r.id}`);
            }}
          >
            <IconCash size={13} /> Record
          </Button>
          <Button
            variant="secondary"
            style={{ height: 28, padding: '0 8px', fontSize: 11 }}
            onClick={async (e) => {
              e.stopPropagation();
              await remindFee(r.id);
              setMsg(`Reminder queued for ${r.studentName}.`);
            }}
          >
            <IconBell size={13} /> Remind
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {msg && (
        <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: 12, borderRadius: 8, fontWeight: 600 }}>
          {msg}
        </div>
      )}

      <div style={{ width: 260 }}>
        <SearchableSelect
          label="Status Filter"
          allLabel="All Pending Dues"
          options={FILTER_OPTS}
          value={filter}
          onChange={setFilter}
        />
      </div>

      {isError && (
        <div style={{ padding: 20 }}>
          Unable to load dues. <Button onClick={refetch}>Retry</Button>
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading dues…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          exportName="blessings-dues"
          searchPlaceholder="Search student or admission no…"
          onRowClick={(r) => navigate(`/students/${r.studentId}`)}
          emptyText="No pending dues."
        />
      )}
    </div>
  );
}
