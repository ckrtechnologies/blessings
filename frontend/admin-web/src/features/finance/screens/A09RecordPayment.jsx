// A-09 Record Offline Payment — matches prototype/admin-panel/features/finance/screens/A09RecordPayment.jsx
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IconCheck } from '@tabler/icons-react';
import { Button, Input, SearchableSelect } from '../../../shared/ui/index.js';
import { formatINR, monthLabel } from '../../../shared/utils/format.js';
import { useGetStudentLedgerQuery, useGetStudentsQuery } from '../../students/api.js';
import { useRecordOfflinePaymentMutation } from '../api.js';

const MODES = [
  { value: 'cash', label: 'Cash' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'transfer', label: 'Bank Transfer' },
];

export default function A09RecordPayment() {
  const [searchParams] = useSearchParams();
  const [studentId, setStudentId] = useState(searchParams.get('studentId') || '');
  const [feeId, setFeeId] = useState(searchParams.get('feeId') || '');
  const [source, setSource] = useState('cash');
  const [amountRupees, setAmountRupees] = useState('');
  const [ref, setRef] = useState('');
  const [receivedOn, setReceivedOn] = useState(new Date().toISOString().slice(0, 10));
  const [err, setErr] = useState('');
  const [receiptNo, setReceiptNo] = useState('');

  const { data: stRes } = useGetStudentsQuery({ status: 'active' });
  const { data: ledgerRes } = useGetStudentLedgerQuery(studentId, { skip: !studentId });
  const [recordPayment, { isLoading }] = useRecordOfflinePaymentMutation();

  const studentOpts = (stRes?.data || []).map((s) => ({
    value: s.id,
    label: `${s.name} (${s.admissionNo})`,
  }));

  const unpaidFees = (ledgerRes?.data?.fees || []).filter(
    (f) => Number(f.amountPaise) - Number(f.paidPaise || 0) > 0
  );
  const feeOpts = unpaidFees.map((f) => ({
    value: f.id,
    label: `${monthLabel(f.month)} · Due ${formatINR(Number(f.amountPaise) - Number(f.paidPaise || 0))}`,
  }));

  useEffect(() => {
    if (feeId) {
      const f = unpaidFees.find((x) => x.id === feeId);
      if (f) {
        setAmountRupees(String(Math.round((Number(f.amountPaise) - Number(f.paidPaise || 0)) / 100)));
      }
    }
  }, [feeId, unpaidFees]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setReceiptNo('');
    if (!feeId) {
      setErr('Select a pending fee invoice');
      return;
    }
    try {
      const res = await recordPayment({
        feeId,
        source,
        amountPaise: Math.round(Number(amountRupees) * 100),
        receivedOn,
        registerRef: source === 'cash' ? ref.trim() : null,
        reference: source !== 'cash' ? ref.trim() : null,
      }).unwrap();
      setReceiptNo(res.data.receiptNo);
      setRef('');
    } catch (apiErr) {
      setErr(apiErr?.data?.error?.message || 'Failed to record payment');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        maxWidth: 760,
      }}
    >
      <h2 style={{ margin: 0, fontSize: 18 }}>Record Offline Payment</h2>
      {err && (
        <div style={{ background: 'var(--error-bg)', color: 'var(--error)', padding: 12, borderRadius: 8 }}>
          {err}
        </div>
      )}
      {receiptNo && (
        <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: 12, borderRadius: 8, fontWeight: 700 }}>
          Payment recorded! Issued Receipt: {receiptNo}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <SearchableSelect
          label="Student"
          allLabel="Select student…"
          options={studentOpts}
          value={studentId}
          onChange={(v) => {
            setStudentId(v);
            setFeeId('');
            setAmountRupees('');
          }}
        />
        <SearchableSelect
          label="Pending Fee Month"
          allLabel="Select fee…"
          options={feeOpts}
          value={feeId}
          onChange={setFeeId}
        />
        <SearchableSelect
          label="Payment Mode"
          allLabel="Cash"
          options={MODES}
          value={source}
          onChange={(v) => v && setSource(v)}
        />
        <Input
          label="Amount (₹)"
          type="number"
          min="1"
          required
          value={amountRupees}
          onChange={(e) => setAmountRupees(e.target.value)}
        />
        <Input
          label={source === 'cash' ? 'Register Ref (e.g. Pg 42 #3)' : 'Cheque / UTR Reference'}
          required
          value={ref}
          onChange={(e) => setRef(e.target.value)}
        />
        <Input
          label="Received Date"
          type="date"
          required
          value={receivedOn}
          onChange={(e) => setReceivedOn(e.target.value)}
        />
      </div>

      <div>
        <Button type="submit" loading={isLoading}>
          <IconCheck size={16} /> Record Payment & Issue Receipt
        </Button>
      </div>
    </form>
  );
}
