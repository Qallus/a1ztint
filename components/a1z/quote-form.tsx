"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, MessageSquare, Phone } from "lucide-react";
import { BookingPicker } from "./booking-picker";
import { slotProblem, TIMEZONE } from "@/lib/bookings/hours";
import { serviceIdForChoice, vehicleTypes } from "@/lib/services/catalog.mjs";
import { contact, locations, quoteForm, services } from "./data";
import { FieldError, SpamTrap } from "./fields";
import { forUpload, PhotoField, type PickedFile } from "./photo-field";
import { Input, Textarea } from "./ui/input";
import { RadioCard, RadioGroup } from "./ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { contactErrors, emptyVehicle, MESSAGE_MAX, vehicleErrors, type VehicleValues } from "./request-rules";
import { VehicleFields } from "./vehicle-fields";

// Only name, phone and email are required, so as many visitors as possible send a request.
// With a service, vehicle or property, location, day and time (and, for automotive, the vehicle) it saves through /api/bookings,
// which validates again, refuses a time already taken at that shop, and links the request to a contact and lead.
// Without them it saves as a quote request through /api/contact, with everything the visitor did fill in.
// No emails are sent until the owner approves.

type Field = "firstName" | "lastName" | "phone" | "email" | "propertyType" | "service" | "vehicleYear" | "vehicleMake" | "vehicleModel" | "location" | "when" | "message";
type Errors = Partial<Record<Field, string>>;
type Confirmed = { id: string; start_time: string; photosFailed: boolean };

const FIELD_ORDER: Field[] = ["firstName", "lastName", "phone", "email", "propertyType", "service", "vehicleYear", "vehicleMake", "vehicleModel", "location", "when", "message"];

/** Vehicle details are asked for automotive tint, or when "Not sure yet" is chosen for a car, truck or SUV. */
const vehicleRule = (service: string, property: string) => {
  const automotive = serviceIdForChoice(service) === "automotive";
  return { automotive, ask: automotive || (serviceIdForChoice(service) === "not-sure" && vehicleTypes.includes(property)) };
};

type Choices = { service: string; property: string; location: string; date: string; time: string; vehicle: VehicleValues };
// Only name, phone and email must be filled in. Other fields are checked only when something is entered (a year like 1800,
// a time that has passed).
function validate(data: FormData, { service, property, date, time, vehicle }: Choices): Errors {
  const value = (key: string) => String(data.get(key) ?? "").trim();
  const errors: Errors = { ...contactErrors(value) };
  const rule = vehicleRule(service, property);
  if (rule.ask) Object.assign(errors, vehicleErrors(vehicle, false));
  if (date && time) {
    const problem = slotProblem(date, time);
    if (problem) errors.when = problem;
  }
  return errors;
}

/** True when the request has everything a booking needs; otherwise it is sent as a quote request. */
function bookable({ service, property, location, date, time, vehicle }: Choices) {
  if (!service || !property || !date || !time || !locations.some((shop) => shop.name === location)) return false;
  const chosen = services.find((item) => item.name === service);
  // The vehicle or property must fit the service ("Not sure yet" takes any).
  if (chosen && property !== "Other" && !(chosen.propertyTypes as readonly string[]).includes(property)) return false;
  const rule = vehicleRule(service, property);
  return !rule.automotive || !Object.keys(vehicleErrors(vehicle, true)).length;
}

