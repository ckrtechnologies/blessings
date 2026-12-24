import AppShell from '@shared/layout/AppShell';
import useGo from '../hooks/useGo';
import useChild from '../hooks/useChild';
import manifest from '../manifest';

const GUEST_TABS = [
  { id: 'home', label: 'Home', icon: 'IconHome', path: 'home' },
  { id: 'learn', label: 'Learn', icon: 'IconBrandYoutube', path: 'learn' },
  { id: 'enquiry', label: 'Enquire', icon: 'IconForms', path: 'enquiry' },
];

const GUEST_DRAWER = [
  { label: 'Learn videos', icon: 'IconBrandYoutube', path: 'learn' },
  { label: 'Submit admission enquiry', icon: 'IconForms', path: 'enquiry' },
  { label: 'Help & centre contact', icon: 'IconHelpCircle', path: 'help' },
];

export default function ParentShell({ meta, children }) {
  const go = useGo();
  const { child, isGuest, guestUser, exitGuest } = useChild();
  const nav = isGuest
    ? {
        ...manifest.navigation,
        tabs: GUEST_TABS,
        drawer: GUEST_DRAWER,
        bell: null,
        profile: { avatar: 'parent', name: guestUser?.name || 'Guest', line1: 'Guest account', line2: guestUser?.phone || '' },
      }
    : {
        ...manifest.navigation,
        profile: { avatar: child.avatar || 'parent', name: child.parent, line1: `${child.relation || 'Parent'} of ${child.name}`, line2: child.phone },
      };

  return (
    <AppShell
      domainId="parent-app"
      meta={meta}
      nav={nav}
      go={go}
      onLogout={() => {
        if (isGuest) exitGuest();
        go('login');
      }}
    >
      {children}
    </AppShell>
  );
}
