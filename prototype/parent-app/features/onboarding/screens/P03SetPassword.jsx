import { useState } from 'react';
import { IconLock, IconCircleCheck, IconCircle } from '@tabler/icons-react';
import { Button, Input } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useGo from '../../../hooks/useGo';
import s from '../onboarding.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-03', title: 'Set New Password (First Login)', path: 'set-password', section: 'Onboarding', header: 'flow', appTitle: 'Set your password', step: 'First login', back: 'login', tabBar: false, states: ['default'] };

export default function P03SetPassword() {
  const go = useGo();
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const rules = [[a.length >= 8, 'At least 8 characters'], [/\d/.test(a), 'One number'], [a && a === b, 'Both passwords match']];
  const ok = rules.every((r) => r[0]);
  return (
    <MobileScreen cta={<Button disabled={!ok} onClick={() => go('home')}>Save password</Button>}>
      <div className={[c.pad, c.stack].join(' ')}>
        <p className={c.p}>You logged in with a temporary password. Set your own password to keep your child's records private.</p>
        <Input label="New password" icon={IconLock} type="password" value={a} onChange={(e) => setA(e.target.value)} placeholder="New password" />
        <Input label="Confirm password" icon={IconLock} type="password" value={b} onChange={(e) => setB(e.target.value)} placeholder="Re-enter password" />
        <div className={s.rules}>
          {rules.map(([pass, label]) => <span key={label} className={[s.rule, pass ? s.ruleOk : ''].join(' ')}>{pass ? <IconCircleCheck size={18} /> : <IconCircle size={18} />}{label}</span>)}
        </div>
      </div>
    </MobileScreen>
  );
}
