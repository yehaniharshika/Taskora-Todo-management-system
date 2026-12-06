"use client";
// Music: generated ambient sounds, plus songs from YouTube / Spotify (search, or paste a link) in a visible player.
import { useEffect, useState } from "react";
import type { ComponentType, FormEvent } from "react";
import {
  CloudRain,
  Headphones,
  Loader2,
  Music2,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  Waves,
  Wind,
  X,
} from "lucide-react";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { FocusCard, FocusCardTitle } from "./FocusCard";
import { useFocus } from "./FocusProvider";
import { SOUNDS, type SoundDef } from "./sounds";

const ICONS: Record<SoundDef["id"], ComponentType<{ className?: string }>> = {
  lofi: Headphones,
  rain: CloudRain,
  nature: Waves,
  white: Wind,
  piano: Music2,
};

// These two need audio files in public/audio (lofi.mp3, piano.mp3) that are not in the project, so they are hidden.
// Add the files, then delete the id from this list and the sound shows up again.
const HIDDEN_SOUNDS: readonly SoundDef["id"][] = ["lofi", "piano"];
const AVAILABLE_SOUNDS = SOUNDS.filter((s) => !HIDDEN_SOUNDS.includes(s.id));

// Searches to try with one tap.
const QUICK_SEARCHES = [
  "Sinhala relaxing songs",
  "Sinhala new songs",
  "Sinhala calm songs",
  "English chill songs",
  "Alan Walker",
  "Lo-fi study",
];

interface Track {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
}

/** Something the embedded player can show. */
interface Song {
  kind: "youtube" | "spotify";
  src: string;
  height: number;
  title: string;
}

const safeId = (value: string | null | undefined) => (value && /^[\w-]{6,64}$/.test(value) ? value : null);

const youtubeSrc = (videoId: string | null, listId: string | null) => {
  const params = new URLSearchParams({ autoplay: "1", rel: "0", playsinline: "1" });
  if (listId) params.set("list", listId);
  const base = videoId
    ? `https://www.youtube-nocookie.com/embed/${videoId}`
    : "https://www.youtube-nocookie.com/embed/videoseries";
  return `${base}?${params}`;
};

const songFromTrack = (t: Track): Song => ({
  kind: "youtube",
  src: youtubeSrc(safeId(t.videoId), null),
  height: 200,
  title: t.title,
});

/** Turns a pasted YouTube or Spotify link into something the player can show. */
function parseMediaLink(input: string): Song | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");

  if (host === "youtu.be" || host.endsWith("youtube.com")) {
    const videoId = safeId(
      host === "youtu.be"
        ? url.pathname.slice(1)
        : (url.searchParams.get("v") ?? (url.pathname.startsWith("/shorts/") ? url.pathname.split("/")[2] : null))
    );
    const listId = safeId(url.searchParams.get("list"));
    if (!videoId && !listId) return null;
    return {
      kind: "youtube",
      src: youtubeSrc(videoId, listId),
      height: 200,
      title: videoId ? "YouTube video" : "YouTube playlist",
    };
  }

  if (host === "open.spotify.com") {
    const match = url.pathname.match(/\/(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/);
    if (!match) return null;
    const [, type, id] = match;
    return {
      kind: "spotify",
      src: `https://open.spotify.com/embed/${type}/${id}`,
      height: type === "track" || type === "episode" ? 152 : 352,
      title: `Spotify ${type}`,
    };
  }
  return null;
}

