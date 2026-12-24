// A-18 QR Verification — matches prototype/admin-panel/features/finance/screens/A18QrVerify.jsx
import { useState } from 'react';
import { IconCheck, IconX } from '@tabler/icons-react';
import { Badge, Button, DataTable, Input, SearchableSelect } from '../../../shared/ui/index.js';
import { formatDate, formatINR } from '../../../shared/utils/format.js';
import { useGetQrProofsQuery, useRejectQrProofMutation, useVerifyQrProofMutation } from '../api.js';

const STATUS_OPTS = [
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
];

export default function A18QrVerify() {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState('UTR not found in bank statement');
  const [msg, setMsg] = useState('');

  const { data, isLoading, isError, refetch } = useGetQrProofsQuery(statusFilter);
  const [verifyProof, { isLoading: verifying }] = useVerifyQrProofMutation();
  const [rejectProof, { isLoading: rejecting }] = useRejectQrProofMutation();

  const handleVerify = async (row) => {
    setMsg('');
    const res = await verifyProof(row.id).unwrap();
    setMsg(`Verified ${row.studentName} · Receipt ${res.data.receiptNo} issued.`);
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    setMsg('');
    await rejectProof({ id: rejectTarget.id, reason: reason.trim() || 'UTR mismatch' }).unwrap();
    setMsg(`Rejected QR proof ${rejectTarget.code}.`);
    setRejectTarget(null);
  };

  const columns = [
    { key: 'code', label: 'Proof ID' },
    { key: 'paidOn', label: 'Paid On', render: (r) => formatDate(r.paidOn) },
    { key: 'studentName', label: 'Student', render: (r) => <strong>{r.studentName}</strong> },
    { key: 'utr', label: '12-Digit UTR' },
    { key: 'upiApp', label: 'App', render: (r) => r.upiApp || 'UPI' },
    { key: 'amountPaise', label: 'Amount', render: (r) => <strong>{formatINR(r.amountPaise)}</strong> },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) =>
        r.status === 'pending' ? (
          <div style={{ display: 'flex', gap: 6 }}>
            <Button
              style={{ height: 28, padding: '0 8px', fontSize: 11 }}
              disabled={verifying}
              onClick={(e) => {
                e.stopPropagation();
                handleVerify(r);
              }}
            >
              <IconCheck size={13} /> Verify
            </Button>
            <Button
              variant="secondary"
              style={{ height: 28, padding: '0 8px', fontSize: 11 }}
              onClick={(e) => {
                e.stopPropagation();
                setRejectTarget(r);
              }}
            >
              <IconX size={13} /> Reject
            </Button>
          </div>
        ) : (
          r.reason || '—'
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

      {rejectTarget && (
        <div
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--error)',
            borderRadius: 12,
            padding: 16,
            display: 'flex',
            gap: 12,
            alignItems: 'flex-end',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, minWidth: 260 }}>
            <Input
              label={`Rejection Reason for ${rejectTarget.studentName} (${rejectTarget.utr})`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <Button onClick={handleReject} loading={rejecting}>
            Confirm Reject
          </Button>
          <Button variant="secondary" onClick={() => setRejectTarget(null)}>
            Cancel
          </Button>
        </div>
      )}

      <div style={{ width: 240 }}>
        <SearchableSelect
          label="Status"
          allLabel="All Proofs"
          options={STATUS_OPTS}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      {isError && (
        <div style={{ padding: 20 }}>
          Unable to load QR proofs. <Button onClick={refetch}>Retry</Button>
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading QR proofs…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={data?.data || []}
          exportName="blessings-qr-proofs"
          searchPlaceholder="Search student, UTR, or proof ID…"
          emptyText="No QR proofs matching this status."
        />
      )}
    </div>
  );
}
