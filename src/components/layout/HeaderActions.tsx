"use client";
// Right side of the top bar: notification bell (opens the reminders drawer), theme toggle and the user menu.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Camera, ChevronDown, LogOut, Moon, Settings, Sun, Trash2 } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTodos } from "@/features/todos/hooks";
import { isDueToday, isOverdue } from "@/features/todos/lib";
import { NotificationDrawer } from "@/features/notifications/NotificationDrawer";
import { OPEN_NOTIFICATIONS_EVENT } from "@/features/notifications/events";
import { Avatar } from "@/features/profile/Avatar";
import { fileToAvatar, useAvatar } from "@/features/profile/useAvatar";
import { useProfile } from "@/features/profile/useProfile";
import { useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/ui/Toaster";
import { isSoundEnabled, playNotificationSound } from "@/lib/notification-sound";
import { cn } from "@/lib/utils";

const iconButton =
  "relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100";

function NotificationBell() {
  const { data: todos = [] } = useTodos();
  const [open, setOpen] = useState(false);
  const [ringing, setRinging] = useState(false);

  // Overdue + due today (pending only), the same tasks the drawer lists.
  const count = useMemo(
    () => todos.filter((t) => t.status === "PENDING" && (isOverdue(t) || isDueToday(t))).length,
    [todos]
  );

  const openPanel = useCallback(() => {
    if (isSoundEnabled()) playNotificationSound();
    setRinging(true);
    setTimeout(() => setRinging(false), 900);
    setOpen(true);
  }, []);

  // The dashboard banner button fires this event to open the same drawer.
  useEffect(() => {
    window.addEventListener(OPEN_NOTIFICATIONS_EVENT, openPanel);
    return () => window.removeEventListener(OPEN_NOTIFICATIONS_EVENT, openPanel);
  }, [openPanel]);

  return (
    <>
      <button
        type="button"
        onClick={openPanel}
        aria-label={count > 0 ? `Notifications, ${count} tasks need attention` : "Notifications"}
        className={iconButton}
      >
        <Bell className={cn("h-5 w-5", ringing && "animate-bell-ring")} />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-slate-900">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>
      <NotificationDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button type="button" onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className={iconButton}>
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}

const menuItem =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800";

function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const { avatar, setAvatar, clearAvatar } = useAvatar(user?.id);
  const { profile, displayName } = useProfile(user?.id, user?.name ?? "");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setAvatar(await fileToAvatar(file));
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update the photo");
    }
  }

  if (!user) return null;

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open user menu"
        className="flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 transition hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <Avatar name={displayName} src={avatar} size={38} />
        <ChevronDown className={cn("hidden h-4 w-4 text-slate-400 transition-transform sm:block", open && "rotate-180")} />
      </button>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPick} />

      {open && (
        <div
          role="menu"
          className="animate-pop-in absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="bg-linear-to-br from-brand to-plum p-5 text-center text-white">
            <div className="relative mx-auto h-20 w-20">
              <Avatar name={displayName} src={avatar} size={80} className="ring-4 ring-white/40" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-white text-brand shadow-lg transition hover:scale-110"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 truncate font-semibold">{displayName}</p>
            {profile.nickname && <p className="truncate text-sm text-white/90">@{profile.nickname}</p>}
            <p className="truncate text-sm text-white/75">{user.email}</p>
            {profile.bio && <p className="mt-2 line-clamp-2 text-xs text-white/80">{profile.bio}</p>}
          </div>

          <div className="p-2">
            <button type="button" role="menuitem" onClick={() => fileRef.current?.click()} className={menuItem}>
              <Camera className="h-4 w-4 text-slate-400" /> Change photo
            </button>
            {avatar && (
              <button type="button" role="menuitem" onClick={clearAvatar} className={menuItem}>
                <Trash2 className="h-4 w-4 text-slate-400" /> Remove photo
              </button>
            )}
            <Link href="/settings" role="menuitem" onClick={() => setOpen(false)} className={menuItem}>
              <Settings className="h-4 w-4 text-slate-400" /> Settings
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                logout();
                router.replace("/login");
              }}
              className={cn(menuItem, "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10")}
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function HeaderActions() {
  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <NotificationBell />
      <ThemeToggle />
      <span aria-hidden className="mx-1 hidden h-6 w-px bg-slate-200 sm:block dark:bg-slate-700" />
      <UserMenu />
    </div>
  );
}