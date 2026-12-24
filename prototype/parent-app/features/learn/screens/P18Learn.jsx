import { useMemo, useState } from 'react';
import { IconPlaylist, IconSearch } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, ListRow, LogoLoader, SectionTitle, VideoThumb } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useYoutubeFeed from '@shared/hooks/useYoutubeFeed';
import { formatDate } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import s from '../learn.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-18', title: 'Learn (Blessings YouTube Videos)', path: 'learn', section: 'Learn', header: 'root', tabBar: true, tab: 'learn', states: ['default', 'loading', 'error'] };

export default function P18Learn() {
  const go = useGo();
  const { child } = useChild();
  const { loading, isLive, channelTitle, allVideos, videosOnly, shortsOnly, playlists, courses, fetchPlaylist } = useYoutubeFeed();
  const [tab, setTab] = useState('videos');
  const [term, setTerm] = useState('');
  const [activePlaylist, setActivePlaylist] = useState(null);
  const [playlistVideos, setPlaylistVideos] = useState([]);
  const [plLoading, setPlLoading] = useState(false);

  const openPlaylist = async (pl) => {
    setActivePlaylist(pl);
    setPlLoading(true);
    const items = await fetchPlaylist(pl.id);
    setPlaylistVideos(items);
    setPlLoading(false);
  };

  const q = term.trim().toLowerCase();
  const filterV = (list) => (!q ? list : list.filter((v) => (v.title + ' ' + (v.description || '')).toLowerCase().includes(q)));
  const filterP = (list) => (!q ? list : list.filter((p) => (p.title + ' ' + (p.description || '')).toLowerCase().includes(q)));

  const tabs = [
    { id: 'videos', label: `Videos (${videosOnly.length})` },
    { id: 'shorts', label: `Shorts (${shortsOnly.length})` },
    { id: 'playlists', label: `Playlists (${playlists.length})` },
    { id: 'courses', label: `Courses (${courses.length})` },
    { id: 'all', label: `All (${allVideos.length})` },
  ];

  const renderThumb = (v) => (
    v.thumbnail
      ? <img src={v.thumbnail} alt={v.title} style={{ width: 112, height: 64, objectFit: 'cover', borderRadius: 8, display: 'block' }} />
      : <VideoThumb video={v.fallbackVideo || v} size="sm" />
  );

  const shownVideos = useMemo(() => {
    if (activePlaylist) return filterV(playlistVideos);
    if (tab === 'shorts') return filterV(shortsOnly);
    if (tab === 'videos') return filterV(videosOnly);
    return filterV(allVideos);
  }, [activePlaylist, playlistVideos, tab, shortsOnly, videosOnly, allVideos, q]);

  return (
    <MobileScreen>
      <div className={s.search}>
        <Input icon={IconSearch} placeholder="Search videos, shorts, playlists..." value={term} onChange={(e) => setTerm(e.target.value)} />
      </div>

      <div className={c.chips}>
        {tabs.map((t) => (
          <Chip key={t.id} active={tab === t.id} onClick={() => { setTab(t.id); setActivePlaylist(null); }}>{t.label}</Chip>
        ))}
      </div>

      {loading ? (
        <LogoLoader label="Loading YouTube feed…" />
      ) : activePlaylist ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 8px', gap: 8 }}>
            <Button size="sm" block={false} variant="outline" onClick={() => setActivePlaylist(null)}>← Back</Button>
            <b style={{ fontSize: 13, flex: 1, textAlign: 'right' }}>{activePlaylist.title}</b>
          </div>
          {plLoading ? <LogoLoader label="Loading playlist…" /> : shownVideos.map((v) => (
            <button key={v.id} className={s.row} onClick={() => go(`video/${v.id}`)}>
              <span className={s.rowThumb}>{renderThumb(v)}</span>
              <span className={s.rowBody}>
                <b>{v.title}</b>
                <span>{v.publishedAt ? formatDate(v.publishedAt.slice(0, 10)) : ''}</span>
              </span>
            </button>
          ))}
        </>
      ) : (tab === 'playlists' || tab === 'courses') ? (
        (() => {
          const list = filterP(tab === 'courses' ? courses : playlists);
          if (!list.length) {
            return (
              <ListRow
                icon={IconPlaylist}
                title={tab === 'courses' ? 'No courses yet' : 'No playlists found'}
                subtitle={tab === 'courses' ? 'Playlists with Course / Series / Training in title appear here.' : 'Start yt_test API to load live playlists.'}
              />
            );
          }
          return list.map((pl) => (
            <button key={pl.id} className={s.row} onClick={() => openPlaylist(pl)}>
              <span className={s.rowThumb}>
                {pl.thumbnail ? <img src={pl.thumbnail} alt={pl.title} style={{ width: 112, height: 64, objectFit: 'cover', borderRadius: 8, display: 'block' }} /> : <IconPlaylist size={28} />}
              </span>
              <span className={s.rowBody}>
                <b>{pl.title}</b>
                <span>{pl.itemCount} videos · {pl.isCourse ? 'Course' : 'Playlist'}</span>
              </span>
            </button>
          ));
        })()
      ) : (
        <>
          {!q && tab === 'videos' && videosOnly.length > 0 && (
            <>
              <SectionTitle>Latest for {child.name.split(' ')[0]}</SectionTitle>
              <div className={s.rail}>
                {videosOnly.slice(0, 4).map((v) => (
                  <button key={v.id} className={s.railItem} onClick={() => go(`video/${v.id}`)}>
                    {v.thumbnail ? <img src={v.thumbnail} alt={v.title} style={{ width: 160, height: 90, objectFit: 'cover', borderRadius: 10, display: 'block' }} /> : <VideoThumb video={v.fallbackVideo || v} />}
                    <b>{v.title}</b>
                  </button>
                ))}
              </div>
            </>
          )}
          {shownVideos.map((v) => (
            <button key={v.id} className={s.row} onClick={() => go(`video/${v.id}`)}>
              <span className={s.rowThumb}>{renderThumb(v)}</span>
              <span className={s.rowBody}>
                <b>{v.title}</b>
                <span>
                  {v.publishedAt ? formatDate(v.publishedAt.slice(0, 10)) : ''}
                  {v.duration ? ` · ${v.duration}` : ''}
                  {v.views ? ` · ${Number(v.views).toLocaleString('en-IN')} views` : ''}
                </span>
                <span className={s.tags}>
                  <Badge tone="brand">{v.isShort ? 'Short' : (v.topic || 'Video')}</Badge>
                </span>
              </span>
            </button>
          ))}
        </>
      )}

      <p className={s.sample}>
        {isLive ? `Live from YouTube (${channelTitle}) · ${allVideos.length} videos synced.` : 'Sample videos shown. Run yt_test API (npm run dev in yt_test) to stream live YouTube feed.'}
      </p>
    </MobileScreen>
  );
}
