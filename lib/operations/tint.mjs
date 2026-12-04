// Tint details shared by leads, opportunities and jobs: shop, service, film tier and vehicle.
// Every field is optional in the dashboard; staff fill them in as they learn them.
import {services, unsure, filmTiers} from '../services/catalog.mjs';

// Must match the shop ids in lib/business/profile.ts (a test checks this).
export const SHOPS = [{id: 'mesa', name: 'Mesa'}, {id: 'queen-creek', name: 'Queen Creek'}];
export const TINT_SERVICES = [...services.map(s => ({id: s.id, name: s.name})), {id: unsure.id, name: unsure.name}];
export const FILM_TIERS = filmTiers.map(t => ({id: t.id, name: t.name}));
/** Customer types used as the opportunity type. */
export const CUSTOMER_TYPES = ['Automotive', 'Residential', 'Commercial'];

export const EMPTY_TINT = Object.freeze({locationId: '', serviceId: '', filmTier: '', vehicleYear: '', vehicleMake: '', vehicleModel: ''});

export const shopName = id => SHOPS.find(s => s.id === id)?.name || '';
export const tintServiceName = id => TINT_SERVICES.find(s => s.id === id)?.name || '';
export const filmTierName = id => FILM_TIERS.find(t => t.id === id)?.name || '';

/** The customer type that matches a service, or '' when the service doesn't say. */
export const customerTypeFor = serviceId => ({automotive: 'Automotive', residential: 'Residential', commercial: 'Commercial'})[serviceId] || '';

const str = (v, max) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');

/**
 * Checks and cleans tint details. Unknown shops, services or tiers are refused with `fail(message)`.
 * A film tier only applies to automotive tint (or a service not chosen yet).
 */
export function tintDetails(input, fail, now = Date.now()) {
  if (input === undefined || input === null) return {...EMPTY_TINT};
  if (typeof input !== 'object' || Array.isArray(input)) fail('Invalid tint details.');
  const t = {
    locationId: str(input.locationId, 40), serviceId: str(input.serviceId, 40), filmTier: str(input.filmTier, 40),
    vehicleYear: str(input.vehicleYear, 4), vehicleMake: str(input.vehicleMake, 40), vehicleModel: str(input.vehicleModel, 60),
  };
  if (t.locationId && !shopName(t.locationId)) fail('Choose Mesa or Queen Creek.');
  if (t.serviceId && !tintServiceName(t.serviceId)) fail('Choose a service from the list.');
  if (t.filmTier && !filmTierName(t.filmTier)) fail('Choose a film tier from the list.');
  if (t.filmTier && t.serviceId && !['automotive', unsure.id].includes(t.serviceId)) fail('Film tiers are for automotive tint only.');
  if (t.vehicleYear) {
    const year = Number(t.vehicleYear), max = new Date(now).getUTCFullYear() + 2;
    if (!/^\d{4}$/.test(t.vehicleYear) || year < 1950 || year > max) fail(`Enter a vehicle year from 1950 to ${max}.`);
  }
  return t;
}

/** Like tintDetails, but drops bad values instead of refusing. Used for records copied from bookings. */
export function safeTint(input) {
  try { return tintDetails(input, message => { throw new Error(message); }); } catch { return {...EMPTY_TINT}; }
}

export const hasTint = t => !!t && Object.values(t).some(Boolean);
export const vehicleLine = t => (t ? [t.vehicleYear, t.vehicleMake, t.vehicleModel].filter(Boolean).join(' ') : '');

/** Label and value pairs for the screens; empty fields are left out. */
export function tintSummary(t) {
  if (!t) return [];
  return [['Shop', shopName(t.locationId)], ['Service', tintServiceName(t.serviceId)], ['Vehicle', vehicleLine(t)], ['Film tier', filmTierName(t.filmTier)]].filter(([, value]) => value);
}
