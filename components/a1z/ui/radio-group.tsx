"use client";

// shadcn/ui RadioGroup (Radix), styled with the A1Z theme. RadioCard is a whole clickable card with a radio in it.
import * as React from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { cn } from "@/lib/layeredfx/utils";

const RadioGroup = React.forwardRef<React.ElementRef<typeof RadioGroupPrimitive.Root>, React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>>(
  ({ className, ...props }, ref) => <RadioGroupPrimitive.Root ref={ref} className={cn("grid gap-3", className)} {...props} />,
);
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

const RadioGroupItem = React.forwardRef<React.ElementRef<typeof RadioGroupPrimitive.Item>, React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>>(
  ({ className, ...props }, ref) => (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        "aspect-square h-5 w-5 shrink-0 rounded-full border-2 border-[var(--a1z-muted)] bg-[var(--a1z-surface)]",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--a1z-surface)]",
        "data-[state=checked]:border-[var(--a1z-accent)] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--a1z-accent)]" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  ),
);
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

/** A card the customer can click anywhere on. The selected card gets a red border. */
function RadioCard({ id, value, title, note, invalid, className }: { id: string; value: string; title: string; note?: string; invalid?: boolean; className?: string }) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex w-full cursor-pointer items-start gap-3 rounded-xl border bg-[var(--a1z-surface-2)] p-4 transition-colors hover:border-[var(--a1z-muted)]",
        "has-[[data-state=checked]]:border-[var(--a1z-accent)]",
        invalid ? "border-[var(--a1z-accent)]" : "border-[var(--a1z-line)]",
        className,
      )}
    >
      <RadioGroupItem id={id} value={value} className="mt-0.5" />
      <span>
        <span className="block font-semibold">{title}</span>
        {note && <span className="block text-sm text-[var(--a1z-muted)]">{note}</span>}
      </span>
    </label>
  );
}

export { RadioCard, RadioGroup, RadioGroupItem };
