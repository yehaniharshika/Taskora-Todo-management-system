"use client";
// Dropdown with palette colours (a native <select> cannot style its highlighted option reliably).
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectProps<T extends string> {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}

export function Select<T extends string>({ value, options, onChange, label }: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.findIndex((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function show() {
    setActive(Math.max(0, selected));
    setOpen(true);
  }

  function choose(index: number) {
    onChange(options[index].value);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape" || e.key === "Tab") return setOpen(false);
    if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) return;
    e.preventDefault();
    if (!open) return show();
    if (e.key === "ArrowDown") setActive((i) => Math.min(i + 1, options.length - 1));
    else if (e.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0));
    else choose(active);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={cn(
          "flex w-full items-center justify-between rounded-xl border bg-indigo-50/50 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition",
          "hover:border-indigo-400 focus-visible:ring-2 focus-visible:ring-indigo-500/30 dark:bg-slate-900 dark:text-slate-200",
          open ? "border-indigo-500 ring-2 ring-indigo-500/20" : "border-indigo-200 dark:border-slate-700"
        )}
      >
        {options[selected]?.label}
        <ChevronDown className={cn("h-4 w-4 text-indigo-500 transition", open && "rotate-180")} />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className="absolute z-30 mt-2 w-full space-y-0.5 rounded-xl border border-indigo-200 bg-white p-1.5 shadow-lg shadow-indigo-900/10 dark:border-slate-700 dark:bg-slate-900"
        >
          {options.map((option, i) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(i)}
              className={cn(
                "flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm",
                option.value === value
                  ? "bg-indigo-600 font-medium text-white"
                  : i === active
                    ? "bg-indigo-50 text-indigo-700 dark:bg-slate-800 dark:text-indigo-300"
                    : "text-slate-700 dark:text-slate-200"
              )}
            >
              {option.label}
              {option.value === value && <Check className="h-4 w-4" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}