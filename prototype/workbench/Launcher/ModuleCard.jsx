import { IconCheck } from '@tabler/icons-react';
import s from './Launcher.module.css';
export default function ModuleCard({ m, onLaunch }) {
  const screens = m.sections.flatMap((x) => x.screens);
  const ids = screens.map((x) => x.id).sort((a, b) => parseInt(a.split('-')[1], 10) - parseInt(b.split('-')[1], 10));
  const Icon = m.icon;
  return (
    <article className={s.card} style={{ '--acc': m.accent }}>
      <div className={s.band}>
        <span className={s.ic}><Icon size={28} stroke={1.75} /></span>
        <span className={s.count}>{screens.length} SCREENS</span>
      </div>
      <div className={s.cbody}>
        <span className={s.range}>{ids[0]} – {ids[ids.length - 1]}</span>
        <span className={s.cat}>{m.category}</span>
        <h2>{m.name}</h2>
        <p>{m.description}</p>
        <span className={s.kc}>Key capabilities</span>
        <ul>{m.capabilities.map((c) => <li key={c}><IconCheck size={16} stroke={2.4} />{c}</li>)}</ul>
        <button className={s.launch} onClick={onLaunch}>{m.launchLabel}</button>
      </div>
    </article>
  );
}
