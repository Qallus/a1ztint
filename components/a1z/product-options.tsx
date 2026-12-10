"use client";

// Booking form "Product options" step.
// Vehicles: a top-down diagram to pick which windows get film. The windshield, sun strip and sunroof are add-ons.
// Homes and businesses: a list of windows with width, height, how many and how high up, with a running square footage.
import { useId } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";
import { PANE_LIMITS, paneSqFt, totalPaneSqFt, vehicleSqFt, vehicleWindows, windowAccess, type WindowAccessId } from "@/lib/services/catalog.mjs";
import { Input } from "./ui/input";

/** Add-ons that are glass on the diagram. Film removal stays a plain checkbox. */
export const DIAGRAM_ADDONS = [
  { id: "windshield", name: "Full windshield" },
  { id: "sun-strip", name: "Windshield sun strip" },
  { id: "sunroof", name: "Sunroof" },
];

// Shapes on a 200 x 400 drawing, front of the vehicle at the top. Each part is a list of paths (left and right sides).
const SHAPES: Record<string, string[]> = {
  "sun-strip": ["M52 92 L148 92 L146 101 L54 101 Z"],
  windshield: ["M54 104 L146 104 L136 144 L64 144 Z"],
  sunroof: ["M76 168 H124 V214 H76 Z"],
  "front-sides": ["M38 150 L56 146 L56 206 L38 208 Z", "M162 150 L144 146 L144 206 L162 208 Z"],
  "rear-sides": ["M38 214 L56 212 L56 262 L38 262 Z", "M162 214 L144 212 L144 262 L162 262 Z"],
  quarters: ["M38 268 L56 268 L56 292 L42 296 Z", "M162 268 L144 268 L144 292 L158 296 Z"],
  "back-glass": ["M62 300 L138 300 L146 334 L54 334 Z"],
};

function VehicleDiagram({ picked, onToggle, parts }: { picked: string[]; onToggle: (id: string) => void; parts: string[] }) {
  return (
    <svg viewBox="0 0 200 400" className="h-auto w-full max-w-[220px]" aria-hidden>
      {/* Body, mirrors and wheels */}
      <rect x="30" y="20" width="140" height="360" rx="58" fill="var(--a1z-surface-2)" stroke="var(--a1z-line)" strokeWidth="2" />
      <rect x="18" y="140" width="14" height="22" rx="5" fill="var(--a1z-surface-2)" stroke="var(--a1z-line)" strokeWidth="2" />
      <rect x="168" y="140" width="14" height="22" rx="5" fill="var(--a1z-surface-2)" stroke="var(--a1z-line)" strokeWidth="2" />
      {[[22, 70], [170, 70], [22, 300], [170, 300]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="8" height="40" rx="3" fill="var(--a1z-line)" />)}
      {/* Roof */}
      <rect x="60" y="146" width="80" height="150" rx="10" fill="var(--a1z-surface)" stroke="var(--a1z-line)" strokeWidth="1.5" />
      {/* Glass */}
      {parts.map((id) =>
        SHAPES[id]?.map((d) => (
          <path
            key={d}
            d={d}
            onClick={() => onToggle(id)}
            className="cursor-pointer transition-[fill,opacity] duration-150"
            fill={picked.includes(id) ? "var(--a1z-accent)" : "var(--a1z-bg)"}
            fillOpacity={picked.includes(id) ? 0.85 : 1}
            stroke={picked.includes(id) ? "var(--a1z-accent)" : "var(--a1z-muted)"}
            strokeWidth="1.5"
          />
        )),
      )}
      <text x="100" y="14" textAnchor="middle" fontSize="11" fill="var(--a1z-muted)">FRONT</text>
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
  const parts = [...vehicleWindows.map((item) => item.id), ...(showAddons ? DIAGRAM_ADDONS.map((addon) => addon.id) : [])];
  const picked = [...windows, ...addons.filter(isAddon)];
  const sqft = vehicleSqFt(vehicleType, picked);

  return (
    <div className="grid items-start gap-6 sm:grid-cols-[220px_minmax(0,1fr)]">
      <div className="flex justify-center rounded-xl border border-[var(--a1z-line)] p-4">
        <VehicleDiagram picked={picked} onToggle={onDiagram} parts={parts} />
      </div>
      <div className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Side and back windows</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {vehicleWindows.map((item) => (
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
