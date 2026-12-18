import { useEffect } from 'react';
import { LogoMark } from '@shared/ui/Logo';
import useGo from '../../../hooks/useGo';
import s from '../onboarding.module.css';

export const meta = { id: 'T-01', title: 'Splash', path: 'splash', section: 'Onboarding', header: 'none', tabBar: false, states: ['default'] };

export default function T01Splash() {
  const go = useGo();
  useEffect(() => { const t = setTimeout(() => go('login'), 2600); return () => clearTimeout(t); }, []); // eslint-disable-line
  return (
    <div className={s.splash} onClick={() => go('login')}>
      <span className={s.logoTile}><LogoMark size={88} /></span>
      <div>
        <h1 className={s.splashName}>Blessings</h1>
        <div className={s.splashSub}>Therapist App</div>
      </div>
      <div className={s.splashTag}>A ray of hope for every child</div>
      <span className={s.dots}><i /><i /><i /></span>
      <span className={s.splashFoot}>For Blessings therapists & special educators</span>
    </div>
  );
}
