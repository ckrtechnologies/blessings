import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconMail, IconLock, IconEye, IconEyeOff, IconShieldCheck, IconLockAccess } from '@tabler/icons-react';
import { LogoMark } from '@shared/ui/Logo';
import { usePrototype } from '../context/PrototypeContext';
import domains from '../../domains.config';
import s from './AccessGate.module.css';

export default function AccessGate() {
  const { config, login } = usePrototype();
  const nav = useNavigate();
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const submit = (e) => { e.preventDefault(); if (login(id, pw)) nav('/'); else setErr('Those credentials don\'t match. Use the preset credentials below.'); };
  return (
    <div className={s.page}>
      <form className={s.card} onSubmit={submit}>
        <span className={s.tile}><LogoMark size={56} /></span>
        <span className={s.eyebrow}>BLESSINGS UNIFIED PROTOTYPE</span>
        <h1 className={s.title}>Master Access Portal</h1>
        <p className={s.sub}>Enter internal credentials to access the {domains.length} application modules & emulator workbench.</p>
        <label className={s.label}>Master ID / Email</label>
        <div className={[s.field, err ? s.bad : ''].join(' ')}><IconMail size={20} stroke={1.75} /><input value={id} onChange={(e) => { setId(e.target.value); setErr(''); }} placeholder="demo@blessings.ckr" /></div>
        <div className={s.row}><label className={s.label}>Master Access Password</label><button type="button" className={s.auto} onClick={() => { setId(config.demo.id); setPw(config.demo.password); setErr(''); }}>Auto-fill Demo</button></div>
        <div className={[s.field, err ? s.bad : ''].join(' ')}><IconLock size={20} stroke={1.75} /><input type={show ? 'text' : 'password'} value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} placeholder="••••••••" />
          <button type="button" className={s.eye} onClick={() => setShow(!show)}>{show ? <IconEyeOff size={20} /> : <IconEye size={20} />}</button></div>
        {err && <p className={s.err}>{err}</p>}
        <div className={s.preset}><IconShieldCheck size={20} stroke={1.75} /><div><b>Preset Credentials:</b><code>{config.demo.id}</code><code>{config.demo.password}</code></div></div>
        <button className={s.cta} type="submit">Unlock Prototype Modules</button>
        <span className={s.foot}><IconLockAccess size={16} />Enterprise Security · {config.clientLegal}</span>
      </form>
    </div>
  );
}
