import { createContext, useState } from 'react';
import { IconMenu2 } from '@tabler/icons-react';
import ComingSoon from '../../ui/ComingSoon';
import ToastHost from '../../ui/ToastHost';
import { ComingSoonContext } from '../../hooks/useComingSoon';
import PanelSidebar from './PanelSidebar';
import PanelTopbar from './PanelTopbar';
import s from './PanelLayout.module.css';

export const TopbarActionsContext = createContext(null);

// Web panel shell shared by the Super Admin and Front Desk panels.
// Container queries respond to the browser-frame width, not the window.
export default function PanelLayout({ domainId, label, title, groups, active, user, alerts, searchHint, onSearch, onGo, onLogout, dateControl, bare, footer, extra, children }) {
  const [soon, setSoon] = useState(null);
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('blessings_fd_sidebar_collapsed') === '1');
  const [actionsEl, setActionsEl] = useState(null);
  const toggleCollapse = () => {
    setCollapsed((c) => {
      const next = !c;
      localStorage.setItem('blessings_fd_sidebar_collapsed', next ? '1' : '0');
      return next;
    });
  };
  return (
    <div className={s.root} data-domain={domainId}>
      <ComingSoonContext.Provider value={setSoon}>
        <TopbarActionsContext.Provider value={actionsEl}>
          <ToastHost>
            {bare ? children : (
              <div className={s.panel}>
                <div className={[s.side, collapsed ? s.sideCollapsed : '', menu ? s.sideOpen : ''].join(' ')}>
                  <PanelSidebar label={label} groups={groups} active={active} collapsed={collapsed} onToggleCollapse={toggleCollapse} onLocked={setSoon} onGo={(p) => { setMenu(false); onGo(p); }} footer={footer} />
                </div>
                {menu && <div className={s.scrim} onClick={() => setMenu(false)} />}
                <div className={s.main}>
                  <PanelTopbar menuButton={<button className={s.burger} onClick={() => setMenu(true)} aria-label="Menu"><IconMenu2 size={22} /></button>}
                    title={title} user={user} alerts={alerts} searchHint={searchHint} onSearch={onSearch} onGo={onGo} onLogout={onLogout} dateControl={dateControl} actionsRef={setActionsEl} extra={extra} />
                  <div className={s.page}>{children}</div>
                </div>
              </div>
            )}
            <ComingSoon item={soon} onClose={() => setSoon(null)} web />
          </ToastHost>
        </TopbarActionsContext.Provider>
      </ComingSoonContext.Provider>
    </div>
  );
}
