export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-semibold text-[var(--a1z-accent)]">
      {message}
    </p>
  );
}

/** Spam trap: real visitors never see or fill this. */
export function SpamTrap() {
  return (
    <label className="sr-only" aria-hidden="true">
      Leave this field empty
      <input name="website" tabIndex={-1} autoComplete="off" />
    </label>
  );
}
