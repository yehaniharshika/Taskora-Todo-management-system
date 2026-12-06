"use client";
// Small floating timer that shows on every page except /focus while a session is running or paused.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatClock } from "./format";
import { useFocus } from "./FocusProvider";

const LABEL = { focus: "Focus", short: "Short break", long: "Long break" } as const;

export function FocusMiniBar() {
  const { state, pause, resume } = useFocus();
  const pathname = usePathname();

  if (state.status === "idle" || pathname === "/focus-sessions") return null;
  const running = state.status === "running";

  return (
    <div className="animate-pop-in fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full bg-slate-900 py-2 pl-4 pr-2 text-white shadow-2xl dark:bg-slate-800">
      <span className={cn("h-2.5 w-2.5 rounded-full", running ? "animate-pulse bg-mint" : "bg-sun")} />
      <Link href="/focus" className="flex items-baseline gap-2">
        <span className="text-sm font-medium text-white/70">{LABEL[state.phase]}</span>
        <span className="text-base font-bold tabular-nums">{formatClock(state.remainingMs)}</span>
      </Link>
      <button
        type="button"
        onClick={running ? pause : resume}
        aria-label={running ? "Pause timer" : "Resume timer"}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
      >
        {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>
    </div>
  );
}