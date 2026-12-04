// Feeds the adapted /admin/bookings screen with A1Z bookings. More specific than the
// /api/ctrlp/[...path] placeholder, which keeps answering every other unintegrated workflow with 503.
import {checkOrigin, currentActor, errorResponse, mode, people} from '@/lib/operations/server';
import {OperationError} from '@/lib/operations/engine.mjs';
import {readBody} from '@/lib/operations/security.mjs';
import {appointments} from '@/lib/bookings/catalog';
import {MAX_DAYS_AHEAD, newStaffBooking, staffUpdate, type Booking} from '@/lib/bookings/model';
import {createBooking, getBooking, getBookingPhoto, linkBookingToLead, listBookingPhotos, listBookings, listNotifications, saveBooking} from '@/lib/bookings/server';
import {SLOT_HOURS, TIMEZONE} from '@/lib/bookings/hours';

// The one set of booking hours, shown read-only on the Availability tab: Monday (1) to Friday (5).
const lastStart = Math.max(...SLOT_HOURS);
const hoursRules = [1, 2, 3, 4, 5].map(day => ({id: `hours-${day}`, appointment_type_id: null, day_of_week: day, start_time: `${String(Math.min(...SLOT_HOURS)).padStart(2, '0')}:00`, end_time: `${String(lastStart).padStart(2, '0')}:00`, timezone: TIMEZONE, is_available: true}));

export const dynamic = 'force-dynamic';
const headers = {'Cache-Control': 'private, no-store'};
// Local demo mode has no signed-in member (matching the other dashboard APIs); live mode always verifies membership.
const staff = async () => mode() === 'demo' ? {id: 'demo-admin', name: 'Local demo', email: '', role: 'admin' as const} : currentActor();
const adminAppointment = (booking: Booking) => ({...booking, appointment_type_id: booking.appointment_type, customer_id: null, related_order_id: null, related_job_id: null});

async function jsonBody(request: Request) {
  let body: unknown;
  try { body = JSON.parse(await readBody(request, 16000)); }
  catch (e) { if (e instanceof OperationError) throw e; throw new OperationError('Invalid request.', 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new OperationError('Invalid request.', 400);
  return body as Record<string, unknown>;
}
// Appointment types, availability rules and blocked time are not stored yet, so those writes never report success.
function notIntegrated() {
  const message = 'Appointment types, availability and blocked time are not connected yet. No change was saved.';
  return Response.json({error: message, message, configurationRequired: true}, {status: 503, headers});
}

export async function GET(request: Request) {
  try {
    await staff();
    const params = new URL(request.url).searchParams;
    // ?photos=<booking id> lists a booking's photos; add &photo=<photo id> to open one. Staff only.
    if (params.has('photos')) {
      const bookingId = params.get('photos') || '';
      if (!params.has('photo')) return Response.json({photos: await listBookingPhotos(bookingId)}, {headers});
      const photo = await getBookingPhoto(bookingId, params.get('photo') || '');
      if (!photo) throw new OperationError('Photo not found.', 404);
      return new Response(Buffer.from(photo.data, 'base64'), {headers: {
        'Content-Type': photo.type, 'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(photo.name)}`,
        'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; img-src 'self'; sandbox",
      }});
    }
    // ?summary=1 feeds the sidebar badge and the overview's next appointments without sending every booking.
    if (params.get('summary') === '1') {
      const now = Date.now(), bookings = await listBookings();
      const upcoming = bookings.filter(item => !['canceled', 'completed', 'no_show'].includes(item.status) && Date.parse(item.start_time) >= now)
        .sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time));
      return Response.json({
        upcoming: upcoming.length,
        pending: bookings.filter(item => item.status === 'pending').length,
        next: upcoming.slice(0, 5).map(item => ({id: item.id, title: item.title, customer: `${item.customer_first_name} ${item.customer_last_name}`.trim(), start_time: item.start_time, status: item.status})),
      }, {headers});
    }
    const [bookings, notifications, members] = await Promise.all([listBookings(), listNotifications(), mode() === 'demo' ? Promise.resolve([]) : people()]);
    return Response.json({
      appointments: bookings.map(adminAppointment),
      appointmentTypes: appointments.map(item => ({id: item.slug, name: item.name, slug: item.slug, description: item.description, duration_minutes: item.minutes, buffer_before_minutes: 0, buffer_after_minutes: 0, min_notice_minutes: 0, max_days_in_advance: MAX_DAYS_AHEAD, location_type: item.locationType, meeting_url: null, color: item.color, is_active: true})),
      availabilityRules: hoursRules, blockedTimes: [], notifications,
      users: members.filter(member => member.role !== 'viewer').map(member => ({id: member.id, full_name: member.name, email: member.email, role: member.role})),
      orders: [], productionJobs: [],
    }, {headers});
  } catch (e) { return errorResponse(e); }
}

export async function PATCH(request: Request) {
  try {
    checkOrigin(request);
    const actor = await staff();
    if (actor.role === 'viewer') throw new OperationError('This account is read-only.', 403);
    const body = await jsonBody(request);
    if (body.resource !== 'appointment') return notIntegrated();
    const booking = typeof body.id === 'string' ? await getBooking(body.id) : null;
    if (!booking) throw new OperationError('Appointment not found.', 404);
    const next = staffUpdate(booking, body, mode() === 'demo' ? [] : await people(), actor.name);
    const saved = next === booking ? booking : await saveBooking(next, booking.revision);
    return Response.json({appointment: adminAppointment(saved)}, {headers});
  } catch (e) { return errorResponse(e); }
}

async function unsupported(request: Request) {
  try {
    checkOrigin(request);
    const actor = await staff();
    if (actor.role === 'viewer') throw new OperationError('This account is read-only.', 403);
    await readBody(request, 16000);
    return notIntegrated();
  } catch (e) { return errorResponse(e); }
}
// Manual booking from Dashboard › Bookings. Appointment types, availability and blocked time stay unconnected.
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const actor = await staff();
    if (actor.role === 'viewer') throw new OperationError('This account is read-only.', 403);
    const body = await jsonBody(request);
    if (body.resource !== 'appointment') return notIntegrated();
    const booking = newStaffBooking(body, mode() === 'demo' ? [] : await people(), actor.name);
    const saved = await createBooking(booking);
    await linkBookingToLead(saved);
    return Response.json({appointment: adminAppointment(saved)}, {status: 201, headers});
  } catch (e) { return errorResponse(e); }
}
export const DELETE = unsupported;
