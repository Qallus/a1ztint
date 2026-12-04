// Contact-detail checks shared by the homepage quote form and /book. The server checks again.
export const MESSAGE_MAX = 1000;
export type ContactField = "firstName" | "lastName" | "phone" | "email" | "message";

export function contactErrors(value: (field: ContactField) => string): Partial<Record<ContactField, string>> {
  const errors: Partial<Record<ContactField, string>> = {};
  if (!value("firstName")) errors.firstName = "Please enter your first name.";
  if (!value("lastName")) errors.lastName = "Please enter your last name.";

  const digits = value("phone").replace(/\D/g, "");
  const phone = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (!phone) errors.phone = "Please enter a phone number so we can call or text you.";
  else if (phone.length !== 10) errors.phone = "Please enter a 10-digit phone number.";

  const email = value("email");
  if (!email) errors.email = "Please enter your email.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Please enter a valid email address.";

  if (value("message").length > MESSAGE_MAX) errors.message = `Please keep your message under ${MESSAGE_MAX} characters.`;
  return errors;
}

// Vehicle details: required for automotive tint, optional when "Not sure yet" is chosen for a car, truck or SUV.
export type VehicleField = "vehicleYear" | "vehicleMake" | "vehicleModel";
export type VehicleValues = Record<VehicleField | "filmTier", string>;
export const emptyVehicle: VehicleValues = { filmTier: "", vehicleYear: "", vehicleMake: "", vehicleModel: "" };

export function vehicleErrors(values: VehicleValues, required: boolean, now = new Date()): Partial<Record<VehicleField, string>> {
  const errors: Partial<Record<VehicleField, string>> = {};
  const year = values.vehicleYear.trim(), latest = now.getFullYear() + 2;
  if (!year) { if (required) errors.vehicleYear = "Please enter the vehicle year."; }
  else if (!/^\d{4}$/.test(year) || Number(year) < 1950 || Number(year) > latest) errors.vehicleYear = `Please enter a year between 1950 and ${latest}.`;
  if (required && !values.vehicleMake.trim()) errors.vehicleMake = "Please enter the make, like Toyota.";
  if (required && !values.vehicleModel.trim()) errors.vehicleModel = "Please enter the model, like Tacoma.";
  return errors;
}
