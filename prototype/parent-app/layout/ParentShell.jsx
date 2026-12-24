import AppShell from '@shared/layout/AppShell';
import useGo from '../hooks/useGo';
import useChild from '../hooks/useChild';
import manifest from '../manifest';

export default function ParentShell({ meta, children }) {
  const go = useGo();
  const { child } = useChild();
  const nav = { ...manifest.navigation, profile: { avatar: child.avatar || 'parent', name: child.parent, line1: `${child.relation || 'Parent'} of ${child.name}`, line2: child.phone } };
  return <AppShell domainId="parent-app" meta={meta} nav={nav} go={go} onLogout={() => go('login')}>{children}</AppShell>;
}
