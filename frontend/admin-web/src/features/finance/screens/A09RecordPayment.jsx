import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { IconBuildingBank, IconCash, IconCheck, IconFileTypePdf, IconNotes, IconQrcode } from '@tabler/icons-react';
import { Badge, Button, Chip, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { OfflinePaymentSchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import { useGetStudentLedgerQuery, useGetStudentsQuery, useRecordOfflinePaymentMutation } from '../../../store/adminApi';
import { openReceiptPdf } from '../utils/openReceiptPdf';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-09', title: 'Record Payment', path: 'record-payment', section: 'Fees', states: ['default', 'success'] };

const toRs = (paise) => Number((Number(paise || 0) / 100).toFixed(2));
const toIso = (val) => {
  if (!val) return '';
  if (val instanceof Date) return val.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const str = String(val);
  return /^\d{4}-\d{2}-\d{2}/.test(str) ? str.slice(0, 10) : str;
};

export default function A09RecordPayment() {
  const toast = useToast();
  const [params] = useSearchParams();
  const accessToken = useSelector((st) => st.auth.accessToken);
  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  const [studentId, setStudentId] = useState(params.get('studentId') || '');
  const [feeId, setFeeId] = useState(params.get('feeId') || '');
  const [source, setSource] = useState('cash');
  const [amountRs, setAmountRs] = useState('');
  const [receivedOn, setReceivedOn] = useState(todayIst);
  const [registerRef, setRegisterRef] = useState('');
  const [reference, setReference] = useState('');
  const [fieldErrs, setFieldErrs] = useState({});
  const [settled, setSettled] = useState(null);

  const studentsQ = useGetStudentsQuery();
  const students = useMemo(() => {
    const list = Array.isArray(studentsQ.data) ? studentsQ.data : studentsQ.data?.items || [];
    return list;
  }, [studentsQ.data]);

  const ledgerQ = useGetStudentLedgerQuery(studentId, { skip: !studentId });
  const unpaidFees = useMemo(() => {
    const list = ledgerQ.data?.fees || [];
    return list
      .map((f) => {
        const balancePaise = Math.max(0, Number(f.amountPaise || 0) - Number(f.paidPaise || 0));
        const net = toRs(f.amountPaise);
        const paid = toRs(f.paidPaise);
        const balance = toRs(balancePaise);
        return { ...f, monthYm: toIso(f.month).slice(0, 7), net, paid, balance, balancePaise };
      })
      .filter((f) => f.balancePaise > 0);
  }, [ledgerQ.data]);

  const selectedFee = useMemo(() => unpaidFees.find((f) => f.id === feeId) || null, [unpaidFees, feeId]);
  const selectedStudent = useMemo(() => students.find((st) => st.id === studentId) || null, [students, studentId]);

  useEffect(() => {
    if (!feeId && unpaidFees.length > 0) {
      setFeeId(unpaidFees[0].id);
      setAmountRs(String(unpaidFees[0].balance));
    }
  }, [unpaidFees, feeId]);

  useEffect(() => {
    if (selectedFee) {
      setAmountRs(String(selectedFee.balance));
    }
  }, [selectedFee]);

  const [recordOffline, { isLoading }] = useRecordOfflinePaymentMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      feeId,
      source,
      amountPaise: Math.round(Number(amountRs || 0) * 100),
      receivedOn,
      registerRef: source === 'cash' ? (registerRef.trim() || null) : null,
      reference: source !== 'cash' ? reference.trim() : null,
    };

    const v = validateWithZod(OfflinePaymentSchema, payload);
    if (!v.ok) {
      setFieldErrs(v.errors);
      toast.error(v.firstError || 'Check payment fields');
      return;
    }

    if (selectedFee && payload.amountPaise > selectedFee.balancePaise) {
      setFieldErrs({ amountPaise: `Cannot exceed remaining balance (${formatINR(selectedFee.balance)})` });
      toast.error(`Amount exceeds remaining balance (${formatINR(selectedFee.balance)})`);
      return;
    }

    setFieldErrs({});
    try {
      const res = await recordOffline(v.data).unwrap();
      setSettled({
        ...res,
        studentName: selectedStudent?.name || 'Student',
        admissionNo: selectedStudent?.admissionNo || '',
        monthYm: selectedFee?.monthYm || '',
        amountRs: Number(amountRs),
        source,
        receivedOn,
      });
      toast(`Payment recorded · Receipt ${res.receiptNo}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to record payment'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 760 }}>
      {settled && (
        <div className={s.panel} style={{ background: '#ecfdf5', borderColor: '#a7f3d0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#065f46' }}>
              <IconCheck size={20} />
              <div>
                <div style={{ fontWeight: 700 }}>Payment Settled · Receipt {settled.receiptNo}</div>
                <div style={{ fontSize: 12 }}>
                  {settled.studentName} ({settled.admissionNo}) · {monthLabel(settled.monthYm)} · {formatINR(settled.amountRs)} via {settled.source.toUpperCase()} on {formatDate(settled.receivedOn)}
                </div>
              </div>
            </div>
            {settled.receiptId && (
              <Button size="sm" block={false} onClick={() => openReceiptPdf(accessToken, settled.receiptId, settled.receiptNo, toast)}>
                <IconFileTypePdf size={16} />Download Receipt PDF
              </Button>
            )}
          </div>
        </div>
      )}

      <form className={s.panel} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 className={s.pTitle}>
          <span>Record Offline / Counter Payment</span>
          {selectedFee && <Badge tone="warn">Balance: {formatINR(selectedFee.balance)}</Badge>}
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <SearchSelect
            label="Student"
            value={studentId}
            onChange={(val) => {
              setStudentId(val);
              setFeeId('');
              setSettled(null);
              setFieldErrs({});
            }}
            options={students.map((st) => ({ value: st.id, label: st.name, sub: st.admissionNo }))}
            searchPlaceholder="Search student…"
          />
          <SearchSelect
            label="Fee Month"
            value={feeId}
            onChange={(val) => {
              setFeeId(val);
              setFieldErrs({});
            }}
            options={unpaidFees.map((f) => ({
              value: f.id,
              label: `${monthLabel(f.monthYm)} — Bal ${formatINR(f.balance)}`,
              sub: `Net ${formatINR(f.net)} · Paid ${formatINR(f.paid)}`,
            }))}
            searchPlaceholder="Select unpaid month…"
          />
        </div>
        {fieldErrs.feeId && <div style={{ color: 'var(--color-error)', fontSize: 12, fontWeight: 600 }}>{fieldErrs.feeId}</div>}

        <div>
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: 'var(--color-text-secondary)' }}>Payment Mode</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              ['cash', 'Cash', IconCash],
              ['upi_qr', 'UPI-QR', IconQrcode],
              ['cheque', 'Cheque', IconNotes],
              ['transfer', 'Bank Transfer', IconBuildingBank],
            ].map(([val, lbl, Icon]) => (
              <Chip key={val} active={source === val} onClick={() => { setSource(val); setFieldErrs({}); }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon size={15} />{lbl}</span>
              </Chip>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Input
            label="Amount (₹)"
            type="number"
            min="0.01"
            step="0.01"
            value={amountRs}
            onChange={(e) => { setAmountRs(e.target.value); setFieldErrs({}); }}
            error={fieldErrs.amountPaise || ''}
            required
          />
          <Input
            label="Received On"
            type="date"
            value={receivedOn}
            onChange={(e) => { setReceivedOn(e.target.value); setFieldErrs({}); }}
            error={fieldErrs.receivedOn || ''}
            required
          />
        </div>

        {source === 'cash' ? (
          <Input
            label="Cash Register Ref (optional)"
            placeholder="e.g. Register Pg 4 #12"
            value={registerRef}
            onChange={(e) => setRegisterRef(e.target.value)}
            error={fieldErrs.registerRef || ''}
          />
        ) : (
          <Input
            label="UTR / Cheque / Bank Reference"
            placeholder="Enter transaction reference"
            value={reference}
            onChange={(e) => { setReference(e.target.value); setFieldErrs({}); }}
            error={fieldErrs.reference || ''}
            required
          />
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button type="submit" size="sm" block={false} loading={isLoading} disabled={isLoading || !feeId}>
            {isLoading ? 'Settling…' : 'Record Payment & Issue Receipt'}
          </Button>
        </div>
      </form>
    </div>
  );
}
