import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
        outline:
          "border-[var(--border-subtle)] bg-transparent text-[var(--text-muted)]",
        accent:
          "border-[var(--accent-soft-border)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)]",
        amber:
          "border-[var(--warm-soft-border)] bg-[var(--warm-soft-bg)] text-[var(--warm-soft-text)]",
        blue:
          "border-[var(--secondary-soft-border)] bg-[var(--secondary-soft-bg)] text-[var(--secondary-soft-text)]",
        priority:
          "border-[var(--priority-soft-border)] bg-[var(--priority-soft-bg)] text-[var(--priority-soft-text)]",
        red:
          "border-[var(--priority-soft-border)] bg-[var(--priority-soft-bg)] text-[var(--priority-soft-text)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
