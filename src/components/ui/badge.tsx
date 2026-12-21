import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[11px] font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-foreground text-surface",
        secondary: "bg-muted text-foreground",
        outline: "border border-border bg-surface text-foreground",
        blocked: "bg-blocked-bg text-blocked border border-blocked/25",
        caution: "bg-caution-bg text-caution border border-caution/25",
        safe: "bg-muted text-neutral border border-border",
        medication: "bg-accent text-primary-hover border border-primary/20",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
