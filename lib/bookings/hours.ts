// The one set of booking hours for the website, the customer portal and the dashboard.
// The shops are open Monday to Friday, 9 a.m. to 4 p.m. Online booking offers hourly start times from 9 a.m. to 3 p.m.,
// so the last appointment starts an hour before closing. Weekends are by appointment only: customers call or text.
// Pure functions with no imports, so the browser, the server and the tests share them.

export const TIMEZONE = 'America/Phoenix'; // Arizona: UTC-7 all year, no daylight saving time.
export const SLOT_HOURS = [9, 10, 11, 12, 13, 14, 15];
/** Closing time (4 p.m.), one hour after the last start. */
export const CLOSING_HOUR = 16;
export const MAX_DAYS_AHEAD = 90;
export const HOURS_LABEL = 'Monday to Friday, 9:00 AM to 3:00 PM start times, Arizona time. Weekends by appointment only: call or text us';
export const WEEKEND_MESSAGE = 'Weekends are by appointment only. Call or text us to set one up.';

const pad = (n: number) => String(n).padStart(2, '0');

/** Today's date in Arizona as YYYY-MM-DD. */
export const arizonaToday = (now = Date.now()) => new Intl.DateTimeFormat('en-CA', {timeZone: TIMEZONE}).format(new Date(now));

/** YYYY-MM-DD plus n days. */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isWeekend(date: string) {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

export const slotValue = (hour: number) => `${pad(hour)}:00`;
export const slotLabel = (hour: number) => `${hour % 12 || 12}:00 ${hour >= 12 ? 'PM' : 'AM'}`;
export const slotStart = (date: string, time: string) => new Date(`${date}T${time}:00-07:00`);

/** Why a date can't be booked, or null if it can. */
export function dateProblem(date: string, now = Date.now()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T12:00:00Z`).getTime()) || new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) !== date) return 'Choose a valid date.';
  const today = arizonaToday(now);
  if (date < today) return 'Choose a date in the future.';
  if (date > addDays(today, MAX_DAYS_AHEAD)) return `Appointments can be booked up to ${MAX_DAYS_AHEAD} days ahead.`;
  if (isWeekend(date)) return WEEKEND_MESSAGE;
  return null;
}

/** Why a date + time can't be booked, or null if it can. */
export function slotProblem(date: string, time: string, now = Date.now()): string | null {
  const problem = dateProblem(date, now);
  if (problem) return problem;
  if (!SLOT_HOURS.some(hour => slotValue(hour) === time)) return 'Choose one of the available times.';
  if (slotStart(date, time).getTime() <= now) return 'That time has already passed. Choose a later time.';
  return null;
}

export type BusyRange = {start: string; end: string};
/** True when a slot of `minutes` starting at date + time overlaps any busy range. */
export function slotTaken(date: string, time: string, minutes: number, busy: BusyRange[]) {
  const start = slotStart(date, time).getTime(), end = start + minutes * 60000;
  return busy.some(range => Date.parse(range.start) < end && Date.parse(range.end) > start);
}
