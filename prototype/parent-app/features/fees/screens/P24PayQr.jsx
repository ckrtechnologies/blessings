import { useState } from 'react';
import { IconCopy, IconPhotoUp, IconPhotoCheck, IconInfoCircle } from '@tabler/icons-react';
import { Button, Input, SectionTitle, UpiQr } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import { formatINR, monthLabel } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import { upi } from '../../../data/content';
import s from '../fees.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-24', title: 'Pay by UPI QR & Upload Proof', path: 'pay-qr', section: 'Fees', header: 'flow', appTitle: 'Pay by QR', step: 'Scan, pay, upload', back: 'fees', tabBar: false, states: ['default'] };

export default function P24PayQr() {
  const go = useGo();
  const toast = useToast();
  const { child, dues, totalDue } = useChild();
  const amount = totalDue || child.fee - child.discount;
  const [file, setFile] = useState(false);
  const [utr, setUtr] = useState('');
  const [err, setErr] = useState('');
  const submit = () => {
    if (!file) return setErr('Add the payment screenshot');
    if (utr.replace(/\s/g, '').length !== 12) return setErr('UTR / reference number has 12 digits');
    go('qr-payments?just=1');
  };
  return (
    <MobileScreen sunken cta={<Button onClick={submit}>Submit for verification</Button>}>
      <div className={s.qrCard}>
        <span className={s.qrPayee}>{upi.name}</span>
        <UpiQr className={s.qrBox} vpa={upi.id} name={upi.name} amount={amount} note={`${child.adm} ${dues[0] ? monthLabel(dues[0].month) : ''}`} />
        <span className={s.qrAmt}>{formatINR(amount)}</span>
        <button className={s.upiRow} onClick={() => { navigator.clipboard?.writeText(upi.id).catch(() => {}); toast('UPI ID copied'); }}><IconCopy size={18} />{upi.id}</button>
      </div>
      <div className={c.note}><IconInfoCircle size={20} />Scan with any UPI app (PhonePe, Google Pay, Paytm, BHIM), pay {formatINR(amount)}, then upload the payment screenshot below.</div>
      <SectionTitle>Upload payment proof</SectionTitle>
      <div className={s.form}>
        <button className={[s.upload, file ? s.uploadOn : ''].join(' ')} onClick={() => { setFile(true); setErr(''); }}>
          {file ? <IconPhotoCheck size={28} /> : <IconPhotoUp size={28} />}
          <span><span className={s.upT}>{file ? 'Screenshot_20261201_1042.jpg' : 'Add screenshot or photo'}</span><span className={s.upS}>{file ? '412 KB · tap to change' : 'From gallery or camera · JPG, PNG or PDF'}</span></span>
        </button>
        <Input label="UTR / reference number *" inputMode="numeric" placeholder="12-digit number from your UPI app" value={utr} onChange={(e) => { setUtr(e.target.value); setErr(''); }} error={err} />
        <Input label="Amount paid" prefix="₹" defaultValue={amount.toLocaleString('en-IN')} />
        <Input label="Paid on" type="date" defaultValue="2026-12-01" />
      </div>
      <div className={c.pad} />
    </MobileScreen>
  );
}
