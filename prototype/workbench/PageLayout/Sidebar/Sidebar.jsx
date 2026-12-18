import { useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconSearch, IconRefresh, IconLock, IconUserCircle } from '@tabler/icons-react';
import { usePrototype } from '../../context/PrototypeContext';
import s from './Sidebar.module.css';

export default function Sidebar({ domain, screens, current, go, presets, reset }) {
  const p = usePrototype();
  const [q, setQ] = useState('');
  const m = domain.manifest;
  if (p.collapsed) return <aside className={s.rail}><button onClick={() => p.setCollapsed(false)} aria-label="Expand"><IconChevronRight size={20} /></button></aside>;
  const f = q.toLowerCase();
  const match = (x) => !f || x.id.toLowerCase().includes(f) || x.title.toLowerCase().includes(f) || x.section.toLowerCase().includes(f);
  return (
    <aside className={s.side} style={{ '--acc': m.accent }}>
      <div className={s.head}>
        <div><b>{m.name.toUpperCase()}</b><small>{screens.length} Screen Map Specifications</small></div>
        <button onClick={() => p.setCollapsed(true)} aria-label="Collapse"><IconChevronLeft size={20} /></button>
      </div>
      <label className={s.filter}><IconSearch size={17} /><input type="search" name="screenFilter" autoComplete="off" readOnly onFocus={(e) => { e.currentTarget.readOnly = false; }} onBlur={(e) => { e.currentTarget.readOnly = true; }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Filter ${m.prefix}-01 to ${m.prefix}-${String(screens.length).padStart(2, '0')}…`} /></label>
      <div className={s.list}>
        {m.sections.map((sec) => {
          const items = screens.filter((x) => x.section === sec.title && match(x));
          if (!items.length) return null;
          return (
            <div key={sec.title}>
              <div className={s.sec}><span>{sec.title}</span><span>{items.length}</span></div>
              {items.map((x) => (
                <button key={x.id} className={[s.item, x.id === current.id ? s.on : ''].join(' ')} onClick={() => go(x)}>
                  <span className={s.chip}>{x.id}</span>
                  <span className={s.txt}><span className={s.t}>{x.title}</span><span className={s.sub}>{x.section}</span></span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <div className={s.foot}>
        <div className={s.lock}><IconLock size={15} />Locked items = Phase 2 / 3 roadmap</div>
        <div className={s.preset}>
          <IconUserCircle size={18} />
          <select value={p.presetIdx[m.id] || 0} onChange={(e) => p.setPresetIdx({ ...p.presetIdx, [m.id]: +e.target.value })} aria-label="Preset">
            {presets.map((x, i) => <option key={x.id} value={i}>Preset: {x.label}</option>)}
          </select>
          <button onClick={reset} aria-label="Reset preset"><IconRefresh size={17} /></button>
        </div>
        <span className={s.credit}>CKR Technologies · Day 15 UAT Standard</span>
      </div>
    </aside>
  );
}
