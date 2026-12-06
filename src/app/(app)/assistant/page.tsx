"use client";
// AI assistant: a chat that can propose todo changes. Nothing is changed until the user presses Apply.
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Check, CheckCheck, ListPlus, RotateCcw, SendHorizonal, Sparkles } from "lucide-react";
import { api } from "@/lib/api-client";
import { useTodos, useUpdateTodo } from "@/features/todos/hooks";
import { PRIORITY_META, type Priority } from "@/features/todos/lib";
import { useToast } from "@/components/ui/Toaster";
import { cn } from "@/lib/utils";

type AssistantAction =
  | { type: "create"; title: string; description?: string | null; priority?: Priority | null; dueDate?: string | null }
  | { type: "complete"; id: string }
  | { type: "reopen"; id: string };

interface AssistantResponse {
  reply: string;
  actions: AssistantAction[];
}

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  actions?: AssistantAction[];
  isError?: boolean;
  at: Date; // when the message was sent, shown under the bubble
}

const MAX_TITLE = 150;

// Models sometimes loop and produce a huge, repeated title, or send the JSON as plain text. Clean that up here.
function cleanResponse(data: AssistantResponse): AssistantResponse {
  let { reply, actions } = data;
  const text = typeof reply === "string" ? reply.trim() : "";
  if (text.startsWith("{")) {
    try {
      const parsed = JSON.parse(text) as Partial<AssistantResponse>;
      if (typeof parsed.reply === "string") {
        reply = parsed.reply;
        actions = Array.isArray(parsed.actions) ? parsed.actions : actions;
      }
    } catch {
      reply = "Sorry, I could not answer that properly. Please try again.";
      actions = [];
    }
  }
  const valid = (actions ?? []).filter((a) => a.type !== "create" || (a.title?.trim() && a.title.length <= MAX_TITLE));
  if (valid.length < (actions ?? []).length) {
    reply += "\n\nSome suggested tasks were invalid and were skipped. Try asking again.";
  }
  return { reply, actions: valid };
}

type Suggestion = { label: string; prompt?: string; fill?: string };

const SUGGESTIONS: Suggestion[] = [
  { label: "Plan my day", prompt: "Plan my day. Which tasks should I do first and in what order?" },
  { label: "What is overdue?", prompt: "What is overdue or due soon, and what should I do about it?" },
  { label: "Add tasks from text", fill: "Add these tasks: " },
  { label: "Break down a big task", fill: "Break this task into small steps and add them as todos: " },
];

