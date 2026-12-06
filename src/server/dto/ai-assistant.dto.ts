import { z } from "zod";

const PRIORITIES = ["HIGH", "MEDIUM", "LOW"] as const;

// Long values are clipped instead of rejected, so one long reply never breaks the conversation.
const clipped = (max: number) => z.string().transform((s) => s.trim().slice(0, max));

export const assistantRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: clipped(2000) }))
    .min(1)
    .max(50),
  todos: z
    .array(
      z.object({
        id: z.string().max(100),
        title: clipped(200),
        status: z.enum(["PENDING", "COMPLETED"]).catch("PENDING"),
        priority: z.enum(PRIORITIES).catch("MEDIUM"),
        dueDate: z.string().nullable().optional(),
      })
    )
    .max(500),
  now: z.string().max(100).optional(),
  timeZone: z.string().max(100).optional(),
});
export type AssistantRequest = z.infer<typeof assistantRequestSchema>;

// What the model returns. Bad optional fields become null instead of dropping the whole action.
const optionalText = (max: number) =>
  z
    .string()
    .nullish()
    .transform((v) => v?.trim().slice(0, max) || null);

// A looping model repeats the same words. Real titles are short and mostly made of different words.
function looksRepetitive(title: string) {
  const words = title.toLowerCase().split(/\s+/).filter(Boolean);
  return words.length > 6 && new Set(words).size / words.length < 0.6;
}

export const assistantActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create"),
    // Too long or repeated titles are rejected, so the whole action is dropped (not shown to the user).
    title: z
      .string()
      .transform((s) => s.trim())
      .pipe(z.string().min(1).max(120))
      .refine((t) => !looksRepetitive(t), "Title looks repeated"),
    description: optionalText(1000),
    priority: z.enum(PRIORITIES).nullish().catch(null),
    dueDate: z
      .string()
      .nullish()
      .transform((v) => (v && !Number.isNaN(Date.parse(v)) ? v : null)),
  }),
  z.object({ type: z.literal("complete"), id: z.string() }),
  z.object({ type: z.literal("reopen"), id: z.string() }),
]);
export type AssistantAction = z.infer<typeof assistantActionSchema>;