"use client";

// Contact page: the visitor picks what the message is about, and the form below changes to match.
// The topics and their extra fields live in lib/contact/topics.ts, which the server also uses to check every answer.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowRight, Building2, CalendarClock, Check, CheckCircle2, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { consentText, emailConsentText } from "@/lib/contact/consent";
import { CONTACT_TOPICS, type ContactDetails, type ContactField, type ContactTopic, type ContactTopicId } from "@/lib/contact/topics";
import { cn } from "@/lib/layeredfx/utils";
import { contact } from "./data";
import { SpamTrap } from "./fields";
import { forUpload, PhotoField, type PickedFile } from "./photo-field";
import { Checkbox } from "./ui/checkbox";
import { Input, Textarea } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

const ICONS: Record<ContactTopicId, LucideIcon> = { quote: Sparkles, appointment: CalendarClock, aftercare: ShieldCheck, business: Building2 };
const labelClass = "mb-1.5 block text-sm font-semibold";
const Star = () => <span className="text-[var(--a1z-accent)]" aria-hidden> *</span>;

export function ContactRequest({ initialTopic = "quote" }: { initialTopic?: ContactTopicId }) {
  const [topicId, setTopicId] = useState<ContactTopicId>(initialTopic);
  const topic = CONTACT_TOPICS.find((item) => item.id === topicId)!;

  return (
    <div id="message" className="scroll-mt-32">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 className="a1z-display text-3xl sm:text-4xl">How can we help?</h2>
        <p className="text-sm text-[var(--a1z-muted)]">Choose one. The form below changes to match.</p>
      </div>

      <div role="radiogroup" aria-label="What is your message about?" className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {CONTACT_TOPICS.map((item, index) => (
          <TopicCard key={item.id} topic={item} number={index + 1} selected={item.id === topicId} onSelect={() => setTopicId(item.id)} />
        ))}
      </div>

      {/* A new key gives each topic a fresh form, so answers from one topic never leak into another. */}
      <TopicForm key={topic.id} topic={topic} />
    </div>
  );
}

function TopicCard({ topic, number, selected, onSelect }: { topic: ContactTopic; number: number; selected: boolean; onSelect: () => void }) {
  const Icon = ICONS[topic.id];
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      onKeyDown={(event) => {
        // Arrow keys move between the cards, like a radio group.
        const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        if (!(event.key in keys)) return;
        event.preventDefault();
        const cards = [...(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=radio]") ?? [])];
        const next = cards[(cards.indexOf(event.currentTarget) + keys[event.key] + cards.length) % cards.length];
        next?.focus();
        next?.click();
      }}
      tabIndex={selected ? 0 : -1}
      className={cn(
        "group flex h-full flex-col rounded-[var(--a1z-radius)] border bg-[var(--a1z-surface)] p-4 text-left transition sm:p-5",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--a1z-bg)]",
        selected ? "border-[var(--a1z-accent)] shadow-[0_0_0_1px_var(--a1z-accent)]" : "border-[var(--a1z-line)] hover:border-[var(--a1z-muted)] hover:shadow-lg",
      )}
    >
      <span className="flex items-center gap-2">
        <span className={cn("grid h-7 w-7 place-items-center rounded-full text-xs font-bold", selected ? "bg-[var(--a1z-accent)] text-[var(--a1z-accent-ink)]" : "bg-[var(--a1z-surface-2)] text-[var(--a1z-muted)]")}>
          {number}
        </span>
        <Icon className="h-4 w-4 text-[var(--a1z-accent)]" aria-hidden />
        <span className={cn("ml-auto grid h-6 w-6 place-items-center rounded-full border", selected ? "border-[var(--a1z-accent)] bg-[var(--a1z-accent)] text-[var(--a1z-accent-ink)]" : "border-[var(--a1z-line)]")}>
          {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
        </span>
      </span>
      <span className="mt-4 block font-bold leading-snug">{topic.label}</span>
      <span className="mt-1.5 block flex-1 text-sm text-[var(--a1z-muted)]">{topic.summary}</span>
      <span className={cn("mt-4 inline-flex items-center gap-1 text-sm font-semibold", selected ? "text-[var(--a1z-accent)]" : "text-[var(--a1z-text)]")}>
        {selected ? <>Selected <ArrowDown className="h-3.5 w-3.5" aria-hidden /></> : <>Choose this <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden /></>}
      </span>
    </button>
  );
}

