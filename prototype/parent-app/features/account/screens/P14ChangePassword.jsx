import { useState } from 'react';
import { IconLock } from '@tabler/icons-react';
import { Button, Input } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import useGo from '../../../hooks/useGo';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-14', title: 'Change Password', path: 'change-password', section: 'Account', header: 'stack', appTitle: 'Change password', back: 'profile', tabBar: false, states: ['default'] };

export default function P14ChangePassword() {
  const go = useGo();
  const toast = useToast();
  const [v, setV] = useState({ cur: '', a: '', b: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => { setV({ ...v, [k]: e.target.value }); setErr(''); };
  const save = () => {
    if (v.a.length < 8) return setErr('New password must be at least 8 characters');
    if (v.a !== v.b) return setErr('Passwords do not match');
    toast('Password changed'); setTimeout(() => go('profile'), 900);
  };
  return (
    <MobileScreen cta={<Button onClick={save}>Update password</Button>}>
      <div className={[c.pad, c.stack].join(' ')}>
        <Input label="Current password" icon={IconLock} type="password" value={v.cur} onChange={set('cur')} placeholder="Current password" />
        <Input label="New password" icon={IconLock} type="password" value={v.a} onChange={set('a')} placeholder="At least 8 characters" />
        <Input label="Confirm new password" icon={IconLock} type="password" value={v.b} onChange={set('b')} placeholder="Re-enter new password" error={err} />
      </div>
    </MobileScreen>
  );
}
