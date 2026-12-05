"use client";
// Horizontal slider: 3 cards on desktop, 2 on tablet, 1 on mobile. The arrows move one card.
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TodoCard } from "./TodoCard";
import type { Todo } from "./lib";

interface TodoCarouselProps {
  todos: Todo[];
  onToggle: (todo: Todo) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
}

const arrowClass =
  "flex h-9 w-9 items-center justify-center rounded-full border border-indigo-300 bg-white text-indigo-600 transition hover:bg-indigo-600 hover:text-white disabled:pointer-events-none disabled:opacity-35 dark:border-slate-600 dark:bg-slate-900 dark:text-indigo-300";

export function TodoCarousel({ todos, ...handlers }: TodoCarouselProps) {
  const track = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ first: 1, last: 1, start: true, end: true });

  // Distance between the left edges of two neighbouring cards.
  function step() {
    const card = track.current?.firstElementChild as HTMLElement | null;
    return card ? card.offsetWidth + 16 : 0;
  }

  const measure = useCallback(() => {
    const el = track.current;
    const size = step();
    if (!el || !size) return;
    const index = Math.round(el.scrollLeft / size);
    const perView = Math.max(1, Math.round((el.clientWidth + 16) / size));
    setView({
      first: index + 1,
      last: Math.min(index + perView, todos.length),
      start: el.scrollLeft <= 1,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1,
    });
  }, [todos.length]);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  function move(direction: 1 | -1) {
    track.current?.scrollBy({ left: direction * step(), behavior: "smooth" });
  }

  return (
    <div className="p-4">
      <div
        ref={track}
        onScroll={measure}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {todos.map((todo) => (
          <div key={todo.id} className="shrink-0 basis-full snap-start sm:basis-[calc((100%-1rem)/2)] lg:basis-[calc((100%-2rem)/3)]">
            <TodoCard todo={todo} {...handlers} />
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-500">
        <span>
          Showing {view.first}-{view.last} of {todos.length} todos
        </span>
        <div className="flex gap-2">
          <button type="button" className={arrowClass} disabled={view.start} onClick={() => move(-1)} aria-label="Previous todo">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" className={arrowClass} disabled={view.end} onClick={() => move(1)} aria-label="Next todo">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}