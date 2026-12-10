"use client";

// /book: service and vehicle, then product options (film package, windows or window sizes, add-ons, photos), then location, then weekday and time, then contact details,
// then an optional deposit. Online payment is not set up yet: the deposit step only records the choice.
// Only name, phone and email are required, so as many visitors as possible send a request. Every other step can be skipped.
// With a service, location, day and time (and, for automotive, the vehicle) it saves through /api/bookings, which checks
// everything again, refuses a time already taken at that shop, and links the request to a contact and lead in the dashboard.
// Without them it saves as a quote request through /api/contact, with everything the visitor did fill in.
// No emails are sent until the owner approves them.
import { useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";
import { BookingPicker } from "./booking-picker";
import { slotProblem, TIMEZONE } from "@/lib/bookings/hours";
import { addons as addonList, defaultVehicleWindows, deposit as depositInfo, filmTiers, homeFilmTypes, homeShades, productOptionsText, serviceIdForChoice, tierLines, vehicleTypes, type HomeFilmTypeId, type HomeShadeId, type ProductOptions, type VehicleWindowId, type XpelLineId } from "@/lib/services/catalog.mjs";
import { ColourPicker, DIAGRAM_ADDONS, filledPanes, newPane, PaneList, panesForUpload, ShadePicker, VehicleWindowPicker, xpelSourceNote, type PaneRow } from "./product-options";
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
  const [windows, setWindows] = useState<string[]>([]);
  // Film colour (XPEL line) and shades for the front and the rest of the windows. null = help me choose.
  const [line, setLine] = useState<XpelLineId | "">(initialTier ? tierLines[initialTier]?.[0] ?? "" : "");
  const [frontShade, setFrontShade] = useState<number | null>(null);
  const [rearShade, setRearShade] = useState<number | null>(null);
  const [filmType, setFilmType] = useState<HomeFilmTypeId | "">("");
  const [homeShade, setHomeShade] = useState<HomeShadeId | "">("");
  const [panes, setPanes] = useState<PaneRow[]>(() => [newPane()]);
  const [measureLater, setMeasureLater] = useState(false);
  const [deposit, setDeposit] = useState("");
  const [errors, setErrors] = useState<Partial<Record<ContactField | VehicleField | "step", string>>>({});
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<PickedFile[]>([]);
  // start_time is empty when the request was saved as a quote request (no day and time picked).
  const [confirmed, setConfirmed] = useState<{ id: string; start_time: string; photosFailed: boolean } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // One id per request attempt, so a retried submit can't create a duplicate booking.
  const requestId = useRef<string | null>(null);

  const chosen = services.find((item) => item.name === service);
  const propertyOptions = chosen ? [...chosen.propertyTypes, "Other"] : quoteForm.propertyTypes;
  const automotive = chosen?.id === "automotive";
  const askVehicle = automotive || (!chosen && vehicleTypes.includes(property));
  const chosenShop = locations.find((item) => item.name === location);
  // Sent as product_options. A film colour and shades only go with an automotive film package.
  const hasLine = automotive && Boolean(vehicle.filmTier) && Boolean(line);
  const options: ProductOptions = askVehicle
    ? { kind: "vehicle", windows: windows as VehicleWindowId[], line: hasLine ? (line as XpelLineId) : null, front: hasLine ? frontShade : null, rear: hasLine ? rearShade : null }
    : { kind: "panes", panes: measureLater ? [] : panesForUpload(filledPanes(panes)), filmType: filmType || null, shade: homeShade || null };
  const hasFront = windows.includes("front-sides");
  const hasRear = windows.some((id) => id !== "front-sides");
  function chooseTier(tier: string) {
    setVehicle((prev) => ({ ...prev, filmTier: tier }));
    setLine(tierLines[tier]?.[0] ?? "");
    setFrontShade(null);
    setRearShade(null);
  }

  function go(next: number, problem?: string) {
    setErrors(problem ? { step: problem } : {});
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  // A full booking needs a service, what we're tinting, a shop, a day and time, and for automotive tint the vehicle.
  const vehicleComplete = !automotive || !Object.keys(vehicleErrors(vehicle, true)).length;
  const canBook = Boolean(service && property && chosenShop && date && time && vehicleComplete);

  // Steps only stop for values that are filled in but wrong (a vehicle year like 1800, a time that has passed).
  // Leaving something blank is fine: only name, phone and email are required.
  function stepProblem() {
    if (step === SERVICE && askVehicle && Object.keys(vehicleErrors(vehicle, false)).length) return "Please check the vehicle details.";
    if (step === TIME && date && time) return slotProblem(date, time) || "";
    return "";
  }

  /** Everything the visitor chose, as readable lines, for a quote request. */
  function requestLines() {
    const rows: [string, string][] = [
      ["Service", service],
      ["Vehicle or property", property],
      ...(askVehicle ? [["Vehicle", [vehicle.vehicleYear, vehicle.vehicleMake, vehicle.vehicleModel].filter(Boolean).join(" ")] as [string, string]] : []),
      ...(automotive ? [["Film package", tierName(vehicle.filmTier)] as [string, string]] : []),
      ...(property ? [["Windows and film", productOptionsText(options)] as [string, string]] : []),
      ...(automotive && addons.length ? [["Add-ons", addonNames(addons)] as [string, string]] : []),
      ["Location", location],
      ["Preferred day", date && time ? `${formatWhen(`${date}T${time}:00-07:00`)} (Arizona time)` : date],
      ["Deposit", deposit === "yes" ? "Wants to pay a deposit" : ""],
    ];
    return rows.filter(([, value]) => value);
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
    // The chosen time may have passed while the form was open.
    const late = canBook ? slotProblem(date, time) : "";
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
      if (!canBook) {
        // No day and time (or no shop): save it as a quote request instead. The team calls or texts to set a time.
        const lines = requestLines().map(([label, value]) => `${label}: ${value}`);
        const message = [details.message.trim(), lines.length ? `Booking form answers:\n${lines.join("\n")}` : "Sent from the booking form with no details picked."].filter(Boolean).join("\n\n");
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: requestId.current, kind: "contact", name: `${details.firstName} ${details.lastName}`.trim(), email: details.email, phone: details.phone,
            service: service || "Booking request", message, files: forUpload(photos), website: new FormData(form).get("website"),
          }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || fallback);
        setConfirmed({ id: result.id, start_time: "", photosFailed: false });
        requestAnimationFrame(() => headingRef.current?.focus());
        return;
      }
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

  const text = (field: Exclude<ContactField, "message">, label: string, props: InputHTMLAttributes<HTMLInputElement>, required = true) => (
    <div>
      <label htmlFor={`book-${field}`} className="mb-1.5 block text-sm font-semibold">
        {label} {required ? "*" : <span className="font-normal text-[var(--a1z-muted)]">(optional)</span>}
      </label>
      <Input
        id={`book-${field}`}
        name={field}
        value={details[field]}
        required={required}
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
          <Summary rows={[
            ...requestLines().filter(([label]) => label !== "Preferred day" && label !== "Deposit"),
            ["Requested", confirmed.start_time ? `${formatWhen(confirmed.start_time)} (Arizona time)` : "We'll call or text you to set a time"],
            ...(deposit === "yes" ? [["Deposit", "We'll contact you to collect it"] as [string, string]] : []),
            ["Reference", confirmed.id.slice(0, 8).toUpperCase()],
          ]} />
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
              <legend className="mb-2 text-sm font-semibold">Service <span className="font-normal text-[var(--a1z-muted)]">(optional)</span></legend>
              <RadioGroup name="service" value={service} onValueChange={(value) => { setService(value); setProperty(""); setVehicle((prev) => ({ ...emptyVehicle, filmTier: prev.filmTier })); }} className="sm:grid-cols-2">
                {quoteForm.services.map((name, index) => (
                  <RadioCard key={name} id={`book-service-${index}`} value={name} title={name} note={services.find((item) => item.name === name)?.summary ?? "We'll help you choose"} />
                ))}
              </RadioGroup>
            </fieldset>
            {service && (
              <fieldset className="mt-6">
                <legend className="mb-2 text-sm font-semibold">What are we tinting? <span className="font-normal text-[var(--a1z-muted)]">(optional)</span></legend>
                <RadioGroup name="propertyType" value={property} onValueChange={(value) => { setProperty(value); setWindows(defaultVehicleWindows(value)); setAddons((prev) => prev.filter((id) => !DIAGRAM_ADDONS.some((addon) => addon.id === id))); }} className="grid-cols-2 sm:grid-cols-3">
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
                  required={false}
                  showTier={false}
                />
              </fieldset>
            )}
            {property && (askVehicle ? (
              <section aria-labelledby="book-windows-title" className="mt-8 border-t border-[var(--a1z-line)] pt-6">
                <h3 id="book-windows-title" className="mb-1 font-bold">Which windows?</h3>
                <p className="mb-4 text-sm text-[var(--a1z-muted)]">
                  {[vehicle.vehicleYear, vehicle.vehicleMake, vehicle.vehicleModel].filter(Boolean).join(" ") || `Your ${property === "SUV" ? "SUV" : property.toLowerCase()}`}. Untick any window you don&apos;t want tinted.
                </p>
                <VehicleWindowPicker vehicleType={property} windows={windows} onWindows={(ids) => { setWindows(ids); setErrors({}); }} addons={addons} onAddons={(ids) => { setAddons(ids); setErrors({}); }} showAddons={automotive} />
              </section>
            ) : (
              <section aria-labelledby="book-panes-title" className="mt-8 border-t border-[var(--a1z-line)] pt-6">
                <h3 id="book-panes-title" className="mb-1 font-bold">Your windows</h3>
                <p className="mb-4 text-sm text-[var(--a1z-muted)]">Add each window size. Use &quot;How many&quot; for windows that are the same size.</p>
                <label htmlFor="book-measure-later" className="mb-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--a1z-line)] bg-[var(--a1z-surface-2)] p-4 has-[[data-state=checked]]:border-[var(--a1z-accent)]">
                  <Checkbox id="book-measure-later" checked={measureLater} onCheckedChange={(on) => setMeasureLater(on === true)} className="mt-0.5" />
                  <span>
                    <span className="block font-semibold">I don&apos;t have sizes yet</span>
                    <span className="block text-sm text-[var(--a1z-muted)]">We&apos;ll measure when we see the windows.</span>
                  </span>
                </label>
                {!measureLater && <PaneList rows={panes} onChange={setPanes} invalid={false} />}
              </section>
            ))}
          </>
        )}

        {step === OPTIONS && (
          <>
            {automotive && (
              <fieldset className="mt-8">
                <legend className="mb-2 text-sm font-semibold">Film package</legend>
                <RadioGroup name="filmTier" value={vehicle.filmTier || HELP_TIER} onValueChange={(value) => chooseTier(value === HELP_TIER ? "" : value)} className="sm:grid-cols-2">
                  {filmTiers.map((tier) => (
                    <RadioCard key={tier.id} id={`book-tier-${tier.id}`} value={tier.id} title={`${tier.name}${tier.popular ? " · Most popular" : ""}`} note={`${tier.level}. ${tier.xpel}. ${tier.description}`} />
                  ))}
                  <RadioCard id="book-tier-help" value={HELP_TIER} title="Not sure. Help me choose" note="We'll talk through the options with you." />
                </RadioGroup>
              </fieldset>
            )}
            {hasLine && (
              <div className="mt-6 space-y-6 rounded-xl border border-[var(--a1z-line)] p-5">
                {(tierLines[vehicle.filmTier]?.length ?? 0) > 1 && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold">Colour</legend>
                    <ColourPicker lines={tierLines[vehicle.filmTier]} value={line} onChange={(next) => { setLine(next); setFrontShade(null); setRearShade(null); }} />
                  </fieldset>
                )}
                {hasFront && <ShadePicker id="book-shade-front" label="Shade for the front door windows" line={line as XpelLineId} value={frontShade} onChange={setFrontShade} front />}
                {hasRear && <ShadePicker id="book-shade-rear" label="Shade for the rear windows and back glass" line={line as XpelLineId} value={rearShade} onChange={setRearShade} />}
                <p className="text-xs text-[var(--a1z-muted)]">{xpelSourceNote} XPEL&apos;s vehicle films come in black or, for nano ceramic, light blue. For reflective or frosted looks, see our home and business films.</p>
              </div>
            )}
            {askVehicle && !automotive && (
              <p className="rounded-xl border border-[var(--a1z-line)] p-4 text-sm text-[var(--a1z-muted)]">We&apos;ll go over film packages, colours and shades with you.</p>
            )}
            {!askVehicle && (
              <>
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Film type <span className="font-normal text-[var(--a1z-muted)]">(optional)</span></legend>
                  <RadioGroup name="filmType" value={filmType || "help"} onValueChange={(value) => setFilmType(value === "help" ? "" : (value as HomeFilmTypeId))} className="sm:grid-cols-2">
                    {homeFilmTypes.map((type) => <RadioCard key={type.id} id={`book-film-${type.id}`} value={type.id} title={type.name} note={type.note} />)}
                    <RadioCard id="book-film-help" value="help" title="Not sure. Help me choose" note="We'll suggest films for your windows." />
                  </RadioGroup>
                </fieldset>
                <fieldset className="mt-6">
                  <legend className="mb-2 text-sm font-semibold">How dark? <span className="font-normal text-[var(--a1z-muted)]">(optional)</span></legend>
                  <RadioGroup name="homeShade" value={homeShade || "help"} onValueChange={(value) => setHomeShade(value === "help" ? "" : (value as HomeShadeId))} className="grid-cols-2 sm:grid-cols-4">
                    {homeShades.map((shade) => <RadioCard key={shade.id} id={`book-home-shade-${shade.id}`} value={shade.id} title={shade.name} />)}
                    <RadioCard id="book-home-shade-help" value="help" title="Not sure" />
                  </RadioGroup>
                </fieldset>
                <p className="mt-3 text-xs text-[var(--a1z-muted)]">We install XPEL Home &amp; Office window film. We&apos;ll match a film to your windows and confirm it before your appointment.</p>
              </>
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
              {text("lastName", "Last name", { type: "text", autoComplete: "family-name", maxLength: 75 }, false)}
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
                  ...requestLines().filter(([label]) => label !== "Preferred day" && label !== "Deposit"),
                  ...(photos.length ? [["Photos", `${photos.length} added`] as [string, string]] : []),
                  ["Time", date && time ? `${formatWhen(`${date}T${time}:00-07:00`)} (Arizona time)` : "We'll call or text you to set a time"],
                  ["Name", `${details.firstName} ${details.lastName}`.trim()],
                ]} />
              </dl>
              <button type="button" onClick={() => go(OPTIONS)} className="mt-3 text-sm font-semibold text-[var(--a1z-accent)] underline underline-offset-4">Change product options</button>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Would you like to pay a deposit to hold your time? <span className="font-normal text-[var(--a1z-muted)]">(optional)</span></legend>
              <RadioGroup name="deposit" value={deposit} onValueChange={setDeposit} className="sm:grid-cols-2" aria-describedby="book-deposit-note">
                <RadioCard id="book-deposit-yes" value="yes" title="Yes, add a deposit" note="We'll contact you to collect it." />
                <RadioCard id="book-deposit-no" value="no" title="No deposit for now" note="You can still book. We'll confirm by call or text." />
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
