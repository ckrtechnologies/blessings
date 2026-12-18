import { IconLock, IconRefresh } from '@tabler/icons-react';
import Watermark from '../../Watermark/Watermark';
import s from './Canvas.module.css';
export default function BrowserFrame({ url, height, children }) {
  return (
    <div className={s.browser} style={{ height }}>
      <div className={s.chrome}>
        <span className={s.dots}><i /><i /><i /></span>
        <span className={s.url}><IconLock size={14} />{url}</span>
        <IconRefresh size={16} className={s.reload} />
      </div>
      <div className={s.page}>{children}<Watermark /></div>
    </div>
  );
}
