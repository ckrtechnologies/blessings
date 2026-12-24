import { useEffect, useMemo, useState } from 'react';

const DEFAULT_CHANNEL = 'https://www.youtube.com/@ChandanMallik';

const fmtDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const fmtViews = (v) => {
  const n = Number(v);
  if (!n) return '';
  return `${n.toLocaleString('en-IN')} views`;
};

export default function App() {
  const [channelInput, setChannelInput] = useState(DEFAULT_CHANNEL);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('videos');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feed, setFeed] = useState(null);
  const [playing, setPlaying] = useState(null);
  const [activePlaylist, setActivePlaylist] = useState(null);
  const [playlistVideos, setPlaylistVideos] = useState([]);
  const [playlistLoading, setPlaylistLoading] = useState(false);

  const loadFeed = async (target = channelInput) => {
    setLoading(true);
    setError('');
    setActivePlaylist(null);
    try {
      const res = await fetch(`/api/videos?channel=${encodeURIComponent(target)}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json?.error?.message || 'Failed to load feed');
      setFeed(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed(DEFAULT_CHANNEL);
  }, []);

  const openPlaylist = async (pl) => {
    setActivePlaylist(pl);
    setPlaylistLoading(true);
    setPlaylistVideos([]);
    try {
      const res = await fetch(`/api/playlist?id=${encodeURIComponent(pl.id)}`);
      const json = await res.json();
      if (res.ok && json.success) setPlaylistVideos(json.data || []);
    } finally {
      setPlaylistLoading(false);
    }
  };

  const allVideos = feed?.videos || [];
  const videosOnly = useMemo(() => allVideos.filter((v) => !v.isShort), [allVideos]);
  const shortsOnly = useMemo(() => allVideos.filter((v) => v.isShort), [allVideos]);
  const playlists = feed?.playlists || [];
  const courses = useMemo(() => playlists.filter((p) => p.isCourse), [playlists]);

  const q = search.trim().toLowerCase();
  const filterVideos = (list) => (!q ? list : list.filter((v) => (v.title + ' ' + v.description).toLowerCase().includes(q)));
  const filterPlaylists = (list) => (!q ? list : list.filter((p) => (p.title + ' ' + p.description).toLowerCase().includes(q)));

  const tabs = [
    { id: 'videos', label: `Videos (${videosOnly.length})` },
    { id: 'shorts', label: `Shorts (${shortsOnly.length})` },
    { id: 'playlists', label: `Playlists (${playlists.length})` },
    { id: 'courses', label: `Courses (${courses.length})` },
    { id: 'all', label: `All (${allVideos.length})` },
  ];

  return (
    <div className="wrap">
      <header className="top">
        <div>
          <h1>YouTube Feed Test</h1>
          <p>In-app YouTube channel feed &amp; embedded player test for Blessings</p>
        </div>
        {feed && <span className="pill">{feed.source}</span>}
      </header>

      <form
        className="bar"
        onSubmit={(e) => {
          e.preventDefault();
          loadFeed(channelInput);
        }}
      >
        <input
          value={channelInput}
          onChange={(e) => setChannelInput(e.target.value)}
          placeholder="YouTube channel URL, @handle, or UC... ID"
        />
        <button type="submit" disabled={loading}>{loading ? 'Loading...' : 'Fetch feed'}</button>
        <input
          className="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search videos, shorts, playlists..."
        />
      </form>

      {error && <div className="err">{error}</div>}

      {feed && (
        <>
          <div className="meta">
            <b>{feed.channelTitle}</b> · Channel ID: <code>{feed.channelId}</code> · {allVideos.length} uploads · {playlists.length} playlists
          </div>

          <div className="ytTabs">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                className={tab === t.id ? 'ytTab on' : 'ytTab'}
                onClick={() => { setTab(t.id); setActivePlaylist(null); }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </>
      )}

      {activePlaylist ? (
        <div>
          <div className="plHead">
            <button type="button" className="backBtn" onClick={() => setActivePlaylist(null)}>← Back to {tab}</button>
            <b>{activePlaylist.title}</b>
            <span>{activePlaylist.itemCount} videos</span>
          </div>
          {playlistLoading ? <p className="empty">Loading playlist videos...</p> : (
            <div className="grid">
              {playlistVideos.map((v) => (
                <button key={v.id} type="button" className="card" onClick={() => setPlaying(v)}>
                  <div className="thumbWrap">
                    <img src={v.thumbnail} alt={v.title} loading="lazy" />
                  </div>
                  <div className="cardBody">
                    <b>{v.title}</b>
                    <small>{fmtDate(v.publishedAt)}</small>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (tab === 'playlists' || tab === 'courses') ? (
        (() => {
          const list = filterPlaylists(tab === 'courses' ? courses : playlists);
          if (!list.length) {
            return (
              <p className="empty">
                {tab === 'courses'
                  ? 'No playlists tagged as Courses yet (playlists with "Course / Series / Module / Training" in title or description appear here).'
                  : 'No public playlists found on this channel.'}
              </p>
            );
          }
          return (
            <div className="grid">
              {list.map((pl) => (
                <button key={pl.id} type="button" className="card" onClick={() => openPlaylist(pl)}>
                  <div className="thumbWrap">
                    <img src={pl.thumbnail} alt={pl.title} loading="lazy" />
                    <span className="dur">{pl.itemCount} videos</span>
                  </div>
                  <div className="cardBody">
                    <b>{pl.title}</b>
                    <small>{pl.isCourse ? 'Course' : 'Playlist'} · {fmtDate(pl.publishedAt)}</small>
                  </div>
                </button>
              ))}
            </div>
          );
        })()
      ) : tab === 'shorts' ? (
        <div className="shortsGrid">
          {filterVideos(shortsOnly).map((v) => (
            <button key={v.id} type="button" className="card shortCard" onClick={() => setPlaying(v)}>
              <div className="shortThumb">
                <img src={v.thumbnail} alt={v.title} loading="lazy" />
                {v.duration && <span className="dur">{v.duration}</span>}
              </div>
              <div className="cardBody">
                <b>{v.title}</b>
                <small>{v.views ? fmtViews(v.views) : fmtDate(v.publishedAt)}</small>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid">
          {filterVideos(tab === 'videos' ? videosOnly : allVideos).map((v) => (
            <button key={v.id} type="button" className="card" onClick={() => setPlaying(v)}>
              <div className="thumbWrap">
                <img src={v.thumbnail} alt={v.title} loading="lazy" />
                {v.duration && <span className="dur">{v.duration}</span>}
              </div>
              <div className="cardBody">
                <b>{v.title}</b>
                <small>{fmtDate(v.publishedAt)}{v.views ? ` · ${fmtViews(v.views)}` : ''}</small>
              </div>
            </button>
          ))}
        </div>
      )}

      {playing && (
        <div className="modalBg" onClick={() => setPlaying(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modalHead">
              <b>{playing.title}</b>
              <button type="button" onClick={() => setPlaying(null)}>Close</button>
            </div>
            <div className="playerWrap">
              <iframe
                src={`https://www.youtube.com/embed/${playing.id}?autoplay=1&rel=0`}
                title={playing.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            {playing.description && <p className="desc">{playing.description}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
