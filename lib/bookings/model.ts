// Booking rules shared by the public booking API, the customer portal and /admin/bookings.
// Pure functions: no storage or provider access, so they are unit tested directly.
import {OperationError} from '@/lib/operations/engine.mjs';
import {appointmentBySlug, BOOKING_TIMEZONE, type AppointmentOption} from '@/lib/bookings/catalog';
import {MAX_DAYS_AHEAD as PUBLIC_DAYS_AHEAD, slotProblem, slotStart} from '@/lib/bookings/hours';
import {business, locations} from '@/lib/business/profile';
import {addonById, filmTiers, productOptions, productOptionsText, services, unsure, type ProductOptions} from '@/lib/services/catalog.mjs';
import type {TintDetails} from '@/lib/operations/types';

export const BOOKING_STATUSES = ['pending', 'confirmed', 'rescheduled', 'canceled', 'completed', 'no_show', 'follow_up_needed', 'awaiting_payment', 'awaiting_deposit', 'awaiting_customer_info', 'awaiting_approval'] as const;
export type BookingStatus = typeof BOOKING_STATUSES[number];
export type BookingHistory = {at: string; actor: 'customer' | 'staff'; action: string; detail: string};
export type Booking = {
  id: string; appointment_type: string; title: string; location_type: string; start_time: string; end_time: string; timezone: string; status: BookingStatus;
  customer_first_name: string; customer_last_name: string; customer_email: string; customer_phone: string; company_name: string; customer_notes: string;
  internal_notes: string; assigned_staff_id: string | null; source: 'public_booking' | 'portal' | 'dashboard'; history: BookingHistory[]; revision: number; created_at: string; updated_at: string;
  // A1Z request details, stored as their own columns.
  location_id: string; service_id: string; property_type: string; film_tier: string | null; vehicle_year: number | null; vehicle_make: string; vehicle_model: string;
  // Optional extras (automotive only) and whether the customer wants to pay a deposit. No payment is taken by the app.
  addons: string[]; deposit_requested: boolean;
  // Which vehicle windows, or the window sizes and heights for a home or business. Null when not given.
  product_options: ProductOptions | null;
};
export type CustomerBooking = Omit<Booking, 'internal_notes' | 'assigned_staff_id' | 'history'> & {minutes: number; location: string; can_change: boolean};

export const MAX_DAYS_AHEAD = PUBLIC_DAYS_AHEAD;
/** Staff can log or plan appointments further out than customers can request them. */
export const STAFF_DAYS_AHEAD = 365;
export const PAST_DAYS_ALLOWED = 365;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Statuses that no longer hold their time slot. */
export const CLOSED_STATUSES: readonly BookingStatus[] = ['canceled', 'completed', 'no_show'];
const HISTORY_LIMIT = 100;
export const SLOT_TAKEN_MESSAGE = 'That time was just taken at this location. Please choose another time.';

function text(value: unknown, max: number, label: string) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new OperationError(`Invalid ${label.toLowerCase()}.`, 400);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new OperationError(`${label} is too long.`, 400);
  return trimmed;
}
function appointment(slug: unknown): AppointmentOption {
  const found = typeof slug === 'string' ? appointmentBySlug(slug) : undefined;
  if (!found) throw new OperationError('Choose an appointment type.', 400);
  return found;
}
const withHistory = (history: BookingHistory[], entry: BookingHistory) => [...history, entry].slice(-HISTORY_LIMIT);

// ── Request details: location, service, film tier and vehicle ───────────────────

export const SERVICE_IDS: string[] = [...services.map(service => service.id), unsure.id];
const VEHICLE_TYPES = services.find(service => service.id === 'automotive')?.propertyTypes ?? [];
export const locationById = (id: string) => locations.find(location => location.id === id);
export const serviceName = (id: string) => id === unsure.id ? unsure.name : services.find(service => service.id === id)?.name ?? id;
export const filmTierName = (id: string | null) => (id && filmTiers.find(tier => tier.id === id)?.name) || '';
export const vehicleText = (b: Pick<Booking, 'vehicle_year' | 'vehicle_make' | 'vehicle_model'>) => [b.vehicle_year, b.vehicle_make, b.vehicle_model].filter(Boolean).join(' ');

