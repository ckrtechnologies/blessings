import { IconClockHour4 } from '@tabler/icons-react';
import { Button } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useGo from '../../../hooks/useGo';
import s from '../fees.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-09', title: 'Payment Pending', path: 'pay-pending', section: 'Fees', header: 'none', statusTone: 'dark', tabBar: false, states: ['default'] };

export default function P09PayPending() {
  const go = useGo();
  return (
    <MobileScreen>
      <div className={c.center}>
        <span className={[c.bigIc, c.wait].join(' ')}><IconClockHour4 size={64} stroke={1.75} /></span>
        <h1 className={c.h1}>Payment is processing</h1>
        <p className={c.p}>We are waiting for confirmation from your bank. This usually takes a few minutes. Please don't pay again — the receipt will appear automatically once confirmed.</p>
      </div>
      <div className={s.actions}>
        <Button onClick={() => go('pay-success')}>Check status</Button>
        <Button variant="outline" onClick={() => go('home')}>Back to home</Button>
      </div>
    </MobileScreen>
  );
}
