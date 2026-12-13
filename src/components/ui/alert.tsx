import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-xl border p-4 text-sm [&>svg]:size-4 [&>svg]:shrink-0 flex gap-3 items-start",
  {
    variants: {
      variant: {
        default: "border-neutral-200 bg-neutral-50 text-neutral-800",
        blocked: "border-red-200 bg-red-50/70 text-red-950 [&>svg]:text-red-600",
        caution: "border-amber-200 bg-amber-50/70 text-amber-950 [&>svg]:text-amber-600",
        safe: "border-emerald-200 bg-emerald-50/70 text-emerald-950 [&>svg]:text-emerald-600",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"h5">) {
  return (
    <h5
      className={cn("font-semibold leading-snug text-neutral-900", className)}
      {...props}
    />
  );
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("text-sm text-neutral-600 mt-1", className)} {...props} />;
}

export { Alert, AlertTitle, AlertDescription };
