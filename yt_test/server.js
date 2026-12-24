import express from 'express';

try { process.loadEnvFile('.env'); } catch { /* no .env */ }

const app = express();
const PORT = Number(process.env.PORT) || 4010;
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY || '';
const DEFAULT_CHANNEL = 'https://www.youtube.com/@ChandanMallik';

const decodeXml = (str = '') =>
  str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

const tagVal = (block, tag) => {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? decodeXml(m[1].trim()) : '';
};

const isoDurationToSec = (iso = '') => {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
};

const isoDurationToLabel = (iso = '') => {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return '';
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  const sec = Number(m[3] || 0);
  if (h > 0) return `${h}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${min}:${String(sec).padStart(2, '0')}`;
};

async function resolveChannelId(input) {
  const raw = (input || DEFAULT_CHANNEL).trim();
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
  if (!res.ok) throw new Error(`Failed to fetch channel page (${res.status})`);
  const html = await res.text();
  const match =
    html.match(/"externalId":"(UC[^"]+)"/) ||
    html.match(/channel_id=(UC[^"&]+)/);
  if (!match) throw new Error('Could not resolve YouTube channel ID from that URL/handle');
  return match[1];
}

async function fetchViaApiV3(channelId) {
  const chRes = await fetch(
    `https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&id=${encodeURIComponent(channelId)}&key=${encodeURIComponent(YOUTUBE_API_KEY)}`
  );
  const chJson = await chRes.json();
  if (!chRes.ok) throw new Error(chJson?.error?.message || 'YouTube API channels.list failed');
  const ch = chJson.items?.[0];
  if (!ch) throw new Error('Channel not found via YouTube API');

  const uploadsId = ch.contentDetails?.relatedPlaylists?.uploads;
  const items = [];
  let pageToken = '';
  do {
    const plRes = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${encodeURIComponent(uploadsId)}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}&key=${encodeURIComponent(YOUTUBE_API_KEY)}`
    );
    const plJson = await plRes.json();
    if (!plRes.ok) throw new Error(plJson?.error?.message || 'YouTube API playlistItems.list failed');
    items.push(...(plJson.items || []));
    pageToken = plJson.nextPageToken || '';
  } while (pageToken && items.length < 250);

  const ids = items.map((x) => x.contentDetails?.videoId).filter(Boolean);
  let durations = {};
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const vRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics&id=${chunk.join(',')}&key=${encodeURIComponent(YOUTUBE_API_KEY)}`
    );
    const vJson = await vRes.json();
    for (const v of vJson.items || []) {
      const durationSec = isoDurationToSec(v.contentDetails?.duration);
      durations[v.id] = {
        durationSec,
        duration: isoDurationToLabel(v.contentDetails?.duration),
        views: v.statistics?.viewCount || '',
      };
    }
  }

  const shortsPlaylistId = channelId.startsWith('UC') ? `UUSH${channelId.slice(2)}` : '';
  const [plListRes, shortsRes] = await Promise.all([
    fetch(`https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&channelId=${encodeURIComponent(channelId)}&maxResults=50&key=${encodeURIComponent(YOUTUBE_API_KEY)}`),
    shortsPlaylistId
      ? fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=50&playlistId=${encodeURIComponent(shortsPlaylistId)}&key=${encodeURIComponent(YOUTUBE_API_KEY)}`)
      : Promise.resolve({ ok: false }),
  ]);
  const plListJson = plListRes.ok ? await plListRes.json() : { items: [] };
  const shortsJson = shortsRes.ok ? await shortsRes.json() : { items: [] };
  const shortIds = new Set((shortsJson.items || []).map((s) => s.contentDetails?.videoId).filter(Boolean));
  const playlists = (plListJson.items || []).map((p) => {
    const title = p.snippet?.title || '';
    const description = p.snippet?.description || '';
    return {
      id: p.id,
      title,
      description,
      itemCount: p.contentDetails?.itemCount || 0,
      publishedAt: p.snippet?.publishedAt || '',
      thumbnail: p.snippet?.thumbnails?.high?.url || p.snippet?.thumbnails?.medium?.url || '',
      isCourse: /course|series|module|lesson|bootcamp|training|class/i.test(`${title} ${description}`),
    };
  });

  return {
    channelId,
    channelTitle: ch.snippet?.title || channelId,
    source: 'YouTube Data API v3',
    playlists,
    videos: items.map((x) => {
      const id = x.contentDetails?.videoId;
      const title = x.snippet?.title || '';
      const description = x.snippet?.description || '';
      const durationSec = durations[id]?.durationSec || 0;
      const isShort = shortIds.has(id) || (durationSec > 0 && durationSec <= 60) || /#shorts\b/i.test(`${title} ${description}`);
      return {
        id,
        title,
        description,
        publishedAt: x.snippet?.publishedAt || '',
        thumbnail: x.snippet?.thumbnails?.high?.url || x.snippet?.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        durationSec,
        duration: durations[id]?.duration || '',
        views: durations[id]?.views || '',
        isShort,
        url: `https://www.youtube.com/watch?v=${id}`,
      };
    }),
  };
}

