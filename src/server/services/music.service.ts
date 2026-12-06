// Searches YouTube for songs. The key stays on the server; the browser only ever sees the results.
import type { MusicSearchResponse, MusicTrack } from "@/server/dto/music.dto";

/** 503 = not set up, 429 = daily quota used up, 502 = YouTube failed. The controller turns these into JSON. */
export class MusicError extends Error {
  readonly status: 429 | 502 | 503;
  constructor(message: string, status: 429 | 502 | 503) {
    super(message);
    this.name = "MusicError";
    this.status = status;
  }
}

// The same search is not sent to YouTube twice within 10 minutes (the free quota is about 100 searches a day).
const CACHE_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; tracks: MusicTrack[] }>();

const decodeEntities = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

interface YouTubeSearchResponse {
  items?: {
    id?: { videoId?: string };
    snippet?: {
      title?: string;
      channelTitle?: string;
      thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
    };
  }[];
}

export const musicService = {
  async search(query: string): Promise<MusicSearchResponse> {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      throw new MusicError(
        "Song search is not set up yet. Add YOUTUBE_API_KEY to the .env file, or paste a YouTube or Spotify link instead.",
        503
      );
    }

    const cacheKey = query.toLowerCase();
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.at < CACHE_MS) return { tracks: cached.tracks };

    const params = new URLSearchParams({
      part: "snippet",
      type: "video",
      videoEmbeddable: "true", // only videos that are allowed to play inside another site
      videoCategoryId: "10", // Music
      safeSearch: "moderate",
      maxResults: "10",
      q: query,
      key: apiKey,
    });

    let res: Response;
    try {
      res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, {
        signal: AbortSignal.timeout(10000),
      });
    } catch (error) {
      console.error("[music] network error", error instanceof Error ? error.message : error);
      throw new MusicError("Could not reach YouTube. Please try again.", 502);
    }

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("[music] YouTube error", res.status, body.slice(0, 300));
      if (res.status === 403 && body.includes("quota")) {
        throw new MusicError("Today's song search limit is used up. Try again tomorrow, or paste a link.", 429);
      }
      throw new MusicError("Song search is not working right now. Please try again.", 502);
    }

    const data = (await res.json()) as YouTubeSearchResponse;
    const tracks = (data.items ?? []).flatMap((item): MusicTrack[] => {
      const videoId = item.id?.videoId;
      if (!videoId) return [];
      return [
        {
          videoId,
          title: decodeEntities(item.snippet?.title ?? "Untitled"),
          channel: decodeEntities(item.snippet?.channelTitle ?? ""),
          thumbnail: item.snippet?.thumbnails?.medium?.url ?? item.snippet?.thumbnails?.default?.url ?? "",
        },
      ];
    });

    if (cache.size > 100) cache.clear();
    cache.set(cacheKey, { at: Date.now(), tracks });
    return { tracks };
  },
};