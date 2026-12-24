import AppShell from '@shared/layout/AppShell';
import useGo from '../hooks/useGo';
import useTherapist from '../hooks/useTherapist';
import manifest from '../manifest';

export default function TeacherShell({ meta, children }) {
  const go = useGo();
  const { me } = useTherapist();
  const nav = { ...manifest.navigation, profile: { avatar: me.avatar || me.id || 'th1', name: me.name, line1: me.speciality, line2: me.phone } };
  return <AppShell domainId="teacher-app" meta={meta} nav={nav} go={go} onLogout={() => go('login')}>{children}</AppShell>;
}
