import { IconLock } from '@tabler/icons-react';
import s from './LockBadge.module.css';
export default function LockBadge({ phase = 2, compact }) {
  return <span className={s.lock}><IconLock size={13} stroke={2.2} />{compact ? `P${phase}` : `Phase ${phase}`}</span>;
}