export default function AssistantPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: todos = [] } = useTodos();
  const updateTodo = useUpdateTodo();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [applied, setApplied] = useState<Set<string>>(new Set());
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  const titleOf = (id: string) => todos.find((t) => t.id === id)?.title ?? "this todo";

  async function send(text: string) {
    const content = text.trim();
    if (!content || sending) return;

    const userMessage: ChatMessage = { id: nextId.current++, role: "user", content, at: new Date() };
    const history = [...messages, userMessage];
    setMessages(history);
    setInput("");
    setSending(true);

    try {
      const data = await api<AssistantResponse>("/api/ai/assistant", {
        method: "POST",
        body: {
          messages: history
            .filter((m) => !m.isError)
            .slice(-12)
            .map((m) => ({ role: m.role, content: m.content })),
          todos: todos.slice(0, 100).map((t) => ({
            id: t.id,
            title: t.title,
            status: t.status,
            priority: t.priority,
            dueDate: t.dueDate ?? null,
          })),
          now: format(new Date(), "EEEE, yyyy-MM-dd HH:mm xxx"),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
      });
      const clean = cleanResponse(data);
      setMessages((m) => [
        ...m,
        { id: nextId.current++, role: "assistant", content: clean.reply, actions: clean.actions, at: new Date() },
      ]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          id: nextId.current++,
          role: "assistant",
          isError: true,
          at: new Date(),
          content: e instanceof Error ? e.message : "The assistant is not available right now.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  async function runAction(action: AssistantAction) {
    if (action.type === "create") {
      // Adjust this body if your POST /api/todos expects different field names.
      await api("/api/todos", {
        method: "POST",
        body: {
          title: action.title,
          ...(action.description ? { description: action.description } : {}),
          ...(action.priority ? { priority: action.priority } : {}),
          ...(action.dueDate ? { dueDate: new Date(action.dueDate).toISOString() } : {}),
        },
      });
    } else {
      await updateTodo.mutateAsync({ id: action.id, status: action.type === "complete" ? "COMPLETED" : "PENDING" });
    }
  }

  async function apply(messageId: number, actions: AssistantAction[], indexes: number[]) {
    let done = 0;
    for (const i of indexes) {
      const key = `${messageId}:${i}`;
      if (applied.has(key)) continue;
      try {
        await runAction(actions[i]);
        setApplied((prev) => new Set(prev).add(key));
        done++;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not apply that change");
        break;
      }
    }
    if (done > 0) {
      await queryClient.invalidateQueries();
      toast.success(done === 1 ? "Done" : `${done} changes applied`);
    }
  }

  function describe(a: AssistantAction) {
    if (a.type === "create") {
      const parts = [
        a.priority ? PRIORITY_META[a.priority].label : null,
        a.dueDate && !Number.isNaN(Date.parse(a.dueDate)) ? format(new Date(a.dueDate), "EEE, MMM d · h:mm a") : null,
      ].filter(Boolean);
      return { Icon: ListPlus, title: `Add "${a.title}"`, meta: parts.join(" · ") };
    }
    return a.type === "complete"
      ? { Icon: Check, title: `Mark "${titleOf(a.id)}" as completed`, meta: "" }
      : { Icon: RotateCcw, title: `Move "${titleOf(a.id)}" back to pending`, meta: "" };
  }

  function pickSuggestion(s: Suggestion) {
    if (s.prompt) {
      void send(s.prompt);
    } else if (s.fill) {
      setInput(s.fill);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-8.5rem)] min-h-[420px] max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <header className="flex items-center gap-3 bg-linear-to-r from-brand to-plum px-5 py-4 text-white">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-semibold">Taskora AI</h1>
          <p className="text-xs text-white/80">Suggests changes. Nothing happens until you press Apply.</p>
        </div>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {messages.length === 0 && (
          <div className="flex flex-col items-center px-2 py-8 text-center">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <Sparkles className="h-7 w-7" />
            </span>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">How can I help with your tasks?</h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Try typing something like &quot;Submit the report on Friday 5pm, high priority&quot;.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => pickSuggestion(s)}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => {
          const actions = m.actions ?? [];
          const pending = actions.map((_, i) => i).filter((i) => !applied.has(`${m.id}:${i}`));
          return (
            <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] space-y-3", m.role === "user" && "text-right")}>
                <div
                  className={cn(
                    "inline-block whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-left text-sm leading-relaxed",
                    m.role === "user"
                      ? "rounded-br-md bg-brand text-white"
                      : m.isError
                        ? "rounded-bl-md bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
                        : "rounded-bl-md bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                  )}
                >
                  {m.content}
                </div>
                <p className="px-1 text-[11px] text-slate-400">{format(m.at, "h:mm a")}</p>

                {actions.length > 0 && (
                  <div className="space-y-2 text-left">
                    {actions.map((a, i) => {
                      const { Icon, title, meta } = describe(a);
                      const done = applied.has(`${m.id}:${i}`);
                      return (
                        <div
                          key={i}
                          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{title}</p>
                            {meta && <p className="text-xs text-slate-500">{meta}</p>}
                          </div>
                          {done ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                              <Check className="h-4 w-4" /> Applied
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => apply(m.id, actions, [i])}
                              className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-dark"
                            >
                              Apply
                            </button>
                          )}
                        </div>
                      );
                    })}
                    {pending.length > 1 && (
                      <button
                        type="button"
                        onClick={() => apply(m.id, actions, pending)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-dark"
                      >
                        <CheckCheck className="h-4 w-4" /> Apply all ({pending.length})
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-slate-100 px-4 py-3 dark:bg-slate-800">
              {[0, 150, 300].map((d) => (
                <span
                  key={d}
                  className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                  style={{ animationDelay: `${d}ms` }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
        className="flex items-end gap-2 border-t border-slate-200 p-4 dark:border-slate-800"
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send(input);
            }
          }}
          rows={1}
          maxLength={2000}
          placeholder="Ask anything about your tasks..."
          className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          <SendHorizonal className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}