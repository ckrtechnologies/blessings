import { useMemo, useState } from 'react';
import { IconCheck, IconReceipt2 } from '@tabler/icons-react';
import { Button, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatINR, monthLabel } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-09', title: 'Record Payment', path: 'record-payment', section: 'Fees', states: ['default', 'empty'] };
const MODES = ['Cash', 'Cheque', 'Bank Transfer', 'UPI QR', 'Online Gateway'].map((m) => ({ value: m, label: m }));

export default function A09RecordPayment() {
  const go = useGo();
  const toast = useToast();
  const { students, fees, recordOfflinePayment } = useProtoStore();

  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [feeId, setFeeId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [ref, setRef] = useState('');
  const [paidOn, setPaidOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [lastReceipt, setLastReceipt] = useState('');

  const studentFees = useMemo(() => {
    return fees
      .filter((f) => f.studentId === studentId)
      .map((f) => {
        const net = Math.max(0, f.amount - (f.discount || 0));
        const balance = Math.max(0, net - (f.paid || 0));
        return { ...f, net, balance };
      });
  }, [fees, studentId]);

  const onSelectStudent = (id) => {
    setStudentId(id);
    const pending = fees.find((f) => f.studentId === id && Math.max(0, f.amount - (f.discount || 0) - (f.paid || 0)) > 0);
    setFeeId(pending?.id || '');
    if (pending) {
      const bal = Math.max(0, pending.amount - (pending.discount || 0) - (pending.paid || 0));
      setAmount(String(bal));
    } else {
      setAmount('');
    }
  };

  const onSelectFee = (fId) => {
    setFeeId(fId);
    const f = studentFees.find((x) => x.id === fId);
    if (f) setAmount(String(f.balance));
  };

  const submit = () => {
    const numAmt = Number(amount);
    if (!studentId || !numAmt || numAmt <= 0) {
      toast('Select a student and enter a valid amount');
      return;
    }
    const rcp = recordOfflinePayment({
      studentId,
      feeId: feeId || studentFees[0]?.id,
      amount: numAmt,
      method,
      ref: ref.trim(),
      paidOn,
      note: note.trim(),
    });
    setLastReceipt(rcp);
    toast(`Payment recorded · Receipt ${rcp}`);
    setAmount('');
    setRef('');
    setNote('');
  };

  return (
    <>
      <PageHeader
        title="Record Payment"
        desc="Super Admin exclusive: record Cash, Cheque, Bank Transfer, or offline payments and issue a receipt."
        actions={<Button size="sm" block={false} variant="outline" onClick={() => go('receipts')}><IconReceipt2 size={16} />All receipts</Button>}
      />

      {lastReceipt && (
        <div className={s.banner} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span><IconCheck size={16} /> Payment settled! Receipt <b>{lastReceipt}</b> generated.</span>
          <Button size="sm" block={false} variant="outline" onClick={() => go('receipts')}>View receipt</Button>
        </div>
      )}

      <div className={s.form}>
        <Section title="Payment details" sub="Front Desk cannot record money; only Super Admin can settle fees.">
          <SearchSelect
            label="Student *"
            value={studentId}
            onChange={onSelectStudent}
            placeholder={students.length ? 'Select student…' : 'No students admitted yet'}
            options={students.map((st) => ({ value: st.id, label: `${st.name} · ${st.adm}`, sub: `${st.parent} · ${st.phone}` }))}
            searchPlaceholder="Search student name or admission no…"
          />
          <SearchSelect
            label="Fee Invoice"
            value={feeId}
            onChange={onSelectFee}
            placeholder={studentFees.length ? 'Select invoice…' : 'No invoices for student'}
            options={studentFees.map((f) => ({ value: f.id, label: `${monthLabel(f.month)} · Bal ${formatINR(f.balance)}`, sub: `Fee ${formatINR(f.net)} · ${f.status}` }))}
          />
          <Input label="Amount received (₹) *" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 11000" />
          <SearchSelect label="Payment mode *" value={method} onChange={setMethod} options={MODES} />
          <Input label="Reference / UTR / Cheque no." value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Optional for cash; UTR for bank/UPI" />
          <Input label="Payment date *" type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
          <Full><Input label="Internal note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Received by Maninder Ma'am at centre" /></Full>
        </Section>

        <div className={s.btnRow} style={{ justifyContent: 'flex-end', marginTop: 8 }}>
          <Button size="sm" block={false} variant="outline" onClick={() => go('dues')}>Cancel</Button>
          <Button size="sm" block={false} disabled={!studentId || !(Number(amount) > 0)} onClick={submit}><IconCheck size={16} />Record payment &amp; issue receipt</Button>
        </div>
      </div>
    </>
  );
}
