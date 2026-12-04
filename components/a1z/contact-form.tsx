"use client";

// Contact form and the opt-in / opt-out preference forms. Saves to the dashboard inbox through /api/contact.
import { useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { CheckCircle2 } from "lucide-react";
import { consentText, emailConsentText } from "@/lib/contact/consent";
import { cn } from "@/lib/layeredfx/utils";
import { contact, quoteForm } from "./data";
import { SpamTrap } from "./fields";
import { forUpload, PhotoField, type PickedFile } from "./photo-field";
import { Checkbox } from "./ui/checkbox";
import { Input, Textarea } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

const boxClass = "rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface)] p-5 sm:p-8";
const labelClass = "mb-1.5 block text-sm font-semibold";

export function ContactForm({ kind = "contact" }: { kind?: "contact" | "opt-in" | "opt-out" }) {
  const isContact = kind === "contact";
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [service, setService] = useState("");
  const [sms, setSms] = useState(false);
  const [emailUpdates, setEmailUpdates] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  // One id per attempt, so a retried submit is not saved twice.
  const requestId = useRef<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!isContact && !sms && !emailUpdates) {
      setError("Choose text messages, email or both.");
      return;
    }
    const data = new FormData(event.currentTarget);
    const fallback = `We couldn't save that. Please call or text ${contact.phoneDisplay}.`;
    setBusy(true);
    setError("");
    requestId.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: requestId.current,
          kind,
          name: [data.get("firstName"), data.get("lastName")].filter(Boolean).join(" "),
          email: data.get("email"),
          phone: data.get("phone"),
          company: data.get("company"),
          service,
          message: data.get("message"),
          website: data.get("website"),
          sms,
          emailUpdates,
          files: forUpload(files),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || fallback);
      setReceipt(result.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : fallback);
    } finally {
      setBusy(false);
    }
  }

  if (receipt) {
    return (
      <section role="status" className={cn(boxClass, "text-center")}>
        <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--a1z-success)]" aria-hidden />
        <h2 className="a1z-display mt-4 text-3xl">{isContact ? "Message received" : "Choices saved"}</h2>
        <p className="mt-3 text-[var(--a1z-muted)]">{isContact ? "Thanks. We'll get back to you." : "We recorded the choices you made."}</p>
        <p className="mt-3 text-sm">Reference: {receipt.slice(0, 8).toUpperCase()}</p>
      </section>
    );
  }

  const field = (name: string, text: string, required: boolean, props: InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`contact-${name}`} className={labelClass}>{text}{required ? " *" : ""}</label>
      <Input id={`contact-${name}`} name={name} required={required} {...props} />
    </div>
  );
  const consent = (name: string, checked: boolean, set: (value: boolean) => void, text: string) => (
    <div className="flex items-start gap-3 text-sm text-[var(--a1z-muted)]">
      <Checkbox id={`contact-${name}`} name={name} checked={checked} onCheckedChange={(value) => set(value === true)} className="mt-0.5" />
      <label htmlFor={`contact-${name}`} className="cursor-pointer">{text}</label>
    </div>
  );

  return (
    <form onSubmit={onSubmit} className={cn(boxClass, "grid content-start gap-5 sm:grid-cols-2")}>
      <h2 className="a1z-display text-3xl sm:col-span-2">{isContact ? "Send a message" : kind === "opt-in" ? "Choose your updates" : "Choose what to stop"}</h2>
      {field("firstName", "First name", isContact, { autoComplete: "given-name", maxLength: 75 })}
      {field("lastName", "Last name", false, { autoComplete: "family-name", maxLength: 75 })}
      {field("email", "Email", isContact || emailUpdates, { type: "email", autoComplete: "email", maxLength: 200 })}
      {field("phone", "Phone", sms, { type: "tel", autoComplete: "tel", maxLength: 25, placeholder: "480-555-0123" })}

      {isContact && (
        <>
          <div className="sm:col-span-2">
            <label htmlFor="contact-service" className={labelClass}>What can we help with?</label>
            <Select name="service" value={service} onValueChange={setService}>
              <SelectTrigger id="contact-service"><SelectValue placeholder="Choose one (optional)" /></SelectTrigger>
              <SelectContent>
                {[...quoteForm.services, "Existing appointment"].map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2">{field("company", "Company (optional)", false, { autoComplete: "organization", maxLength: 200 })}</div>
          <div className="sm:col-span-2">
            <label htmlFor="contact-message" className={labelClass}>Message *</label>
            <Textarea id="contact-message" name="message" required rows={5} maxLength={5000} placeholder="Your vehicle, or the windows you want tinted" />
          </div>
          <div className="sm:col-span-2">
            <PhotoField label="Photos or files" help="Up to 3 photos or PDF files. Large photos are made smaller for you." allowPdf value={files} onChange={setFiles} />
          </div>
        </>
      )}

      <fieldset className="grid gap-3 sm:col-span-2">
        <legend className="mb-2 text-sm font-semibold">{isContact ? "Optional updates" : kind === "opt-in" ? "Send me" : "Stop sending me"}</legend>
        {consent("sms", sms, setSms, kind === "opt-out" ? "Text message updates and offers." : consentText)}
        {consent("emailUpdates", emailUpdates, setEmailUpdates, kind === "opt-out" ? "Email news and offers. We may still email you about an appointment or your account." : emailConsentText)}
      </fieldset>
      <SpamTrap />
      <div className="sm:col-span-2">
        {error && <p role="alert" className="mb-3 rounded-xl border border-[var(--a1z-accent)] px-4 py-3 text-sm font-semibold text-[var(--a1z-accent)]">{error}</p>}
        <button type="submit" disabled={busy} className="a1z-btn a1z-btn-primary h-12 w-full disabled:opacity-60">{busy ? "Sending…" : isContact ? "Send message" : "Save my choices"}</button>
        <p className="mt-3 text-center text-xs text-[var(--a1z-muted)]">
          Read our <a className="underline" href="/privacy">Privacy Policy</a> and <a className="underline" href="/terms">Terms</a>.
          {isContact && " You do not need to sign up for updates to contact us."}
        </p>
      </div>
    </form>
  );
}