type Details = Pick<Booking, 'location_id' | 'service_id' | 'property_type' | 'film_tier' | 'vehicle_year' | 'vehicle_make' | 'vehicle_model' | 'addons' | 'deposit_requested' | 'product_options'> & {appointment: AppointmentOption};
export const addonNames = (ids: readonly string[] | null | undefined) => (ids ?? []).map(id => addonById(id)?.name ?? id).join(', ');
/**
 * Validates the request details sent by a form. Vehicle year, make and model are required for automotive tint
 * when `vehicleRequired` is set (public forms); staff can leave them blank.
 */
export function requestDetails(body: Record<string, unknown>, {vehicleRequired}: {vehicleRequired: boolean}, now = Date.now()): Details {
  const locationId = text(body.locationId, 40, 'Location');
  if (!locationById(locationId)) throw new OperationError('Choose a location.', 400);
  const serviceId = text(body.serviceId, 40, 'Service');
  if (!SERVICE_IDS.includes(serviceId)) throw new OperationError('Choose a service.', 400);
  const service = services.find(item => item.id === serviceId);
  const type = appointment(service ? service.booking.slug : unsure.booking.slug);
  const propertyType = text(body.propertyType, 60, 'Vehicle or property');
  const allowed = [...(service ? service.propertyTypes : services.flatMap(item => item.propertyTypes)), 'Other'];
  if (!allowed.includes(propertyType)) throw new OperationError("Choose what we're tinting.", 400);

  const automotive = serviceId === 'automotive';
  const tier = text(body.filmTier, 40, 'Film tier');
  if (tier && (!automotive || !filmTiers.some(item => item.id === tier))) throw new OperationError('Choose a film tier.', 400);

  // Vehicle details belong to automotive requests, or to "Not sure yet" when the customer picked a vehicle.
  const hasVehicle = automotive || VEHICLE_TYPES.includes(propertyType);
  const rawYear = body.vehicleYear === undefined || body.vehicleYear === null ? '' : String(body.vehicleYear).trim();
  const make = hasVehicle ? text(body.vehicleMake, 40, 'Vehicle make') : '';
  const model = hasVehicle ? text(body.vehicleModel, 60, 'Vehicle model') : '';
  let year: number | null = null;
  if (hasVehicle && rawYear) {
    const latest = new Date(now).getUTCFullYear() + 2;
    if (!/^\d{4}$/.test(rawYear) || Number(rawYear) < 1950 || Number(rawYear) > latest) throw new OperationError(`Enter a vehicle year between 1950 and ${latest}.`, 400);
    year = Number(rawYear);
  }
  if (automotive && vehicleRequired && (!year || !make || !model)) throw new OperationError('Enter the vehicle year, make and model.', 400);
  // Add-ons: known ids only, automotive tint only, no repeats.
  const rawAddons = body.addons === undefined || body.addons === null ? [] : body.addons;
  if (!Array.isArray(rawAddons) || rawAddons.length > 10 || rawAddons.some(id => typeof id !== 'string' || !addonById(id))) throw new OperationError('Choose add-ons from the list.', 400);
  if (rawAddons.length && !automotive) throw new OperationError('Add-ons are for automotive tint.', 400);
  const deposit = body.depositRequested === undefined || body.depositRequested === null ? false : body.depositRequested;
  if (typeof deposit !== 'boolean') throw new OperationError('Invalid deposit choice.', 400);
  let options: ProductOptions | null;
  try {
    options = productOptions(body.productOptions, {vehicle: hasVehicle, tier: tier || null, vehicleType: propertyType});
  } catch (error) {
    throw new OperationError(error instanceof Error ? error.message : 'Invalid window details.', 400);
  }
  return {appointment: type, location_id: locationId, service_id: serviceId, property_type: propertyType, film_tier: tier || null, vehicle_year: year, vehicle_make: make, vehicle_model: model, addons: [...new Set(rawAddons as string[])], deposit_requested: deposit, product_options: options};
}

