"use client";
// Name / nickname / bio / education kept in localStorage per user (same idea as useAvatar).
import { useCallback, useEffect, useState } from "react";

export interface Education {
  id: string;
  school: string;
  degree: string;
  years: string;
}

export interface Profile {
  name: string;
  nickname: string;
  bio: string;
  education: Education[];
}

export const MAX_EDUCATION = 5;

const EMPTY: Profile = { name: "", nickname: "", bio: "", education: [] };
const storageKey = (userId: string) => `taskora:profile:${userId}`;
const CHANGE_EVENT = "taskora:profile-change";

export function newEducationId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Trims and limits everything; drops education rows that are completely empty. */
function clean(p: Partial<Profile>): Profile {
  return {
    name: String(p.name ?? "").trim().slice(0, 60),
    nickname: String(p.nickname ?? "").trim().slice(0, 30),
    bio: String(p.bio ?? "").trim().slice(0, 160),
    education: (Array.isArray(p.education) ? p.education : [])
      .map((e) => ({
        id: String(e?.id ?? "") || newEducationId(),
        school: String(e?.school ?? "").trim().slice(0, 80),
        degree: String(e?.degree ?? "").trim().slice(0, 80),
        years: String(e?.years ?? "").trim().slice(0, 20),
      }))
      .filter((e) => e.school || e.degree || e.years)
      .slice(0, MAX_EDUCATION),
  };
}

export function useProfile(userId?: string, fallbackName = "") {
  const [profile, setProfile] = useState<Profile>(EMPTY);

  useEffect(() => {
    if (!userId) {
      setProfile(EMPTY);
      return;
    }
    const read = () => {
      try {
        const raw = localStorage.getItem(storageKey(userId));
        setProfile(raw ? clean(JSON.parse(raw)) : EMPTY);
      } catch {
        setProfile(EMPTY);
      }
    };
    read();
    window.addEventListener(CHANGE_EVENT, read);
    return () => window.removeEventListener(CHANGE_EVENT, read);
  }, [userId]);

  // Throws if the browser refuses to store it; callers wrap this in try/catch.
  const save = useCallback(
    (next: Profile) => {
      if (!userId) return;
      localStorage.setItem(storageKey(userId), JSON.stringify(clean(next)));
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [userId]
  );

  const displayName = profile.name.trim() || fallbackName;
  // Greeting: nickname first, otherwise the first word of the name.
  const greetingName = profile.nickname.trim() || displayName.split(" ")[0] || "";

  return { profile, save, displayName, greetingName };
}