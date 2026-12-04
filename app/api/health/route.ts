// Health check for the hosting platform and uptime monitors.
// /api/health        -> is the app running AND can it reach the database? 200 if yes, 503 if not.
// /api/health?live=1 -> is the app running? Always 200 while the server answers. Docker uses this one,
//                       so a short database outage doesn't make the platform restart the app.
// The reply never includes addresses, keys, versions or error messages.
import { databaseHealth } from '@/lib/operations/server';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };

// Many monitors call this often. Reuse the last database answer for 15 seconds.
let last: { at: number; database: Awaited<ReturnType<typeof databaseHealth>> } | null = null;

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.has('live')) return Response.json({ status: 'ok', app: 'ok' }, { headers });
  if (!last || Date.now() - last.at > 15000) last = { at: Date.now(), database: await databaseHealth() };
  const healthy = last.database === 'ok' || last.database === 'demo';
  return Response.json({ status: healthy ? 'ok' : 'unavailable', app: 'ok', database: last.database }, { status: healthy ? 200 : 503, headers });
}
