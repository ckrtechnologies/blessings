import { createContext, useContext, useMemo, useState } from 'react';
import config from '../../prototype.config';

const Ctx = createContext(null);
const KEY = 'blessings-proto-access';
const read = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
const write = (v) => { try { v ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch { /* storage blocked */ } };

export function PrototypeProvider({ children }) {
  const [authed, setAuthed] = useState(read);
  const [screenState, setScreenState] = useState('default');
  const [presetIdx, setPresetIdx] = useState({});
  const [role, setRole] = useState('owner');
  const [viewport, setViewport] = useState(1280);
  const [zoom, setZoom] = useState(92);
  const [collapsed, setCollapsed] = useState(false);
  const value = useMemo(() => ({
    config, authed, screenState, setScreenState, presetIdx, setPresetIdx, role, setRole, viewport, setViewport, zoom, setZoom, collapsed, setCollapsed,
    login: (id, pw) => { const ok = id.trim() === config.demo.id && pw === config.demo.password; if (ok) { write(true); setAuthed(true); } return ok; },
    logout: () => { write(false); setAuthed(false); },
  }), [authed, screenState, presetIdx, role, viewport, zoom, collapsed]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const usePrototype = () => useContext(Ctx);
