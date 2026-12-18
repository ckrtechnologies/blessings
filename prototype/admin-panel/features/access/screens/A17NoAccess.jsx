import { IconClockExclamation } from '@tabler/icons-react';
import { Button } from '@shared/ui';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-17', title: 'Session Expired', path: 'session-expired', section: 'Edge cases', states: ['default'] };

export default function A17SessionExpired() {
  const go = useGo();
  return (
    <div className={s.big403}>
      <span><IconClockExclamation size={52} stroke={1.5} /></span>
      <h2>Your session has expired</h2>
      <p>For security you were logged out after 30 minutes without activity. Log in again to continue where you left off.</p>
      <Button size="sm" block={false} onClick={() => go('login')}>Log in again</Button>
    </div>
  );
}
