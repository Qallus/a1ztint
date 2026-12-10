"use client";

// /book: service and vehicle, then product options (film package, windows or window sizes, add-ons, photos), then location, then weekday and time, then contact details,
// then an optional deposit. Online payment is not set up yet: the deposit step only records the choice.
// Saves through /api/bookings, which checks everything again, refuses a time already taken at that shop,
// and links the request to a contact and lead in the dashboard. No emails are sent until the owner approves them.
import { useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";
import { BookingPicker } from "./booking-picker";
import { slotProblem, TIMEZONE } from "@/lib/bookings/hours";
import { addons as addonList, defaultVehicleWindows, deposit as depositInfo, filmTiers, productOptionsText, serviceIdForChoice, vehicleTypes, type ProductOptions, type VehicleWindowId } from "@/lib/services/catalog.mjs";
import { DIAGRAM_ADDONS, newPane, PaneList, paneProblem, panesForUpload, VehicleWindowPicker, type PaneRow } from "./product-options";
import { Checkbox } from "./ui/checkbox";
import { PlaceholderText } from "./placeholder-text";
import { contact, locations, quoteForm, services } from "./data";
import { FieldError, SpamTrap } from "./fields";
import { forUpload, PhotoField, type PickedFile } from "./photo-field";
import { Input, Textarea } from "./ui/input";
import { RadioCard, RadioGroup } from "./ui/radio-group";
import { contactErrors, emptyVehicle, MESSAGE_MAX, vehicleErrors, type ContactField, type VehicleField, type VehicleValues } from "./request-rules";
import { VehicleFields } from "./vehicle-fields";

const STEPS = ["Service", "Product options", "Location", "Day and time", "Your details", "Deposit"];
const HEADINGS = ["What do you need?", "Product options", "Which shop?", "Pick a day and time", "Your details", "Hold your time"];
const [SERVICE, OPTIONS, LOCATION, TIME, DETAILS] = [0, 1, 2, 3, 4];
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
  const [windows, setWindows] = useState<string[]>(defaultVehicleWindows);
  const [panes, setPanes] = useState<PaneRow[]>(() => [newPane()]);
  const [measureLater, setMeasureLater] = useState(false);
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
  // Sent as product_options. Null when the customer asks us to measure.
  const options: ProductOptions | null = askVehicle ? { kind: "vehicle", windows: windows as VehicleWindowId[] } : measureLater ? null : { kind: "panes", panes: panesForUpload(panes) };

  function go(next: number, problem?: string) {
    setErrors(problem ? { step: problem } : {});
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function stepProblem() {
    if (step === SERVICE) {
      if (!service) return "Please choose a service.";
      if (!property) return "Please choose what we're tinting.";
      return askVehicle && Object.keys(vehicleErrors(vehicle, automotive)).length ? "Please check the vehicle details." : "";
    }
    if (step === OPTIONS) {
      if (askVehicle) return windows.length || addons.some((id) => DIAGRAM_ADDONS.some((addon) => addon.id === id)) ? "" : "Please choose at least one window.";
      return measureLater ? "" : paneProblem(panes);
    }
    if (step === LOCATION) return location ? "" : "Please choose a location.";
    if (step === LAST) return deposit ? "" : "Please choose whether to pay a deposit.";
    return !date ? "Please pick a weekday." : !time ? "Please pick a time." : slotProblem(date, time) || "";
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    if (step < DETAILS) {
      const problem = stepProblem();
      if (problem) setErrors({ step: problem, ...(step === SERVICE && askVehicle ? vehicleErrors(vehicle, automotive) : {}) });
      else go(step + 1);
      return;
    }
    if (step === DETAILS) {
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
      go(TIME, late);
      return;
    }
    const found = contactErrors((field) => details[field].trim());
    if (Object.keys(found).length) {
      setErrors(found);
      go(DETAILS);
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
          ...(askVehicle ? vehicle : {}), filmTier: automotive ? vehicle.filmTier : "", addons: automotive ? addons : [], productOptions: options, depositRequested: deposit === "yes", photos: forUpload(photos), website: new FormData(form).get("website"),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 409 && /just taken/i.test(result.message || "")) {
        // Someone else got this time first. Show fresh times and let the customer pick again.
        requestId.current = null;
        setTime("");
        setRefreshKey((key) => key + 1);
        go(TIME, result.message);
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
          <Summary rows={[["Service", service], ...(automotive ? [["Film package", tierName(vehicle.filmTier)] as [string, string]] : []), ...(options ? [["Windows", productOptionsText(options)] as [string, string]] : []), ...(automotive && addons.length ? [["Add-ons", addonNames(addons)] as [string, string]] : []), ["Location", location], ["Requested", `${formatWhen(confirmed.start_time)} (Arizona time)`], ...(deposit === "yes" ? [["Deposit", "We'll contact you to collect it"] as [string, string]] : []), ["Reference", confirmed.id.slice(0, 8).toUpperCase()]]} />
        </dl>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={boxClass}>
      <ol className="grid grid-cols-6 gap-2 text-xs font-semibold sm:text-sm">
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
          </>
        )}

        {step === OPTIONS && (
          <>
            {askVehicle ? (
              <section aria-labelledby="book-windows-title">
                <h3 id="book-windows-title" className="mb-1 font-bold">Which windows?</h3>
                <p className="mb-4 text-sm text-[var(--a1z-muted)]">
                  {[vehicle.vehicleYear, vehicle.vehicleMake, vehicle.vehicleModel].filter(Boolean).join(" ") || property}. Untick any window you don&apos;t want tinted.
                </p>
                <VehicleWindowPicker vehicleType={property} windows={windows} onWindows={(ids) => { setWindows(ids); setErrors({}); }} addons={addons} onAddons={(ids) => { setAddons(ids); setErrors({}); }} showAddons={automotive} />
              </section>
            ) : (
              <section aria-labelledby="book-panes-title">
                <h3 id="book-panes-title" className="mb-1 font-bold">Your windows</h3>
                <p className="mb-4 text-sm text-[var(--a1z-muted)]">Add each window size. Use &quot;How many&quot; for windows that are the same size.</p>
                <label htmlFor="book-measure-later" className="mb-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--a1z-line)] bg-[var(--a1z-surface-2)] p-4 has-[[data-state=checked]]:border-[var(--a1z-accent)]">
                  <Checkbox id="book-measure-later" checked={measureLater} onCheckedChange={(on) => setMeasureLater(on === true)} className="mt-0.5" />
                  <span>
                    <span className="block font-semibold">I don&apos;t have sizes yet</span>
                    <span className="block text-sm text-[var(--a1z-muted)]">We&apos;ll measure when we see the windows.</span>
                  </span>
                </label>
                {!measureLater && <PaneList rows={panes} onChange={(rows) => { setPanes(rows); if (errors.step && !paneProblem(rows)) setErrors({}); }} invalid={Boolean(errors.step)} />}
              </section>
            )}
            {automotive && (
              <fieldset className="mt-8">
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
                <legend className="mb-2 text-sm font-semibold">Other add-ons <span className="font-normal text-[var(--a1z-muted)]">(optional)</span></legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {addonList.filter((addon) => !DIAGRAM_ADDONS.some((item) => item.id === addon.id)).map((addon) => (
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

        {step === LOCATION && (
          <fieldset>
            <legend className="sr-only">Location</legend>
            <RadioGroup name="location" value={location} onValueChange={(value) => { setLocation(value); setTime(""); }} className="sm:grid-cols-2">
              {locations.map((shop) => (
                <RadioCard key={shop.id} id={`book-location-${shop.id}`} value={shop.name} title={shop.name} note={`${shop.street}, ${shop.cityLine}. ${shop.statusTone === "soon" ? "Opens Friday, January 1, 2027. We'll confirm your appointment." : `${shop.status}.`}`} />
              ))}
            </RadioGroup>
          </fieldset>
        )}

        {step === TIME && <BookingPicker date={date} time={time} onDate={setDate} onTime={setTime} invalid={Boolean(errors.step)} describedBy={errors.step ? "book-step-error" : undefined} locationId={chosenShop?.id} refreshKey={refreshKey} />}

        {step === DETAILS && (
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
                  ...(options ? [["Windows", productOptionsText(options)] as [string, string]] : []),
                  ...(automotive && addons.length ? [["Add-ons", addonNames(addons)] as [string, string]] : []),
                  ...(photos.length ? [["Photos", `${photos.length} added`] as [string, string]] : []),
                  ["Location", location],
                  ["Time", `${formatWhen(`${date}T${time}:00-07:00`)} (Arizona time)`],
                  ["Name", `${details.firstName} ${details.lastName}`.trim()],
                ]} />
              </dl>
              <button type="button" onClick={() => go(OPTIONS)} className="mt-3 text-sm font-semibold text-[var(--a1z-accent)] underline underline-offset-4">Change product options</button>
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
