import 'server-only';
// Booking storage, the no-double-booking rule, lead linking and email notifications.
// Local development (demo mode) uses a file store under .local-data and never sends email. Live mode uses the
// A1Z Supabase service role. Booking emails are off unless A1Z_BOOKING_EMAILS=on AND the template is Active.
import {mkdir, open, readFile, rename, unlink, writeFile} from 'node:fs/promises';
import path from 'node:path';
import type {ContentItem} from '@/ctrlp/lib/admin/types';
import {readBlog} from '@/lib/blog/server';
import {OperationError} from '@/lib/operations/engine.mjs';
import {configured, mode, readState, writeState} from '@/lib/operations/server';
import {linkBookings, bookingOwner} from './link';
import type {BusyRange} from './hours';
import {photoMeta, type PhotoMeta, type StoredPhoto} from './photos';
import {isUuid} from '@/lib/operations/security.mjs';
import {bookingVariables, CLOSED_STATUSES, emailHtml, emailText, fillTemplate, fillText, findConflict, operationsBooking, SLOT_TAKEN_MESSAGE, type Booking} from './model';
import {BOOKING_TEMPLATE_SLUGS, bookingTemplates, type BookingEmailEvent, type BookingNotificationType} from './templates';

export type BookingNotification = {id: string; appointment_id: string; channel: 'email'; notification_type: BookingNotificationType; recipient: string; status: 'sent' | 'failed' | 'skipped'; error_message: string | null; created_at: string};
type LocalStore = {bookings: Booking[]; notifications: BookingNotification[]};
const COLUMNS = 'id,appointment_type,title,location_type,start_time,end_time,timezone,status,customer_first_name,customer_last_name,customer_email,customer_phone,company_name,customer_notes,internal_notes,assigned_staff_id,source,history,revision,created_at,updated_at,location_id,service_id,property_type,film_tier,vehicle_year,vehicle_make,vehicle_model,addons,deposit_requested,product_options';
export const DUPLICATE_MESSAGE = 'This booking was already received.';
const siteOrigin = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
const stale = () => new OperationError('This appointment changed. Reload before trying again.', 409);
const slotTaken = () => new OperationError(SLOT_TAKEN_MESSAGE, 409);

// ── Local development store ─────────────────────────────────────────────────────

const localFile = () => path.join(process.cwd(), '.local-data', 'bookings.json');
async function readLocal(): Promise<LocalStore> {
  try { return JSON.parse(await readFile(localFile(), 'utf8')); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return {bookings: [], notifications: []}; throw e; }
}
async function mutateLocal<T>(change: (store: LocalStore) => T): Promise<T> {
  await mkdir(path.dirname(localFile()), {recursive: true});
  let lock;
  // Requests that arrive together wait their turn (up to about a second), so the second one sees the first one's booking.
  for (let attempt = 0; !lock; attempt++) {
    try { lock = await open(localFile() + '.lock', 'wx'); }
    catch {
      if (attempt >= 40) throw new OperationError('Another booking is saving. Please try again.', 409);
      await new Promise(resolve => setTimeout(resolve, 25));
    }
  }
  try {
    const store = await readLocal();
    const result = change(store);
    store.notifications = store.notifications.slice(-2000);
    await writeFile(localFile() + '.tmp', JSON.stringify(store));
    await rename(localFile() + '.tmp', localFile());
    return result;
  } finally { await lock.close(); await unlink(localFile() + '.lock'); }
}

// ── A1Z Supabase store ──────────────────────────────────────────────────────────

