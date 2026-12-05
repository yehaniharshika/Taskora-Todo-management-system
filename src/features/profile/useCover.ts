"use client";
// Cover photo kept in localStorage per user (cropped wide and compressed so it stays small).
import { useCallback, useEffect, useState } from "react";

const storageKey = (userId: string) => `taskora:cover:${userId}`;
const CHANGE_EVENT = "taskora:cover-change";

export function useCover(userId?: string) {
  const [cover, setCoverState] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setCoverState(null);
      return;
    }
    const read = () => {
      try {
        setCoverState(localStorage.getItem(storageKey(userId)));
      } catch {
        setCoverState(null);
      }
    };
    read();
    window.addEventListener(CHANGE_EVENT, read);
    return () => window.removeEventListener(CHANGE_EVENT, read);
  }, [userId]);

  // Throws if the browser refuses to store it; callers wrap this in try/catch.
  const setCover = useCallback(
    (dataUrl: string) => {
      if (!userId) return;
      localStorage.setItem(storageKey(userId), dataUrl);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [userId]
  );

  const clearCover = useCallback(() => {
    if (!userId) return;
    try {
      localStorage.removeItem(storageKey(userId));
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [userId]);

  return { cover, setCover, clearCover };
}

/** Centre-crops the picked image to a wide banner (4:1) and returns it as a JPEG data URL. */
export function fileToCover(file: File, width = 1600, height = 400): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please choose an image file"));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const ratio = width / height;
      let sw = img.width;
      let sh = img.height;
      if (sw / sh > ratio) sw = sh * ratio;
      else sh = sw / ratio;
      const sx = (img.width - sw) / 2;
      const sy = (img.height - sh) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Could not process the image"));
        return;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image"));
    };
    img.src = url;
  });
}