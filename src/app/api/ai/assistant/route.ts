// POST /api/ai/assistant — asks Gemini for a reply plus *proposed* todo actions.
// Nothing is changed here; the frontend applies actions only after the user presses Apply.
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRIORITIES = ["HIGH", "MEDIUM", "LOW"];

type Action =
  | { type: "create"; title: string; description: string | null; priority: string | null; dueDate: string | null }
  | { type: "complete" | "reopen"; id: string };

const SCHEMA = {
  type: "OBJECT",
  properties: {
    reply: { type: "STRING" },
    actions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          type: { type: "STRING", enum: ["create", "complete", "reopen"] },
          id: { type: "STRING", nullable: true },
          title: { type: "STRING", nullable: true },
          description: { type: "STRING", nullable: true },
          priority: { type: "STRING", enum: PRIORITIES, nullable: true },
          dueDate: { type: "STRING", nullable: true },
        },
        required: ["type"],
      },
    },
  },
  required: ["reply", "actions"],
};

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

function fail(message: string, status: number) {
  return NextResponse.json({ error: message, message }, { status });
}

export async function POST(req: Request) {
  // TODO: protect this route with your existing auth (same check your todo routes use),
  // otherwise anyone can spend your Gemini quota.

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  if (!apiKey) return fail("The AI assistant is not configured (missing GEMINI_API_KEY).", 503);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request body", 400);
  }

  // Conversation (last 12 messages). Gemini wants role "user" | "model", starting with "user".
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .slice(-12)
    .map((m: { role?: unknown; content?: unknown }) => ({
      role: m?.role === "assistant" ? "model" : "user",
      text: clip(m?.content, 2000),
    }))
    .filter((m: { text: string }) => m.text.trim());
  while (messages.length && messages[0].role === "model") messages.shift();
  if (messages.length === 0) return fail("Please type a message first.", 400);

  // The user's todos (so the AI can plan around them and reference real ids).
  const todos = (Array.isArray(body.todos) ? body.todos : [])
    .slice(0, 100)
    .map((t: Record<string, unknown>) => ({
      id: clip(t.id, 100),
      title: clip(t.title, 200),
      status: t.status === "COMPLETED" ? "COMPLETED" : "PENDING",
      priority: PRIORITIES.includes(String(t.priority)) ? String(t.priority) : "MEDIUM",
      dueDate: typeof t.dueDate === "string" ? t.dueDate : null,
    }))
    .filter((t: { id: string }) => t.id);
  const knownIds = new Set<string>(todos.map((t: { id: string }) => t.id));

  const now = clip(body.now, 60) || new Date().toISOString();
  const timeZone = clip(body.timeZone, 60) || "UTC";

  const system = `You are Taskora AI, a friendly assistant inside a todo app.
Current date/time: ${now} (time zone: ${timeZone}).

The user's todos (JSON):
${JSON.stringify(todos)}

Rules:
- Reply in the same language the user writes in. Keep replies short, plain text, no markdown.
- You can only PROPOSE actions; the user must press Apply. Never claim something is already done.
- Use action "create" to add a todo (title required; optional description, priority HIGH|MEDIUM|LOW, dueDate as ISO 8601 with the user's UTC offset, e.g. 2026-12-11T17:00:00+05:30). Resolve words like "tomorrow" or "Friday" from the current date/time above.
- Use "complete" or "reopen" only with an id taken from the todo list above. Never invent ids.
- When asked to plan the day or prioritise, answer with an ordered plan in the reply (overdue and high priority first) and return no actions unless the user asks you to add or change tasks.
- When asked to break a big task down, create small concrete todos (max 8).
- If the request is unrelated to tasks, politely steer back to planning and tasks.
- If nothing needs to change, return an empty actions array.`;

  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m: { role: string; text: string }) => ({ role: m.role, parts: [{ text: m.text }] })),
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1500,
          responseMimeType: "application/json",
          responseSchema: SCHEMA,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });
  } catch (e) {
    console.error("[assistant] network error", e);
    return fail("Could not reach the AI service. Please try again.", 502);
  }

  if (!res.ok) {
    console.error("[assistant] Gemini error", res.status, await res.text().catch(() => ""));
    if (res.status === 429) return fail("The AI is busy right now. Please try again in a moment.", 429);
    return fail("The AI service had a problem. Please try again.", 502);
  }

  const data = await res.json();
  const text: string = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((p: { text?: string }) => p.text ?? "")
    .join("");

  let parsed: { reply?: unknown; actions?: unknown } = {};
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { reply: text };
  }

  // Never trust the model: keep only valid, safe actions.
  const actions: Action[] = [];
  for (const a of Array.isArray(parsed.actions) ? parsed.actions.slice(0, 20) : []) {
    if (a?.type === "create" && typeof a.title === "string" && a.title.trim()) {
      actions.push({
        type: "create",
        title: a.title.trim().slice(0, 200),
        description: typeof a.description === "string" && a.description.trim() ? a.description.trim().slice(0, 1000) : null,
        priority: PRIORITIES.includes(a.priority) ? a.priority : null,
        dueDate: typeof a.dueDate === "string" && !Number.isNaN(Date.parse(a.dueDate)) ? a.dueDate : null,
      });
    } else if ((a?.type === "complete" || a?.type === "reopen") && typeof a.id === "string" && knownIds.has(a.id)) {
      actions.push({ type: a.type, id: a.id });
    }
  }

  const reply =
    typeof parsed.reply === "string" && parsed.reply.trim()
      ? parsed.reply.trim()
      : actions.length
        ? "Here is what I suggest:"
        : "Sorry, I could not come up with an answer. Please try rephrasing.";

  return NextResponse.json({ reply, actions });
}