import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-md border border-l-[3px] p-4 text-sm [&>svg]:size-4 [&>svg]:shrink-0 flex gap-3 items-start",
  {
    variants: {
      variant: {
        default: "border-border border-l-foreground bg-surface text-foreground",
        blocked: "border-blocked/25 border-l-blocked bg-blocked-bg text-foreground [&>svg]:text-blocked",
        caution: "border-caution/25 border-l-caution bg-caution-bg text-foreground [&>svg]:text-caution",
        safe: "border-border border-l-neutral bg-muted text-foreground [&>svg]:text-neutral",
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
