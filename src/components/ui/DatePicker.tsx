"use client";
// Month-grid date picker in the Taskora palette. Value is "yyyy-MM-dd" (or "" when empty).
import { useRef, useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, isValid, parseISO, startOfMonth, startOfWeek, subMonths } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover, panelClass, pickerButtonClass } from "@/components/ui/Popover";
import { cn } from "@/lib/utils";

const WEEK = { weekStartsOn: 1 } as const;
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const toValue = (d: Date) => format(d, "yyyy-MM-dd");

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
}

export function DatePicker({ value, onChange, label, placeholder = "Select date" }: DatePickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const parsed = value ? parseISO(value) : null;
  const selected = parsed && isValid(parsed) ? parsed : null;
  const [month, setMonth] = useState(() => startOfMonth(selected ?? new Date()));

  const days = eachDayOfInterval({ start: startOfWeek(month, WEEK), end: endOfWeek(endOfMonth(month), WEEK) });

  function toggle() {
    if (!open) setMonth(startOfMonth(selected ?? new Date()));
    setOpen(!open);
  }

  function pick(day: Date) {
    onChange(toValue(day));
    setOpen(false);
  }

  const navButton = "flex h-8 w-8 items-center justify-center rounded-lg text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-slate-800";

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={label} onClick={toggle} className={pickerButtonClass(open)}>
        <span className={selected ? "text-slate-700 dark:text-slate-200" : "text-slate-400"}>{selected ? format(selected, "MMM d, yyyy") : placeholder}</span>
        <CalendarDays className="h-4 w-4 text-indigo-500" />
      </button>

      <Popover anchor={ref} open={open} onClose={() => setOpen(false)} label={`${label} calendar`} className={cn(panelClass, "w-72")}>
        <div className="mb-2 flex items-center justify-between">
          <span className="pl-1 text-sm font-semibold text-slate-900 dark:text-white">{format(month, "MMMM yyyy")}</span>
          <div className="flex gap-1">
            <button type="button" className={navButton} onClick={() => setMonth(subMonths(month, 1))} aria-label="Previous month">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" className={navButton} onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 text-center text-xs font-semibold text-indigo-500">
          {WEEKDAYS.map((d) => (
            <span key={d} className="py-1.5">
              {d}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-0.5">
          {days.map((day) => {
            const isSelected = !!selected && isSameDay(day, selected);
            const inMonth = isSameMonth(day, month);
            return (
              <button
                key={toValue(day)}
                type="button"
                onClick={() => pick(day)}
                aria-label={format(day, "EEEE, MMMM d, yyyy")}
                aria-pressed={isSelected}
                className={cn(
                  "mx-auto flex h-9 w-9 items-center justify-center rounded-lg text-sm transition",
                  isSelected
                    ? "bg-indigo-600 font-semibold text-white shadow-sm shadow-indigo-500/40"
                    : isToday(day)
                      ? "border border-indigo-400 font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-slate-800"
                      : inMonth
                        ? "text-slate-700 hover:bg-indigo-50 dark:text-slate-200 dark:hover:bg-slate-800"
                        : "text-slate-300 hover:bg-indigo-50 dark:text-slate-600 dark:hover:bg-slate-800"
                )}
              >
                {format(day, "d")}
              </button>
            );
          })}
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
          <button type="button" onClick={() => pick(new Date())} className="rounded-lg px-2 py-1 text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-slate-800">
            Today
          </button>
        </div>
      </Popover>
    </div>
  );
}