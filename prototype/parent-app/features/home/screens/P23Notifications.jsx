import { IconQrcode, IconWallet, IconBrandYoutube } from '@tabler/icons-react';
import { ListRow, StateView } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import useGo from '../../../hooks/useGo';
import { parentNotifications } from '../../../data/content';

export const meta = { id: 'P-23', title: 'Notifications (Fees & QR)', path: 'notifications', section: 'Home', header: 'stack', appTitle: 'Notifications', back: 'home', tabBar: false, states: ['default', 'loading', 'empty', 'error'] };
const kinds = { fee: [IconWallet, 'accent', 'fees'], qr: [IconQrcode, 'success', 'qr-payments'], video: [IconBrandYoutube, 'error', 'learn'] };

export default function P23Notifications() {
  const go = useGo();
  const q = useMockQuery(() => parentNotifications);
  return (
    <MobileScreen>
      <StateView q={q} empty="No notifications" emptyText="Fee reminders and QR payment updates appear here.">{(list) => list.map((n) => {
        const [Icon, tone, path] = kinds[n.kind];
        return <ListRow key={n.id} icon={Icon} tone={tone} title={n.title} subtitle={n.body} meta={n.when} onClick={() => go(path)} />;
      })}</StateView>
    </MobileScreen>
  );
}
