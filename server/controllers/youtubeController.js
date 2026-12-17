import { searchVideos } from '../services/youtubeService.js';

/** GET /api/youtube?query=...&max=1 */
export async function searchYoutube(req, res) {
  const { query, max } = req.valid.query;
  const videos = await searchVideos(query, max);
  res.json({ videos, video: videos[0] ?? null });
}
