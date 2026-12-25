import { useEffect, useState } from 'react';
import { IconCash, IconCheck, IconCopy, IconCreditCard, IconFileTypePdf, IconQrcode, IconRefresh } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { useCreatePaymentOrderMutation, useLazyGetPaymentOrderQuery, useRecordOfflinePaymentMutation } from '../../../store/deskApi';

export default function RecordFeeModal({ open, onClose, fee, student, onOpenReceipt }) {
  const toast = useToast();
  const [recordOfflinePayment, { isLoading }] = useRecordOfflinePaymentMutation();
  const [createPaymentOrder, { isLoading: orderCreating }] = useCreatePaymentOrderMutation();
  const [fetchPaymentOrder, { isFetching: orderPolling }] = useLazyGetPaymentOrderQuery();

  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [mode, setMode] = useState('cash');
  const [amountRs, setAmountRs] = useState('');
  const [receivedOn, setReceivedOn] = useState(todayIst);
  const [registerRef, setRegisterRef] = useState('');
  const [reference, setReference] = useState('');
  const [provider, setProvider] = useState('razorpay');
  const [onlineOrder, setOnlineOrder] = useState(null);
  const [settled, setSettled] = useState(null);

  useEffect(() => {
    if (!open || !fee) return;
    setMode('cash');
    setAmountRs(String(Math.max(0, Number(fee.balance || 0))));
    setReceivedOn(todayIst);
    setRegisterRef('');
    setReference('');
    setProvider('razorpay');
    setOnlineOrder(null);
    setSettled(null);
  }, [open, fee, todayIst]);

  useEffect(() => {
    if (!open || mode !== 'online' || !onlineOrder?.id || settled) return undefined;
    const timer = setInterval(async () => {
      try {
        const latest = await fetchPaymentOrder(onlineOrder.id).unwrap();
        setOnlineOrder(latest);
        if (latest.status === 'paid') {
          setSettled({
            receiptId: latest.receiptId || null,
            receiptNo: latest.receiptNo || 'Issued',
            feeStatus: 'paid',
            amountRs: Math.round(Number(latest.amountPaise || 0) / 100),
            mode: 'gateway',
            ref: latest.providerOrderId || latest.id,
            receivedOn: todayIst,
          });
          toast('Online payment confirmed!');
        }
      } catch {
        // ignore transient poll errors
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [open, mode, onlineOrder?.id, settled, fetchPaymentOrder, todayIst, toast]);

  if (!fee || !student) return null;

  const maxBalance = Math.max(0, Number(fee.balance || 0));
  const parsedAmount = Number(amountRs || 0);

  const handleCreateOrder = async () => {
    try {
      const order = await createPaymentOrder({
        studentId: student.id,
        feeId: fee.id,
        provider,
      }).unwrap();
      setOnlineOrder(order);
      toast(`Created ${provider} order ${order.providerOrderId || ''}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to create online payment order'));
    }
  };

  const handleCheckOrder = async () => {
    if (!onlineOrder?.id) return;
    try {
      const latest = await fetchPaymentOrder(onlineOrder.id).unwrap();
      setOnlineOrder(latest);
      if (latest.status === 'paid') {
        setSettled({
          receiptId: latest.receiptId || null,
          receiptNo: latest.receiptNo || 'Issued',
          feeStatus: 'paid',
          amountRs: Math.round(Number(latest.amountPaise || 0) / 100),
          mode: 'gateway',
          ref: latest.providerOrderId || latest.id,
          receivedOn: todayIst,
        });
        toast('Online payment confirmed!');
      } else {
        toast(`Order status: ${latest.status}`);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to check order status'));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('Enter a valid amount greater than ₹0');
      return;
    }
    if (maxBalance > 0 && parsedAmount > maxBalance) {
      toast.error(`Amount cannot exceed remaining balance (${formatINR(maxBalance)})`);
      return;
    }
    if (mode === 'upi_qr' && !reference.trim()) {
      toast.error('Enter the UPI / UTR transaction reference');
      return;
    }

    try {
      const res = await recordOfflinePayment({
        studentId: student.id,
        feeId: fee.id,
        source: mode,
        amountPaise: Math.round(parsedAmount * 100),
        receivedOn,
        registerRef: mode === 'cash' ? (registerRef.trim() || null) : null,
        reference: mode === 'upi_qr' ? reference.trim() : null,
      }).unwrap();

      setSettled({
        ...res,
        amountRs: parsedAmount,
        mode,
        ref: mode === 'cash' ? (registerRef.trim() || 'Counter Cash') : reference.trim(),
        receivedOn,
      });
      toast(`Payment recorded · Receipt ${res.receiptNo}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to record payment'));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={settled ? 'Receipt Generated' : 'Record Fee Payment'} size="md">
      {settled ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46' }}>
            <IconCheck size={20} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Payment Recorded Successfully</div>
              <div style={{ fontSize: 12 }}>Receipt <b>{settled.receiptNo}</b> issued for {student.name}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '12px 14px', borderRadius: 10, background: 'var(--color-bg-sunken)' }}>
            <div><small style={{ color: 'var(--color-text-muted)' }}>Student</small><div style={{ fontWeight: 600 }}>{student.name} ({student.adm})</div></div>
            <div><small style={{ color: 'var(--color-text-muted)' }}>Fee Month</small><div style={{ fontWeight: 600 }}>{monthLabel(fee.month)}</div></div>
            <div><small style={{ color: 'var(--color-text-muted)' }}>Amount Paid</small><div style={{ fontWeight: 700, color: '#065f46' }}>{formatINR(settled.amountRs)}</div></div>
            <div><small style={{ color: 'var(--color-text-muted)' }}>Mode · Ref</small><div style={{ fontWeight: 600 }}>{settled.mode === 'upi_qr' ? 'UPI QR' : settled.mode === 'gateway' ? 'Online (Gateway)' : 'Cash'} · {settled.ref}</div></div>
            <div><small style={{ color: 'var(--color-text-muted)' }}>Paid On</small><div style={{ fontWeight: 600 }}>{formatDate(settled.receivedOn)}</div></div>
            <div><small style={{ color: 'var(--color-text-muted)' }}>Fee Status</small><div><Badge tone={settled.feeStatus === 'paid' ? 'success' : 'brand'}>{String(settled.feeStatus || 'paid').replace(/_/g, ' ')}</Badge></div></div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
            <Button size="sm" block={false} variant="outline" onClick={onClose}>Close</Button>
            {settled.receiptId && (
              <Button size="sm" block={false} onClick={() => onOpenReceipt(settled.receiptId, settled.receiptNo)}>
                <IconFileTypePdf size={16} />Download Receipt PDF
              </Button>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 10, background: 'var(--color-bg-sunken)' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{student.name} <span style={{ fontWeight: 500, color: 'var(--color-text-muted)' }}>({student.adm})</span></div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>Fee Month: <b>{monthLabel(fee.month)}</b> · Net {formatINR(fee.net)}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <small style={{ color: 'var(--color-text-muted)' }}>Remaining Balance</small>
              <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-danger)' }}>{formatINR(maxBalance)}</div>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: 'var(--color-text-secondary)' }}>Payment Mode</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Chip active={mode === 'cash'} onClick={() => setMode('cash')}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IconCash size={15} />Cash</span>
              </Chip>
              <Chip active={mode === 'upi_qr'} onClick={() => setMode('upi_qr')}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IconQrcode size={15} />UPI-QR</span>
              </Chip>
              <Chip active={mode === 'online'} onClick={() => setMode('online')}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IconCreditCard size={15} />Online</span>
              </Chip>
            </div>
          </div>

          {mode === 'online' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Chip active={provider === 'razorpay'} onClick={() => setProvider('razorpay')}>Razorpay</Chip>
                <Chip active={provider === 'cashfree'} onClick={() => setProvider('cashfree')}>Cashfree</Chip>
              </div>
              {onlineOrder ? (
                <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--color-bg-sunken)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b>Order: {onlineOrder.providerOrderId}</b>
                    <Badge tone={onlineOrder.status === 'paid' ? 'success' : 'brand'}>{onlineOrder.status}</Badge>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                    Amount: <b>{formatINR(Math.round(Number(onlineOrder.amountPaise || 0) / 100))}</b> · Waiting for parent payment &amp; webhook confirmation (auto-refreshing every 5s).
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    <Button
                      type="button"
                      size="xs"
                      block={false}
                      variant="outline"
                      onClick={() => {
                        const msg = `Blessings Fee Payment Request\nStudent: ${student.name} (${student.adm})\nMonth: ${monthLabel(fee.month)}\nAmount: ${formatINR(Math.round(Number(onlineOrder.amountPaise || 0) / 100))}\nOrder Ref: ${onlineOrder.providerOrderId} (${provider})`;
                        navigator.clipboard?.writeText(msg).catch(() => {});
                        toast('Payment request copied to clipboard');
                      }}
                    >
                      <IconCopy size={14} />Copy payment request
                    </Button>
                    <Button type="button" size="xs" block={false} variant="outline" loading={orderPolling} onClick={handleCheckOrder}>
                      <IconRefresh size={14} />Check status
                    </Button>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                  Creates a secure server-side payment order for the exact remaining balance ({formatINR(maxBalance)}). Once paid, the verified webhook automatically settles the fee and issues a receipt.
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                <Button type="button" size="sm" block={false} variant="outline" onClick={onClose}>Close</Button>
                <Button type="button" size="sm" block={false} loading={orderCreating} disabled={orderCreating} onClick={handleCreateOrder}>
                  {onlineOrder ? 'Create New Order' : 'Generate Online Order'}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Input
                  label="Amount (₹)"
                  type="number"
                  min="1"
                  max={maxBalance || undefined}
                  step="1"
                  value={amountRs}
                  onChange={(e) => setAmountRs(e.target.value)}
                  required
                />
                <Input
                  label="Received On"
                  type="date"
                  value={receivedOn}
                  onChange={(e) => setReceivedOn(e.target.value)}
                  required
                />
              </div>

              {mode === 'cash' ? (
                <Input
                  label="Cash Register Ref / Note (optional)"
                  placeholder="e.g. Register Pg 4 #12"
                  value={registerRef}
                  onChange={(e) => setRegisterRef(e.target.value)}
                />
              ) : (
                <Input
                  label="UPI / UTR Transaction Reference"
                  placeholder="e.g. 433519204871"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  required
                />
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                <Button type="button" size="sm" block={false} variant="outline" disabled={isLoading} onClick={onClose}>Cancel</Button>
                <Button type="submit" size="sm" block={false} loading={isLoading} disabled={isLoading}>
                  {isLoading ? 'Recording…' : 'Record Payment & Generate Receipt'}
                </Button>
              </div>
            </>
          )}
        </form>
      )}
    </Modal>
  );
}