function connection() {
  const org = process.env.LFX_OPERATIONS_ORG_ID;
  if (!configured() || !isUuid(org)) throw new OperationError('Booking storage is not configured. Please call or email us.', 503);
  const url = new URL(process.env.LFX_SUPABASE_URL!);
  if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:') throw new OperationError('Booking storage requires HTTPS.', 503);
  return {origin: url.origin, key: process.env.LFX_SUPABASE_SERVICE_ROLE_KEY!, org: org as string};
}
/** Scoped requests always filter by organization; inserts set org_id in the body instead. */
async function rest<T>(table: string, params: Record<string, string>, init: RequestInit = {}, scoped = true): Promise<T> {
  const c = connection();
  const search = new URLSearchParams(scoped ? {...params, org_id: `eq.${c.org}`} : params);
  const response = await fetch(`${c.origin}/rest/v1/${table}?${search}`, {
    ...init, cache: 'no-store', signal: AbortSignal.timeout(12000),
    headers: {apikey: c.key, Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...init.headers},
  });
  if (!response.ok) {
    // Postgres error codes: 23P01 = the no-double-booking rule (exclusion constraint), 23505 = the same id twice.
    const code = await response.json().then((body: {code?: string}) => body?.code, () => undefined);
    if (code === '23P01') throw slotTaken();
    if (code === '23505' || response.status === 409) throw new OperationError(DUPLICATE_MESSAGE, 409);
    throw new OperationError('Booking storage is unavailable. Please call or email us.', 503);
  }
  return response.status === 204 || response.status === 201 && init.headers && JSON.stringify(init.headers).includes('return=minimal') ? (undefined as T) : response.json();
}
const iso = (value: string) => new Date(value).toISOString();
const normalize = (row: Booking): Booking => ({...row, addons: Array.isArray(row.addons) ? row.addons : [], deposit_requested: row.deposit_requested === true, product_options: row.product_options && typeof row.product_options === 'object' ? row.product_options : null, start_time: iso(row.start_time), end_time: iso(row.end_time), created_at: iso(row.created_at), updated_at: iso(row.updated_at), revision: Number(row.revision), vehicle_year: row.vehicle_year === null || row.vehicle_year === undefined ? null : Number(row.vehicle_year), history: Array.isArray(row.history) ? row.history : []});

export async function createBooking(booking: Booking): Promise<Booking> {
  if (mode() === 'demo') return mutateLocal(store => {
    if (store.bookings.some(item => item.id === booking.id)) throw new OperationError(DUPLICATE_MESSAGE, 409);
    if (findConflict(store.bookings, booking)) throw slotTaken();
    if (store.bookings.length >= 2000) throw new OperationError('The local booking inbox is full.', 503);
    store.bookings.push(booking);
    return booking;
  });
  const rows = await rest<Booking[]>('lfx_bookings', {select: COLUMNS}, {method: 'POST', body: JSON.stringify({...booking, org_id: connection().org})}, false);
  return normalize(rows[0]);
}
export async function listBookings(): Promise<Booking[]> {
  if (mode() === 'demo') return (await readLocal()).bookings.slice().sort((a, b) => a.start_time.localeCompare(b.start_time));
  return (await rest<Booking[]>('lfx_bookings', {select: COLUMNS, order: 'start_time.asc', limit: '1000'})).map(normalize);
}
export async function bookingsForEmail(email: string): Promise<Booking[]> {
  const target = email.trim().toLowerCase();
  if (mode() === 'demo') return (await readLocal()).bookings.filter(item => item.customer_email === target).sort((a, b) => b.start_time.localeCompare(a.start_time));
  return (await rest<Booking[]>('lfx_bookings', {select: COLUMNS, customer_email: `eq.${target}`, order: 'start_time.desc', limit: '200'})).map(normalize);
}
export async function getBooking(id: string): Promise<Booking | null> {
  if (!isUuid(id)) return null;
  if (mode() === 'demo') return (await readLocal()).bookings.find(item => item.id === id) ?? null;
  const rows = await rest<Booking[]>('lfx_bookings', {select: COLUMNS, id: `eq.${id}`});
  return rows[0] ? normalize(rows[0]) : null;
}
/** Compare-and-swap save: fails with 409 if the stored revision moved on. */
export async function saveBooking(next: Booking, expectedRevision: number): Promise<Booking> {
  if (mode() === 'demo') return mutateLocal(store => {
    const index = store.bookings.findIndex(item => item.id === next.id);
    if (index < 0 || store.bookings[index].revision !== expectedRevision) throw stale();
    if (findConflict(store.bookings, next)) throw slotTaken();
    store.bookings[index] = next;
    return next;
  });
  const {id, created_at: _created, ...changes} = next;
  void _created;
  const rows = await rest<Booking[]>('lfx_bookings', {select: COLUMNS, id: `eq.${id}`, revision: `eq.${expectedRevision}`}, {method: 'PATCH', body: JSON.stringify(changes)});
  if (!rows.length) throw stale();
  return normalize(rows[0]);
}

