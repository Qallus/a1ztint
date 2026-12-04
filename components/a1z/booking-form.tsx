"use client";

// /book: service (vehicle, film package and add-ons), then location, then weekday and time, then contact details,
// then an optional deposit. Online payment is not set up yet: the deposit step only records the choice.
// Saves through /api/bookings, which checks everything again, refuses a time already taken at that shop,
// and links the request to a contact and lead in the dashboard. No emails are sent until the owner approves them.
import { useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";
import { BookingPicker } from "./booking-picker";
import { slotProblem, TIMEZONE } from "@/lib/bookings/hours";
import { addons as addonList, deposit as depositInfo, filmTiers, serviceIdForChoice, vehicleTypes } from "@/lib/services/catalog.mjs";
import { Checkbox } from "./ui/checkbox";
import { PlaceholderText } from "./placeholder-text";
import { contact, locations, quoteForm, services } from "./data";
import { FieldError, SpamTrap } from "./fields";
import { forUpload, PhotoField, type PickedFile } from "./photo-field";
import { Input, Textarea } from "./ui/input";
import { RadioCard, RadioGroup } from "./ui/radio-group";
import { contactErrors, emptyVehicle, MESSAGE_MAX, vehicleErrors, type ContactField, type VehicleField, type VehicleValues } from "./request-rules";
import { VehicleFields } from "./vehicle-fields";

const STEPS = ["Service", "Location", "Day and time", "Your details", "Deposit"];
const HEADINGS = ["What do you need?", "Which shop?", "Pick a day and time", "Your details", "Hold your time"];
const LAST = STEPS.length - 1;
// "Help me choose" in the film package cards. Radix radio values can't be empty, so it is sent as "".
const HELP_TIER = "help";
const CONTACT_ORDER: ContactField[] = ["firstName", "lastName", "phone", "email", "message"];
const boxClass = "rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface)] p-5 sm:p-8";

const formatWhen = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

function Summary({ rows }: { rows: [string, string][] }) {
  return rows.map(([label, value]) => (
    <div key={label}><dt className="inline text-[var(--a1z-muted)]">{label}: </dt><dd className="inline font-semibold">{value}</dd></div>
  ));
}

const tierName = (id: string) => filmTiers.find((tier) => tier.id === id)?.name ?? "Help me choose";
const addonNames = (ids: string[]) => ids.map((id) => addonList.find((addon) => addon.id === id)?.name ?? id).join(", ");

export function BookingForm({ initialService = "", initialLocation = "", initialTier = "" }: { initialService?: string; initialLocation?: string; initialTier?: string }) {
  const [step, setStep] = useState(0);
  const [service, setService] = useState(initialService);
  const [property, setProperty] = useState("");
  const [location, setLocation] = useState(initialLocation);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [details, setDetails] = useState<Record<ContactField, string>>({ firstName: "", lastName: "", phone: "", email: "", message: "" });
  const [vehicle, setVehicle] = useState<VehicleValues>({ ...emptyVehicle, filmTier: initialTier });
  const [addons, setAddons] = useState<string[]>([]);
  const [deposit, setDeposit] = useState("");
  const [errors, setErrors] = useState<Partial<Record<ContactField | VehicleField | "step", string>>>({});
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<PickedFile[]>([]);
  const [confirmed, setConfirmed] = useState<{ id: string; start_time: string; photosFailed: boolean } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // One id per request attempt, so a retried submit can't create a duplicate booking.
  const requestId = useRef<string | null>(null);

  const chosen = services.find((item) => item.name === service);
  const propertyOptions = chosen ? [...chosen.propertyTypes, "Other"] : quoteForm.propertyTypes;
  const automotive = chosen?.id === "automotive";
  const askVehicle = automotive || (!chosen && vehicleTypes.includes(property));
  const chosenShop = locations.find((item) => item.name === location);

  function go(next: number, problem?: string) {
    setErrors(problem ? { step: problem } : {});
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function stepProblem() {
    if (step === 0) {
      if (!service) return "Please choose a service.";
      if (!property) return "Please choose what we're tinting.";
      return askVehicle && Object.keys(vehicleErrors(vehicle, automotive)).length ? "Please check the vehicle details." : "";
    }
    if (step === 1) return location ? "" : "Please choose a location.";
    if (step === LAST) return deposit ? "" : "Please choose whether to pay a deposit.";
    return !date ? "Please pick a weekday." : !time ? "Please pick a time." : slotProblem(date, time) || "";
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    if (step < 3) {
      const problem = stepProblem();
      if (problem) setErrors({ step: problem, ...(step === 0 && askVehicle ? vehicleErrors(vehicle, automotive) : {}) });
      else go(step + 1);
      return;
    }
    if (step === 3) {
      const found = contactErrors((field) => details[field].trim());
      setErrors(found);
      const first = CONTACT_ORDER.find((field) => found[field]);
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      else go(LAST);
      return;
    }
    const depositProblem = stepProblem();
    if (depositProblem) {
      setErrors({ step: depositProblem });
      return;
    }
    // The chosen time may have passed while the form was open.
    const late = slotProblem(date, time);
    if (late) {
      setTime("");
      go(2, late);
      return;
    }
    const found = contactErrors((field) => details[field].trim());
    if (Object.keys(found).length) {
      setErrors(found);
      go(3);
      return;
    }

    setBusy(true);
    requestId.current ??= crypto.randomUUID();
    const fallback = `We couldn't send your request. Please call or text ${contact.phoneDisplay}.`;
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: requestId.current, ...details, serviceId: serviceIdForChoice(service), propertyType: property, locationId: chosenShop?.id, date, time,
          ...(askVehicle ? vehicle : {}), filmTier: automotive ? vehicle.filmTier : "", addons: automotive ? addons : [], depositRequested: deposit === "yes", photos: forUpload(photos), website: new FormData(form).get("website"),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 409 && /just taken/i.test(result.message || "")) {
        // Someone else got this time first. Show fresh times and let the customer pick again.
        requestId.current = null;
        setTime("");
        setRefreshKey((key) => key + 1);
        go(2, result.message);
        return;
      }
      if (!response.ok) throw new Error(result.message || fallback);
      setConfirmed({ id: result.booking.id, start_time: result.booking.start_time, photosFailed: result.photos === "failed" });
      requestAnimationFrame(() => headingRef.current?.focus());
    } catch (error) {
      setErrors({ step: error instanceof Error ? error.message : fallback });
    } finally {
      setBusy(false);
    }
  }

  const text = (field: Exclude<ContactField, "message">, label: string, props: InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`book-${field}`} className="mb-1.5 block text-sm font-semibold">{label} *</label>
      <Input
        id={`book-${field}`}
        name={field}
        value={details[field]}
        required
        onChange={(e) => setDetails((prev) => ({ ...prev, [field]: e.target.value }))}
        aria-invalid={errors[field] ? true : undefined}
        aria-describedby={errors[field] ? `book-${field}-error` : undefined}
        {...props}
      />
      <FieldError id={`book-${field}-error`} message={errors[field]} />
    </div>
  );

  if (confirmed) {
    return (
      <div role="status" className={cn(boxClass, "py-12 text-center")}>
        <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--a1z-success)]" aria-hidden />
        <h2 ref={headingRef} tabIndex={-1} className="a1z-display mt-4 text-3xl outline-none">Request received</h2>
        <p className="mx-auto mt-3 max-w-md text-[var(--a1z-muted)]">{quoteForm.success}</p>
        {confirmed.photosFailed && <p role="alert" className="mx-auto mt-3 max-w-md text-sm font-semibold text-[var(--a1z-accent)]">Your request was saved, but your photos didn&apos;t upload. You can text them to {contact.phoneDisplay}.</p>}
        <dl className="mx-auto mt-5 grid max-w-sm gap-1 text-sm">
          <Summary rows={[["Service", service], ...(automotive ? [["Film package", tierName(vehicle.filmTier)] as [string, string]] : []), ...(automotive && addons.length ? [["Add-ons", addonNames(addons)] as [string, string]] : []), ["Location", location], ["Requested", `${formatWhen(confirmed.start_time)} (Arizona time)`], ...(deposit === "yes" ? [["Deposit", "We'll contact you to collect it"] as [string, string]] : []), ["Reference", confirmed.id.slice(0, 8).toUpperCase()]]} />
        </dl>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={boxClass}>
      <ol className="grid grid-cols-5 gap-2 text-xs font-semibold sm:text-sm">
        {STEPS.map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? "step" : undefined}
            className={cn("border-t-4 pt-2", index <= step ? "border-[var(--a1z-accent)]" : "border-[var(--a1z-line)] text-[var(--a1z-muted)]")}
          >
            {label}
          </li>
        ))}
      </ol>

      <h2 ref={headingRef} tabIndex={-1} className="a1z-display mt-8 text-3xl outline-none">
        <span className="sr-only">Step {step + 1} of {STEPS.length}: </span>
        {HEADINGS[step]}
      </h2>

      <div className="mt-5">
        {step === 0 && (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Service *</legend>
              <RadioGroup name="service" value={service} onValueChange={(value) => { setService(value); setProperty(""); setVehicle((prev) => ({ ...emptyVehicle, filmTier: prev.filmTier })); }} className="sm:grid-cols-2">
                {quoteForm.services.map((name, index) => (
                  <RadioCard key={name} id={`book-service-${index}`} value={name} title={name} note={services.find((item) => item.name === name)?.summary ?? "We'll help you choose"} />
                ))}
              </RadioGroup>
            </fieldset>
            {service && (
              <fieldset className="mt-6">
                <legend className="mb-2 text-sm font-semibold">What are we tinting? *</legend>
                <RadioGroup name="propertyType" value={property} onValueChange={setProperty} className="grid-cols-2 sm:grid-cols-3">
                  {propertyOptions.map((name, index) => <RadioCard key={name} id={`book-property-${index}`} value={name} title={name} />)}
                </RadioGroup>
              </fieldset>
            )}
            {askVehicle && (
              <fieldset className="mt-6 grid gap-5 sm:grid-cols-2">
                <legend className="mb-2 text-sm font-semibold">Your vehicle</legend>
                <VehicleFields
                  idPrefix="book"
                  values={vehicle}
                  onChange={(patch) => setVehicle((prev) => ({ ...prev, ...patch }))}
                  errors={errors}
                  required={automotive}
                  showTier={false}
                />
              </fieldset>
            )}
            {automotive && (
              <fieldset className="mt-6">
                <legend className="mb-2 text-sm font-semibold">Film package</legend>
                <RadioGroup name="filmTier" value={vehicle.filmTier || HELP_TIER} onValueChange={(value) => setVehicle((prev) => ({ ...prev, filmTier: value === HELP_TIER ? "" : value }))} className="sm:grid-cols-2">
                  {filmTiers.map((tier) => (
                    <RadioCard key={tier.id} id={`book-tier-${tier.id}`} value={tier.id} title={`${tier.name}${tier.popular ? " · Most popular" : ""}`} note={`${tier.level}. ${tier.description}`} />
                  ))}
                  <RadioCard id="book-tier-help" value={HELP_TIER} title="Not sure. Help me choose" note="We'll talk through the options with you." />
                </RadioGroup>
              </fieldset>
            )}
            {automotive && (
              <fieldset className="mt-6">
                <legend className="mb-2 text-sm font-semibold">Add-ons <span className="font-normal text-[var(--a1z-muted)]">(optional)</span></legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {addonList.map((addon) => (
                    <label key={addon.id} htmlFor={`book-addon-${addon.id}`} className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--a1z-line)] bg-[var(--a1z-surface-2)] p-4 transition-colors hover:border-[var(--a1z-muted)] has-[[data-state=checked]]:border-[var(--a1z-accent)]">
                      <Checkbox
                        id={`book-addon-${addon.id}`}
                        checked={addons.includes(addon.id)}
                        onCheckedChange={(on) => setAddons((prev) => (on === true ? [...prev, addon.id] : prev.filter((id) => id !== addon.id)))}
                        className="mt-0.5"
                      />
                      <span>
                        <span className="block font-semibold">{addon.name}</span>
                        <span className="block text-sm text-[var(--a1z-muted)]">{addon.note} <PlaceholderText value={addon.price} /></span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {service && (
              <div className="mt-6">
                <PhotoField
                  label={askVehicle ? "Photos of your vehicle" : "Photos of the windows"}
                  help="Up to 3 photos. They help us quote faster. Large photos are made smaller for you."
                  value={photos}
                  onChange={setPhotos}
                />
              </div>
            )}
          </>
        )}

        {step === 1 && (
          <fieldset>
            <legend className="sr-only">Location</legend>
            <RadioGroup name="location" value={location} onValueChange={(value) => { setLocation(value); setTime(""); }} className="sm:grid-cols-2">
              {locations.map((shop) => (
                <RadioCard key={shop.id} id={`book-location-${shop.id}`} value={shop.name} title={shop.name} note={`${shop.street}, ${shop.cityLine}. ${shop.statusTone === "soon" ? "Opens Friday, January 1, 2027. We'll confirm your appointment." : `${shop.status}.`}`} />
              ))}
            </RadioGroup>
          </fieldset>
        )}

        {step === 2 && <BookingPicker date={date} time={time} onDate={setDate} onTime={setTime} invalid={Boolean(errors.step)} describedBy={errors.step ? "book-step-error" : undefined} locationId={chosenShop?.id} refreshKey={refreshKey} />}

        {step === 3 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              {text("firstName", "First name", { type: "text", autoComplete: "given-name", maxLength: 75 })}
              {text("lastName", "Last name", { type: "text", autoComplete: "family-name", maxLength: 75 })}
              {text("phone", "Phone", { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 20, placeholder: "480-555-0123" })}
              {text("email", "Email", { type: "email", autoComplete: "email", maxLength: 200 })}
              <div className="sm:col-span-2">
                <label htmlFor="book-message" className="mb-1.5 block text-sm font-semibold">
                  Message <span className="font-normal text-[var(--a1z-muted)]">(optional)</span>
                </label>
                <Textarea
                  id="book-message"
                  name="message"
                  rows={4}
                  maxLength={MESSAGE_MAX}
                  value={details.message}
                  onChange={(e) => setDetails((prev) => ({ ...prev, message: e.target.value }))}
                  placeholder={chosen ? chosen.quoteTips.join(". ") : "Tell us what you want tinted"}
                />
                <FieldError id="book-message-error" message={errors.message} />
              </div>
              <SpamTrap />
            </div>
          </>
        )}

        {step === LAST && (
          <>
            <div className="mb-6 rounded-xl border border-[var(--a1z-line)] p-4 text-sm">
              <dl className="grid gap-1">
                <Summary rows={[
                  ["Service", `${service} (${property})`],
                  ...(askVehicle && vehicle.vehicleMake ? [["Vehicle", [vehicle.vehicleYear, vehicle.vehicleMake, vehicle.vehicleModel].filter(Boolean).join(" ")] as [string, string]] : []),
                  ...(automotive ? [["Film package", tierName(vehicle.filmTier)] as [string, string]] : []),
                  ...(automotive && addons.length ? [["Add-ons", addonNames(addons)] as [string, string]] : []),
                  ...(photos.length ? [["Photos", `${photos.length} added`] as [string, string]] : []),
                  ["Location", location],
                  ["Time", `${formatWhen(`${date}T${time}:00-07:00`)} (Arizona time)`],
                  ["Name", `${details.firstName} ${details.lastName}`.trim()],
                ]} />
              </dl>
              {automotive && <button type="button" onClick={() => go(0)} className="mt-3 text-sm font-semibold text-[var(--a1z-accent)] underline underline-offset-4">Change film package or add-ons</button>}
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Would you like to pay a deposit to hold your time? *</legend>
              <RadioGroup name="deposit" value={deposit} onValueChange={setDeposit} className="sm:grid-cols-2" aria-describedby="book-deposit-note">
                <RadioCard id="book-deposit-yes" value="yes" title="Yes, add a deposit" note="We'll contact you to collect it." invalid={Boolean(errors.step) && !deposit} />
                <RadioCard id="book-deposit-no" value="no" title="No deposit for now" note="You can still book. We'll confirm by call or text." invalid={Boolean(errors.step) && !deposit} />
              </RadioGroup>
              <p id="book-deposit-note" className="mt-3 text-sm text-[var(--a1z-muted)]">
                {depositInfo.online ? null : <>Online payment isn&apos;t set up yet, so nothing is charged here. If you choose a deposit, we&apos;ll contact you to collect it. Amount: <PlaceholderText value={depositInfo.amount} /></>}
              </p>
            </fieldset>
          </>
        )}
      </div>

      {errors.step && (
        <p id="book-step-error" role="alert" className="mt-5 rounded-xl border border-[var(--a1z-accent)] px-4 py-3 text-sm font-semibold text-[var(--a1z-accent)]">
          {errors.step}
        </p>
      )}

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {step > 0 ? <button type="button" onClick={() => go(step - 1)} className="a1z-btn a1z-btn-ghost">Back</button> : <span />}
        <button type="submit" disabled={busy} className="a1z-btn a1z-btn-primary disabled:opacity-60">
          {step < LAST ? "Continue" : busy ? "Sending…" : "Request appointment"}
        </button>
      </div>
      <p className="mt-4 text-center text-xs text-[var(--a1z-muted)]">Your time isn&apos;t final until we call or text to confirm.</p>
    </form>
  );
}
