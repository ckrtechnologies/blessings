import { useEffect, useState } from 'react';
import { videos as fallbackVideos } from '@shared/mocks/seed';

const DEFAULT_CHANNEL = 'https://www.youtube.com/@ChandanMallik';
let cachedFeed = null;

export default function useYoutubeFeed(channel = DEFAULT_CHANNEL) {
  const [data, setData] = useState(() => cachedFeed);
  const [loading, setLoading] = useState(!cachedFeed);
  const [isLive, setIsLive] = useState(!!cachedFeed?.isLive);

  useEffect(() => {
    let active = true;
    if (cachedFeed) return;
    setLoading(true);
    fetch(`/yt-api/videos?channel=${encodeURIComponent(channel)}`)
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        if (json?.success && json.data?.videos?.length) {
          const payload = { ...json.data, isLive: true };
          cachedFeed = payload;
          setData(payload);
          setIsLive(true);
        } else {
          throw new Error('Fallback');
        }
      })
      .catch(() => {
        if (!active) return;
        const mapped = fallbackVideos.map((v) => ({
          id: v.id,
          title: v.title,
          description: '',
          publishedAt: v.date,
          thumbnail: '',
          duration: `${v.mins}:00`,
          views: v.views,
          isShort: false,
          topic: v.topic,
          fallbackVideo: v,
        }));
        setData({ channelTitle: 'Blessings Sample Feed', playlists: [], videos: mapped, isLive: false });
        setIsLive(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [channel]);

  const fetchPlaylist = async (playlistId) => {
    const res = await fetch(`/yt-api/playlist?id=${encodeURIComponent(playlistId)}`);
    const json = await res.json();
    return json?.success ? json.data || [] : [];
  };

  const allVideos = data?.videos || [];
  const videosOnly = allVideos.filter((v) => !v.isShort);
  const shortsOnly = allVideos.filter((v) => v.isShort);
  const playlists = data?.playlists || [];
  const courses = playlists.filter((p) => p.isCourse);

  return {
    loading,
    isLive,
    channelTitle: data?.channelTitle || 'YouTube',
    allVideos,
    videosOnly,
    shortsOnly,
    playlists,
    courses,
    fetchPlaylist,
  };
}
