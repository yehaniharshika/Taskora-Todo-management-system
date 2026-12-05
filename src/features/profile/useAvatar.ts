"use client";
// Profile photo kept in localStorage per user (resized to a small square so it stays tiny).
import { useCallback, useEffect, useState } from "react";

const storageKey = (userId: string) => `taskora:avatar:${userId}`;
const CHANGE_EVENT = "taskora:avatar-change";

export function useAvatar(userId?: string) {
  const [avatar, setAvatarState] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setAvatarState(null);
      return;
    }
    const read = () => {
      try {
        setAvatarState(localStorage.getItem(storageKey(userId)));
      } catch {
        setAvatarState(null);
      }
    };
    read();
    window.addEventListener(CHANGE_EVENT, read);
    return () => window.removeEventListener(CHANGE_EVENT, read);
  }, [userId]);

  // Throws if the browser refuses to store it; callers wrap this in try/catch.
  const setAvatar = useCallback(
    (dataUrl: string) => {
      if (!userId) return;
      localStorage.setItem(storageKey(userId), dataUrl);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [userId]
  );

  const clearAvatar = useCallback(() => {
    if (!userId) return;
    try {
      localStorage.removeItem(storageKey(userId));
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [userId]);

  return { avatar, setAvatar, clearAvatar };
}

/** Centre-crops the picked image to a square and returns it as a small JPEG data URL. */
export function fileToAvatar(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please choose an image file"));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Could not process the image"));
        return;
      }
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image"));
    };
    img.src = url;
  });
}