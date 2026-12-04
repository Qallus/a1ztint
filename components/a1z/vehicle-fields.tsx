"use client";

// Vehicle year, make and model, plus the film tier for automotive tint. Used by the homepage quote form and /book.
import { filmTiers } from "@/lib/services/catalog.mjs";
import { FieldError } from "./fields";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import type { VehicleField, VehicleValues } from "./request-rules";

// Radix Select items can't have an empty value, so "help me choose" uses this one and is sent as "".
const HELP = "help";

export function VehicleFields({
  idPrefix,
  values,
  onChange,
  errors,
  required,
  showTier,
}: {
  idPrefix: string;
  values: VehicleValues;
  onChange: (patch: Partial<VehicleValues>) => void;
  errors: Partial<Record<VehicleField, string>>;
  required: boolean;
  showTier: boolean;
}) {
  const mark = required ? " *" : "";
  const input = (field: VehicleField, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`${idPrefix}-${field}`} className="mb-1.5 block text-sm font-semibold">
        {label}{mark}{!required && <span className="font-normal text-[var(--a1z-muted)]"> (optional)</span>}
      </label>
      <Input
        id={`${idPrefix}-${field}`}
        name={field}
        value={values[field]}
        required={required}
        onChange={(e) => onChange({ [field]: e.target.value })}
        aria-invalid={errors[field] ? true : undefined}
        aria-describedby={errors[field] ? `${idPrefix}-${field}-error` : undefined}
        {...props}
      />
      <FieldError id={`${idPrefix}-${field}-error`} message={errors[field]} />
    </div>
  );

  return (
    <>
      <div className="grid gap-5 sm:col-span-2 sm:grid-cols-3">
        {input("vehicleYear", "Year", { inputMode: "numeric", maxLength: 4, placeholder: "2022", autoComplete: "off" })}
        {input("vehicleMake", "Make", { maxLength: 40, placeholder: "Toyota", autoComplete: "off" })}
        {input("vehicleModel", "Model", { maxLength: 60, placeholder: "Tacoma", autoComplete: "off" })}
      </div>
      {showTier && (
        <div className="sm:col-span-2">
          <label htmlFor={`${idPrefix}-filmTier`} className="mb-1.5 block text-sm font-semibold">
            Film tier <span className="font-normal text-[var(--a1z-muted)]">(optional)</span>
          </label>
          <Select value={values.filmTier || HELP} onValueChange={(value) => onChange({ filmTier: value === HELP ? "" : value })}>
            <SelectTrigger id={`${idPrefix}-filmTier`}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={HELP}>Not sure. Help me choose</SelectItem>
              {filmTiers.map((tier) => <SelectItem key={tier.id} value={tier.id}>{tier.name} ({tier.level})</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  );
}
