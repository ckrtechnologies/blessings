import { useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ProtoContext } from '@shared/mocks/ProtoContext';
import { usePrototype } from '../context/PrototypeContext';
import domains from '../../domains.config';
import TopBar from './TopBar/TopBar';
import Sidebar from './Sidebar/Sidebar';
import Canvas from './Canvas/Canvas';
import s from './PageLayout.module.css';

export default function PageLayout() {
  const { domainId } = useParams();
  const loc = useLocation();
  const nav = useNavigate();
  const p = usePrototype();
  const domain = domains.find((d) => d.manifest.id === domainId) || domains[0];
  const m = domain.manifest;
  const screens = m.sections.flatMap((sec) => sec.screens.map((x) => ({ ...x, section: sec.title })));
  const sub = loc.pathname.replace(`/${m.id}/`, '');
  const current = screens.find((x) => sub === x.path || sub.startsWith(x.path + '/')) || screens[0];
  const presets = domain.presets;
  const preset = presets[p.presetIdx[m.id] || 0];

  useEffect(() => { if (!current.states?.includes(p.screenState)) p.setScreenState('default'); }, [current.id]); // eslint-disable-line
  useEffect(() => { if (!screens.some((x) => sub === x.path || sub.startsWith(x.path + '/'))) nav(`/${m.id}/${screens[0].path}`, { replace: true }); }, [sub]); // eslint-disable-line

  const go = (x) => nav(`/${m.id}/${x.path}`);
  const idx = screens.findIndex((x) => x.id === current.id);
  const reset = () => { p.setPresetIdx({ ...p.presetIdx, [m.id]: 0 }); p.setScreenState('default'); go(screens[0]); };
  const proto = { screenState: p.screenState, preset, role: p.role, viewport: p.viewport };

  return (
    <div className={s.page}>
      <TopBar domain={domain} current={current} screens={screens} idx={idx} go={go} reset={reset} />
      <div className={s.main}>
        <Sidebar domain={domain} screens={screens} current={current} go={go} presets={presets} reset={reset} />
        <ProtoContext.Provider value={proto}>
          <Canvas domain={domain} key={`${m.id}-${preset?.id}`} />
        </ProtoContext.Provider>
      </div>
    </div>
  );
}
