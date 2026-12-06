"use client";
// One shared create/edit dialog for the whole app. Any page can call useTodoModal().openCreate / openEdit.
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Field, Modal, inputClass } from "@/components/ui/ui";
import { DatePicker } from "@/components/ui/DatePicker";
import { Select } from "@/components/ui/Select";
import { TimePicker } from "@/components/ui/TimePicker";
import { useToast } from "@/components/ui/Toaster";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useCreateTodo, useUpdateTodo } from "./hooks";
import { buildDueDate, dueInputs, type Priority, type Todo } from "./lib";

const schema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(200, "Title must be at most 200 characters"),
    description: z.string().max(1000, "Description must be at most 1000 characters"),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
    date: z.string(),
    time: z.string(),
  })
  .refine((v) => !v.time || v.date, { message: "Pick a date for this time", path: ["date"] });

type FormValues = z.infer<typeof schema>;

const PRIORITY_OPTIONS = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
] as const;

const fieldClass = cn(inputClass, "!border-indigo-200 !bg-indigo-50/50 dark:!border-slate-700 dark:!bg-slate-900");

export interface FormDefaults {
  title?: string;
  date?: string;
  time?: string;
  priority?: Priority;
}

type ModalState = { open: false } | { open: true; todo?: Todo; defaults?: FormDefaults };

interface ModalApi {
  openCreate: (defaults?: FormDefaults) => void;
  openEdit: (todo: Todo) => void;
}

const ModalContext = createContext<ModalApi | null>(null);

export function TodoModalProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ModalState>({ open: false });
  const close = useCallback(() => setState({ open: false }), []);

  const api = useMemo<ModalApi>(
    () => ({
      openCreate: (defaults) => setState({ open: true, defaults }),
      openEdit: (todo) => setState({ open: true, todo }),
    }),
    []
  );

  return (
    <ModalContext.Provider value={api}>
      {children}
      <Modal open={state.open} onClose={close} title={state.open && state.todo ? "Edit todo" : "New todo"}>
        {state.open && <TodoForm todo={state.todo} defaults={state.defaults} onDone={close} />}
      </Modal>
    </ModalContext.Provider>
  );
}

export function useTodoModal() {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error("useTodoModal must be used inside TodoModalProvider");
  return ctx;
}

function TodoForm({ todo, defaults, onDone }: { todo?: Todo; defaults?: FormDefaults; onDone: () => void }) {
  const toast = useToast();
  const create = useCreateTodo();
  const update = useUpdateTodo();
  const due = dueInputs(todo?.dueDate ?? null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: todo?.title ?? defaults?.title ?? "",
      description: todo?.description ?? "",
      priority: todo?.priority ?? defaults?.priority ?? "MEDIUM",
      date: todo ? due.date : defaults?.date ?? "",
      time: todo ? due.time : defaults?.time ?? "",
    },
  });

  const saving = create.isPending || update.isPending;

  function onSubmit(values: FormValues) {
    const body = {
      title: values.title,
      description: values.description.trim() || null,
      priority: values.priority,
      dueDate: buildDueDate(values.date, values.time),
    };
    const options = {
      onSuccess: () => {
        toast.success(todo ? "Todo updated" : "Todo created");
        onDone();
      },
      onError: (error: Error) => {
        if (error instanceof ApiError && error.details?.title) setError("title", { message: error.details.title[0] });
        toast.error(error.message);
      },
    };
    if (todo) update.mutate({ id: todo.id, ...body }, options);
    else create.mutate(body, options);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Field label="Title" error={errors.title?.message}>
        <input className={fieldClass} placeholder="What needs to be done?" autoFocus {...register("title")} />
      </Field>
      <Field label="Description (optional)" error={errors.description?.message}>
        <textarea className={fieldClass} rows={3} placeholder="Add some details" {...register("description")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Priority">
          <Controller
            name="priority"
            control={control}
            render={({ field }) => <Select label="Priority" value={field.value} options={PRIORITY_OPTIONS} onChange={field.onChange} />}
          />
        </Field>
        <Field label="Due date" error={errors.date?.message}>
          <Controller name="date" control={control} render={({ field }) => <DatePicker label="Due date" value={field.value} onChange={field.onChange} />} />
        </Field>
        <Field label="Time (optional)">
          <Controller name="time" control={control} render={({ field }) => <TimePicker label="Time" value={field.value} onChange={field.onChange} />} />
        </Field>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {todo ? "Save changes" : "Create todo"}
        </Button>
      </div>
    </form>
  );
}