import { useState } from 'react';
import { IconDeviceMobile, IconUser } from '@tabler/icons-react';
import { Button, Input } from '@shared/ui';
import { LogoMark } from '@shared/ui/Logo';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import s from '../onboarding.module.css';

export const meta = { id: 'P-27', title: 'Guest Sign Up', path: 'guest-signup', section: 'Onboarding', header: 'flow', appTitle: 'Explore Blessings', step: 'Guest walkthrough', back: 'login', tabBar: false, states: ['default'] };

export default function P27GuestSignup() {
  const go = useGo();
  const toast = useToast();
  const { loginAsGuest } = useChild();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errs, setErrs] = useState({});

  const submit = () => {
    const e = {};
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (!name.trim()) e.name = 'Enter your name';
    if (!/^\d{10}$/.test(digits)) e.phone = 'Enter your 10-digit mobile number';
    setErrs(e);
    if (Object.keys(e).length) return;
    loginAsGuest({ name: name.trim(), phone: digits });
    toast(`Welcome, ${name.trim()}!`);
    go('home');
  };

  return (
    <MobileScreen cta={<Button onClick={submit}>Continue to App</Button>}>
      <div className={s.login} style={{ paddingTop: 20 }}>
        <div className={s.lHead}>
          <LogoMark size={56} />
          <h1 className={s.lTitle}>Guest sign up</h1>
          <p className={s.lSub}>Enter your name and mobile number to watch educational videos and submit an admission enquiry.</p>
        </div>
        <Input
          label="Your name *"
          icon={IconUser}
          autoComplete="off"
          placeholder="e.g. Ananya Sharma"
          value={name}
          onChange={(e) => { setName(e.target.value); setErrs((p) => ({ ...p, name: '' })); }}
          error={errs.name}
        />
        <Input
          label="Mobile number *"
          icon={IconDeviceMobile}
          prefix="+91"
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          maxLength={10}
          placeholder="98123 45670"
          value={phone}
          onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); setErrs((p) => ({ ...p, phone: '' })); }}
          error={errs.phone}
        />
      </div>
    </MobileScreen>
  );
}
