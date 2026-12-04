// Connects booking requests to a contact and a lead in the dashboard, without duplicates.
// The engine's booking.import matches an existing contact by email or phone, reuses that contact's lead,
// and skips a booking that is already on a lead. Pure: used by the server (live mode) and the browser (local demo).
import {applyCommand} from '@/lib/operations/engine.mjs';
import type {Actor, OperationState} from '@/lib/operations/types';
import type {OperationsBooking} from './model';

/** The team member new website leads are filed under: the first active admin, else the first staff member. */
export function bookingOwner(state: OperationState): Actor | null {
  const owner = state.people.find(person => person.role === 'admin') ?? state.people.find(person => person.role === 'staff');
  return owner ? {...owner, name: 'Website booking'} : null;
}

export const isLinked = (state: OperationState, bookingId: string) => state.leads.some(lead => (lead.bookings || []).some(item => item.id === bookingId));

/**
 * Adds each booking that is not linked yet. A booking that cannot be linked (for example, its email and phone match
 * two different contacts) is skipped and reported, so staff can link it by hand; the booking itself is never lost.
 */
export function linkBookings(state: OperationState, bookings: OperationsBooking[], actor: Actor) {
  let next = state, linked = 0;
  const skipped: {id: string; reason: string}[] = [];
  for (const booking of bookings) {
    if (isLinked(next, booking.id)) continue;
    try { next = applyCommand(next, {type: 'booking.import', booking}, actor).state; linked++; }
    catch (e) { skipped.push({id: booking.id, reason: e instanceof Error ? e.message : 'Could not link'}); }
  }
  return {state: next, linked, skipped};
}