/** Short, readable summary of the request details for the dashboard, leads and emails. */
export function requestSummary(b: Pick<Booking, 'location_id' | 'service_id' | 'property_type' | 'film_tier' | 'vehicle_year' | 'vehicle_make' | 'vehicle_model'> & Partial<Pick<Booking, 'addons' | 'deposit_requested' | 'product_options'>>) {
  return [
    ['Location', locationById(b.location_id)?.name ?? b.location_id],
    ['Service', serviceName(b.service_id)],
    ['Vehicle or property', b.property_type],
    ['Vehicle', vehicleText(b)],
    ['Film tier', filmTierName(b.film_tier) || (b.service_id === 'automotive' ? 'Help me choose' : '')],
    ['Windows', productOptionsText(b.product_options)],
    ['Add-ons', addonNames(b.addons)],
    ['Deposit', b.deposit_requested ? 'Wants to pay a deposit (not collected yet)' : ''],
  ].filter(([, value]) => value) as [string, string][];
}

// ── Times ────────────────────────────────────────────────────────────────────────

/** Converts a picked Arizona date and start time into a validated UTC window, using the public booking hours. */
export function bookingWindow(date: unknown, time: unknown, minutes: number, now = Date.now()) {
  if (typeof date !== 'string' || typeof time !== 'string') throw new OperationError('Choose a date and time.', 400);
  const problem = slotProblem(date, time, now);
  if (problem) throw new OperationError(problem, 400);
  const start = slotStart(date, time);
  return {start_time: start.toISOString(), end_time: new Date(start.getTime() + minutes * 60000).toISOString()};
}

/** True when two bookings would hold the same location at overlapping times. */
const holdsSlot = (b: Pick<Booking, 'status'>) => !CLOSED_STATUSES.includes(b.status);
export function findConflict<T extends Pick<Booking, 'id' | 'status' | 'location_id' | 'start_time' | 'end_time'>>(existing: T[], candidate: T): T | undefined {
  if (!holdsSlot(candidate)) return undefined;
  const start = Date.parse(candidate.start_time), end = Date.parse(candidate.end_time);
  return existing.find(item => item.id !== candidate.id && holdsSlot(item) && item.location_id === candidate.location_id && Date.parse(item.start_time) < end && Date.parse(item.end_time) > start);
}

function contactDetails(body: Record<string, unknown>, {lastRequired, phoneRequired}: {lastRequired: boolean; phoneRequired: boolean}) {
  const first = text(body.firstName, 75, 'First name'), last = text(body.lastName, 75, 'Last name');
  if (!first || (lastRequired && !last)) throw new OperationError(lastRequired ? 'Enter your first and last name.' : 'Enter the customer first name.', 400);
  const email = text(body.email, 254, 'Email').toLowerCase();
  if (!EMAIL.test(email)) throw new OperationError('Enter a valid email address.', 400);
  const phone = text(body.phone, 40, 'Phone');
  if (phoneRequired && phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length !== 10) throw new OperationError('Enter a 10-digit phone number.', 400);
  if (phone && !/^\+?[\d ().-]{7,40}$/.test(phone)) throw new OperationError('Enter a valid phone number.', 400);
  return {first, last, email, phone};
}

/** A request from the website (homepage quote form or /book). Status starts as pending until the team confirms. */
export function newPublicBooking(body: Record<string, unknown>, now = Date.now()): Booking {
  const id = typeof body.id === 'string' && UUID.test(body.id) ? body.id.toLowerCase() : '';
  if (!id) throw new OperationError('Invalid booking request.', 400);
  // Website requests need a first name, email and phone. The last name is optional, to make sending one easier.
  const person = contactDetails(body, {lastRequired: false, phoneRequired: true});
  const {appointment: type, ...details} = requestDetails(body, {vehicleRequired: true}, now);
  const at = new Date(now).toISOString();
  return {
    id, appointment_type: type.slug, title: type.name, location_type: type.locationType, ...bookingWindow(body.date, body.time, type.minutes, now), timezone: BOOKING_TIMEZONE, status: 'pending',
    customer_first_name: person.first, customer_last_name: person.last, customer_email: person.email, customer_phone: person.phone, company_name: '', customer_notes: text(body.message, 1000, 'Message'),
    internal_notes: '', assigned_staff_id: null, source: 'public_booking', ...details,
    history: [{at, actor: 'customer', action: 'booked', detail: `${type.name} requested from the website`}], revision: 0, created_at: at, updated_at: at,
  };
}

