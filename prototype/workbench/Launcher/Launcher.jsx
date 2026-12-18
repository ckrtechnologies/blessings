import { useNavigate } from 'react-router-dom';
import { IconLogout, IconSparkles, IconCircleCheck, IconLock, IconSignature } from '@tabler/icons-react';
import { LogoMark } from '@shared/ui/Logo';
import { usePrototype } from '../context/PrototypeContext';
import domains from '../../domains.config';
import ModuleCard from './ModuleCard';
import s from './Launcher.module.css';

export default function Launcher() {
  const { config, logout } = usePrototype();
  const nav = useNavigate();
  const mobile = domains.filter((d) => d.manifest.type === 'mobile').length;
  const web = domains.length - mobile;
  return (
    <div className={s.page}>
      <header className={s.head}>
        <span className={s.brand}><span className={s.tile}><LogoMark size={34} /></span><span><b>BLESSINGS</b><small>UNIFIED PROTOTYPE SUITE</small></span></span>
        <span className={s.right}>
          <button className={s.sign} onClick={() => nav('/signoff')}><IconSignature size={18} />Sign-off</button>
          <span className={s.user}><i />{config.demo.id}</span>
          <button className={s.out} onClick={() => { logout(); nav('/login'); }}><IconLogout size={18} />Logout</button>
        </span>
      </header>
      <section className={s.hero}>
        <span className={s.pill}><IconSparkles size={16} />MASTER ACCESS GRANTED · {domains.length} MODULES ({mobile} MOBILE APPS + {web} WEB PANELS)</span>
        <h1>Select an Application Module</h1>
        <p>Launch mobile apps inside the interactive smartphone emulator, or open the web panels as a full desktop console.</p>
        <div className={s.legend}>
          <span><IconCircleCheck size={18} className={s.ok} />Phase 1 features are live and clickable</span>
          <span><IconLock size={18} className={s.lock} />Phase 2 & 3 features are visible but locked — tap to see "Coming soon"</span>
        </div>
      </section>
      <section className={s.grid}>
        {domains.map((d) => <ModuleCard key={d.manifest.id} m={d.manifest} onLaunch={() => nav(`/${d.manifest.id}/${d.manifest.sections[0].screens[0].path}`)} />)}
      </section>
      <footer className={s.foot}>{config.client} · Prototype {config.version} · {config.date} · Built by CKR Technologies</footer>
    </div>
  );
}
