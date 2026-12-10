// Single source of truth for A1Z Tint's public business details and its two locations. The website, its structured
// data, the portal and the dashboard read this file. Values in [BRACKETS] are unknown: the owner must supply them.
export const isPlaceholder = (value: string) => /^\[.*\]$/.test(value.trim());

// Confirmed by the owner (Dec. 2026). Both shops keep the same hours.
const HOURS = {
  summary: 'Mon–Fri 9 a.m.–4 p.m. Weekends by appointment only.',
  weekdays: '9 a.m.–4 p.m.',
  weekends: 'By appointment only',
  // schema.org openingHours. Weekend appointments are not regular hours, so they are left out.
  schema: 'Mo-Fr 09:00-16:00',
} as const;

const PHONE = {display: '480-343-4281', e164: '+14803434281', href: 'tel:4803434281'} as const;
const SMS = {display: '480-343-4281', e164: '+14803434281', href: 'sms:4803434281'} as const;

export const locations = [
  {
    id: 'mesa', name: 'Mesa', status: 'open', statusLabel: 'Open now',
    address: {street: '916 E Baseline Rd, Suite 117', city: 'Mesa', region: 'AZ', postalCode: '85204', country: 'US'},
    hours: HOURS.summary,
  },
  {
    id: 'queen-creek', name: 'Queen Creek', status: 'opening-soon', statusLabel: 'Opens Jan. 1, 2027',
    address: {street: '18704 E Marketplace Dr, Suite 101', city: 'Queen Creek', region: 'AZ', postalCode: '85142', country: 'US'},
    hours: HOURS.summary,
  },
] as const;

export type BusinessLocation = (typeof locations)[number];
export const addressLine = (location: BusinessLocation) => `${location.address.street}, ${location.address.city}, ${location.address.region} ${location.address.postalCode}`;
export const directionsUrl = (location: BusinessLocation) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressLine(location))}`;
/** Turn-by-turn directions from wherever the visitor is. */
export const googleDirectionsUrl = (location: BusinessLocation) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addressLine(location))}`;
export const appleMapsUrl = (location: BusinessLocation) => `https://maps.apple.com/?q=${encodeURIComponent(addressLine(location))}`;

export const business = {
  name: 'A1Z Tint',
  headline: 'Certified XPEL Window Film. Built for Arizona Heat.',
  // No domain yet. Never fall back to another company's domain.
  website: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  email: '[EMAIL]',
  phone: PHONE,
  sms: SMS,
  locations,
  address: locations[0].address,
  serviceArea: {label: 'East Valley', cities: ['Mesa', 'Queen Creek']},
  hours: HOURS,
  // Google allows up to 750 characters. Plain description of services only: no rankings, awards or unverified claims.
  description: 'A1Z Tint installs window film for vehicles, homes and businesses in the East Valley. Services include automotive tint, residential window film, and commercial and architectural window film.',
} as const;

export const businessAddressLine = addressLine(locations[0]);
export const businessHoursLine: string = business.hours.summary;
