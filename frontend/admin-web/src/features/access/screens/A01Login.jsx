// A-01 Super Admin Login — matches prototype/admin-panel/features/access/screens/A01Login.jsx
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { IconLock, IconPhone } from '@tabler/icons-react';
import { Button, Input, Logo } from '../../../shared/ui/index.js';
import { setCredentials } from '../../../shared/store/authSlice.js';
import { useLoginMutation } from '../api.js';
import s from '../access.module.css';

export default function A01Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [login, { isLoading }] = useLoginMutation();

  const [mobile, setMobile] = useState('9812000001');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setErr('Enter a valid 10-digit Indian mobile number');
      return;
    }
    if (!password) {
      setErr('Password is required');
      return;
    }

    try {
      const res = await login({ mobile: mobile.trim(), password }).unwrap();
      const user = res?.data?.user;
      if (!user || !['super_admin', 'admin'].includes(user.role)) {
        setErr('Only Super Admin or Admin accounts can access this panel');
        return;
      }
      dispatch(setCredentials(res.data));
      navigate('/dashboard');
    } catch (apiErr) {
      setErr(apiErr?.data?.error?.message || 'Invalid mobile number or password');
    }
  };

  return (
    <div className={s.page} data-domain="admin-panel">
      <div className={s.brandSide}>
        <Logo size={52} light />
        <h2>Admissions, fees and receipts — in one place.</h2>
        <p>
          The Blessings Super Admin Panel — full control of admissions, fees, progress,
          appointments and Learn.
        </p>
      </div>

      <div className={s.formSide}>
        <form className={s.form} onSubmit={handleSubmit}>
          <h1>Super admin login</h1>
          <p className={s.sub}>Sign in with your registered mobile number and password.</p>
          {err && <div className={s.err}>{err}</div>}
          <Input
            label="Mobile Number"
            icon={IconPhone}
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="9812000001"
          />
          <Input
            label="Password"
            icon={IconLock}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
          />
          <Button type="submit" loading={isLoading}>
            Sign in
          </Button>
        </form>
      </div>
    </div>
  );
}
