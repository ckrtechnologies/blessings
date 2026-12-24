// FD-01 Front Desk Login — 1:1 prototype layout with live /auth/login
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { IconLock, IconPhone } from '@tabler/icons-react';
import { Button, Input, Logo } from '@shared/ui';
import { useFdLoginMutation } from '../deskApi';
import { setCredentials } from '../../shared/store/authSlice';
import s from './access.module.css';

export default function FD01Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [login, { isLoading }] = useFdLoginMutation();
  const [mobile, setMobile] = useState('9812000002');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e?.preventDefault();
    setErr('');
    if (mobile.trim().length < 10) return setErr('Enter a valid 10-digit mobile number');
    if (password.length < 6) return setErr('Enter your password');
    try {
      const res = await login({ mobile: mobile.trim(), password }).unwrap();
      const user = res?.data?.user;
      if (!user || !['front_desk', 'super_admin'].includes(user.role)) {
        return setErr('Only Front Desk or Super Admin accounts can sign in here.');
      }
      dispatch(setCredentials(res.data));
      navigate('/');
    } catch (e2) {
      setErr(e2?.data?.error?.message || 'Mobile number or password is incorrect.');
    }
  };

  return (
    <div className={s.page} data-domain="front-desk">
      <div className={s.brandSide}>
        <Logo size={56} light tagline />
        <h2>Everything reception needs, on one screen.</h2>
        <p>Reception: enquiries, owner appointments, session scheduling, Student 360 and attendance.</p>
      </div>
      <div className={s.formSide}>
        <form className={s.form} onSubmit={submit}>
          <h1>Front desk login</h1>
          <p>Use the account the super admin created for you.</p>
          {err ? <div className={s.err}>{err}</div> : null}
          <Input
            label="Mobile number"
            icon={IconPhone}
            value={mobile}
            onChange={(e) => {
              setMobile(e.target.value);
              setErr('');
            }}
            placeholder="9812000002"
          />
          <Input
            label="Password"
            icon={IconLock}
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setErr('');
            }}
            placeholder="Enter password"
          />
          <button
            type="button"
            className={s.link}
            onClick={() => setErr('Ask the super admin to reset your password.')}
          >
            Forgot password?
          </button>
          <Button type="submit" loading={isLoading} disabled={isLoading}>
            Sign in
          </Button>
        </form>
      </div>
    </div>
  );
}
