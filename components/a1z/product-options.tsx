"use client";

// Booking form "Product options" step.
// Vehicles: a top-down diagram to pick which windows get film. The windshield, sun strip and sunroof are add-ons.
// Homes and businesses: a list of windows with width, height, how many and how high up, with a running square footage.
import { useId } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";
import { AZ_FRONT_MIN_VLT, PANE_LIMITS, paneSqFt, shadeInfo, totalPaneSqFt, vehicleSqFt, vehicleWindows, windowAccess, windowsFor, xpelLines, XPEL_SOURCE, type WindowAccessId, type XpelLineId } from "@/lib/services/catalog.mjs";
import { Input } from "./ui/input";

/** Add-ons that are glass on the diagram. Film removal stays a plain checkbox. */
export const DIAGRAM_ADDONS = [
  { id: "windshield", name: "Full windshield" },
  { id: "sun-strip", name: "Windshield sun strip" },
  { id: "sunroof", name: "Sunroof" },
];

// Top-down drawings on a 200 x 400 grid, front at the top. Side windows are drawn on the left and mirrored to the right.
type Layout = { body: string; roof: [number, number, number, number]; wheels: number[]; bed?: boolean; shapes: Record<string, string>; sides: string[] };
const WINDSHIELD = { "sun-strip": "M52 92 L148 92 L146 101 L54 101 Z", windshield: "M54 104 L146 104 L136 144 L64 144 Z" };
const LAYOUTS: Record<string, Layout> = {
  Car: {
    body: "M88 20 H112 Q170 20 170 80 V320 Q170 380 112 380 H88 Q30 380 30 320 V80 Q30 20 88 20 Z", roof: [60, 146, 80, 150], wheels: [70, 300],
    shapes: { ...WINDSHIELD, sunroof: "M76 168 H124 V214 H76 Z", "front-sides": "M38 150 L56 146 L56 206 L38 208 Z", "rear-sides": "M38 214 L56 212 L56 262 L38 262 Z", quarters: "M38 268 L56 268 L56 292 L42 296 Z", "back-glass": "M62 300 L138 300 L146 334 L54 334 Z" },
    sides: ["front-sides", "rear-sides", "quarters"],
  },
  SUV: {
    body: "M80 18 H120 Q170 18 170 70 V350 Q170 382 138 382 H62 Q30 382 30 350 V70 Q30 18 80 18 Z", roof: [60, 146, 80, 200], wheels: [70, 290],
    shapes: { ...WINDSHIELD, sunroof: "M76 168 H124 V224 H76 Z", "front-sides": "M38 150 L56 146 L56 206 L38 208 Z", "rear-sides": "M38 214 L56 212 L56 268 L38 268 Z", quarters: "M38 274 L56 274 L56 338 L40 338 Z", "back-glass": "M62 352 L138 352 L142 370 L58 370 Z" },
    sides: ["front-sides", "rear-sides", "quarters"],
  },
  Truck: {
    body: "M74 18 H126 Q170 18 170 60 V372 Q170 382 160 382 H40 Q30 382 30 372 V60 Q30 18 74 18 Z", roof: [60, 146, 80, 104], wheels: [60, 300], bed: true,
    shapes: { ...WINDSHIELD, sunroof: "M78 162 H122 V204 H78 Z", "front-sides": "M38 150 L56 146 L56 196 L38 198 Z", "rear-sides": "M38 204 L56 202 L56 244 L38 244 Z", "back-glass": "M64 254 L136 254 L134 264 L66 264 Z" },
    sides: ["front-sides", "rear-sides"],
  },
};
const layoutFor = (vehicleType: string) => LAYOUTS[vehicleType] ?? LAYOUTS.Car;

