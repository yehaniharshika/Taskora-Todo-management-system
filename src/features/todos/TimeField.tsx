"use client";
// Target-time picker: 12-hour dropdowns plus one-tap presets. Value is "HH:mm" (24h) or "" for "no time".
import { X } from "lucide-react";
import { inputClass } from "@/components/ui/ui";
import { cn } from "@/lib/utils";

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const BASE_MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const PRESETS = [
  { label: "9:00 AM", value: "09:00" },
  { label: "12:00 PM", value: "12:00" },
  { label: "3:00 PM", value: "15:00" },
  { label: "5:00 PM", value: "17:00" },
  { label: "9:00 PM", value: "21:00" },
  { label: "11:59 PM", value: "23:59" },
];

function parse(value: string) {
  if (!/^\d{2}:\d{2}$/.test(value)) return null;
  const [h, m] = value.split(":").map(Number);
  return { hour: h % 12 === 0 ? 12 : h % 12, minute: m, pm: h >= 12 };
}

function build(hour: number, minute: number, pm: boolean) {
  const h24 = (hour % 12) + (pm ? 12 : 0);
  return `${String(h24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

// A natural guess for deadlines: 7-11 is morning, 12-6 is afternoon or evening.
const defaultPm = (hour: number) => hour === 12 || hour <= 6;

export function TimeField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = parse(value);
  // Keep odd minutes (for example 11:59 or a time saved earlier) selectable.
  const minutes = t && !BASE_MINUTES.includes(t.minute) ? [...BASE_MINUTES, t.minute].sort((a, b) => a - b) : BASE_MINUTES;

  const pick = (patch: Partial<{ hour: number; minute: number; pm: boolean }>) => {
    const hour = patch.hour ?? t?.hour ?? 9;
    const minute = patch.minute ?? t?.minute ?? 0;
    const pm = patch.pm ?? t?.pm ?? defaultPm(hour);
    onChange(build(hour, minute, pm));
  };

  return (
    <fieldset>
      <legend className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
        Target time <span className="font-normal text-slate-400">(optional)</span>
      </legend>

      <div className="flex flex-wrap items-center gap-2">
        <div className="w-[4.5rem]">
          <select aria-label="Hour" className={inputClass} value={t?.hour ?? ""} onChange={(e) => pick({ hour: Number(e.target.value) })}>
            <option value="" disabled>
              --
            </option>
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
        <span className="text-slate-400">:</span>
        <div className="w-[4.5rem]">
          <select aria-label="Minute" className={inputClass} value={t ? t.minute : ""} onChange={(e) => pick({ minute: Number(e.target.value) })}>
            <option value="" disabled>
              --
            </option>
            {minutes.map((m) => (
              <option key={m} value={m}>
                {String(m).padStart(2, "0")}
              </option>
            ))}
          </select>
        </div>
        <div className="w-[5rem]">
          <select
            aria-label="AM or PM"
            className={inputClass}
            value={t ? (t.pm ? "PM" : "AM") : ""}
            onChange={(e) => pick({ pm: e.target.value === "PM" })}
          >
            <option value="" disabled>
              --
            </option>
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        </div>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" />
            No time
          </button>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => onChange(p.value)}
            aria-pressed={value === p.value}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition",
              value === p.value
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300"
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}