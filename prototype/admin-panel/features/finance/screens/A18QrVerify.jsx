import { useMemo, useState } from 'react';
import { IconCheck, IconEye, IconSearch, IconX } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-18', title: 'QR Verification', path: 'qr-verify', section: 'Fees', states: ['default', 'loading', 'empty'] };

export default function A18QrVerify() {
  const toast = useToast();
  const { students, qrProofs, verifyQrProof, rejectQrProof } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [term, setTerm] = useState('');
  const [previewProof, setPreviewProof] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState('UTR not found in bank statement');

  const enriched = useMemo(() => {
    return (qrProofs || []).map((q) => {
      const st = students.find((s) => s.id === q.studentId) || { id: q.studentId, name: 'Student', adm: '—', parent: '—' };
      return { ...q, st };
    });
  }, [qrProofs, students]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (term && !(r.st.name + r.st.adm + (r.utr || '') + (r.receiptNo || '')).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, term]);

  const onVerify = (r) => {
    const rcp = verifyQrProof(r.id);
    toast(`Verified QR payment for ${r.st.name} · Receipt ${rcp}`);
  };

  const onConfirmReject = () => {
    if (!rejectTarget) return;
    rejectQrProof(rejectTarget.id, reason.trim() || 'UTR not matched');
    toast(`Rejected QR proof for ${rejectTarget.st.name}`);
    setRejectTarget(null);
  };

  const exportHeaders = ['S.No', 'Date', 'Student', 'Admission No', 'Amount', 'UTR / Reference', 'Receipt No', 'Status'];
  const exportRows = rows.map((r, i) => [i + 1, r.date || '—', r.st.name, r.st.adm, r.amount, r.utr || '—', r.receiptNo || '—', r.status]);
  const onCsv = () => { exportExcel('blessings-qr-verifications.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} QR proofs to CSV`); };
  const onPdf = () => { if (!exportPdf('UPI QR Verifications', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'date', label: 'Date', render: (r) => (r.date ? formatDate(r.date) : '—') },
    { key: 'student', label: 'Student', sortValue: (r) => r.st.name, render: (r) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={r.st.avatar || r.studentId} name={r.st.name} size="xs" /><span><b>{r.st.name}</b> <span className={p.muted}>({r.st.adm})</span></span></span> },
    { key: 'amount', label: 'Amount', num: true, render: (r) => <span className={p.money}>{formatINR(r.amount)}</span> },
    { key: 'utr', label: 'UTR / Reference', render: (r) => <code>{r.utr || '—'}</code> },
    { key: 'proof', label: 'Screenshot', sort: false, render: (r) => (
      <button type="button" className={p.tblBtn} onClick={() => setPreviewProof(r)}><IconEye size={14} />{r.screenshot ? 'View proof' : 'Details'}</button>
    ) },
    { key: 'receiptNo', label: 'Receipt', render: (r) => r.receiptNo || '—' },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (r) => (
      r.status === 'Pending' ? (
        <span className={p.tblActs}>
          <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={() => onVerify(r)}><IconCheck size={14} />Verify</button>
          <button type="button" className={p.tblBtn} onClick={() => { setRejectTarget(r); setReason('UTR not found in bank statement'); }}><IconX size={14} />Reject</button>
        </span>
      ) : <span className={p.muted}>{r.receiptNo || r.reason || 'Done'}</span>
    ) },
  ];

  const activeFilters = (statusFilter !== 'Pending' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="QR Verification"
        desc="Verify parent UPI QR payment proofs against bank statements to settle fees and issue receipts."
      />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        empty="No QR proofs to verify"
        emptyText="Parent-submitted UPI QR payment proofs will appear here for Super Admin verification."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search student, UTR or receipt…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['Pending', 'Verified', 'Rejected', 'All'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />

      <Modal
        open={!!previewProof}
        onClose={() => setPreviewProof(null)}
        title={`Payment Proof · ${previewProof?.st?.name || ''}`}
        width="md"
        footer={previewProof?.status === 'Pending' ? (
          <>
            <Button size="sm" block={false} variant="danger" onClick={() => { setRejectTarget(previewProof); setPreviewProof(null); setReason('UTR not found in bank statement'); }}>Reject</Button>
            <Button size="sm" block={false} onClick={() => { onVerify(previewProof); setPreviewProof(null); }}>Verify &amp; Issue Receipt</Button>
          </>
        ) : <Button size="sm" block={false} variant="outline" onClick={() => setPreviewProof(null)}>Close</Button>}
      >
        {previewProof && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className={p.kv}>Student<b>{previewProof.st?.name} ({previewProof.st?.adm})</b></div>
            <div className={p.kv}>Amount<b>{formatINR(previewProof.amount)}</b></div>
            <div className={p.kv}>UTR / Reference<b><code>{previewProof.utr || '—'}</code></b></div>
            <div className={p.kv}>Paid on<b>{previewProof.date ? formatDate(previewProof.date) : '—'}</b></div>
            {previewProof.screenshot ? (
              <img src={previewProof.screenshot} alt="Payment proof" style={{ width: '100%', maxHeight: 340, objectFit: 'contain', borderRadius: 10, border: '1px solid #E2E8F0', background: '#F8FAFC' }} />
            ) : (
              <p className={p.muted} style={{ margin: 0 }}>No screenshot image attached ({previewProof.fileName || 'UTR only'}).</p>
            )}
          </div>
        )}
      </Modal>
      <Modal
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title={`Reject QR proof · ${rejectTarget?.st?.name || ''}`}
        width="sm"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button><Button size="sm" block={false} onClick={onConfirmReject}>Confirm reject</Button></>}
      >
        <Input label="Reason for rejection" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </>
  );
}
