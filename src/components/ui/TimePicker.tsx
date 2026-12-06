"use client";
// Hour / minute / AM-PM picker in the Taskora palette. Value is "HH:mm" in 24h (or "" when empty).
import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { Popover, panelClass, pickerButtonClass } from "@/components/ui/Popover";
import { cn } from "@/lib/utils";

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const STEP_MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const pad = (n: number) => String(n).padStart(2, "0");

function parse(value: string) {
  const m = /^(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  return hour > 23 || minute > 59 ? null : { hour, minute };
}

const to24 = (hour12: number, pm: boolean) => (hour12 % 12) + (pm ? 12 : 0);

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
}

export function TimePicker({ value, onChange, label, placeholder = "Select time" }: TimePickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const time = parse(value);
  const current = time ?? { hour: 9, minute: 0 }; // what the first click builds on
  const pm = current.hour >= 12;
  const hour12 = current.hour % 12 || 12;
  // Keep an odd minute (e.g. 07 from an existing todo) visible in the list.
  const minutes = STEP_MINUTES.includes(current.minute) ? STEP_MINUTES : [...STEP_MINUTES, current.minute].sort((a, b) => a - b);

  function set(hour24: number, minute: number) {
    onChange(`${pad(hour24)}:${pad(minute)}`);
  }

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)} className={pickerButtonClass(open)}>
        <span className={time ? "text-slate-700 dark:text-slate-200" : "text-slate-400"}>
          {time ? `${hour12}:${pad(time.minute)} ${pm ? "PM" : "AM"}` : placeholder}
        </span>
        <Clock className="h-4 w-4 text-indigo-500" />
      </button>

      <Popover anchor={ref} open={open} onClose={() => setOpen(false)} label={`${label} picker`} className={cn(panelClass, "w-56")}>
        <div className="flex gap-2">
          <Column label="Hour" items={HOURS.map((h) => ({ value: h, text: String(h) }))} selected={time ? hour12 : null} onPick={(h) => set(to24(h, pm), current.minute)} />
          <Column label="Minute" items={minutes.map((m) => ({ value: m, text: pad(m) }))} selected={time ? current.minute : null} onPick={(m) => set(current.hour, m)} />
          <Column
            label="AM or PM"
            items={[
              { value: "AM", text: "AM" },
              { value: "PM", text: "PM" },
            ]}
            selected={time ? (pm ? "PM" : "AM") : null}
            onPick={(p) => set(to24(hour12, p === "PM"), current.minute)}
          />
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-indigo-100 pt-2 text-sm font-medium dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className="rounded-lg px-2 py-1 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Clear
          </button>
          <button type="button" onClick={() => setOpen(false)} className="rounded-lg bg-indigo-600 px-3 py-1 text-white transition hover:bg-indigo-700">
            Done
          </button>
        </div>
      </Popover>
    </div>
  );
}

function Column<T extends string | number>({ label, items, selected, onPick }: { label: string; items: { value: T; text: string }[]; selected: T | null; onPick: (value: T) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  // Scroll the chosen value to the middle when the panel opens.
  useEffect(() => {
    const el = ref.current;
    const chosen = el?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (el && chosen) el.scrollTop = chosen.offsetTop - el.clientHeight / 2 + chosen.offsetHeight / 2;
  }, []);

  return (
    <div ref={ref} role="listbox" aria-label={label} className="relative max-h-48 flex-1 space-y-0.5 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="option"
          aria-selected={item.value === selected}
          onClick={() => onPick(item.value)}
          className={cn(
            "w-full rounded-lg px-2 py-1.5 text-sm transition",
            item.value === selected ? "bg-indigo-600 font-semibold text-white" : "text-slate-700 hover:bg-indigo-50 dark:text-slate-200 dark:hover:bg-slate-800"
          )}
        >
          {item.text}
        </button>
      ))}
    </div>
  );
}