import { useState } from 'react';
import { IconMail, IconLock } from '@tabler/icons-react';
import { Button, Input, Logo } from '@shared/ui';
import { useProto } from '@shared/mocks/ProtoContext';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import useGo from '../../../hooks/useGo';
import s from '../access.module.css';

export const meta = { id: 'FD-01', title: 'Front Desk Login', path: 'login', section: 'Access', bare: true, states: ['default', 'error'] };

export default function FD01Login() {
  const go = useGo();
  const { screenState } = useProto();
  const { staffLogin } = useProtoStore();
  const [email, setEmail] = useState('frontdesk@blessings.in');
  const [pw, setPw] = useState('Blessings@26');
  const [err, setErr] = useState('');
  const submit = () => { if (!email.includes('@')) return setErr('Enter a valid email'); if (pw.length < 6) return setErr('Enter your password'); staffLogin({ email }); go('overview'); };
  return (
    <div className={s.page}>
      <div className={s.brandSide}>
        <Logo size={56} light tagline />
        <h2>Everything reception needs, on one screen.</h2>
        <p>Reception: enquiries, owner appointments, session scheduling, Student 360 and fee view.</p>
      </div>
      <div className={s.formSide}>
        <div className={s.form}>
          <h1>Front desk login</h1>
          <p>Use the account the super admin created for you.</p>
          {screenState === 'error' && <div className={s.err}>Email or password is incorrect.</div>}
          <Input label="Email" icon={IconMail} value={email} onChange={(e) => { setEmail(e.target.value); setErr(''); }} error={err.includes('email') ? err : ''} />
          <Input label="Password" icon={IconLock} type="password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} error={err.includes('password') ? err : ''} />
          <button className={s.link} onClick={() => setErr('Ask the super admin to reset your password')}>Forgot password?</button>
          <Button onClick={submit}>Sign in</Button>
        </div>
      </div>
    </div>
  );
}