function TopicForm({ topic }: { topic: ContactTopic }) {
  const Icon = ICONS[topic.id];
  const [details, setDetails] = useState<ContactDetails>({});
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [sms, setSms] = useState(false);
  const [emailUpdates, setEmailUpdates] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState("");
  const [receipt, setReceipt] = useState("");
  const done = useRef<HTMLDivElement>(null);
  // One id per attempt, so a retried submit is not saved twice.
  const requestId = useRef<string | null>(null);

  useEffect(() => { if (receipt) done.current?.focus(); }, [receipt]);

  const set = (key: string, value: string | string[]) => {
    setDetails((current) => ({ ...current, [key]: value }));
    if (key === missing) setMissing("");
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    // Dropdowns aren't checked by the browser, so check required ones here.
    const empty = topic.fields.find((field) => field.required && !details[field.key]);
    if (empty) {
      setMissing(empty.key);
      setError(`Choose ${empty.label.toLowerCase()}.`);
      document.getElementById(`contact-${empty.key}`)?.focus();
      return;
    }
    const data = new FormData(event.currentTarget);
    const fallback = `We couldn't send that. Please call or text ${contact.phoneDisplay}.`;
    setBusy(true);
    setError("");
    requestId.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: requestId.current,
          kind: "contact",
          topic: topic.id,
          details,
          name: [data.get("firstName"), data.get("lastName")].filter(Boolean).join(" "),
          email: data.get("email"),
          phone: data.get("phone"),
          company: data.get("company") ?? "",
          message: data.get("message"),
          website: data.get("website"),
          sms,
          emailUpdates,
          files: topic.photos ? forUpload(files) : [],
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

  const box = "mt-6 rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface)] p-5 sm:p-8";

  if (receipt) {
    return (
      <div ref={done} tabIndex={-1} role="status" className={cn(box, "text-center focus:outline-none")}>
        <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--a1z-success)]" aria-hidden />
        <h3 className="a1z-display mt-4 text-3xl">Message received</h3>
        <p className="mt-3 text-[var(--a1z-muted)]">Thanks. We&apos;ll get back to you. For anything urgent, call or text {contact.phoneDisplay}.</p>
        <p className="mt-3 text-sm">Reference: {receipt.slice(0, 8).toUpperCase()}</p>
      </div>
    );
  }

  const input = (name: string, label: string, required: boolean, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`contact-${name}`} className={labelClass}>{label}{required && <Star />}</label>
      <Input id={`contact-${name}`} name={name} required={required} {...props} />
    </div>
  );

  return (
    <form onSubmit={onSubmit} className={box} aria-labelledby="contact-form-title">
      <div className="flex gap-4 border-b border-[var(--a1z-line)] pb-6">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[var(--a1z-line)] bg-[var(--a1z-surface-2)]">
          <Icon className="h-5 w-5 text-[var(--a1z-accent)]" aria-hidden />
        </span>
        <div>
          <p className="a1z-eyebrow">{topic.eyebrow}</p>
          <h3 id="contact-form-title" className="a1z-display mt-1 text-2xl sm:text-3xl">{topic.title}</h3>
          <p className="mt-2 text-sm text-[var(--a1z-muted)]">{topic.intro}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {input("firstName", "First name", true, { autoComplete: "given-name", maxLength: 75 })}
        {input("lastName", "Last name", false, { autoComplete: "family-name", maxLength: 75 })}
        {input("email", "Email", true, { type: "email", autoComplete: "email", maxLength: 200 })}
        {input("phone", "Phone", sms, { type: "tel", autoComplete: "tel", maxLength: 25, placeholder: "480-555-0123" })}
        {topic.companyRequired && <div className="sm:col-span-2">{input("company", "Business name", true, { autoComplete: "organization", maxLength: 200 })}</div>}

        {topic.fields.map((field) => (
          <DetailField key={field.key} field={field} value={details[field.key]} invalid={missing === field.key} onChange={(value) => set(field.key, value)} />
        ))}

        <div className="sm:col-span-2">
          <label htmlFor="contact-message" className={labelClass}>{topic.messageLabel}{topic.messageRequired && <Star />}</label>
          <Textarea id="contact-message" name="message" required={topic.messageRequired} rows={4} maxLength={5000} placeholder={topic.messagePlaceholder} />
        </div>

        {topic.photos && (
          <div className="sm:col-span-2">
            <PhotoField label="Photos or files" help="Up to 3 photos or PDF files. Large photos are made smaller for you." allowPdf value={files} onChange={setFiles} />
          </div>
        )}

        <fieldset className="grid gap-3 rounded-xl border border-[var(--a1z-line)] p-4 sm:col-span-2">
          <legend className="px-1 text-sm font-semibold">Optional updates</legend>
          {[["sms", sms, setSms, consentText], ["emailUpdates", emailUpdates, setEmailUpdates, emailConsentText]].map(([name, checked, update, text]) => (
            <div key={name as string} className="flex items-start gap-3 text-sm text-[var(--a1z-muted)]">
              <Checkbox id={`contact-${name}`} checked={checked as boolean} onCheckedChange={(value) => (update as (next: boolean) => void)(value === true)} className="mt-0.5" />
              <label htmlFor={`contact-${name}`} className="cursor-pointer">{text as string}</label>
            </div>
          ))}
        </fieldset>
        <SpamTrap />

        <div className="sm:col-span-2">
          {error && <p role="alert" className="mb-3 rounded-xl border border-[var(--a1z-accent)] px-4 py-3 text-sm font-semibold text-[var(--a1z-accent)]">{error}</p>}
          <button type="submit" disabled={busy} className="a1z-btn a1z-btn-primary h-12 w-full disabled:opacity-60">{busy ? "Sending…" : topic.submit}</button>
          <p className="mt-3 text-center text-xs text-[var(--a1z-muted)]">
            By sending, you agree we may contact you about your request. Read our <a className="underline" href="/privacy">Privacy Policy</a> and <a className="underline" href="/terms">Terms</a>.
            You don&apos;t need to sign up for updates to contact us.
          </p>
        </div>
      </div>
    </form>
  );
}

