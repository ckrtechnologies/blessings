import { IconPlayerPlayFilled, IconBrandYoutubeFilled, IconPinnedFilled } from '@tabler/icons-react';
import { LogoMark } from '../Logo';
import s from './VideoThumb.module.css';
// Stand-in thumbnail for a synced YouTube video (real thumbnails come from the channel feed).
export default function VideoThumb({ video, size = 'md' }) {
  return (
    <div className={[s.thumb, s[size], s[`t${video.topic}`]].join(' ')}>
      <span className={s.brand}><LogoMark size={size === 'lg' ? 40 : 22} light /></span>
      <span className={s.title}>{video.title}</span>
      <span className={s.play}><IconPlayerPlayFilled size={size === 'lg' ? 30 : 18} /></span>
      <span className={s.yt}><IconBrandYoutubeFilled size={14} />YouTube</span>
      <span className={s.dur}>{video.mins}:00</span>
      {video.pinned && <span className={s.pin}><IconPinnedFilled size={13} /></span>}
    </div>
  );
}
