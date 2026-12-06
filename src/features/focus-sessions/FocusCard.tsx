import { cn } from "@/lib/utils";

/** Dark rounded panel used by every block on the focus screen. */
export function FocusCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section
      className={cn(
        "rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-lg shadow-black/20",
        className
      )}
    >
      {children}
    </section>
  );
}

export function FocusCardTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold text-white">{children}</h2>
      {aside}
    </div>
  );
}