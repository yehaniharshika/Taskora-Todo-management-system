"use client";
// Floating panel anchored to a trigger. It is drawn in a portal, so a modal's edges never clip it.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

/** Shared look of the Select / DatePicker / TimePicker trigger buttons. */
export const pickerButtonClass = (open: boolean) =>
  cn(
    "flex w-full items-center justify-between gap-2 rounded-xl border bg-indigo-50/50 px-3.5 py-2.5 text-left text-sm outline-none transition",
    "hover:border-indigo-400 focus-visible:ring-2 focus-visible:ring-indigo-500/30 dark:bg-slate-900",
    open ? "border-indigo-500 ring-2 ring-indigo-500/20" : "border-indigo-200 dark:border-slate-700"
  );

/** Shared look of the floating panels. */
export const panelClass =
  "rounded-2xl border border-indigo-200 bg-white p-3 shadow-xl shadow-indigo-900/10 dark:border-slate-700 dark:bg-slate-900";

interface PopoverProps {
  anchor: React.RefObject<HTMLElement | null>;
  open: boolean;
  onClose: () => void;
  label: string;
  matchWidth?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Popover({ anchor, open, onClose, label, matchWidth, className, children }: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  // Position under the trigger (or above it when there is no room), and keep it there on scroll / resize.
  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    function place() {
      const trigger = anchor.current;
      const panel = ref.current;
      if (!trigger || !panel) return;
      const r = trigger.getBoundingClientRect();
      if (matchWidth) panel.style.width = `${r.width}px`;
      const height = panel.offsetHeight;
      const width = panel.offsetWidth;
      const fitsBelow = window.innerHeight - r.bottom >= height + 12;
      const top = fitsBelow || r.top < height + 12 ? r.bottom + 6 : r.top - height - 6;
      const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
      setPos((p) => (p && p.top === top && p.left === left && p.width === r.width ? p : { top, left, width: r.width }));
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, anchor, matchWidth]);

  // Close on an outside click or Escape (Escape must not also close the modal behind).
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node;
      if (ref.current?.contains(target) || anchor.current?.contains(target)) return;
      onClose();
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
      anchor.current?.querySelector("button")?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open, onClose, anchor]);

  if (!open) return null;

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      // Keep clicks here from reaching "click outside" listeners of a modal underneath.
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        top: pos?.top ?? 0,
        left: pos?.left ?? 0,
        width: matchWidth ? pos?.width : undefined,
        visibility: pos ? "visible" : "hidden",
      }}
      className={cn("z-[70]", className)}
    >
      {children}
    </div>,
    document.body
  );
}
