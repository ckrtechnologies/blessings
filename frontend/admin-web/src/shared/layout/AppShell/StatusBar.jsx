import { IconAntennaBars5, IconWifi, IconBattery3 } from '@tabler/icons-react';
import s from './AppShell.module.css';
export default function StatusBar({ tone = 'light', bg }) {
  return (
    <div className={[s.status, tone === 'dark' ? s.statusDark : ''].join(' ')} style={bg ? { background: bg } : undefined}>
      <span className={s.time}>9:41</span>
      <span className={s.sys}><IconAntennaBars5 size={17} stroke={2.2} /><IconWifi size={17} stroke={2.2} /><IconBattery3 size={20} stroke={2} /></span>
    </div>
  );
}