// ── Manual booking from the dashboard ───────────────────────────────────────────
// Staff are not limited to the public hours: they can log an appointment at any time in five-minute steps,
// including one already held (up to a year back) so the record matches reality. The no-double-booking rule still applies.
export function staffBookingWindow(date: unknown, time: unknown, minutes: number, now = Date.now()) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new OperationError('Choose a valid date.', 400);
  if (typeof time !== 'string' || !/^\d{2}:\d{2}$/.test(time)) throw new OperationError('Choose a valid time.', 400);
  const [hours, mins] = time.split(':').map(Number);
  if (hours > 23 || mins > 59 || mins % 5 !== 0) throw new OperationError('Choose a time in five-minute steps.', 400);
  const start = slotStart(date, time);
  if (Number.isNaN(start.getTime()) || new Intl.DateTimeFormat('en-CA', {timeZone: BOOKING_TIMEZONE}).format(start) !== date) throw new OperationError('Choose a valid date.', 400);
  if (start.getTime() < now - PAST_DAYS_ALLOWED * 86400000) throw new OperationError('Choose a date within the last year.', 400);
  if (start.getTime() > now + STAFF_DAYS_AHEAD * 86400000) throw new OperationError(`Appointments can be booked up to ${STAFF_DAYS_AHEAD} days ahead.`, 400);
  return {start_time: start.toISOString(), end_time: new Date(start.getTime() + minutes * 60000).toISOString()};
}

/** A booking created by staff in the dashboard. No email is sent; the customer is not notified from here. */
export function newStaffBooking(body: Record<string, unknown>, members: {id: string; role: string}[], actorName: string, now = Date.now()): Booking {
  const person = contactDetails(body, {lastRequired: false, phoneRequired: false});
  const {appointment: type, ...details} = requestDetails(body, {vehicleRequired: false}, now);
  const status = body.status === undefined || body.status === '' ? 'confirmed' : String(body.status);
  if (!(BOOKING_STATUSES as readonly string[]).includes(status)) throw new OperationError('Invalid appointment status.', 400);
  const assigned = body.assigned_staff_id === null || body.assigned_staff_id === undefined || body.assigned_staff_id === '' ? null : String(body.assigned_staff_id);
  if (assigned && !members.some(member => member.id === assigned && member.role !== 'viewer')) throw new OperationError('Assign an active staff member.', 400);
  const at = new Date(now).toISOString();
  return {
    id: crypto.randomUUID(), appointment_type: type.slug, title: type.name, location_type: type.locationType,
    ...staffBookingWindow(body.date, body.time, type.minutes, now), timezone: BOOKING_TIMEZONE, status: status as BookingStatus,
    customer_first_name: person.first, customer_last_name: person.last, customer_email: person.email, customer_phone: person.phone,
    company_name: text(body.company, 200, 'Company'), customer_notes: text(body.message, 3000, 'Message'),
    internal_notes: text(body.internal_notes, 5000, 'Internal notes'), assigned_staff_id: assigned, source: 'dashboard', ...details,
    history: [{at, actor: 'staff', action: 'booked', detail: `${actorName}: booked manually`}], revision: 0, created_at: at, updated_at: at,
  };
}

export const customerCanChange = (booking: Booking, now = Date.now()) => !CLOSED_STATUSES.includes(booking.status) && Date.parse(booking.start_time) > now;

