import { useState } from 'react';
import { IconLock } from '@tabler/icons-react';
import { Button, Input } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import useGo from '../../../hooks/useGo';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-10', title: 'Change Password', path: 'change-password', section: 'Account', header: 'stack', appTitle: 'Change password', back: 'profile', tabBar: false, states: ['default'] };

export default function T10ChangePassword() {
  const go = useGo();
  const toast = useToast();
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [err, setErr] = useState('');
  const save = () => { if (a.length < 8) return setErr('At least 8 characters'); if (a !== b) return setErr('Passwords do not match'); toast('Password changed'); setTimeout(() => go('profile'), 900); };
  return (
    <MobileScreen cta={<Button onClick={save}>Update password</Button>}>
      <div className={[c.pad, c.stack].join(' ')}>
        <Input label="Current password" icon={IconLock} type="password" placeholder="Current password" />
        <Input label="New password" icon={IconLock} type="password" value={a} onChange={(e) => { setA(e.target.value); setErr(''); }} placeholder="At least 8 characters" />
        <Input label="Confirm new password" icon={IconLock} type="password" value={b} onChange={(e) => { setB(e.target.value); setErr(''); }} placeholder="Re-enter" error={err} />
      </div>
    </MobileScreen>
  );
}
