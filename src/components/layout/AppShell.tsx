"use client";
// Authenticated app frame: dark sidebar navigation, top bar with search and header actions, and page content.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CalendarClock,
  CalendarDays,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { Avatar } from "@/features/profile/Avatar";
import { useAvatar } from "@/features/profile/useAvatar";
import { useProfile } from "@/features/profile/useProfile";
import { useTodos } from "@/features/todos/hooks";
import { isDueToday, isOverdue } from "@/features/todos/lib";
import { TodoModalProvider } from "@/features/todos/TodoFormModal";
import { useDueNotifications } from "@/features/todos/useDueNotifications";
import { HeaderActions } from "@/components/layout/HeaderActions";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/todos", label: "My Todos", icon: ListChecks },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/reminders", label: "Reminders", icon: Bell },
  { href: "/schedule", label: "Schedule", icon: CalendarClock },
  { href: "/assistant", label: "AI Assistant", icon: Sparkles },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TodoModalProvider>
      <Frame>{children}</Frame>
    </TodoModalProvider>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: todos } = useTodos();
  useDueNotifications(todos);

  // Close the mobile menu after navigating.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const attention = (todos ?? []).filter(
    (t) => isOverdue(t) || isDueToday(t),
  ).length;

  return (
    <div className="min-h-screen">
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <Sidebar
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        attention={attention}
      />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function Sidebar({
  open,
  onClose,
  attention,
}: {
  open: boolean;
  onClose: () => void;
  attention: number;
}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { avatar } = useAvatar(user?.id);
  const { displayName } = useProfile(user?.id, user?.name ?? "");

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-300 transition-transform duration-200 lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="flex h-20 items-center justify-between px-5">
        <Link href="/dashboard" className="flex items-center">
          {/* The sidebar is dark in both themes, so a white pill keeps the logo's original colours readable.
              Prefer no pill? Remove the span and use <Logo size={52} tone="white" /> (needs a transparent PNG). */}
          <span className="rounded-2xl bg-white/95 px-3 py-1.5 shadow-sm">
            <Logo size={52} />
          </span>
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="rounded-lg p-1.5 hover:bg-slate-800 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active
                  ? "bg-indigo-500/15 text-white"
                  : "hover:bg-slate-800 hover:text-white",
              )}
            >
              <Icon className={cn("h-5 w-5", active && "text-indigo-400")} />
              {label}
              {href === "/reminders" && attention > 0 && (
                <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs font-semibold text-white">
                  {attention}
                </span>
              )}
              {href === "/assistant" && (
                <span className="ml-auto rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
                  AI
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <Link
          href="/settings"
          className="flex items-center gap-3 rounded-xl p-1 transition hover:bg-slate-800"
        >
          <Avatar name={displayName || "?"} src={avatar} size={40} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">
              {displayName}
            </p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={logout}
          className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-5 w-5" />
          Logout
        </button>
      </div>
    </aside>
  );
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Ctrl/Cmd + K focuses the search box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-950/80">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open menu"
        className="rounded-lg p-2 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
      >
        <Menu className="h-5 w-5" />
      </button>

      <form
        className="relative max-w-md flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(`/todos?search=${encodeURIComponent(query.trim())}`);
        }}
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your todos..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-16 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-900"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-slate-200 px-1.5 py-0.5 text-[11px] text-slate-400 sm:block dark:border-slate-700">
          Ctrl K
        </kbd>
      </form>

      <div className="ml-auto">
        <HeaderActions />
      </div>
    </header>
  );
}