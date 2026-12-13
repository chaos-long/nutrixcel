import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-neutral-900 text-white",
        secondary: "bg-neutral-100 text-neutral-700",
        outline: "border border-neutral-200 bg-white text-neutral-700",
        blocked: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200/80",
        caution: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
        safe: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80",
        medication: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/80",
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
