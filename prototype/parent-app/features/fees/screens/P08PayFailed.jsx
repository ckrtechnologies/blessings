import { IconCircleXFilled } from '@tabler/icons-react';
import { Button } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useGo from '../../../hooks/useGo';
import s from '../fees.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-08', title: 'Payment Failed', path: 'pay-failed', section: 'Fees', header: 'none', statusTone: 'dark', tabBar: false, states: ['default'] };

export default function P08PayFailed() {
  const go = useGo();
  return (
    <MobileScreen>
      <div className={c.center}>
        <span className={[c.bigIc, c.bad].join(' ')}><IconCircleXFilled size={64} /></span>
        <h1 className={c.h1}>Payment failed</h1>
        <p className={c.p}>Your bank declined the payment. No money was taken. If any amount was debited, it will be refunded by your bank in 5–7 working days.</p>
      </div>
      <div className={s.actions}>
        <Button onClick={() => go('pay')}>Try again</Button>
        <Button variant="outline" onClick={() => go('fees')}>Pay later</Button>
      </div>
    </MobileScreen>
  );
}