const formatWhen = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export function QuoteForm() {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  // One id per request attempt, so a retried submit can't create a duplicate booking.
  const requestId = useRef<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [service, setService] = useState("");
  const [property, setProperty] = useState("");
  const [location, setLocation] = useState("");
  const [vehicle, setVehicle] = useState<VehicleValues>(emptyVehicle);
  const [refreshKey, setRefreshKey] = useState(0);
  const [photos, setPhotos] = useState<PickedFile[]>([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);

  const ids = (field: Field) => ({ input: `${uid}-${field}`, error: `${uid}-${field}-error` });
  const a11y = (field: Field) => ({
    id: ids(field).input,
    name: field,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? ids(field).error : undefined,
  });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const nextErrors = validate(data, { service, property, location, date, time, vehicle });
    setErrors(nextErrors);
    setSubmitError("");

    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalid) {
      const target =
        firstInvalid === "when"
          ? form.querySelector<HTMLElement>("[role=group] button:not(:disabled)")
          : firstInvalid === "location"
            ? form.querySelector<HTMLElement>(`#${CSS.escape(ids("location").input)} [role=radio]`)
            : form.querySelector<HTMLElement>(`#${CSS.escape(ids(firstInvalid).input)}`);
      target?.focus();
      return;
    }

    setBusy(true);
    requestId.current ??= crypto.randomUUID();
    try {
      const rule = vehicleRule(service, property);
      const fields = Object.fromEntries(data);
      if (!bookable({ service, property, location, date, time, vehicle })) {
        // Not enough for a booking: save it as a quote request. The team calls or texts to set a time.
        const lines = [
          ["Service", service],
          ["Vehicle or property", property],
          ["Vehicle", rule.ask ? [vehicle.vehicleYear, vehicle.vehicleMake, vehicle.vehicleModel].filter(Boolean).join(" ") : ""],
          ["Location", location],
          ["Preferred day", date && time ? `${formatWhen(`${date}T${time}:00-07:00`)} (Arizona time)` : date],
        ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);
        const note = String(fields.message ?? "").trim();
        const message = [note, lines.length ? `Quote form answers:\n${lines.join("\n")}` : "Sent from the quote form with no details picked."].filter(Boolean).join("\n\n");
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: requestId.current, kind: "contact", name: `${String(fields.firstName ?? "").trim()} ${String(fields.lastName ?? "").trim()}`.trim(),
            email: fields.email, phone: fields.phone, service: service || "Quote request", message, files: forUpload(photos), website: fields.website,
          }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || `We couldn't send your request. Please call or text ${contact.phoneDisplay}.`);
        setConfirmed({ id: result.id, start_time: "", photosFailed: false });
        requestAnimationFrame(() => successRef.current?.focus());
        return;
      }
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: requestId.current, firstName: fields.firstName, lastName: fields.lastName, phone: fields.phone, email: fields.email, message: fields.message, website: fields.website,
          serviceId: serviceIdForChoice(service), propertyType: property, locationId: locations.find((shop) => shop.name === location)?.id, date, time,
          ...(rule.ask ? vehicle : {}), filmTier: rule.automotive ? vehicle.filmTier : "", photos: forUpload(photos),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 409 && /just taken/i.test(result.message || "")) {
        // Someone else got this time first. Show fresh times and let the customer pick again.
        requestId.current = null;
        setTime("");
        setRefreshKey((key) => key + 1);
        setErrors({ when: result.message });
        form.querySelector<HTMLElement>("[role=group] button:not(:disabled)")?.focus();
        return;
      }
      if (!response.ok) throw new Error(result.message || `We couldn't send your request. Please call or text ${contact.phoneDisplay}.`);
      setConfirmed({ id: result.booking.id, start_time: result.booking.start_time, photosFailed: result.photos === "failed" });
      requestAnimationFrame(() => successRef.current?.focus());
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : `We couldn't send your request. Please call or text ${contact.phoneDisplay}.`);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    requestId.current = null;
    setConfirmed(null);
    setErrors({});
    setDate("");
    setTime("");
    setService("");
    setProperty("");
    setLocation("");
    setVehicle(emptyVehicle);
    setPhotos([]);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("input")?.focus());
  }

  const optional = <span className="font-normal text-[var(--a1z-muted)]">(optional)</span>;
  const select = (field: "propertyType" | "service", label: string, options: string[], value: string, choose: (value: string) => void) => (
    <div>
      <label htmlFor={ids(field).input} className="mb-1.5 block text-sm font-semibold">{label} {optional}</label>
      <Select name={field} value={value} onValueChange={choose}>
        <SelectTrigger id={ids(field).input} aria-invalid={errors[field] ? true : undefined} aria-describedby={errors[field] ? ids(field).error : undefined}>
          <SelectValue placeholder="Choose one" />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
        </SelectContent>
      </Select>
      <FieldError id={ids(field).error} message={errors[field]} />
    </div>
  );

  const text = (field: "firstName" | "lastName" | "phone" | "email", label: string, props: React.InputHTMLAttributes<HTMLInputElement>, required = true) => (
    <div>
      <label htmlFor={ids(field).input} className="mb-1.5 block text-sm font-semibold">{label} {required ? "*" : optional}</label>
      <Input {...a11y(field)} required={required} {...props} />
      <FieldError id={ids(field).error} message={errors[field]} />
    </div>
  );

  return (
    <section id="quote" aria-labelledby="a1z-quote-title" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <p className="a1z-eyebrow">Free quote</p>
          <h2 id="a1z-quote-title" className="a1z-display mt-2 text-4xl sm:text-5xl">{quoteForm.heading}</h2>
          <p className="mt-4 text-[var(--a1z-muted)]">{quoteForm.intro} Pick a weekday time if you like, or leave it and we&apos;ll call or text to set one.</p>
          <p className="mt-6 text-sm font-semibold">Rather talk now?</p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <a href={contact.tel} className="a1z-btn a1z-btn-ghost">
              <Phone className="h-4 w-4" aria-hidden /> Call {contact.phoneDisplay}
            </a>
            <a href={contact.sms} className="a1z-btn a1z-btn-ghost">
              <MessageSquare className="h-4 w-4" aria-hidden /> Text us
            </a>
          </div>
        </div>

        <div className="rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface)] p-5 sm:p-8">
          {confirmed ? (
            <div role="status" className="py-8 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--a1z-success)]" aria-hidden />
              <h3 ref={successRef} tabIndex={-1} className="a1z-display mt-4 text-3xl outline-none">Request received</h3>
              <p className="mx-auto mt-3 max-w-md text-[var(--a1z-muted)]">{quoteForm.success}</p>
              {confirmed.photosFailed && <p role="alert" className="mx-auto mt-3 max-w-md text-sm font-semibold text-[var(--a1z-accent)]">Your request was saved, but your photos didn&apos;t upload. You can text them to {contact.phoneDisplay}.</p>}
              <dl className="mx-auto mt-5 grid max-w-sm gap-1 text-sm">
                <div><dt className="inline text-[var(--a1z-muted)]">Requested: </dt><dd className="inline font-semibold">{confirmed.start_time ? `${formatWhen(confirmed.start_time)} (Arizona time)` : "We'll call or text you to set a time"}</dd></div>
                <div><dt className="inline text-[var(--a1z-muted)]">Reference: </dt><dd className="inline font-semibold">{confirmed.id.slice(0, 8).toUpperCase()}</dd></div>
              </dl>
              <button type="button" onClick={reset} className="a1z-btn a1z-btn-ghost mt-6">Send another request</button>
            </div>
          ) : (
            <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
              {text("firstName", "First name", { type: "text", autoComplete: "given-name", maxLength: 75 })}
              {text("lastName", "Last name", { type: "text", autoComplete: "family-name", maxLength: 75 }, false)}
              {text("phone", "Phone", { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 20, placeholder: "480-555-0123" })}
              {text("email", "Email", { type: "email", autoComplete: "email", maxLength: 200 })}
              {select("propertyType", "Vehicle or property", quoteForm.propertyTypes, property, setProperty)}
              {select("service", "Service", quoteForm.services, service, setService)}
              {vehicleRule(service, property).ask && (
                <VehicleFields
                  idPrefix={uid}
                  values={vehicle}
                  onChange={(patch) => setVehicle((prev) => ({ ...prev, ...patch }))}
                  errors={errors}
                  required={false}
                  showTier={vehicleRule(service, property).automotive}
                />
              )}

              <fieldset className="sm:col-span-2" aria-describedby={errors.location ? ids("location").error : undefined}>
                <legend className="mb-1.5 text-sm font-semibold">Preferred location {optional}</legend>
                <RadioGroup id={ids("location").input} name="location" value={location} onValueChange={(value) => { setLocation(value); setTime(""); }} className="grid-cols-2">
                  {quoteForm.locations.map((option, index) => (
                    <RadioCard key={option} id={`${uid}-location-${index}`} value={option} title={option} invalid={Boolean(errors.location)} className="items-center py-3" />
                  ))}
                </RadioGroup>
                <FieldError id={ids("location").error} message={errors.location} />
              </fieldset>

              <div className="sm:col-span-2">
                <p className="mb-1.5 text-sm font-semibold">Appointment date &amp; time {optional}</p>
                <BookingPicker
                  date={date}
                  time={time}
                  onDate={setDate}
                  onTime={setTime}
                  invalid={Boolean(errors.when)}
                  describedBy={errors.when ? ids("when").error : undefined}
                  locationId={locations.find((shop) => shop.name === location)?.id}
                  refreshKey={refreshKey}
                />
                <FieldError id={ids("when").error} message={errors.when} />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor={ids("message").input} className="mb-1.5 block text-sm font-semibold">
                  Message <span className="font-normal text-[var(--a1z-muted)]">(optional)</span>
                </label>
                <Textarea {...a11y("message")} rows={4} maxLength={MESSAGE_MAX} placeholder="Which windows you want tinted, or anything else we should know" />
                <FieldError id={ids("message").error} message={errors.message} />
              </div>

              <div className="sm:col-span-2">
                <PhotoField
                  label={vehicleRule(service, property).ask ? "Photos of your vehicle" : "Photos of the windows"}
                  help="Up to 3 photos. They help us quote faster. Large photos are made smaller for you."
                  value={photos}
                  onChange={setPhotos}
                />
              </div>

              <SpamTrap />

              <div className="sm:col-span-2">
                {submitError && (
                  <p role="alert" className="mb-3 rounded-xl border border-[var(--a1z-accent)] px-4 py-3 text-sm font-semibold text-[var(--a1z-accent)]">
                    {submitError}
                  </p>
                )}
                <button type="submit" disabled={busy} className="a1z-btn a1z-btn-primary h-12 w-full !text-base disabled:opacity-60">
                  {busy ? "Sending…" : "Request My Free Quote"}
                </button>
                <p className="mt-3 text-center text-xs text-[var(--a1z-muted)]">
                  We&apos;ll call or text to confirm. Requested times aren&apos;t final until we confirm.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

