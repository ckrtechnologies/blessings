import { useState } from 'react';
import { IconShieldLock } from '@tabler/icons-react';
import { getIcon } from '@shared/icons';
import { Button, BottomSheet, SectionTitle } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import { formatINR, monthLabel } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import { methods } from '../data/methods';
import s from '../fees.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-06', title: 'Pay Online (Gateway)', path: 'pay', section: 'Fees', header: 'flow', appTitle: 'Pay online', step: 'Secure checkout', back: 'fees', tabBar: false, states: ['default'] };

export default function P06Pay() {
  const go = useGo();
  const { child, dues, totalDue, recordOfflinePayment } = useChild();
  const [m, setM] = useState('upi');
  const [gw, setGw] = useState(false);
  const amount = totalDue || child.fee - child.discount;
  return (
    <MobileScreen sunken cta={<div className={s.payBar}><div><b>{formatINR(amount)}</b><span>{child.name}</span></div><Button onClick={() => setGw(true)}>Pay securely</Button></div>}>
      <SectionTitle>Bill summary</SectionTitle>
      <div className={[c.card, s.rc].join(' ')}>
        {(dues.length ? dues : [{ id: 'x', month: '2026-12', amount, discount: child.discount }]).map((x) => (
          <div key={x.id} className={c.kv}>{monthLabel(x.month)} therapy fee ({child.hours} hrs/day)<b>{formatINR(x.amount + (x.discount || 0))}</b></div>
        ))}
        {child.discount > 0 && <div className={c.kv}>Discount<b>− {formatINR(child.discount * Math.max(1, dues.length))}</b></div>}
        <div className={c.kv}>Convenience fee<b>{formatINR(0)}</b></div>
        <div className={[c.kv, c.total].join(' ')}>To pay<b>{formatINR(amount)}</b></div>
      </div>
      <SectionTitle>Pay using</SectionTitle>
      {methods.map((x) => {
        const Icon = getIcon(x.icon);
        return (
          <button key={x.id} className={s.method} onClick={() => setM(x.id)}>
            <span className={s.mIc}><Icon size={24} stroke={1.75} /></span>
            <span className={s.mBody}><span className={s.mT}>{x.label}</span><span className={s.mS}>{x.sub}</span></span>
            <span className={[s.radio, m === x.id ? s.radioOn : ''].join(' ')} />
          </button>
        );
      })}
      <div className={s.secure}><IconShieldLock size={18} />Payments by Razorpay · 100% secure</div>
      <BottomSheet open={gw} onClose={() => setGw(false)} title="Razorpay checkout (simulated)">
        <div className={s.gw}>
          <div className={s.gwHead}>Paying Blessings Center for Special Education<b>{formatINR(amount)}</b></div>
          <p className={s.gwNote}>Prototype only — choose an outcome to see each screen.</p>
          <Button onClick={() => { if (child.id && amount > 0) recordOfflinePayment({ studentId: child.id, feeId: dues[0]?.id, amount, method: 'Online Gateway', ref: `pay_${Date.now().toString(36)}` }); go('pay-success'); }}>Simulate success</Button>
          <Button variant="outline" onClick={() => go('pay-pending')}>Simulate pending</Button>
          <Button variant="danger" onClick={() => go('pay-failed')}>Simulate failure</Button>
        </div>
      </BottomSheet>
    </MobileScreen>
  );
}
