"use client";
// Customer portal "change appointment" picker. Uses the one set of booking hours (lib/bookings/hours.ts):
// weekdays, hourly start times, Arizona time. Times already taken at the same shop are disabled.
import {useEffect, useState} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {Button} from './ui/button';
import './studio.css';
import {addDays, arizonaToday, dateProblem, HOURS_LABEL, MAX_DAYS_AHEAD, SLOT_HOURS, slotLabel, slotStart, slotTaken, slotValue, TIMEZONE, type BusyRange} from '@/lib/bookings/hours';

export function BookingChoices({date, setDate, time, setTime, next, back, locationId, minutes, ownTime}: {
  date: string; setDate: (s: string) => void; time: string; setTime: (s: string) => void; next: () => void; back: () => void;
  locationId: string; minutes: number;
  /** The appointment being moved: its own time is not shown as taken. */
  ownTime?: BusyRange;
}) {
  const today = arizonaToday();
  const lastDay = addDays(today, MAX_DAYS_AHEAD);
  const [month, setMonth] = useState((date || today).slice(0, 7));
  const [busy, setBusy] = useState<BusyRange[]>([]);
  useEffect(() => {
    let live = true;
    fetch(`/api/bookings/availability?location=${encodeURIComponent(locationId)}`, {cache: 'no-store'})
      .then(response => response.ok ? response.json() : {busy: []})
      .then((data: {busy?: BusyRange[]}) => { if (live) setBusy((data.busy || []).filter(range => !(ownTime && range.start === ownTime.start && range.end === ownTime.end))); })
      .catch(() => { /* The server still refuses a taken time. */ });
    return () => { live = false; };
  }, [locationId, ownTime]);
  const first = new Date(`${month}-01T12:00:00Z`), days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  function move(n: number) { const d = new Date(first); d.setUTCMonth(d.getUTCMonth() + n); setMonth(d.toISOString().slice(0, 7)); }
  const now = Date.now();
  return <>
    <h2>Select a new date &amp; time</h2>
    <p>{HOURS_LABEL}. Your new time is not final until we confirm it.</p>
    <section className="booking-calendar">
      <div className="booking-month">
        <button aria-label="Previous month" disabled={month <= today.slice(0, 7)} onClick={() => move(-1)}><ChevronLeft/></button>
        <strong>{first.toLocaleDateString('en-US', {month: 'long', year: 'numeric', timeZone: 'UTC'})}</strong>
        <button aria-label="Next month" disabled={month >= lastDay.slice(0, 7)} onClick={() => move(1)}><ChevronRight/></button>
      </div>
      <div className="booking-days">
        {['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'].map(d => <small key={d}>{d}</small>)}
        {Array.from({length: first.getUTCDay()}, (_, i) => <span key={`blank${i}`}/>)}
        {Array.from({length: days}, (_, i) => {
          const value = `${month}-${String(i + 1).padStart(2, '0')}`;
          return <button key={value} aria-label={value} aria-pressed={date === value} disabled={dateProblem(value) !== null} onClick={() => { setDate(value); setTime(''); }}>{i + 1}</button>;
        })}
      </div>
    </section>
    {date && <section className="booking-times">
      <h3>{new Date(`${date}T12:00:00-07:00`).toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric', timeZone: TIMEZONE})}</h3>
      <p>Start time · Arizona time · {minutes} minutes</p>
      <div>{SLOT_HOURS.map(hour => {
        const value = slotValue(hour), taken = slotTaken(date, value, minutes, busy);
        return <button key={value} aria-pressed={time === value} aria-label={taken ? `${slotLabel(hour)}, taken` : undefined} disabled={taken || slotStart(date, value).getTime() <= now} onClick={() => setTime(value)}>{slotLabel(hour)}{taken ? ' · Taken' : ''}</button>;
      })}</div>
    </section>}
    <div className="lfx-request-actions">
      <Button variant="outline" onClick={back}><ChevronLeft size={17}/>Back</Button>
      <Button className="booking-continue" disabled={!date || !time} onClick={next}>Continue <ChevronRight size={17}/></Button>
    </div>
  </>;
}
