import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { TtlCache } from '../utils/ttlCache.js';

// YouTube search costs 100 quota units per call (10,000/day free), so cache hard.
const cache = new TtlCache({ ttlMs: 24 * 60 * 60 * 1000, maxEntries: 1000 });

export async function searchVideos(query, maxResults = 1) {
  const key = `${query.toLowerCase().trim()}|${maxResults}`;
  const cached = cache.get(key);
  if (cached) return cached;

  if (!env.youtubeApiKey) {
    throw new AppError('Video search is not configured (YOUTUBE_API_KEY missing).', 503);
  }

  const params = new URLSearchParams({
    part: 'snippet',
    q: query,
    maxResults: String(maxResults),
    type: 'video',
    videoEmbeddable: 'true',
    safeSearch: 'strict',
    relevanceLanguage: 'en',
    key: env.youtubeApiKey,
  });

  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
  if (!res.ok) {
    const body = await res.text();
    console.error('[youtube] search failed', res.status, body.slice(0, 300));
    throw new AppError('Could not fetch a video for this lesson right now.', 502);
  }

  const data = await res.json();
  const videos = (data.items || [])
    .filter((item) => item.id?.videoId)
    .map((item) => ({
      videoId: item.id.videoId,
      title: item.snippet?.title ?? '',
      channel: item.snippet?.channelTitle ?? '',
      thumbnail: item.snippet?.thumbnails?.medium?.url ?? '',
      embedUrl: `https://www.youtube-nocookie.com/embed/${item.id.videoId}`,
    }));

  cache.set(key, videos);
  return videos;
}