/**
 * Times already held at one location between two instants, for the booking pickers. Returns times only: no names,
 * contact details or other customer data.
 */
export async function busyRanges(locationId: string, from: string, to: string): Promise<BusyRange[]> {
  const holds = (item: Pick<Booking, 'status'>) => !CLOSED_STATUSES.includes(item.status);
  if (mode() === 'demo') return (await readLocal()).bookings
    .filter(item => item.location_id === locationId && holds(item) && item.end_time > from && item.start_time < to)
    .map(item => ({start: item.start_time, end: item.end_time}));
  const rows = await rest<{start_time: string; end_time: string}[]>('lfx_bookings', {
    select: 'start_time,end_time', location_id: `eq.${locationId}`, status: `not.in.(${CLOSED_STATUSES.join(',')})`,
    and: `(end_time.gt.${from},start_time.lt.${to})`, order: 'start_time.asc', limit: '2000',
  });
  return rows.map(row => ({start: iso(row.start_time), end: iso(row.end_time)}));
}

/**
 * Live mode: adds a saved booking to the dashboard as a contact and lead, without duplicates. Retries if a team member
 * saves at the same moment. Never throws: the booking is already saved, and staff can still link it from Bookings.
 * Local demo mode keeps dashboard data in the browser, so the dashboard links bookings itself when it loads.
 */
export async function linkBookingToLead(booking: Booking): Promise<'linked' | 'skipped'> {
  if (mode() === 'demo' || !configured()) return 'skipped';
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const state = await readState();
      const actor = bookingOwner(state);
      if (!actor) return 'skipped';
      const result = linkBookings(state, [operationsBooking(booking)], actor);
      if (!result.linked) return 'skipped';
      await writeState(result.state, state.revision);
      return 'linked';
    } catch (e) {
      if (!(e instanceof OperationError && e.status === 409)) return 'skipped';
    }
  }
  return 'skipped';
}

// ── Booking photos (kept apart from the booking; staff only) ─────────────────────

const photoFile = (bookingId: string) => path.join(process.cwd(), '.local-data', 'booking-photos', `${bookingId}.json`);
/** Saves the photos sent with a new booking. Called once, right after the booking is saved. */
export async function saveBookingPhotos(bookingId: string, photos: StoredPhoto[]): Promise<void> {
  if (!photos.length) return;
  if (!isUuid(bookingId)) throw new OperationError('Invalid booking.', 400);
  if (mode() === 'demo') {
    await mkdir(path.dirname(photoFile(bookingId)), {recursive: true});
    await writeFile(photoFile(bookingId), JSON.stringify(photos), {flag: 'wx'});
    return;
  }
  await rest('lfx_booking_photos', {}, {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({org_id: connection().org, booking_id: bookingId, files: photos})}, false);
}
async function storedPhotos(bookingId: string): Promise<StoredPhoto[]> {
  if (!isUuid(bookingId)) return [];
  if (mode() === 'demo') {
    try { return JSON.parse(await readFile(photoFile(bookingId), 'utf8')); }
    catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
  }
  const rows = await rest<{files: StoredPhoto[]}[]>('lfx_booking_photos', {select: 'files', booking_id: `eq.${bookingId}`});
  return Array.isArray(rows[0]?.files) ? rows[0].files : [];
}
/** Names and sizes of a booking's photos, without the images. */
export async function listBookingPhotos(bookingId: string): Promise<PhotoMeta[]> { return (await storedPhotos(bookingId)).map(photoMeta); }
export async function getBookingPhoto(bookingId: string, photoId: string): Promise<StoredPhoto | null> { return (await storedPhotos(bookingId)).find(photo => photo.id === photoId) ?? null; }

