// Times already taken at one shop, so the booking pickers can grey them out. Returns start and end times only:
// never names, contact details or any other customer data.
import {errorResponse} from '@/lib/operations/server';
import {OperationError} from '@/lib/operations/engine.mjs';
import {MAX_DAYS_AHEAD} from '@/lib/bookings/hours';
import {locationById} from '@/lib/bookings/model';
import {busyRanges} from '@/lib/bookings/server';

const WINDOW_MS = 10 * 60 * 1000, MAX_REQUESTS = 60;
const requests = new Map<string, {at: number; count: number}>();

export async function GET(request: Request) {
  try {
    const key = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local', now = Date.now(), prior = requests.get(key);
    const recent = prior && now - prior.at < WINDOW_MS;
    if (recent && prior.count >= MAX_REQUESTS) throw new OperationError('Too many requests. Please wait a few minutes.', 429);
    if (requests.size > 2000) requests.clear();
    requests.set(key, recent ? {at: prior.at, count: prior.count + 1} : {at: now, count: 1});

    const location = new URL(request.url).searchParams.get('location') || '';
    if (!locationById(location)) throw new OperationError('Choose a location.', 400);
    const busy = await busyRanges(location, new Date(now - 86400000).toISOString(), new Date(now + (MAX_DAYS_AHEAD + 2) * 86400000).toISOString());
    return Response.json({busy}, {headers: {'Cache-Control': 'no-store'}});
  } catch (e) { return errorResponse(e); }
}
