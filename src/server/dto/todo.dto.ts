// Zod schemas that validate todo request bodies and list query parameters.
import { z } from "zod";

const title = z
  .string()
  .trim()
  .min(1, "Title is required");

// An empty description is stored as null; null clears an existing description.
const description = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

const priority = z.enum(["LOW", "MEDIUM", "HIGH"]);
const status = z.enum(["PENDING", "COMPLETED"]);

// Accepts "2026-12-31" or a full ISO date-time; null clears an existing due date.
const dueDate = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Due date must be a valid date, e.g. 2026-12-31")
  .transform((v) => new Date(v))
  .nullable()
  .optional();

export const createTodoDto = z.object({
  title,
  description,
  priority: priority.default("MEDIUM"),
  dueDate,
});

export const updateTodoDto = z
  .object({
    title: title.optional(),
    description,
    priority: priority.optional(),
    status: status.optional(),
    dueDate,
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "Provide at least one field to update",
    path: ["body"],
  });

// Query values are case-insensitive and empty values fall back to their defaults.
const upper = (v: unknown) =>
  typeof v === "string" && v.trim() !== "" ? v.trim().toUpperCase() : undefined;
const blankToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;

export const listTodosQueryDto = z.object({
  search: z.preprocess(blankToUndefined, z.string().max(100).optional()),
  status: z.preprocess(upper, z.enum(["ALL", "PENDING", "COMPLETED"]).default("ALL")),
  priority: z.preprocess(upper, z.enum(["ALL", "LOW", "MEDIUM", "HIGH"]).default("ALL")),
  sort: z.preprocess(
    blankToUndefined,
    z.enum(["newest", "oldest", "dueDate", "priority"]).default("newest")
  ),
});

export type CreateTodoDto = z.infer<typeof createTodoDto>;
export type UpdateTodoDto = z.infer<typeof updateTodoDto>;
export type ListTodosQuery = z.infer<typeof listTodosQueryDto>;