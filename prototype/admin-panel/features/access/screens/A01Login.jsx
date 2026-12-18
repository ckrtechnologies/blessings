import { useState } from 'react';
import { IconMail, IconLock } from '@tabler/icons-react';
import { Button, Input, Logo } from '@shared/ui';
import { useProto } from '@shared/mocks/ProtoContext';
import useGo from '../../../hooks/useGo';
import s from '../access.module.css';

export const meta = { id: 'A-01', title: 'Super Admin Login', path: 'login', section: 'Access', bare: true, states: ['default', 'error'] };

export default function A01Login() {
  const go = useGo();
  const { screenState } = useProto();
  const [email, setEmail] = useState('maninder@blessings.in');
  const [pw, setPw] = useState('Blessings@26');
  const [err, setErr] = useState('');
  const submit = () => { if (!email.includes('@')) return setErr('Enter a valid email'); if (pw.length < 6) return setErr('Enter your password'); go('dashboard'); };
  return (
    <div className={s.page}>
      <div className={s.brandSide}>
        <Logo size={56} light tagline />
        <h2>Admissions, fees and receipts — in one place.</h2>
        <p>The Blessings Super Admin Panel — full control of admissions, fees, progress, appointments and Learn.</p>
      </div>
      <div className={s.formSide}>
        <div className={s.form}>
          <h1>Super admin login</h1>
          <p>Only the centre owner has a super admin account.</p>
          {screenState === 'error' && <div className={s.err}>Email or password is incorrect.</div>}
          <Input label="Email" icon={IconMail} value={email} onChange={(e) => { setEmail(e.target.value); setErr(''); }} error={err.includes('email') ? err : ''} />
          <Input label="Password" icon={IconLock} type="password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} error={err.includes('password') ? err : ''} />
          <button className={s.link} onClick={() => setErr('Contact CKR support to reset the super admin password')}>Forgot password?</button>
          <Button onClick={submit}>Sign in</Button>
        </div>
      </div>
    </div>
  );
}