async function fetchViaRss(channelId) {
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  const res = await fetch(feedUrl);
  if (!res.ok) throw new Error(`YouTube RSS feed failed (${res.status})`);
  const xml = await res.text();
  const channelTitle = tagVal(xml.split('<entry>')[0], 'title') || channelId;
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);

  const videos = entries.map((entry) => {
    const id = tagVal(entry, 'yt:videoId');
    const title = tagVal(entry, 'media:title') || tagVal(entry, 'title');
    const publishedAt = tagVal(entry, 'published');
    const description = tagVal(entry, 'media:description');
    const thumbMatch = entry.match(/<media:thumbnail[^>]+url="([^"]+)"/);
    const viewsMatch = entry.match(/<media:statistics[^>]+views="(\d+)"/);
    return {
      id,
      title,
      description,
      publishedAt,
      thumbnail: thumbMatch?.[1] || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      duration: '',
      views: viewsMatch?.[1] || '',
      url: `https://www.youtube.com/watch?v=${id}`,
    };
  });

  return {
    channelId,
    channelTitle,
    source: 'YouTube RSS Feed (latest 15)',
    videos,
  };
}

app.get('/api/videos', async (req, res) => {
  try {
    const channel = req.query.channel || DEFAULT_CHANNEL;
    const channelId = await resolveChannelId(channel);
    const data = YOUTUBE_API_KEY
      ? await fetchViaApiV3(channelId)
      : await fetchViaRss(channelId);
    res.json({ success: true, data });
  } catch (err) {
    res.status(400).json({ success: false, error: { message: err.message || 'Failed to load YouTube feed' } });
  }
});

app.get('/api/playlist', async (req, res) => {
  try {
    const playlistId = req.query.id;
    if (!playlistId) throw new Error('Playlist id is required');
    if (!YOUTUBE_API_KEY) throw new Error('YOUTUBE_API_KEY is required for playlist items');
    const plRes = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${encodeURIComponent(playlistId)}&key=${encodeURIComponent(YOUTUBE_API_KEY)}`
    );
    const plJson = await plRes.json();
    if (!plRes.ok) throw new Error(plJson?.error?.message || 'Failed to load playlist');
    const videos = (plJson.items || []).map((x) => {
      const id = x.contentDetails?.videoId;
      return {
        id,
        title: x.snippet?.title || '',
        description: x.snippet?.description || '',
        publishedAt: x.snippet?.publishedAt || '',
        thumbnail: x.snippet?.thumbnails?.high?.url || x.snippet?.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    });
    res.json({ success: true, data: videos });
  } catch (err) {
    res.status(400).json({ success: false, error: { message: err.message || 'Failed to load playlist' } });
  }
});

app.listen(PORT, () => {
  process.stdout.write(`yt_test API listening on http://localhost:${PORT}\n`);
});
