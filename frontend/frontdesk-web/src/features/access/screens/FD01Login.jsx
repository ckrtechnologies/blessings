import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { IconMail, IconLock } from '@tabler/icons-react';
import { Button, Input, Logo } from '@shared/ui';
import { setCredentials } from '../../../store/authSlice';
import { useLoginMutation } from '../../../store/deskApi';
import useGo from '../../../hooks/useGo';
import s from '../access.module.css';

export const meta = { id: 'FD-01', title: 'Front Desk Login', path: 'login', section: 'Access', bare: true, states: ['default', 'error'] };

export default function FD01Login() {
  const go = useGo();
  const dispatch = useDispatch();
  const [login, { isLoading }] = useLoginMutation();
  const [mobile, setMobile] = useState('9812000002');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');

  const submit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const cleaned = mobile.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleaned)) return setErr('Enter a valid 10-digit mobile number');
    if (pw.length < 4) return setErr('Enter your password');
    setErr('');
    try {
      const payload = await login({ mobile: cleaned, password: pw }).unwrap();
      if (!['front_desk', 'super_admin', 'admin'].includes(payload?.user?.role)) {
        return setErr('This account does not have Front Desk access.');
      }
      dispatch(
        setCredentials({
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
          user: payload.user,
        })
      );
      go('overview');
    } catch (apiErr) {
      setErr(apiErr?.data?.error?.message || 'Mobile number or password is incorrect.');
    }
  };

  return (
    <div className={s.page}>
      <div className={s.brandSide}>
        <Logo size={56} light tagline />
        <h2>Everything reception needs, on one screen.</h2>
        <p>Reception: enquiries, owner appointments, session scheduling, Student 360 and fee view.</p>
      </div>
      <div className={s.formSide}>
        <form className={s.form} onSubmit={submit}>
          <h1>Front desk login</h1>
          <p>Use the mobile number and password the super admin created for you.</p>
          {err && <div className={s.err}>{err}</div>}
          <Input label="Mobile Number" icon={IconMail} value={mobile} onChange={(e) => { setMobile(e.target.value); setErr(''); }} />
          <Input label="Password" icon={IconLock} type="password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} />
          <button type="button" className={s.link} onClick={() => setErr('Ask the super admin to reset your password')}>Forgot password?</button>
          <Button type="submit" disabled={isLoading}>{isLoading ? 'Signing in…' : 'Sign in'}</Button>
        </form>
      </div>
    </div>
  );
}
