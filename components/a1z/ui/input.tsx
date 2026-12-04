// shadcn/ui Input and Textarea, styled with the A1Z theme so they follow dark and light mode.
import * as React from "react";
import { cn } from "@/lib/layeredfx/utils";

const base =
  "w-full rounded-xl border border-[var(--a1z-line)] bg-[var(--a1z-surface-2)] px-4 text-base text-[var(--a1z-text)] placeholder:text-[var(--a1z-muted)] " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)] aria-[invalid=true]:border-[var(--a1z-accent)] disabled:cursor-not-allowed disabled:opacity-50";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, type = "text", ...props }, ref) => (
  <input ref={ref} type={type} className={cn(base, "h-12", className)} {...props} />
));
Input.displayName = "Input";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(base, "min-h-[7rem] py-3", className)} {...props} />
));
Textarea.displayName = "Textarea";

export { Input, Textarea };
