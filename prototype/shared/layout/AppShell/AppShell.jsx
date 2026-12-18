import { useState } from 'react';
import StatusBar from './StatusBar';
import AppBar from './AppBar';
import TabBar from './TabBar';
import Drawer from './Drawer';
import ComingSoon from '../../ui/ComingSoon';
import ToastHost from '../../ui/ToastHost';
import { ComingSoonContext } from '../../hooks/useComingSoon';
import s from './AppShell.module.css';

// Mobile app shell (shared by every mobile domain): status bar + solid app bar + content + tab bar + drawer.
// `meta` comes from the screen file; `nav` from the domain manifest.
export default function AppShell({ domainId, meta, nav, go, onLogout, children }) {
  const [drawer, setDrawer] = useState(false);
  const [soon, setSoon] = useState(null);
  const header = meta.header || 'none';
  const statusTone = header === 'none' ? meta.statusTone || 'dark' : 'light';
  return (
    <div className={s.shell} data-domain={domainId}>
      <ComingSoonContext.Provider value={setSoon}>
        <ToastHost>
          <div className={[s.top, header === 'none' ? s.topPlain : ''].join(' ')} style={meta.statusBg ? { background: meta.statusBg } : undefined}>
            <StatusBar tone={statusTone} />
            {header !== 'none' && (
              <AppBar variant={header} title={meta.appTitle || meta.title} step={meta.step} appName={nav.appName}
                onMenu={() => setDrawer(true)} onBack={() => go(meta.back || nav.home)} onBell={() => (nav.bell.path ? go(nav.bell.path) : setSoon(nav.bell))} bellDot />
            )}
          </div>
          <div className={s.content}>{children}</div>
          {meta.tabBar && <TabBar tabs={nav.tabs} active={meta.tab} onTab={(t) => go(t.path)} />}
          <Drawer open={drawer} onClose={() => setDrawer(false)} profile={nav.profile} items={nav.drawer} version={nav.version}
            onItem={(it) => { setDrawer(false); it.phase ? setSoon({ title: it.label, phase: it.phase, note: it.note }) : go(it.path); }}
            onLogout={() => { setDrawer(false); onLogout(); }} />
          <ComingSoon item={soon} onClose={() => setSoon(null)} />
        </ToastHost>
      </ComingSoonContext.Provider>
    </div>
  );
}
