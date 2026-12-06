// Talks to Gemini. It only PROPOSES todo changes; the browser applies them after the user presses Apply.
import { assistantActionSchema, type AssistantAction, type AssistantRequest } from "@/server/dto/ai-assistant.dto";
import { AppError } from "@/server/utils/AppError";

/** 503 = not configured, 429 = rate limited, 502 = Gemini failed. The controller turns these into JSON. */
export class AssistantError extends Error {
  readonly status: 429 | 502 | 503;
  constructor(message: string, status: 429 | 502 | 503) {
    super(message);
    this.name = "AssistantError";
    this.status = status;
  }
}

const PRIORITIES = ["HIGH", "MEDIUM", "LOW"];

// Gemini structured output: the reply is always JSON in this shape.
const RESPONSE_SCHEMA = {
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

function buildSystemPrompt(now: string, timeZone: string, todos: unknown[]) {
  return `You are Taskora AI, a friendly assistant inside a todo app.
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
}

export const aiAssistantService = {
  async chat(input: AssistantRequest): Promise<{ reply: string; actions: AssistantAction[] }> {
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    if (!apiKey) throw new AssistantError("The AI assistant is not configured (missing GEMINI_API_KEY).", 503);

    // Last 12 messages. Gemini wants roles "user" | "model" and the first one must be "user".
    const contents = input.messages
      .slice(-12)
      .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }))
      .filter((c) => c.parts[0].text);
    while (contents[0]?.role === "model") contents.shift();
    if (contents.length === 0) throw AppError.badRequest("Please type a message first.");

    const todos = input.todos.slice(0, 100).map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate ?? null,
    }));
    const knownIds = new Set(todos.map((t) => t.id));
    const system = buildSystemPrompt(input.now ?? new Date().toISOString(), input.timeZone ?? "UTC", todos);

    let res: Response;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 1500,
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
        signal: AbortSignal.timeout(30000),
      });
    } catch (error) {
      console.error("[assistant] network error", error);
      throw new AssistantError("Could not reach the AI service. Please try again.", 502);
    }

    if (!res.ok) {
      console.error("[assistant] Gemini error", res.status, await res.text().catch(() => ""));
      if (res.status === 429) throw new AssistantError("The AI is busy right now. Please try again in a moment.", 429);
      throw new AssistantError("The AI service had a problem. Please try again.", 502);
    }

    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");

    let parsed: { reply?: unknown; actions?: unknown } = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { reply: text };
    }

    // Never trust the model: keep only valid actions, and only for todos the user really has.
    const rawActions = Array.isArray(parsed.actions) ? parsed.actions.slice(0, 20) : [];
    const actions: AssistantAction[] = [];
    for (const raw of rawActions) {
      const result = assistantActionSchema.safeParse(raw);
      if (!result.success) continue;
      if (result.data.type !== "create" && !knownIds.has(result.data.id)) continue;
      actions.push(result.data);
    }

    const reply =
      typeof parsed.reply === "string" && parsed.reply.trim()
        ? parsed.reply.trim()
        : actions.length
          ? "Here is what I suggest:"
          : "Sorry, I could not come up with an answer. Please try rephrasing.";

    return { reply, actions };
  },
};