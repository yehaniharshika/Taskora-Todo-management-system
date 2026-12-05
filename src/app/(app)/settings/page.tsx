"use client";
// Settings: cover + profile photo, profile details (name, nickname, bio, education), appearance, notifications & sounds.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Camera,
  Check,
  ChevronDown,
  GraduationCap,
  LogOut,
  Moon,
  Play,
  Plus,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { Avatar } from "@/features/profile/Avatar";
import { fileToAvatar, useAvatar } from "@/features/profile/useAvatar";
import { fileToCover, useCover } from "@/features/profile/useCover";
import { MAX_EDUCATION, newEducationId, useProfile, type Education } from "@/features/profile/useProfile";
import { useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/ui/Toaster";
import { Button, Card } from "@/components/ui/ui";
import {
  SOUND_OPTIONS,
  getSoundType,
  isSoundEnabled,
  playNotificationSound,
  setSoundEnabled,
  setSoundType,
  type SoundId,
} from "@/lib/notification-sound";
import { cn } from "@/lib/utils";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-brand" : "bg-slate-300 dark:bg-slate-700")}
    >
      <span
        className={cn(
          "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
          checked && "translate-x-5"
        )}
      />
    </button>
  );
}

function SettingRow({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-slate-900 dark:text-slate-100">{title}</p>
        <p className="text-sm text-slate-500">{text}</p>
      </div>
      {children}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200">
        {label}
        {hint && <span className="text-xs font-normal text-slate-400">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function educationLine(e: Education) {
  const main = [e.degree, e.school].filter(Boolean).join(" · ");
  return e.years ? `${main} (${e.years})` : main;
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const { avatar, setAvatar } = useAvatar(user?.id);
  const { cover, setCover, clearCover } = useCover(user?.id);
  const { profile, save, displayName } = useProfile(user?.id, user?.name ?? "");
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";

  const [sound, setSound] = useState(true);
  const [soundType, setSoundTypeState] = useState<SoundId>("chime");
  const [soundOpen, setSoundOpen] = useState(false);
  const soundRef = useRef<HTMLDivElement>(null);

  const avatarRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [bio, setBio] = useState("");
  const [education, setEducation] = useState<Education[]>([]);

  useEffect(() => {
    setSound(isSoundEnabled());
    setSoundTypeState(getSoundType());
  }, []);

  // Fill the form from the saved profile (falls back to the account name).
  useEffect(() => {
    setName(profile.name || user?.name || "");
    setNickname(profile.nickname);
    setBio(profile.bio);
    setEducation(profile.education);
  }, [profile, user?.name]);

  // Close the sound dropdown on outside click or Escape.
  useEffect(() => {
    if (!soundOpen) return;
    const onDown = (e: MouseEvent) => {
      if (soundRef.current && !soundRef.current.contains(e.target as Node)) setSoundOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSoundOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [soundOpen]);

  async function onPickAvatar(e: React.ChangeEvent<HTMLInputElement>) {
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

  async function onPickCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setCover(await fileToCover(file));
      toast.success("Cover photo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update the cover photo");
    }
  }

  function addEducation() {
    setEducation((list) =>
      list.length >= MAX_EDUCATION ? list : [...list, { id: newEducationId(), school: "", degree: "", years: "" }]
    );
  }

  function updateEducation(id: string, patch: Partial<Education>) {
    setEducation((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }

  function removeEducation(id: string) {
    setEducation((list) => list.filter((e) => e.id !== id));
  }

  function saveProfile() {
    if (!name.trim()) {
      toast.error("Name cannot be empty");
      return;
    }
    try {
      save({ name, nickname, bio, education });
      toast.success("Profile saved");
    } catch {
      toast.error("Could not save your profile");
    }
  }

  // Choosing a sound saves it and plays it once so the user hears what they picked.
  function chooseSound(id: SoundId) {
    setSoundTypeState(id);
    setSoundType(id);
    playNotificationSound(id);
    setSoundOpen(false);
  }

  if (!user) return null;

  const currentSound = SOUND_OPTIONS.find((o) => o.id === soundType) ?? SOUND_OPTIONS[0];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your profile and how Taskora looks and sounds.</p>
      </div>

      {/* Cover, photo and a short summary */}
      <Card className="overflow-hidden">
        <div className="relative h-40 sm:h-44">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-linear-to-r from-brand to-plum" />
          )}
          <div className="absolute right-3 top-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => coverRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-black/35 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-black/50"
            >
              <Camera className="h-3.5 w-3.5" /> {cover ? "Change cover" : "Add cover"}
            </button>
            {cover && (
              <button
                type="button"
                onClick={clearCover}
                aria-label="Remove cover photo"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/35 text-white backdrop-blur transition hover:bg-black/50"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <input ref={coverRef} type="file" accept="image/*" className="hidden" onChange={onPickCover} />
        </div>

        <div className="px-5 pb-6 sm:px-6">
          <div className="relative -mt-12 w-fit">
            <Avatar name={displayName} src={avatar} size={96} className="ring-4 ring-white dark:ring-slate-900" />
            <button
              type="button"
              onClick={() => avatarRef.current?.click()}
              aria-label="Change profile photo"
              className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white shadow-lg transition hover:scale-110"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={onPickAvatar} />
          </div>

          <div className="mt-3 min-w-0">
            <h2 className="truncate text-xl font-bold text-slate-900 dark:text-white">{displayName}</h2>
            {profile.nickname && <p className="text-sm font-medium text-brand">@{profile.nickname}</p>}
            <p className="truncate text-sm text-slate-500">{user.email}</p>
            {profile.bio && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{profile.bio}</p>}
            {profile.education.length > 0 && (
              <ul className="mt-2 space-y-1">
                {profile.education.map((e) => (
                  <li key={e.id} className="flex items-center gap-2 text-sm text-slate-500">
                    <GraduationCap className="h-4 w-4 shrink-0" />
                    <span className="truncate">{educationLine(e)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">Profile details</h2>
          <p className="text-sm text-slate-500">Nickname, bio and education are optional.</p>
        </div>

        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Your name" className={inputCls} />
        </Field>

        <Field label="Nickname" hint="Optional">
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={30}
            placeholder="What should we call you?"
            className={inputCls}
          />
        </Field>

        <Field label="Bio" hint={`${bio.length}/160 · Optional`}>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={160}
            rows={3}
            placeholder="A short line about you"
            className={cn(inputCls, "resize-none")}
          />
        </Field>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Education <span className="ml-1 text-xs font-normal text-slate-400">Optional</span>
            </span>
            {education.length < MAX_EDUCATION && (
              <button
                type="button"
                onClick={addEducation}
                className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:text-brand-dark"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            )}
          </div>

          {education.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500 dark:border-slate-700">
              No education added yet.
            </p>
          ) : (
            <div className="space-y-3">
              {education.map((e) => (
                <div key={e.id} className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex items-center gap-2">
                    <input
                      value={e.school}
                      onChange={(ev) => updateEducation(e.id, { school: ev.target.value })}
                      maxLength={80}
                      placeholder="School / University"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => removeEducation(e.id)}
                      aria-label="Remove education"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      value={e.degree}
                      onChange={(ev) => updateEducation(e.id, { degree: ev.target.value })}
                      maxLength={80}
                      placeholder="Degree / Field of study"
                      className={cn(inputCls, "sm:col-span-2")}
                    />
                    <input
                      value={e.years}
                      onChange={(ev) => updateEducation(e.id, { years: ev.target.value })}
                      maxLength={20}
                      placeholder="2022 – 2026"
                      className={inputCls}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <Field label="Email">
          <input value={user.email} readOnly disabled className={cn(inputCls, "cursor-not-allowed opacity-60")} />
        </Field>

        <div className="flex justify-end">
          <Button onClick={saveProfile}>Save changes</Button>
        </div>
      </Card>

      <Card>
        <SettingRow
          icon={dark ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          title="Dark mode"
          text="Switch between the light and dark theme."
        >
          <Switch checked={dark} onChange={toggle} label="Dark mode" />
        </SettingRow>
      </Card>

      <Card>
        <div className="px-5 pt-5">
          <h2 className="font-semibold text-slate-900 dark:text-white">Notifications &amp; sounds</h2>
        </div>

        <SettingRow icon={<Bell className="h-5 w-5" />} title="Reminder sound" text="Play a sound when you open your notifications.">
          <Switch
            checked={sound}
            onChange={(v) => {
              setSound(v);
              setSoundEnabled(v);
              if (!v) setSoundOpen(false);
            }}
            label="Reminder sound"
          />
        </SettingRow>

        <div className="border-t border-slate-100 px-5 pb-5 pt-4 dark:border-slate-800">
          <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">Notification sound</p>

          <div ref={soundRef} className={cn("relative", !sound && "pointer-events-none opacity-50")}>
            <button
              type="button"
              onClick={() => setSoundOpen((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={soundOpen}
              className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-left outline-none transition hover:border-brand/50 focus:border-brand focus:ring-4 focus:ring-brand/10 dark:border-slate-700 dark:bg-slate-800"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">{currentSound.label}</span>
                <span className="block truncate text-xs text-slate-500">{currentSound.description}</span>
              </span>
              <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform", soundOpen && "rotate-180")} />
            </button>

            {soundOpen && (
              <ul
                role="listbox"
                aria-label="Notification sound"
                className="animate-pop-in absolute left-0 right-0 z-20 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
              >
                {SOUND_OPTIONS.map((o) => {
                  const selected = o.id === soundType;
                  return (
                    <li
                      key={o.id}
                      role="option"
                      aria-selected={selected}
                      className={cn("flex items-center gap-2 rounded-xl p-1", selected && "bg-brand/5")}
                    >
                      <button
                        type="button"
                        onClick={() => chooseSound(o.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition",
                            selected ? "border-brand bg-brand text-white" : "border-slate-300 dark:border-slate-600"
                          )}
                        >
                          {selected && <Check className="h-3 w-3" strokeWidth={3.5} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">{o.label}</span>
                          <span className="block truncate text-xs text-slate-500">{o.description}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => playNotificationSound(o.id)}
                        aria-label={`Preview ${o.label}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand transition hover:bg-brand/20"
                      >
                        <Play className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <Button
          variant="danger"
          onClick={() => {
            logout();
            router.replace("/login");
          }}
        >
          <LogOut className="h-4 w-4" /> Logout
        </Button>
      </Card>
    </div>
  );
}