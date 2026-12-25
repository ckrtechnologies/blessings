import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { IconLock, IconPhone } from '@tabler/icons-react';
import { Button, Input, Logo } from '@shared/ui';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { LoginSchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import { setCredentials } from '../../../store/authSlice';
import { useLoginMutation } from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '../access.module.css';

export const meta = { id: 'A-01', title: 'Super Admin Login', path: 'login', section: 'Access', bare: true, states: ['default', 'error'] };

export default function A01Login() {
  const go = useGo();
  const dispatch = useDispatch();
  const [login, { isLoading }] = useLoginMutation();
  const [mobile, setMobile] = useState('9812000001');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [fieldErrs, setFieldErrs] = useState({});

  const submit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const cleaned = mobile.replace(/\D/g, '').slice(-10);
    const v = validateWithZod(LoginSchema, { mobile: cleaned, password: pw });
    if (!v.ok) {
      setFieldErrs(v.errors);
      setErr(v.firstError || 'Check your login details');
      return;
    }

    setErr('');
    setFieldErrs({});
    try {
      const payload = await login(v.data).unwrap();
      if (!['super_admin', 'admin'].includes(payload?.user?.role)) {
        setErr('This account does not have Super Admin / Admin access.');
        return;
      }
      dispatch(
        setCredentials({
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
          user: payload.user,
        })
      );
      go('dashboard');
    } catch (apiErr) {
      setErr(getApiErrorMessage(apiErr, 'Mobile number or password is incorrect.'));
    }
  };

  return (
    <div className={s.page}>
      <div className={s.brandSide}>
        <Logo size={56} light tagline />
        <h2>Admissions, fees and receipts — in one place.</h2>
        <p>The Blessings Super Admin Panel — full control of admissions, fees, progress, appointments and Learn.</p>
      </div>
      <div className={s.formSide}>
        <form className={s.form} onSubmit={submit}>
          <h1>Super admin login</h1>
          <p>Use the super admin or admin mobile number and password.</p>
          {err && <div className={s.err}>{err}</div>}
          <Input
            label="Mobile Number"
            icon={IconPhone}
            value={mobile}
            onChange={(e) => { setMobile(e.target.value); setErr(''); setFieldErrs({}); }}
            error={fieldErrs.mobile || ''}
          />
          <Input
            label="Password"
            icon={IconLock}
            type="password"
            value={pw}
            onChange={(e) => { setPw(e.target.value); setErr(''); setFieldErrs({}); }}
            error={fieldErrs.password || ''}
          />
          <button type="button" className={s.link} onClick={() => setErr('Contact CKR support to reset the super admin password')}>
            Forgot password?
          </button>
          <Button type="submit" loading={isLoading} disabled={isLoading}>
            {isLoading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  );
}
