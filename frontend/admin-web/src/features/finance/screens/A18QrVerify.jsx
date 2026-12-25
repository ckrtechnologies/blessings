import { useMemo, useState } from 'react';
import { IconCheck, IconEye, IconSearch, IconX } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import DataTable from '@shared/web/DataTable';
import { RejectQrSchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import { useGetQrProofsQuery, useRejectQrProofMutation, useVerifyQrProofMutation } from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-18', title: 'QR Verification', path: 'qr-verify', section: 'Fees', states: ['default', 'loading', 'error'] };

const toRs = (paise) => Math.round(Number(paise || 0) / 100);
const toIso = (val) => {
  if (!val) return '';
  if (val instanceof Date) return val.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const str = String(val);
  return /^\d{4}-\d{2}-\d{2}/.test(str) ? str.slice(0, 10) : str;
};

const TONE = { pending: 'warn', verified: 'success', rejected: 'danger' };

export default function A18QrVerify() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('pending');
  const [term, setTerm] = useState('');
  const [selected, setSelected] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [reasonErr, setReasonErr] = useState('');

  const qrQ = useGetQrProofsQuery(statusFilter !== 'all' ? { status: statusFilter } : {});
  const [verifyQr, { isLoading: verifying }] = useVerifyQrProofMutation();
  const [rejectQr, { isLoading: rejecting }] = useRejectQrProofMutation();

  const rows = useMemo(() => {
    const list = Array.isArray(qrQ.data) ? qrQ.data : qrQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list
      .map((r) => ({
        ...r,
        amountRs: toRs(r.amountPaise),
        monthYm: toIso(r.month).slice(0, 7),
        paidOnIso: toIso(r.paidOn),
      }))
      .filter((r) => {
        if (!q) return true;
        return `${r.code || ''} ${r.studentName || ''} ${r.admissionNo || ''} ${r.utr || ''}`.toLowerCase().includes(q);
      });
  }, [qrQ.data, term]);

  const handleVerify = async () => {
    if (!selected) return;
    try {
      const res = await verifyQr(selected.id).unwrap();
      toast(`Verified ${selected.code} · Receipt ${res?.receiptNo || 'issued'}`);
      setSelected(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to verify QR proof'));
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    const v = validateWithZod(RejectQrSchema, { reason: rejectReason });
    if (!v.ok) {
      setReasonErr(v.firstError || 'Enter a valid reason');
      return;
    }
    try {
      await rejectQr({ id: selected.id, reason: v.data.reason }).unwrap();
      toast(`Rejected ${selected.code}`);
      setSelected(null);
      setRejectReason('');
      setReasonErr('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to reject QR proof'));
    }
  };

  const hdrs = ['Code', 'Student', 'Adm No', 'Month', 'Amount', 'UTR', 'UPI App', 'Paid On', 'Status'];
  const rws = rows.map((r) => [r.code, r.studentName, r.admissionNo, monthLabel(r.monthYm), r.amountRs, r.utr, r.upiApp || '—', formatDate(r.paidOnIso), r.status]);

  return (
    <>
      <DataTable
        q={qrQ}
        rows={rows}
        title={`UPI-QR Proofs (${rows.length})`}
        activeFilterCount={(term.trim() ? 1 : 0) + (statusFilter !== 'pending' ? 1 : 0)}
        columns={[
          { key: 'code', label: 'Code', sortValue: (r) => r.code || '', render: (r) => <b>{r.code}</b> },
          { key: 'studentName', label: 'Student', sortValue: (r) => r.studentName || '', render: (r) => <span><b>{r.studentName}</b> <span className={s.muted}>({r.admissionNo})</span></span> },
          { key: 'monthYm', label: 'Month', sortValue: (r) => r.monthYm, render: (r) => monthLabel(r.monthYm) },
          { key: 'amountRs', label: 'Amount', num: true, sortValue: (r) => r.amountRs, render: (r) => <b>{formatINR(r.amountRs)}</b> },
          { key: 'utr', label: 'UTR', render: (r) => r.utr },
          { key: 'upiApp', label: 'UPI App', render: (r) => r.upiApp || '—' },
          { key: 'paidOnIso', label: 'Paid On', sortValue: (r) => r.paidOnIso, render: (r) => formatDate(r.paidOnIso) },
          { key: 'status', label: 'Status', sortValue: (r) => r.status, render: (r) => <Badge tone={TONE[r.status] || 'brand'}>{r.status}</Badge> },
          {
            key: 'actions',
            label: 'Action',
            sort: false,
            render: (r) => (
              <Button
                size="xs"
                block={false}
                variant={r.status === 'pending' ? 'primary' : 'outline'}
                onClick={(ev) => {
                  ev.stopPropagation();
                  setRejectReason(r.reason || '');
                  setReasonErr('');
                  setSelected(r);
                }}
              >
                <IconEye size={13} />{r.status === 'pending' ? 'Review' : 'View'}
              </Button>
            ),
          },
        ]}
        toolbar={
          <>
            <label className={s.search}>
              <IconSearch size={16} />
              <input placeholder="Search code, student or UTR…" value={term} onChange={(e) => setTerm(e.target.value)} />
            </label>
            {[
              ['pending', 'Pending'],
              ['verified', 'Verified'],
              ['rejected', 'Rejected'],
              ['all', 'All'],
            ].map(([val, lbl]) => (
              <Chip key={val} active={statusFilter === val} onClick={() => setStatusFilter(val)}>{lbl}</Chip>
            ))}
          </>
        }
        empty="No QR proofs found"
        emptyText="No parent-submitted UPI-QR payment proofs match the selected filter."
        onExportCsv={() => { exportExcel('blessings-qr-proofs.csv', hdrs, rws); toast('Exported QR proofs to CSV'); }}
        onExportPdf={() => { if (!exportPdf('Blessings — UPI-QR Proofs', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
      />

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `QR Proof ${selected.code}` : 'QR Proof'} size="md">
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '12px 14px', borderRadius: 10, background: 'var(--color-bg-sunken)' }}>
              <div><small className={s.muted}>Student</small><div style={{ fontWeight: 700 }}>{selected.studentName} ({selected.admissionNo})</div></div>
              <div><small className={s.muted}>Month</small><div style={{ fontWeight: 600 }}>{monthLabel(selected.monthYm)}</div></div>
              <div><small className={s.muted}>Amount</small><div style={{ fontWeight: 700, color: 'var(--color-success)' }}>{formatINR(selected.amountRs)}</div></div>
              <div><small className={s.muted}>UTR · App</small><div style={{ fontWeight: 600 }}>{selected.utr} · {selected.upiApp || 'UPI'}</div></div>
              <div><small className={s.muted}>Paid On</small><div style={{ fontWeight: 600 }}>{formatDate(selected.paidOnIso)}</div></div>
              <div><small className={s.muted}>Status</small><div><Badge tone={TONE[selected.status] || 'brand'}>{selected.status}</Badge></div></div>
            </div>

            {selected.status === 'pending' ? (
              <>
                <Input
                  label="Rejection Reason (only if rejecting)"
                  placeholder="e.g. UTR not found in bank statement"
                  value={rejectReason}
                  onChange={(e) => { setRejectReason(e.target.value); setReasonErr(''); }}
                  error={reasonErr}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <Button size="sm" block={false} variant="danger" loading={rejecting} disabled={verifying || rejecting} onClick={handleReject}>
                    <IconX size={15} />Reject
                  </Button>
                  <Button size="sm" block={false} loading={verifying} disabled={verifying || rejecting} onClick={handleVerify}>
                    <IconCheck size={15} />Verify &amp; Issue Receipt
                  </Button>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button size="sm" block={false} variant="outline" onClick={() => setSelected(null)}>Close</Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
