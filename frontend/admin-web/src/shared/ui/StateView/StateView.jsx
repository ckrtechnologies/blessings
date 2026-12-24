import { IconMoodEmpty, IconCloudOff } from '@tabler/icons-react';
import Button from '../Button';
import { LogoLoader } from '../Logo';
import s from './StateView.module.css';

// Renders loading / empty / error for a query result `{ q }` or direct `{ status, onRetry, title, text }`.
export default function StateView({
  q,
  status,
  onRetry,
  title,
  text,
  empty = 'Nothing here yet',
  emptyText,
  emptyAction,
  onEmptyAction,
  children,
}) {
  const state = q || { status: status || 'ready', retry: onRetry };
  if (state.status === 'loading') return <LogoLoader />;
  if (state.status === 'error') {
    return (
      <div className={s.box}>
        <span className={[s.ic, s.err].join(' ')}>
          <IconCloudOff size={40} stroke={1.5} />
        </span>
        <h4 className={s.t}>{title || "Couldn't load this"}</h4>
        <p className={s.p}>{text || 'Check your internet connection and try again.'}</p>
        {state.retry ? (
          <div className={s.btn}>
            <Button variant="outline" onClick={state.retry} block={false} size="sm">
              Try again
            </Button>
          </div>
        ) : null}
      </div>
    );
  }
  if (state.status === 'empty') {
    return (
      <div className={s.box}>
        <span className={s.ic}>
          <IconMoodEmpty size={40} stroke={1.5} />
        </span>
        <h4 className={s.t}>{empty}</h4>
        {emptyText && <p className={s.p}>{emptyText}</p>}
        {emptyAction && (
          <div className={s.btn}>
            <Button variant="secondary" block={false} size="sm" onClick={onEmptyAction}>
              {emptyAction}
            </Button>
          </div>
        )}
      </div>
    );
  }
  return typeof children === 'function' ? children(state.data) : children || null;
}
