import { useState } from 'react';
import { IconDeviceMobile, IconLock, IconAlertCircle } from '@tabler/icons-react';
import { Button, Input, BottomSheet } from '@shared/ui';
import { LogoMark } from '@shared/ui/Logo';
import { useProto } from '@shared/mocks/ProtoContext';
import useGo from '../../../hooks/useGo';
import useTherapist from '../../../hooks/useTherapist';
import s from '../onboarding.module.css';

export const meta = { id: 'T-02', title: 'Login (Mobile + Password)', path: 'login', section: 'Onboarding', header: 'none', tabBar: false, states: ['default', 'error'] };

export default function T02Login() {
  const go = useGo();
  const { screenState } = useProto();
  const { therapists, setActiveTeacherId } = useTherapist();
  const [phone, setPhone] = useState('');
  const [pw, setPw] = useState('');
  const [errs, setErrs] = useState({});
  const [help, setHelp] = useState(false);
  const submit = () => {
    const e = {};
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (!/^\d{10}$/.test(digits)) e.phone = 'Enter your 10-digit mobile number';
    if (pw.length < 6) e.pw = 'Password must be at least 6 characters';
    const matched = therapists.find((t) => (t.phone || '').replace(/\D/g, '').slice(-10) === digits);
    if (!e.phone && therapists.length > 0 && !matched) {
      e.phone = 'Mobile number is not registered as a teacher';
    }
    if (!e.pw && matched?.password && pw !== matched.password && pw !== 'Temp@1234') {
      e.pw = 'Incorrect password';
    }
    setErrs(e);
    if (!Object.keys(e).length) {
      if (matched) setActiveTeacherId(matched.id);
      go(pw === 'Temp@1234' ? 'set-password' : 'today');
    }
  };
  return (
    <div className={s.login}>
      <div className={s.lHead}>
        <LogoMark size={64} />
        <h1 className={s.lTitle}>Therapist login</h1>
        <p className={s.lSub}>Use the mobile number the centre registered for you.</p>
      </div>
      {screenState === 'error' && <div className={s.formErr}><IconAlertCircle size={20} />Mobile number or password is incorrect.</div>}
      <Input label="Mobile number" icon={IconDeviceMobile} prefix="+91" type="tel" inputMode="numeric" autoComplete="off" maxLength={10} placeholder="98120 44871" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} error={errs.phone} />
      <Input label="Password" icon={IconLock} type="password" autoComplete="new-password" placeholder="Enter password" value={pw} onChange={(e) => setPw(e.target.value)} error={errs.pw} />
      <button className={s.forgot} onClick={() => setHelp(true)}>Forgot password?</button>
      <Button onClick={submit}>Log in</Button>
      <BottomSheet open={help} onClose={() => setHelp(false)} title="Forgot password?">
        <p className={s.lSub}>Ask the centre admin to reset your password from the admin panel.</p>
        <span className={s.gap} />
        <Button onClick={() => setHelp(false)}>OK</Button>
      </BottomSheet>
    </div>
  );
}
