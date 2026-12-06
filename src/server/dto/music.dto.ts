import { z } from "zod";

export const musicSearchQuerySchema = z.object({
  q: z.string().trim().min(2, "Type at least 2 characters").max(100, "That search is too long"),
});

export interface MusicTrack {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
}

export interface MusicSearchResponse {
  tracks: MusicTrack[];
}