import { useState } from 'react';
import { IconDeviceMobile, IconLock, IconAlertCircle } from '@tabler/icons-react';
import { Button, Input } from '@shared/ui';
import { LogoMark } from '@shared/ui/Logo';
import { BottomSheet } from '@shared/ui';
import { useProto } from '@shared/mocks/ProtoContext';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import s from '../onboarding.module.css';

export const meta = { id: 'P-02', title: 'Login (Mobile + Password)', path: 'login', section: 'Onboarding', header: 'none', tabBar: false, states: ['default', 'error'] };

// No OTP in Phase 1: the centre creates the login on admission and shares a temporary password.
export default function P02Login() {
  const go = useGo();
  const { screenState } = useProto();
  const [help, setHelp] = useState(false);
  const { students, setActiveChildId, exitGuest } = useChild();
  const [phone, setPhone] = useState('');
  const [pw, setPw] = useState('');
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = () => {
    const e = {};
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (!/^\d{10}$/.test(digits)) e.phone = 'Enter your 10-digit mobile number';
    if (pw.length < 6) e.pw = 'Password must be at least 6 characters';
    const matched = (students || []).find((s) => (s.phone || '').replace(/\D/g, '').slice(-10) === digits);
    if (!e.phone && (students || []).length > 0 && !matched) {
      e.phone = 'Mobile number is not registered for any student';
    }
    setErrs(e);
    if (Object.keys(e).length) return;
    exitGuest();
    if (matched) setActiveChildId(matched.id);
    setBusy(true);
    setTimeout(() => go(pw === 'Temp@1234' ? 'set-password' : 'home'), 500);
  };
  return (
    <div className={s.login}>
      <div className={s.lHead}>
        <LogoMark size={64} />
        <h1 className={s.lTitle}>Welcome, parent</h1>
        <p className={s.lSub}>Log in with the mobile number registered at the centre during admission.</p>
      </div>
      {screenState === 'error' && <div className={s.formErr}><IconAlertCircle size={20} />Mobile number or password is incorrect. Please try again.</div>}
      <Input label="Mobile number" icon={IconDeviceMobile} prefix="+91" type="tel" inputMode="numeric" autoComplete="off" maxLength={10} placeholder="98123 45670" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} error={errs.phone} />
      <Input label="Password" icon={IconLock} type="password" autoComplete="new-password" placeholder="Enter password" value={pw} onChange={(e) => setPw(e.target.value)} error={errs.pw} hint="First time? Use the temporary password from the centre." />
      <button className={s.forgot} onClick={() => setHelp(true)}>Forgot password?</button>
      <Button loading={busy} onClick={submit}>Log in</Button>
      <Button variant="outline" onClick={() => go('guest-signup')}>Continue as Guest / Explore App</Button>
      <p className={s.help}>Need help logging in? Contact the Blessings front desk.</p>
      <BottomSheet open={help} onClose={() => setHelp(false)} title="Forgot password?">
        <p className={s.lSub}>Call or visit the Blessings front desk. Staff will reset your password and share a new temporary one.</p>
        <span className={s.gap} />
        <Button onClick={() => setHelp(false)}>OK</Button>
      </BottomSheet>
    </div>
  );
}