function VehicleDiagram({ vehicleType, picked, onToggle, parts }: { vehicleType: string; picked: string[]; onToggle: (id: string) => void; parts: string[] }) {
  const layout = layoutFor(vehicleType);
  const [rx, ry, rw, rh] = layout.roof;
  const glass = (id: string, d: string, key: string, mirrored = false) => (
    <path
      key={key}
      d={d}
      transform={mirrored ? "translate(200 0) scale(-1 1)" : undefined}
      onClick={() => onToggle(id)}
      className="cursor-pointer transition-[fill,opacity] duration-150"
      fill={picked.includes(id) ? "var(--a1z-accent)" : "var(--a1z-bg)"}
      fillOpacity={picked.includes(id) ? 0.85 : 1}
      stroke={picked.includes(id) ? "var(--a1z-accent)" : "var(--a1z-muted)"}
      strokeWidth="1.5"
    />
  );
  return (
    <svg viewBox="0 0 200 400" className="h-auto w-full max-w-[200px]" aria-hidden>
      {layout.wheels.flatMap((y) => [22, 170].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="8" height="40" rx="3" fill="var(--a1z-line)" />))}
      <path d={layout.body} fill="var(--a1z-surface-2)" stroke="var(--a1z-line)" strokeWidth="2" />
      <rect x="18" y="140" width="14" height="22" rx="5" fill="var(--a1z-surface-2)" stroke="var(--a1z-line)" strokeWidth="2" />
      <rect x="168" y="140" width="14" height="22" rx="5" fill="var(--a1z-surface-2)" stroke="var(--a1z-line)" strokeWidth="2" />
      <rect x={rx} y={ry} width={rw} height={rh} rx="10" fill="var(--a1z-surface)" stroke="var(--a1z-line)" strokeWidth="1.5" />
      {layout.bed && <rect x="44" y="282" width="112" height="88" rx="4" fill="var(--a1z-bg)" stroke="var(--a1z-line)" strokeWidth="2" />}
      {parts.flatMap((id) => {
        const d = layout.shapes[id];
        if (!d) return [];
        return layout.sides.includes(id) ? [glass(id, d, `${id}-l`), glass(id, d, `${id}-r`, true)] : [glass(id, d, id)];
      })}
      <text x="100" y="12" textAnchor="middle" fontSize="11" fill="var(--a1z-muted)">FRONT</text>
    </svg>
  );
}

function Toggle({ id, label, on, onToggle }: { id: string; label: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      id={id}
      role="checkbox"
      aria-checked={on}
      onClick={onToggle}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors",
        on ? "border-[var(--a1z-accent)] bg-[var(--a1z-surface-2)]" : "border-[var(--a1z-line)] hover:border-[var(--a1z-muted)]",
      )}
    >
      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded border", on ? "border-[var(--a1z-accent)] bg-[var(--a1z-accent)] text-[var(--a1z-accent-ink)]" : "border-[var(--a1z-muted)]")}>
        {on && <Check className="h-3.5 w-3.5" aria-hidden />}
      </span>
      {label}
    </button>
  );
}

/** Window picker for vehicles. `addons` is only offered for automotive tint (the server refuses it otherwise). */
export function VehicleWindowPicker({
  vehicleType, windows, onWindows, addons, onAddons, showAddons,
}: {
  vehicleType: string; windows: string[]; onWindows: (ids: string[]) => void; addons: string[]; onAddons: (ids: string[]) => void; showAddons: boolean;
}) {
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  const isAddon = (id: string) => DIAGRAM_ADDONS.some((addon) => addon.id === id);
  const onDiagram = (id: string) => (isAddon(id) ? onAddons(toggle(addons, id)) : onWindows(toggle(windows, id)));
  const available = windowsFor(vehicleType);
  const listed = vehicleWindows.filter((item) => available.includes(item.id));
  const parts = [...available, ...(showAddons ? DIAGRAM_ADDONS.map((addon) => addon.id) : [])];
  const picked = [...windows, ...addons.filter(isAddon)];
  const sqft = vehicleSqFt(vehicleType, picked);

  return (
    <div className="grid items-start gap-6 sm:grid-cols-[200px_minmax(0,1fr)]">
      <div className="flex justify-center rounded-xl border border-[var(--a1z-line)] p-4">
        <VehicleDiagram vehicleType={vehicleType} picked={picked} onToggle={onDiagram} parts={parts} />
      </div>
      <div className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Side and back windows</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {listed.map((item) => (
              <Toggle key={item.id} id={`window-${item.id}`} label={item.name} on={windows.includes(item.id)} onToggle={() => onWindows(toggle(windows, item.id))} />
            ))}
          </div>
        </fieldset>
        {showAddons && (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Windshield and roof <span className="font-normal text-[var(--a1z-muted)]">(add-ons)</span></legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {DIAGRAM_ADDONS.map((addon) => (
                <Toggle key={addon.id} id={`window-${addon.id}`} label={addon.name} on={addons.includes(addon.id)} onToggle={() => onAddons(toggle(addons, addon.id))} />
              ))}
            </div>
          </fieldset>
        )}
        <p className="text-sm text-[var(--a1z-muted)]">
          Tap a window on the drawing or in the list to add or remove it. Left and right are done as a pair.
          {sqft === null ? " We'll confirm the exact amount of film for your vehicle." : ` About ${sqft} sq ft of glass.`}
        </p>
      </div>
    </div>
  );
}

export type PaneRow = { key: string; width: string; height: string; count: string; access: WindowAccessId };
export const newPane = (): PaneRow => ({ key: Math.random().toString(36).slice(2), width: "", height: "", count: "1", access: "ground" });