function DetailField({ field, value, invalid, onChange }: { field: ContactField; value: string | string[] | undefined; invalid: boolean; onChange: (value: string | string[]) => void }) {
  const id = `contact-${field.key}`;
  const wide = field.wide || field.type === "chips" ? "sm:col-span-2" : "";
  const label = <>{field.label}{field.required && <Star />}</>;

  if (field.type === "chips") {
    const picked = Array.isArray(value) ? value : [];
    return (
      <fieldset className={wide}>
        <legend className={labelClass}>{label} <span className="font-normal text-[var(--a1z-muted)]">Choose any.</span></legend>
        <div className="flex flex-wrap gap-2">
          {field.options!.map((option) => {
            const on = picked.includes(option);
            return (
              <button
                key={option}
                type="button"
                aria-pressed={on}
                onClick={() => onChange(on ? picked.filter((item) => item !== option) : [...picked, option])}
                className={cn(
                  "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm transition",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)]",
                  on ? "border-[var(--a1z-accent)] bg-[color-mix(in_srgb,var(--a1z-accent)_12%,transparent)] font-semibold" : "border-[var(--a1z-line)] hover:border-[var(--a1z-muted)]",
                )}
              >
                {on && <Check className="h-3.5 w-3.5 text-[var(--a1z-accent)]" strokeWidth={3} aria-hidden />}
                {option}
              </button>
            );
          })}
        </div>
      </fieldset>
    );
  }

  if (field.type === "select") {
    return (
      <div className={wide}>
        <label htmlFor={id} className={labelClass}>{label}</label>
        <Select value={typeof value === "string" ? value : ""} onValueChange={onChange}>
          <SelectTrigger id={id} aria-invalid={invalid || undefined} aria-required={field.required || undefined}>
            <SelectValue placeholder={field.required ? "Choose one" : "Choose one (optional)"} />
          </SelectTrigger>
          <SelectContent>
            {field.options!.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <div className={wide}>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <Input
        id={id}
        type={field.type === "date" ? "date" : "text"}
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onChange(event.target.value)}
        maxLength={field.max}
        placeholder={field.placeholder}
        required={field.required}
      />
    </div>
  );
}
