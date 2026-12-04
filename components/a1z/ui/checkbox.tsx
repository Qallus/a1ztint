"use client";

// shadcn/ui Checkbox (Radix), styled with the A1Z theme so it follows dark and light mode.
import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";

const Checkbox = React.forwardRef<React.ElementRef<typeof CheckboxPrimitive.Root>, React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>>(
  ({ className, ...props }, ref) => (
    <CheckboxPrimitive.Root
      ref={ref}
      className={cn(
        "peer h-5 w-5 shrink-0 rounded-md border-2 border-[var(--a1z-muted)] bg-[var(--a1z-surface)]",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--a1z-surface)]",
        "data-[state=checked]:border-[var(--a1z-accent)] data-[state=checked]:bg-[var(--a1z-accent)] data-[state=checked]:text-[var(--a1z-accent-ink)]",
        "aria-[invalid=true]:border-[var(--a1z-accent)] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center">
        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  ),
);
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
