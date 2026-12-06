import { cn } from "@/lib/utils";

interface ProgressProps {
  value: number;
  className?: string;
  indicatorClassName?: string;
}

export function Progress({
  value,
  className,
  indicatorClassName,
}: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]",
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-full bg-[var(--accent)] transition-[width,background-color] duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          indicatorClassName
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