/** Customer changes take effect immediately: cancel, or move to a new weekday time at the same location and service. */
export function customerChange(booking: Booking, body: Record<string, unknown>, now = Date.now()): Booking {
  if (body.revision !== booking.revision) throw new OperationError('This appointment changed. Reload before trying again.', 409);
  if (!customerCanChange(booking, now)) throw new OperationError('This appointment can no longer be changed online. Please contact us.', 409);
  const at = new Date(now).toISOString();
  if (body.action === 'cancel') return {...booking, status: 'canceled', revision: booking.revision + 1, updated_at: at, history: withHistory(booking.history, {at, actor: 'customer', action: 'canceled', detail: 'Canceled by customer'})};
  if (body.action !== 'reschedule') throw new OperationError('Unsupported change.', 400);
  const minutes = Math.round((Date.parse(booking.end_time) - Date.parse(booking.start_time)) / 60000);
  const slot = bookingWindow(body.date, body.time, minutes, now);
  if (slot.start_time === booking.start_time) throw new OperationError('Choose a different date or time.', 400);
  return {
    ...booking, ...slot, status: 'rescheduled', revision: booking.revision + 1, updated_at: at,
    history: withHistory(booking.history, {at, actor: 'customer', action: 'rescheduled', detail: `${booking.title} moved from ${booking.start_time} to ${slot.start_time}`}),
  };
}

/** Staff edits from /admin/bookings. Returns the same object when nothing changed. */
export function staffUpdate(booking: Booking, body: Record<string, unknown>, members: {id: string; role: string}[], actorName: string, now = Date.now()): Booking {
  if (body.revision !== booking.revision) throw new OperationError('This appointment changed. Reload before saving again.', 409);
  if (body.related_order_id || body.related_job_id) throw new OperationError('Orders and production jobs are not connected to bookings yet.', 400);
  const status = String(body.status);
  if (!(BOOKING_STATUSES as readonly string[]).includes(status)) throw new OperationError('Invalid appointment status.', 400);
  const internalNotes = text(body.internal_notes, 5000, 'Internal notes');
  const assigned = body.assigned_staff_id === null || body.assigned_staff_id === undefined || body.assigned_staff_id === '' ? null : String(body.assigned_staff_id);
  if (assigned && !members.some(member => member.id === assigned && member.role !== 'viewer')) throw new OperationError('Assign an active staff member.', 400);
  const changes = [booking.status !== status && `status ${booking.status} → ${status}`, booking.assigned_staff_id !== assigned && 'assignment changed', booking.internal_notes !== internalNotes && 'internal notes updated'].filter(Boolean) as string[];
  if (!changes.length) return booking;
  const at = new Date(now).toISOString();
  return {...booking, status: status as BookingStatus, internal_notes: internalNotes, assigned_staff_id: assigned, revision: booking.revision + 1, updated_at: at, history: withHistory(booking.history, {at, actor: 'staff', action: 'updated', detail: `${actorName}: ${changes.join(', ')}`})};
}

/** Appointment fields copied onto a lead when a booking is linked to Leads or Pipeline. */
export type OperationsBooking = {id: string; title: string; startTime: string; endTime: string; status: string; location: string; firstName: string; lastName: string; email: string; phone: string; company: string; notes: string; createdAt: string; details: string; tint: TintDetails};
export type BookingLike = {id: string; title: string; start_time: string; end_time: string; status: string; location_type: string; customer_first_name: string | null; customer_last_name: string | null; customer_email: string | null; customer_phone: string | null; company_name: string | null; customer_notes: string | null; created_at?: string}
  & Partial<Pick<Booking, 'location_id' | 'service_id' | 'property_type' | 'film_tier' | 'vehicle_year' | 'vehicle_make' | 'vehicle_model' | 'addons' | 'deposit_requested' | 'product_options'>>;
export function operationsBooking(booking: BookingLike): OperationsBooking {
  const details = booking.location_id ? requestSummary({location_id: booking.location_id, service_id: booking.service_id || '', property_type: booking.property_type || '', film_tier: booking.film_tier ?? null, vehicle_year: booking.vehicle_year ?? null, vehicle_make: booking.vehicle_make || '', vehicle_model: booking.vehicle_model || '', addons: booking.addons ?? [], deposit_requested: booking.deposit_requested ?? false, product_options: booking.product_options ?? null}) : [];
  return {
    id: booking.id, title: booking.title, startTime: booking.start_time, endTime: booking.end_time, status: booking.status,
    location: booking.location_id ? locationById(booking.location_id)?.name ?? booking.location_id : human(booking.location_type),
    firstName: booking.customer_first_name || '', lastName: booking.customer_last_name || '', email: booking.customer_email || '', phone: booking.customer_phone || '',
    company: booking.company_name || '', notes: booking.customer_notes || '', createdAt: booking.created_at || '',
    details: details.map(([label, value]) => `${label}: ${value}`).join(' · '),
    tint: {locationId: booking.location_id || '', serviceId: booking.service_id || '', filmTier: booking.film_tier || '', vehicleYear: booking.vehicle_year ? String(booking.vehicle_year) : '', vehicleMake: booking.vehicle_make || '', vehicleModel: booking.vehicle_model || ''},
  };
}

