import { useNavigate } from 'react-router-dom';
import { IconChevronLeft, IconChevronRight, IconRefresh, IconLayoutGrid, IconLogout, IconDeviceMobile, IconUserShield } from '@tabler/icons-react';
import { LogoMark } from '@shared/ui/Logo';
import { usePrototype } from '../../context/PrototypeContext';
import domains from '../../../domains.config';
import s from './TopBar.module.css';

const VIEWPORTS = [1440, 1280, 768, 390];
export default function TopBar({ domain, current, screens, idx, go, reset }) {
  const p = usePrototype();
  const nav = useNavigate();
  const m = domain.manifest;
  const states = current.states || ['default'];
  return (
    <header className={s.bar} style={{ '--acc': m.accent }}>
      <button className={s.brand} onClick={() => nav('/')}><span className={s.tile}><LogoMark size={26} /></span>Blessings</button>
      <nav className={s.domains}>
        {domains.map(({ manifest: d }) => {
          const Icon = d.icon;
          return (
            <button key={d.id} className={[s.dom, d.id === m.id ? s.on : ''].join(' ')} style={{ '--acc': d.accent }}
              onClick={() => { p.setScreenState('default'); nav(`/${d.id}/${d.sections[0].screens[0].path}`); }}>
              <Icon size={18} stroke={1.9} />{d.shortName}
            </button>
          );
        })}
      </nav>
      <span className={s.title}><span className={s.sid}>{current.id}</span>{current.title}</span>
      <span className={s.group}>
        {m.type === 'mobile'
          ? <span className={s.frame}><IconDeviceMobile size={17} />Phone Frame ({m.frame.width}×{m.frame.height})</span>
          : <select className={s.sel} value={p.viewport} onChange={(e) => p.setViewport(+e.target.value)} aria-label="Viewport">{VIEWPORTS.map((v) => <option key={v} value={v}>Viewport {v}</option>)}</select>}
        <select className={s.sel} value={p.screenState} onChange={(e) => p.setScreenState(e.target.value)} aria-label="Screen state">
          {states.map((st) => <option key={st} value={st}>State: {st[0].toUpperCase() + st.slice(1)}</option>)}
        </select>
        {m.roles && (
          <span className={s.role}><IconUserShield size={17} />
            <select className={s.sel} value={p.role} onChange={(e) => p.setRole(e.target.value)} aria-label="Role">{m.roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
          </span>
        )}
        <span className={s.zoom}>{[85, 92, 100].map((z) => <button key={z} className={p.zoom === z ? s.zon : ''} onClick={() => p.setZoom(z)}>{z}</button>)}</span>
        <span className={s.flow}>
          <button disabled={idx <= 0} onClick={() => go(screens[idx - 1])} aria-label="Previous screen"><IconChevronLeft size={18} /></button>
          <button disabled={idx >= screens.length - 1} onClick={() => go(screens[idx + 1])} aria-label="Next screen"><IconChevronRight size={18} /></button>
        </span>
        <span className={s.ver}>Prototype {p.config.version} · {p.config.date}</span>
        <button className={s.reset} onClick={reset}><IconRefresh size={17} />Reset</button>
        <button className={s.icon} onClick={() => nav('/')} aria-label="All modules"><IconLayoutGrid size={18} />All</button>
        <button className={s.icon} onClick={() => { p.logout(); nav('/login'); }} aria-label="Logout"><IconLogout size={18} /></button>
      </span>
    </header>
  );
}
