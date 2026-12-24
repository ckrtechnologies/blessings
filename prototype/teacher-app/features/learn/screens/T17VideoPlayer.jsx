import { useParams } from 'react-router-dom';
import { Badge, LogoLoader, SectionTitle, VideoThumb } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useYoutubeFeed from '@shared/hooks/useYoutubeFeed';
import { formatDate } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import s from '../learn.module.css';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-17', title: 'Video Player', path: 'video', section: 'Learn', header: 'stack', appTitle: 'Learn', back: 'learn', tabBar: false, states: ['default'] };

export default function T17VideoPlayer() {
  const { '*': id } = useParams();
  const go = useGo();
  const { allVideos, channelTitle, isLive } = useYoutubeFeed();
  const v = allVideos.find((x) => x.id === id) || allVideos[0];

  if (!v) {
    return (
      <MobileScreen>
        <LogoLoader label="Loading video…" />
      </MobileScreen>
    );
  }

  return (
    <MobileScreen>
      <div style={{ aspectRatio: '16 / 9', background: '#000', position: 'relative' }}>
        {isLive ? (
          <iframe
            src={`https://www.youtube.com/embed/${v.id}?autoplay=1&rel=0`}
            title={v.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
          />
        ) : (
          <VideoThumb video={v.fallbackVideo || v} size="lg" />
        )}
      </div>
      <div className={[c.pad, c.stack].join(' ')}>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.3 }}>{v.title}</h1>
        <span style={{ fontSize: 13, color: '#64748B' }}>
          {channelTitle}
          {v.publishedAt ? ` · ${formatDate(v.publishedAt.slice(0, 10))}` : ''}
          {v.views ? ` · ${Number(v.views).toLocaleString('en-IN')} views` : ''}
          {v.duration ? ` · ${v.duration}` : ''}
        </span>
        <div><Badge tone="brand">{v.isShort ? 'Short' : (v.topic || 'Video')}</Badge></div>
        {v.description && <p style={{ margin: 0, fontSize: 13, color: '#475569', whiteSpace: 'pre-wrap' }}>{v.description}</p>}
      </div>
      <SectionTitle>More videos</SectionTitle>
      {allVideos.filter((x) => x.id !== v.id).slice(0, 6).map((x) => (
        <div key={x.id} className={s.row} style={{ cursor: 'pointer' }} onClick={() => go(`video/${x.id}`)}>
          <span className={s.thumb}>
            {x.thumbnail ? <img src={x.thumbnail} alt={x.title} style={{ width: 112, height: 64, objectFit: 'cover', borderRadius: 8, display: 'block' }} /> : <VideoThumb video={x.fallbackVideo || x} size="sm" />}
          </span>
          <div className={s.body}>
            <b>{x.title}</b>
            <span>{x.isShort ? 'Short' : 'Video'}{x.duration ? ` · ${x.duration}` : ''}</span>
          </div>
        </div>
      ))}
    </MobileScreen>
  );
}