/** Shop name and address shown to the customer. */
export function shopLine(locationId: string) {
  const shop = locationById(locationId);
  return shop ? `A1Z Tint ${shop.name}, ${shop.address.street}, ${shop.address.city}` : 'Location confirmed by the team';
}

/** What a signed-in customer may see: no internal notes, staff assignment or history. */
export function customerView(booking: Booking, now = Date.now()): CustomerBooking {
  const {internal_notes: _notes, assigned_staff_id: _assigned, history: _history, ...visible} = booking;
  void _notes; void _assigned; void _history;
  return {...visible, minutes: Math.round((Date.parse(booking.end_time) - Date.parse(booking.start_time)) / 60000), location: shopLine(booking.location_id), can_change: customerCanChange(booking, now)};
}

// ── Email content ────────────────────────────────────────────────────────────────

export const human = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
export function formatWhen(iso: string) {
  const date = new Date(iso);
  return {
    date: new Intl.DateTimeFormat('en-US', {timeZone: BOOKING_TIMEZONE, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'}).format(date),
    time: new Intl.DateTimeFormat('en-US', {timeZone: BOOKING_TIMEZONE, hour: 'numeric', minute: '2-digit'}).format(date),
  };
}
/** Merge tag values available to booking email templates. */
export function bookingVariables(booking: Booking, origin: string): Record<string, string> {
  const start = formatWhen(booking.start_time), view = customerView(booking);
  return {
    first_name: booking.customer_first_name, last_name: booking.customer_last_name, full_name: `${booking.customer_first_name} ${booking.customer_last_name}`.trim(),
    email: booking.customer_email, phone: booking.customer_phone || 'Not provided', company: booking.company_name || 'Not provided', notes: booking.customer_notes || 'None',
    appointment_type: booking.title, date: start.date, time: start.time, end_time: formatWhen(booking.end_time).time, duration: `${view.minutes} minutes`, location: view.location,
    service: serviceName(booking.service_id), property_type: booking.property_type || 'Not provided', vehicle: vehicleText(booking) || 'Not provided',
    film_tier: filmTierName(booking.film_tier) || (booking.service_id === 'automotive' ? 'Help me choose' : 'Not applicable'), shop: locationById(booking.location_id)?.name ?? 'To be confirmed',
    windows: productOptionsText(booking.product_options) || 'Not given', addons: addonNames(booking.addons) || 'None', deposit: booking.deposit_requested ? 'Yes, wants to pay a deposit (not collected yet)' : 'No',
    timezone: 'Arizona time', status: human(booking.status), reference: booking.id.slice(0, 8).toUpperCase(),
    manage_url: `${origin}/portal/bookings`, book_url: `${origin}/book`, admin_url: `${origin}/admin/bookings`,
  };
}
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]!);
/** Replaces {{merge_tags}} in template HTML; values are HTML-escaped, unknown tags are left visible. */
export const fillTemplate = (template: string, vars: Record<string, string>) => template.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (tag, key: string) => key in vars ? escapeHtml(vars[key]) : tag);
/** Replaces merge tags in plain text (subject, preview line). */
export const fillText = (template: string, vars: Record<string, string>) => template.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (tag, key: string) => key in vars ? vars[key] : tag).replace(/[\r\n]+/g, ' ').trim();

const BUTTON_PARAGRAPH = /<p>\s*<a href="([^"]+)">([\s\S]*?)<\/a>\s*<\/p>/g;
/**
 * Wraps sanitized template HTML in the A1Z Tint email layout. Stored templates cannot hold inline styles, so styles
 * are applied here; a paragraph containing only a link becomes the call-to-action button.
 */
