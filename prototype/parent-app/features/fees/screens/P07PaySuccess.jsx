import { IconCircleCheckFilled } from '@tabler/icons-react';
import { Button } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import { formatINR } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import s from '../fees.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-07', title: 'Payment Successful', path: 'pay-success', section: 'Fees', header: 'none', statusTone: 'dark', tabBar: false, states: ['default'] };
const NEW_NO = 'BLS/2026-27/0413';

export default function P07PaySuccess() {
  const go = useGo();
  const { child, totalDue } = useChild();
  return (
    <MobileScreen>
      <div className={c.center}>
        <span className={[c.bigIc, c.ok].join(' ')}><IconCircleCheckFilled size={64} /></span>
        <h1 className={c.h1}>Payment successful</h1>
        <p className={c.p}>{formatINR(totalDue || child.fee)} paid for {child.name}. Your receipt is ready.</p>
      </div>
      <div className={[c.card, s.rc].join(' ')}>
        <div className={c.kv}>Receipt no.<b>{NEW_NO}</b></div>
        <div className={c.kv}>Paid on<b>30 Nov 2026, 6:48 pm</b></div>
        <div className={c.kv}>Method<b>UPI · Razorpay</b></div>
        <div className={c.kv}>Transaction ID<b>pay_PqT83kLx2Q</b></div>
      </div>
      <div className={c.pad} />
      <div className={s.actions}>
        <Button onClick={() => go(`receipt/${encodeURIComponent(NEW_NO)}`)}>View receipt</Button>
        <Button variant="outline" onClick={() => go('home')}>Back to home</Button>
      </div>
    </MobileScreen>
  );
}