export function FocusMusicCard() {
  const { sound, volume, playSound, setVolume } = useFocus();
  const [tab, setTab] = useState<"sounds" | "songs">("sounds");
  const [song, setSong] = useState<Song | null>(null);

  // Sounds tab
  const [picked, setPicked] = useState<SoundDef["id"]>(AVAILABLE_SOUNDS[0].id);

  // Songs tab
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  // Starting an ambient sound stops the song (and the other way round, see playSong).
  useEffect(() => {
    if (sound !== "off") {
      setSong(null);
      setPicked(sound);
    }
  }, [sound]);

  function playSong(next: Song) {
    void playSound("off");
    setSong(next);
  }

  async function search(text: string) {
    setSearching(true);
    setError("");
    try {
      const data = await api<{ tracks: Track[] }>(`/api/music/search?q=${encodeURIComponent(text)}`);
      setResults(data.tracks);
      if (data.tracks.length === 0) setError("No songs found. Try another search.");
    } catch (e) {
      setResults([]);
      setError(e instanceof Error ? e.message : "Search failed. Please try again.");
    } finally {
      setSearching(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const text = query.trim();
    if (!text) return;

    const link = parseMediaLink(text);
    if (link) {
      setError("");
      playSong(link);
    } else if (/^https?:\/\//i.test(text)) {
      setError("That is not a YouTube or Spotify link.");
    } else {
      void search(text);
    }
  }

  const playing = sound !== "off";
  const index = Math.max(0, AVAILABLE_SOUNDS.findIndex((s) => s.id === picked));
  const current = AVAILABLE_SOUNDS[index];

  function step(direction: 1 | -1) {
    const next = AVAILABLE_SOUNDS[(index + direction + AVAILABLE_SOUNDS.length) % AVAILABLE_SOUNDS.length];
    setPicked(next.id);
    if (playing) void playSound(next.id);
  }

  return (
    <FocusCard>
      <FocusCardTitle
        aside={
          <div className="flex gap-1 rounded-full bg-black/30 p-1">
            {(["sounds", "songs"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                aria-pressed={tab === t}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium capitalize transition",
                  tab === t ? "bg-white text-slate-900" : "text-slate-300 hover:bg-white/10"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        }
      >
        Music
      </FocusCardTitle>

      {/* Player: stays visible (YouTube requires that) until you press Stop */}
      {song && (
        <div className="mb-4 overflow-hidden rounded-2xl bg-black/40">
          <iframe
            key={song.src}
            src={song.src}
            title={song.title}
            width="100%"
            height={song.height}
            allow="autoplay; encrypted-media; picture-in-picture; clipboard-write; fullscreen"
            allowFullScreen
            className="block w-full border-0"
          />
          <div className="flex items-center justify-between gap-3 px-3 py-2">
            <p className="truncate text-xs text-slate-300">{song.title}</p>
            <button
              type="button"
              onClick={() => setSong(null)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs text-slate-200 transition hover:bg-white/20"
            >
              <X className="h-3 w-3" /> Stop
            </button>
          </div>
        </div>
      )}

      {/* Sounds tab */}
      <div className={cn(tab !== "sounds" && "hidden")}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-100">{current.label}</p>
            <p className="text-xs text-slate-500">
              {current.kind === "synth" ? "Generated live, works offline" : "From your own audio file"}
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
              playing ? "bg-mint/15 text-mint" : "bg-white/10 text-slate-400"
            )}
          >
            {playing ? "Playing" : "Paused"}
          </span>
        </div>

        <label className="mt-4 flex items-center gap-3 text-slate-400">
          <Volume2 className="h-4 w-4 shrink-0" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
            className="h-1.5 w-full cursor-pointer accent-brand"
          />
        </label>

        <div className="mt-4 flex items-center justify-center gap-4">
          <button type="button" onClick={() => step(-1)} aria-label="Previous sound" className="text-slate-300 transition hover:text-white">
            <SkipBack className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => void playSound(playing ? "off" : picked)}
            aria-label={playing ? "Pause music" : "Play music"}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-br from-brand to-plum text-white shadow-lg shadow-brand/30 transition hover:scale-105"
          >
            {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-0.5" />}
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next sound" className="text-slate-300 transition hover:text-white">
            <SkipForward className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {AVAILABLE_SOUNDS.map((s) => {
            const Icon = ICONS[s.id];
            const active = picked === s.id;
            return (
              <button
                key={s.id}
                type="button"
                title={s.label}
                aria-label={s.label}
                aria-pressed={active}
                onClick={() => {
                  setPicked(s.id);
                  void playSound(s.id);
                }}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition",
                  active ? "bg-brand text-white" : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-5 w-5" />
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Songs tab */}
      <div className={cn(tab !== "songs" && "hidden")}>
        <form onSubmit={submit} className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a song, or paste a YouTube / Spotify link"
            maxLength={200}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-brand"
          />
          <button
            type="submit"
            disabled={searching || !query.trim()}
            aria-label="Search or play"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition hover:bg-brand-dark disabled:opacity-50"
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_SEARCHES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuery(q);
                void search(q);
              }}
              className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              {q}
            </button>
          ))}
        </div>

        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}

        {results.length > 0 && (
          <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {results.map((t) => {
              const next = songFromTrack(t);
              const active = song?.src === next.src;
              return (
                <li key={t.videoId}>
                  <button
                    type="button"
                    onClick={() => playSong(next)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl p-2 text-left transition",
                      active ? "bg-brand/20" : "hover:bg-white/5"
                    )}
                  >
                    {t.thumbnail && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.thumbnail} alt="" className="h-11 w-20 shrink-0 rounded-lg object-cover" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm text-slate-100">{t.title}</span>
                      <span className="block truncate text-xs text-slate-500">{t.channel}</span>
                    </span>
                    {active && <Play className="h-4 w-4 shrink-0 text-brand" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </FocusCard>
  );
}