import { integrationConfig } from '../../config/secrets.js';
import { BadRequest } from '../../shared/errors/index.js';

function isoDurationToSec(iso = '') {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
}

export async function resolveChannelId(input) {
  const raw = (input || integrationConfig.youtubeChannel).trim();
  if (/^UC[\w-]{20,}$/.test(raw)) return raw;

  const url = raw.startsWith('http')
    ? raw
    : raw.startsWith('@')
      ? `https://www.youtube.com/${raw}`
      : `https://www.youtube.com/@${raw}`;

  const ucInUrl = url.match(/\/channel\/(UC[\w-]+)/);
  if (ucInUrl) return ucInUrl[1];

  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' },
  });
  if (!res.ok) {
    throw new BadRequest('YOUTUBE_CHANNEL_ERROR', `Failed to resolve channel (${res.status})`);
  }
  const html = await res.text();
  const match = html.match(/"externalId":"(UC[^"]+)"/) || html.match(/channel_id=(UC[^"&]+)/);
  if (!match) {
    throw new BadRequest('YOUTUBE_CHANNEL_ERROR', 'Could not resolve YouTube channel ID');
  }
  return match[1];
}

export async function fetchYouTubeChannelVideos(channelInput) {
  const apiKey = integrationConfig.youtubeApiKey;
  if (!apiKey) {
    throw new BadRequest('YOUTUBE_NOT_CONFIGURED', 'YOUTUBE_API_KEY is not configured');
  }

  const channelId = await resolveChannelId(channelInput);
  const chRes = await fetch(
    `https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&id=${encodeURIComponent(channelId)}&key=${encodeURIComponent(apiKey)}`
  );
  const chJson = await chRes.json();
  if (!chRes.ok) {
    throw new BadRequest('YOUTUBE_API_ERROR', chJson?.error?.message || 'YouTube channels.list failed');
  }
  const ch = chJson.items?.[0];
  if (!ch) {
    throw new BadRequest('YOUTUBE_NOT_FOUND', 'YouTube channel not found');
  }

  const uploadsId = ch.contentDetails?.relatedPlaylists?.uploads;
  const items = [];
  let pageToken = '';
  do {
    const plRes = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${encodeURIComponent(uploadsId)}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}&key=${encodeURIComponent(apiKey)}`
    );
    const plJson = await plRes.json();
    if (!plRes.ok) {
      throw new BadRequest('YOUTUBE_API_ERROR', plJson?.error?.message || 'YouTube playlistItems.list failed');
    }
    items.push(...(plJson.items || []));
    pageToken = plJson.nextPageToken || '';
  } while (pageToken && items.length < 500);

  const ids = items.map((x) => x.contentDetails?.videoId).filter(Boolean);
  const durations = {};
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const vRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${chunk.join(',')}&key=${encodeURIComponent(apiKey)}`
    );
    const vJson = await vRes.json();
    for (const v of vJson.items || []) {
      durations[v.id] = isoDurationToSec(v.contentDetails?.duration);
    }
  }

  const shortsPlaylistId = channelId.startsWith('UC') ? `UUSH${channelId.slice(2)}` : '';
  const shortsRes = shortsPlaylistId
    ? await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=50&playlistId=${encodeURIComponent(shortsPlaylistId)}&key=${encodeURIComponent(apiKey)}`
      )
    : { ok: false };
  const shortsJson = shortsRes.ok ? await shortsRes.json() : { items: [] };
  const shortIds = new Set((shortsJson.items || []).map((s) => s.contentDetails?.videoId).filter(Boolean));

  const videos = items
    .map((x) => {
      const youtubeId = x.contentDetails?.videoId;
      if (!youtubeId) return null;
      const title = x.snippet?.title || 'Untitled';
      const description = x.snippet?.description || '';
      const durationSec = durations[youtubeId] || 0;
      const isShort =
        shortIds.has(youtubeId) ||
        (durationSec > 0 && durationSec <= 60) ||
        /#shorts\b/i.test(`${title} ${description}`);

      return {
        youtubeId,
        title,
        description,
        thumbnailUrl:
          x.snippet?.thumbnails?.high?.url ||
          x.snippet?.thumbnails?.medium?.url ||
          `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
        durationSec,
        isShort,
        publishedAt: x.snippet?.publishedAt || new Date().toISOString(),
      };
    })
    .filter(Boolean);

  return {
    channelId,
    channelTitle: ch.snippet?.title || channelId,
    videos,
  };
}

let playlistCache = { at: 0, items: [] };
const playlistItemsCache = new Map();

export async function fetchYouTubePlaylists(channelInput) {
  if (playlistCache.items.length > 0 && Date.now() - playlistCache.at < 10 * 60 * 1000) {
    return playlistCache.items;
  }
  const apiKey = integrationConfig.youtubeApiKey;
  if (!apiKey) return [];

  const channelId = await resolveChannelId(channelInput);
  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&channelId=${encodeURIComponent(channelId)}&maxResults=50&key=${encodeURIComponent(apiKey)}`
  );
  if (!res.ok) return [];
  const json = await res.json();
  const playlists = (json.items || []).map((p) => {
    const title = p.snippet?.title || '';
    const description = p.snippet?.description || '';
    return {
      id: p.id,
      title,
      description,
      itemCount: p.contentDetails?.itemCount || 0,
      publishedAt: p.snippet?.publishedAt || '',
      thumbnailUrl: p.snippet?.thumbnails?.high?.url || p.snippet?.thumbnails?.medium?.url || '',
      isCourse: /course|series|module|lesson|bootcamp|training|class/i.test(`${title} ${description}`),
    };
  });
  playlistCache = { at: Date.now(), items: playlists };
  return playlists;
}

export async function fetchYouTubePlaylistVideos(playlistId) {
  const cached = playlistItemsCache.get(playlistId);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
    return cached.items;
  }
  const apiKey = integrationConfig.youtubeApiKey;
  if (!apiKey) return [];

  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${encodeURIComponent(playlistId)}&key=${encodeURIComponent(apiKey)}`
  );
  if (!res.ok) return [];
  const json = await res.json();
  const videos = (json.items || [])
    .map((x) => {
      const youtubeId = x.contentDetails?.videoId;
      if (!youtubeId) return null;
      return {
        id: youtubeId,
        youtubeId,
        title: x.snippet?.title || 'Untitled',
        description: x.snippet?.description || '',
        thumbnailUrl:
          x.snippet?.thumbnails?.high?.url ||
          x.snippet?.thumbnails?.medium?.url ||
          `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
        durationSec: 0,
        isShort: false,
        publishedAt: x.snippet?.publishedAt || '',
      };
    })
    .filter(Boolean);
  playlistItemsCache.set(playlistId, { at: Date.now(), items: videos });
  return videos;
}