export function emailHtml({bodyHtml, preheader, origin}: {bodyHtml: string; preheader: string; origin: string}) {
  const buttons: string[] = [];
  let html = bodyHtml.replace(BUTTON_PARAGRAPH, (_match, href: string, label: string) => {
    buttons.push(`<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 22px"><tr><td style="border-radius:10px;background:#d40000"><a href="${href}" style="display:inline-block;padding:14px 26px;border-radius:10px;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none">${label}</a></td></tr></table>`);
    return `%%A1Z_BUTTON_${buttons.length - 1}%%`;
  });
  html = html
    .replace(/<h1>/g, '<h1 style="margin:0 0 14px;font-size:28px;line-height:1.2;font-weight:500;letter-spacing:-0.4px;color:#15171b">')
    .replace(/<h2>/g, '<h2 style="margin:26px 0 10px;font-size:18px;line-height:1.3;font-weight:600;color:#15171b">')
    .replace(/<p>/g, '<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#4f5662">')
    .replace(/<ul>/g, '<ul style="margin:6px 0 18px;padding:4px 18px;list-style:none;background:#f7f9fb;border:1px solid #c9ced8;border-radius:12px">')
    .replace(/<li>/g, '<li style="padding:9px 0;font-size:14px;line-height:1.5;color:#15171b;border-bottom:1px solid #eef1f5">')
    .replace(/<strong>/g, '<strong style="color:#15171b;font-weight:600">')
    .replace(/<hr\s*\/?>/g, '<hr style="border:0;border-top:1px solid #c9ced8;margin:24px 0"/>')
    .replace(/<a href="/g, '<a style="color:#b00000;text-decoration:underline" href="')
    .replace(/%%A1Z_BUTTON_(\d+)%%/g, (_match, index: string) => buttons[Number(index)]);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${escapeHtml(business.name)}</title></head>`
    + `<body style="margin:0;padding:0;background:#f7f9fb;font-family:Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased">`
    + `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preheader)}</div>`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f9fb"><tr><td align="center" style="padding:32px 14px">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">`
    + `<tr><td style="background:#ffffff;border-radius:16px 16px 0 0;padding:24px 32px;border-bottom:1px solid #eef1f5"><a href="${origin}" style="text-decoration:none"><img src="${origin}/brand/a1z_logo_light_email.png" alt="${escapeHtml(business.name)}" width="180" height="32" style="display:block;border:0;width:180px;height:auto;color:#15171b;font-size:22px;font-weight:700"/></a></td></tr>`
    + `<tr><td style="background:#ffffff;padding:30px 32px 24px;border-radius:0 0 16px 16px">${html}</td></tr>`
    + `<tr><td style="padding:22px 24px;text-align:center;font-size:12px;line-height:1.7;color:#4f5662">${emailFooter(origin)}<br/>You are receiving this email because an appointment was requested with this address.</td></tr>`
    + `</table></td></tr></table></body></html>`;
}
/** Business name, shops and phone for the email footer. Placeholder values such as [EMAIL] are left out. */
function emailFooter(origin: string) {
  const shops = locations.map(shop => `${shop.name}: ${shop.address.street}, ${shop.address.city}`).map(escapeHtml).join('<br/>');
  const email = /^\[.*\]$/.test(business.email) ? '' : ` · <a href="mailto:${escapeHtml(business.email)}" style="color:#4f5662">${escapeHtml(business.email)}</a>`;
  return `${escapeHtml(business.name)}<br/>${shops}<br/><a href="${business.phone.href}" style="color:#4f5662">${business.phone.display}</a>${email} · <a href="${origin}" style="color:#4f5662">${escapeHtml(origin.replace(/^https?:\/\//, ''))}</a>`;
}
/** Plain-text alternative for email clients that do not render HTML. */
export function emailText(bodyHtml: string) {
  return bodyHtml
    .replace(/<a href="([^"]+)">([\s\S]*?)<\/a>/g, '$2: $1')
    .replace(/<li>/g, '- ').replace(/<br\s*\/?>/g, '\n').replace(/<\/(p|h1|h2|h3|li|ul|div)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n').trim();
}
