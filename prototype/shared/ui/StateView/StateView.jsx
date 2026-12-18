import { IconMoodEmpty, IconCloudOff } from '@tabler/icons-react';
import Button from '../Button';
import Skeleton from '../Skeleton';
import s from './StateView.module.css';
// Renders loading / empty / error for a useMockQuery result; otherwise renders children(data).
export default function StateView({ q, empty = 'Nothing here yet', emptyText, emptyAction, onEmptyAction, children, rows }) {
  if (q.status === 'loading') return <Skeleton rows={rows} />;
  if (q.status === 'error') return (
    <div className={s.box}>
      <span className={[s.ic, s.err].join(' ')}><IconCloudOff size={40} stroke={1.5} /></span>
      <h4 className={s.t}>Couldn't load this</h4>
      <p className={s.p}>Check your internet connection and try again.</p>
      <div className={s.btn}><Button variant="outline" onClick={q.retry} block={false} size="sm">Try again</Button></div>
    </div>
  );
  if (q.status === 'empty') return (
    <div className={s.box}>
      <span className={s.ic}><IconMoodEmpty size={40} stroke={1.5} /></span>
      <h4 className={s.t}>{empty}</h4>
      {emptyText && <p className={s.p}>{emptyText}</p>}
      {emptyAction && <div className={s.btn}><Button variant="secondary" block={false} size="sm" onClick={onEmptyAction}>{emptyAction}</Button></div>}
    </div>
  );
  return children(q.data);
}
