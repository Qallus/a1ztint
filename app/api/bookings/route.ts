// A1Z booking requests from the homepage quote form and /book.
// Same-site check, rate limit, size limit, spam trap and duplicate protection. The no-double-booking rule is checked
// by the store (and enforced by the database in live mode). Each saved request is linked to a contact and lead.
// Up to three photos can come with a request; they are checked first and stored apart from the booking.
// Booking emails are off until the owner approves them (see lib/bookings/server.ts).
import {checkOrigin, errorResponse} from '@/lib/operations/server';
import {readBody} from '@/lib/operations/security.mjs';
import {OperationError} from '@/lib/operations/engine.mjs';
import {customerView, newPublicBooking} from '@/lib/bookings/model';
import {validatePhotos} from '@/lib/bookings/photos';
import {createBooking, DUPLICATE_MESSAGE, getBooking, linkBookingToLead, notifyBooking, saveBookingPhotos} from '@/lib/bookings/server';

const WINDOW_MS = 10 * 60 * 1000, MAX_ATTEMPTS = 5;
const attempts = new Map<string, {at: number; count: number}>();
const headers = {'Cache-Control': 'no-store'};

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const key = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local', now = Date.now(), prior = attempts.get(key);
    const recent = prior && now - prior.at < WINDOW_MS;
    if (recent && prior.count >= MAX_ATTEMPTS) throw new OperationError('Too many requests. Please wait a few minutes or call us.', 429);
    if (attempts.size > 2000) attempts.clear();
    attempts.set(key, recent ? {at: prior.at, count: prior.count + 1} : {at: now, count: 1});

    let body: unknown;
    // Room for three 2 MB photos (sent as text, which is about a third larger) plus the form.
    try { body = JSON.parse(await readBody(request, 9_000_000)); }
    catch (e) { if (e instanceof OperationError) throw e; throw new OperationError('Invalid request.', 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new OperationError('Invalid request.', 400);
    const input = body as Record<string, unknown>;
    if (input.website) throw new OperationError('Could not submit the request.', 400);

    const booking = newPublicBooking(input, now);
    const photos = validatePhotos(input.photos);
    let saved;
    try { saved = await createBooking(booking); }
    catch (e) {
      // The same request sent twice (a retry after a dropped connection) gets the saved request back, not a second one.
      if (!(e instanceof OperationError && e.message === DUPLICATE_MESSAGE)) throw e;
      const existing = await getBooking(booking.id);
      if (existing && existing.customer_email === booking.customer_email && existing.start_time === booking.start_time) return Response.json({booking: customerView(existing), duplicate: true}, {status: 200, headers});
      throw e;
    }
    // The booking is saved. If the photos fail to save, say so, but keep the booking.
    let photoStatus: 'none' | 'saved' | 'failed' = photos.length ? 'saved' : 'none';
    if (photos.length) { try { await saveBookingPhotos(saved.id, photos); } catch { photoStatus = 'failed'; } }
    await linkBookingToLead(saved);
    const email = await notifyBooking(saved, 'booked');
    return Response.json({booking: customerView(saved), email: email.customer, photos: photoStatus}, {status: 201, headers});
  } catch (e) { return errorResponse(e); }
}