const inches = (value: string) => Number(value);
const rowValid = (row: PaneRow) =>
  inches(row.width) > 0 && inches(row.width) <= PANE_LIMITS.inches && inches(row.height) > 0 && inches(row.height) <= PANE_LIMITS.inches &&
  Number.isInteger(Number(row.count)) && Number(row.count) >= 1 && Number(row.count) <= PANE_LIMITS.count;
export const paneProblem = (rows: PaneRow[]) =>
  !rows.length ? "Add at least one window, or choose to have us measure." : rows.some((row) => !rowValid(row)) ? `Enter a width and height (inches, up to ${PANE_LIMITS.inches}) and how many for each window.` : "";
/** Rows with a full width, height and count. Half-filled rows are left out rather than blocking the form. */
export const filledPanes = (rows: PaneRow[]) => rows.filter(rowValid);
export const panesForUpload = (rows: PaneRow[]) => rows.map((row) => ({ width: inches(row.width), height: inches(row.height), count: Number(row.count), access: row.access }));

/** Window list for homes and businesses. */
export function PaneList({ rows, onChange, invalid }: { rows: PaneRow[]; onChange: (rows: PaneRow[]) => void; invalid: boolean }) {
  const base = useId();
  const update = (key: string, patch: Partial<PaneRow>) => onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const valid = rows.filter(rowValid);
  const total = totalPaneSqFt(panesForUpload(valid));

  return (
    <div className="space-y-3">
      {rows.map((row, index) => {
        const id = `${base}-${index}`;
        const bad = (value: string) => invalid && !(inches(value) > 0 && inches(value) <= PANE_LIMITS.inches);
        return (
          <fieldset key={row.key} className="rounded-xl border border-[var(--a1z-line)] p-4">
            <legend className="sr-only">Window {index + 1}</legend>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-bold">Window {index + 1}</p>
              <div className="flex items-center gap-3">
                {rowValid(row) && <span className="text-sm text-[var(--a1z-muted)]">{Math.round(paneSqFt(panesForUpload([row])[0]) * 10) / 10} sq ft</span>}
                {rows.length > 1 && (
                  <button type="button" onClick={() => onChange(rows.filter((item) => item.key !== row.key))} aria-label={`Remove window ${index + 1}`} className="rounded-full p-1.5 text-[var(--a1z-muted)] hover:bg-[var(--a1z-surface-2)] hover:text-[var(--a1z-text)]">
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor={`${id}-w`} className="mb-1.5 block text-xs font-semibold">Width (in) *</label>
                <Input id={`${id}-w`} inputMode="decimal" value={row.width} onChange={(e) => update(row.key, { width: e.target.value.replace(/[^\d.]/g, "") })} placeholder="36" aria-invalid={bad(row.width) || undefined} />
              </div>
              <div>
                <label htmlFor={`${id}-h`} className="mb-1.5 block text-xs font-semibold">Height (in) *</label>
                <Input id={`${id}-h`} inputMode="decimal" value={row.height} onChange={(e) => update(row.key, { height: e.target.value.replace(/[^\d.]/g, "") })} placeholder="48" aria-invalid={bad(row.height) || undefined} />
              </div>
              <div>
                <label htmlFor={`${id}-n`} className="mb-1.5 block text-xs font-semibold">How many *</label>
                <Input id={`${id}-n`} inputMode="numeric" value={row.count} onChange={(e) => update(row.key, { count: e.target.value.replace(/\D/g, "") })} aria-invalid={(invalid && !(Number(row.count) >= 1 && Number(row.count) <= PANE_LIMITS.count)) || undefined} />
              </div>
            </div>
            <div className="mt-3" role="radiogroup" aria-label={`How high up is window ${index + 1}?`}>
              <p className="mb-1.5 text-xs font-semibold" aria-hidden>How high up?</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {windowAccess.map((level) => {
                  const on = row.access === level.id;
                  return (
                    <button
                      key={level.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => update(row.key, { access: level.id })}
                      className={cn("rounded-lg border px-3 py-2 text-left transition-colors", on ? "border-[var(--a1z-accent)] bg-[var(--a1z-surface-2)]" : "border-[var(--a1z-line)] hover:border-[var(--a1z-muted)]")}
                    >
                      <span className="block text-sm font-semibold">{level.name}</span>
                      <span className="block text-xs text-[var(--a1z-muted)]">{level.note}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => onChange([...rows, newPane()])} disabled={rows.length >= PANE_LIMITS.rows} className="a1z-btn a1z-btn-ghost disabled:opacity-50">
          <Plus className="h-4 w-4" aria-hidden /> Add another window
        </button>
        <p className="text-sm" aria-live="polite">
          Total: <strong>{total} sq ft</strong> <span className="text-[var(--a1z-muted)]">({valid.reduce((sum, row) => sum + Number(row.count), 0)} windows)</span>
        </p>
      </div>
      <p className="text-xs text-[var(--a1z-muted)]">Measure the glass only, not the frame. Higher windows can take more time and equipment, which may change the price.</p>
    </div>
  );
}

/** A small pane of glass showing how dark a shade looks. */
function Swatch({ vlt, blue }: { vlt: number; blue?: boolean }) {
  return (
    <span aria-hidden className="relative block h-8 w-12 shrink-0 overflow-hidden rounded-md border border-[var(--a1z-line)] bg-[linear-gradient(135deg,#dfe7ee_0%,#f8fafc_45%,#c9d4de_100%)]">
      <span className="absolute inset-0" style={{ background: blue ? "rgb(24 64 120)" : "rgb(8 9 11)", opacity: Math.min(0.97, 1 - vlt / 100) }} />
    </span>
  );
}

/** Film colour for a package with more than one XPEL line (nano ceramic comes in black or blue). */
export function ColourPicker({ lines, value, onChange }: { lines: XpelLineId[]; value: string; onChange: (line: XpelLineId) => void }) {
  return (
    <div role="radiogroup" aria-label="Film colour" className="grid gap-2 sm:grid-cols-2">
      {lines.map((id) => {
        const line = xpelLines[id];
        const on = value === id;
        return (
          <button key={id} type="button" role="radio" aria-checked={on} onClick={() => onChange(id)}
            className={cn("flex items-center gap-3 rounded-xl border p-3 text-left transition-colors", on ? "border-[var(--a1z-accent)] bg-[var(--a1z-surface-2)]" : "border-[var(--a1z-line)] hover:border-[var(--a1z-muted)]")}>
            <Swatch vlt={line.color === "Blue" ? 45 : 30} blue={line.color === "Blue"} />
            <span>
              <span className="block text-sm font-semibold">{line.color} <span className="font-normal text-[var(--a1z-muted)]">· XPEL {line.name}</span></span>
              <span className="block text-xs text-[var(--a1z-muted)]">{line.note}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Shade picker for one group of windows. Shows each shade's light and heat numbers from XPEL's spec sheet.
 * For the front door windows it flags shades darker than Arizona allows without a medical exemption.
 */
export function ShadePicker({ id, label, line, value, onChange, front }: { id: string; label: string; line: XpelLineId; value: number | null; onChange: (shade: number | null) => void; front?: boolean }) {
  const info = value === null ? null : shadeInfo(line, value);
  const blue = xpelLines[line].color === "Blue";
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {xpelLines[line].shades.map(([shade, vlt, tser]) => {
          const on = value === shade;
          return (
            <button key={shade} id={`${id}-${shade}`} type="button" role="radio" aria-checked={on} onClick={() => onChange(shade)}
              aria-label={`${shade}% shade: ${vlt}% of light through, ${tser}% of heat rejected`}
              className={cn("flex w-[88px] flex-col items-center gap-1.5 rounded-xl border p-2 transition-colors", on ? "border-[var(--a1z-accent)] bg-[var(--a1z-surface-2)]" : "border-[var(--a1z-line)] hover:border-[var(--a1z-muted)]")}>
              <Swatch vlt={vlt} blue={blue} />
              <span className="text-sm font-bold">{shade}%</span>
            </button>
          );
        })}
        <button type="button" role="radio" aria-checked={value === null} onClick={() => onChange(null)}
          className={cn("flex w-[88px] flex-col items-center justify-center rounded-xl border p-2 text-center text-xs font-semibold transition-colors", value === null ? "border-[var(--a1z-accent)] bg-[var(--a1z-surface-2)]" : "border-[var(--a1z-line)] hover:border-[var(--a1z-muted)]")}>
          Help me choose
        </button>
      </div>
      <p className="mt-2 text-sm text-[var(--a1z-muted)]" aria-live="polite">
        {info
          ? <>Lets through <strong className="text-[var(--a1z-text)]">{info.vlt}%</strong> of light · rejects <strong className="text-[var(--a1z-text)]">{info.tser}%</strong> of solar heat · {info.ir}% infrared · 99% UV</>
          : "Lower numbers are darker. We'll help you pick."}
      </p>
      {front && info && info.vlt < AZ_FRONT_MIN_VLT && (
        <p role="note" className="mt-2 rounded-lg border border-[var(--a1z-accent)] px-3 py-2 text-sm">
          Arizona allows front side window film that lets through about 33% of light (ARS 28-959.01). Darker front windows need a medical exemption. We&apos;ll go over this with you.
        </p>
      )}
    </fieldset>
  );
}

export const xpelSourceNote = `Light and heat numbers: ${XPEL_SOURCE}, measured on 3 mm glass.`;
