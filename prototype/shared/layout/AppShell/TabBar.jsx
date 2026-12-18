import { getIcon } from '../../icons';
import s from './AppShell.module.css';
export default function TabBar({ tabs, active, onTab }) {
  return (
    <nav className={s.tabbar}>
      {tabs.map((t) => {
        const on = t.id === active;
        const Icon = getIcon(on && t.icon === 'IconHome' ? 'IconHomeFilled' : t.icon);
        return (
          <button key={t.id} className={[s.tab, on ? s.tabOn : ''].join(' ')} onClick={() => onTab(t)}>
            <span className={s.tabIc}><Icon size={26} stroke={on ? 2.1 : 1.75} />{t.badge ? <i className={s.badge}>{t.badge}</i> : null}</span>
            <span>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