type NotificationRow = Omit<BookingNotification, 'id' | 'appointment_id'> & {id: number | string; booking_id: string};
export async function listNotifications(limit = 50): Promise<BookingNotification[]> {
  if (mode() === 'demo') return (await readLocal()).notifications.slice(-limit).reverse();
  const rows = await rest<NotificationRow[]>('lfx_booking_notifications', {select: 'id,booking_id,channel,notification_type,recipient,status,error_message,created_at', order: 'created_at.desc', limit: String(limit)});
  return rows.map(({id, booking_id, ...row}) => ({...row, id: String(id), appointment_id: booking_id}));
}
async function recordNotification(entry: Omit<BookingNotification, 'id' | 'created_at'>) {
  if (mode() === 'demo') { await mutateLocal(store => { store.notifications.push({...entry, id: crypto.randomUUID(), created_at: new Date().toISOString()}); }); return; }
  const {appointment_id, ...row} = entry;
  await rest('lfx_booking_notifications', {}, {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({...row, booking_id: appointment_id, org_id: connection().org})}, false);
}

// ── Email notifications ─────────────────────────────────────────────────────────

const CUSTOMER_EMAIL: Record<BookingEmailEvent, {slug: string; type: BookingNotificationType; label: string}> = {
  booked: {slug: BOOKING_TEMPLATE_SLUGS.booked, type: 'confirmation', label: 'New booking'},
  rescheduled: {slug: BOOKING_TEMPLATE_SLUGS.rescheduled, type: 'updated', label: 'Booking rescheduled'},
  canceled: {slug: BOOKING_TEMPLATE_SLUGS.canceled, type: 'cancelled', label: 'Booking canceled'},
};
async function emailTemplates(): Promise<ContentItem[]> {
  try { return (await readBlog()).items.filter(item => item.content_type === 'email_template'); }
  catch { return bookingTemplates; }
}

/**
 * Emails the customer (and the team inbox when LFX_BOOKING_ALERT_EMAIL is set) using the editable templates.
 * Never throws: the booking is already saved, so every attempt is recorded as sent, failed or skipped instead.
 */
export async function notifyBooking(booking: Booking, event: BookingEmailEvent): Promise<{customer: BookingNotification['status']}> {
  const settings = CUSTOMER_EMAIL[event];
  const vars = {...bookingVariables(booking, siteOrigin()), event: settings.label};
  const templates = await emailTemplates();
  const customer = await deliver(booking, settings.type, settings.slug, booking.customer_email, vars, templates);
  const team = process.env.LFX_BOOKING_ALERT_EMAIL?.trim();
  if (team) await deliver(booking, 'team_alert', BOOKING_TEMPLATE_SLUGS.team, team, vars, templates);
  return {customer};
}
async function deliver(booking: Booking, type: BookingNotificationType, slug: string, to: string, vars: Record<string, string>, templates: ContentItem[]): Promise<BookingNotification['status']> {
  const template = templates.find(item => item.slug === slug) ?? bookingTemplates.find(item => item.slug === slug)!;
  let status: BookingNotification['status'] = 'skipped';
  let error: string | null = null;
  if (mode() === 'demo') error = 'Local demo: email not sent.';
  else if (process.env.A1Z_BOOKING_EMAILS !== 'on') error = 'Booking emails are off until the owner approves sending.';
  else if (template.status !== 'published') error = `Template "${template.title}" is not active.`;
  else if (!process.env.LFX_RESEND_API_KEY || !process.env.LFX_EMAIL_FROM) error = 'Email provider is not configured.';
  else {
    const body = fillTemplate(template.content, vars);
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(10000),
        headers: {Authorization: `Bearer ${process.env.LFX_RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `a1z-booking-${booking.id}-${type}-${booking.revision}`},
        body: JSON.stringify({
          from: process.env.LFX_EMAIL_FROM, to: [to], ...(process.env.LFX_EMAIL_REPLY_TO ? {reply_to: process.env.LFX_EMAIL_REPLY_TO} : {}),
          subject: fillText(template.subject || template.title, vars).slice(0, 200),
          html: emailHtml({bodyHtml: body, preheader: fillText(template.preheader || '', vars), origin: siteOrigin()}),
          text: emailText(body),
        }),
      });
      if (response.ok) status = 'sent';
      else { status = 'failed'; error = `Email provider returned HTTP ${response.status}.`; }
    } catch { status = 'failed'; error = 'Email provider could not be reached.'; }
  }
  try { await recordNotification({appointment_id: booking.id, channel: 'email', notification_type: type, recipient: to, status, error_message: error}); }
  catch { /* The booking is saved; a missing log entry must not fail the customer's request. */ }
  return status;
}
