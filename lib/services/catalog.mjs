// The one A1Z Tint service catalog. The menu, public pages, booking, forms, portal and dashboard all read this file.
// Plain .mjs so the dashboard engine, the website and the tests can share it. Look records up by id, never by position.
// Ids and booking slugs are stored on saved records: change the visible text freely, but keep the ids.
// Only add facts the owner has confirmed. Unknown values stay as [PLACEHOLDERS].
export const services = [
  {
    id: 'automotive',
    name: 'Automotive Tint',
    menuLabel: 'Automotive',
    summary: 'Cars, trucks and SUVs',
    body: 'Window film for your vehicle, to help with heat, glare and UV on Arizona roads.',
    intro: 'Window film for cars, trucks and SUVs. Choose from four film tiers, from entry-level dyed film to multi-layer nano ceramic XPEL.',
    benefits: ['Helps keep the cabin cooler', 'Less glare while driving', 'Up to 99% UV rejection', 'More privacy'],
    quoteTips: ['Year, make and model', 'Which windows you want tinted', 'Any old film that needs to come off'],
    propertyTypes: ['Car', 'Truck', 'SUV'],
    filmOptions: 'tiers',
    booking: {slug: 'automotive-tint', color: '#ff0000'},
  },
  {
    id: 'residential',
    name: 'Residential Window Film',
    menuLabel: 'Residential',
    summary: 'Homes',
    body: 'Film for the windows in your home, to help with heat, glare, fading and daytime privacy.',
    intro: 'Window film for the glass in your home. Tell us which rooms get too hot or too bright, and we will talk through film options for that glass.',
    benefits: ['Helps with heat through glass', 'Less glare indoors', 'Helps slow fading', 'Daytime privacy options'],
    quoteTips: ['Rooms or windows you want filmed', 'Rough window sizes', 'What bothers you most: heat, glare, fading or privacy'],
    propertyTypes: ['Home'],
    filmOptions: '[RESIDENTIAL FILM OPTIONS]',
    booking: {slug: 'residential-window-film', color: '#38bdf8'},
  },
  {
    id: 'commercial',
    name: 'Commercial & Architectural Film',
    menuLabel: 'Commercial',
    summary: 'Storefronts and offices',
    body: 'Film for storefront and office glass, to help with heat, screen glare and a uniform look.',
    intro: 'Window film for storefronts, offices and other commercial glass. Tell us about the building, and we will talk through film options for it.',
    benefits: ['Helps with heat through glass', 'Less glare on screens', 'A more uniform look', 'Privacy options'],
    quoteTips: ['Building address and type of business', 'Number of windows and rough sizes', 'Any landlord or building rules'],
    propertyTypes: ['Business / storefront'],
    filmOptions: '[COMMERCIAL FILM OPTIONS]',
    booking: {slug: 'commercial-window-film', color: '#39bd72'},
  },
];

/** For people who do not know which service they need. */
export const unsure = {id: 'not-sure', name: 'Not sure yet', booking: {slug: 'tint-consultation', name: 'Tint consultation', color: '#e9a42a'}};

/** Vehicle film tiers. Specs in [BRACKETS] are unknown; confirm every value with the owner. */
export const filmTiers = [
  {id: 'dyed', name: 'Budget / Dyed', level: 'Good', description: 'Entry-level privacy and glare reduction.', irRejection: '[IR %]', uvRejection: 'Up to 99%', price: '[PRICE RANGE]', popular: false},
  {id: 'hybrid', name: 'Hybrid', level: 'Better', description: 'A step up from dyed film.', irRejection: '[IR %]', uvRejection: 'Up to 99%', price: '[PRICE RANGE]', popular: false},
  {id: 'nano-ceramic', name: 'Nano Ceramic', level: 'Best value', description: 'Ceramic heat rejection for daily Arizona driving.', irRejection: '78%', uvRejection: 'Up to 99%', price: '[PRICE RANGE]', popular: true},
  {id: 'premium-ceramic-plus', name: 'Premium Ceramic Plus', level: 'Best', description: 'Multi-layer nano ceramic XPEL, our highest heat rejection tier.', irRejection: 'Up to 96%', uvRejection: 'Up to 99%', price: '[PRICE RANGE]', popular: false},
];

/**
 * Optional extras for automotive tint. WORKING LIST: the owner must confirm which add-ons A1Z offers and their prices.
 * Prices stay as [PRICE] until then.
 */
export const addons = [
  {id: 'windshield', name: 'Full windshield', note: 'Film on the whole front windshield.', price: '[PRICE]'},
  {id: 'sun-strip', name: 'Windshield sun strip', note: 'A strip across the top of the windshield.', price: '[PRICE]'},
  {id: 'sunroof', name: 'Sunroof', note: 'Film on the sunroof glass.', price: '[PRICE]'},
  {id: 'film-removal', name: 'Old film removal', note: 'We take off old or damaged tint first.', price: '[PRICE]'},
];
export const addonById = id => addons.find(addon => addon.id === id);

/**
 * Deposit at the end of the booking form. Online payment is NOT set up yet: the form only records that the customer
 * wants to pay a deposit, and the team follows up. The amount is a placeholder until the owner confirms it.
 */
export const deposit = {amount: '[DEPOSIT AMOUNT]', online: false};

// Working default only: hourly start times, so one hour each. Confirm real install times with the owner.
export const DEFAULT_APPOINTMENT_MINUTES = 60;

export const serviceNames = services.map(service => service.name);
export const serviceChoices = [...serviceNames, unsure.name];
export const propertyTypes = [...services.flatMap(service => service.propertyTypes), 'Other'];
export const serviceById = id => services.find(service => service.id === id);
export const servicePath = service => `/services/${service.id}`;
/** Booking slug for a service name chosen on a form; undefined when the name is not in the catalog. */
export const bookingSlugForChoice = name => (name === unsure.name ? unsure.booking.slug : services.find(service => service.name === name)?.booking.slug);
/** Service id for a service name chosen on a form; undefined when the name is not in the catalog. */
export const serviceIdForChoice = name => (name === unsure.name ? unsure.id : services.find(service => service.name === name)?.id);
/** Vehicle kinds (car, truck, SUV). Vehicle details are asked for these. */
export const vehicleTypes = services.find(service => service.id === 'automotive')?.propertyTypes ?? [];

// ── Product options: which windows (vehicles) or which panes and sizes (homes and businesses) ──────────────────
// Stored on a booking as `product_options`. Checked again by the server (productOptions below).

/**
 * Vehicle windows a customer can pick on the diagram. Left and right are tinted as a pair.
 * The windshield, sun strip and sunroof are add-ons (see `addons`), shown on the same diagram.
 */
export const vehicleWindows = [
  {id: 'front-sides', name: 'Front door windows'},
  {id: 'rear-sides', name: 'Rear door windows'},
  {id: 'quarters', name: 'Rear quarter windows'},
  {id: 'back-glass', name: 'Back glass'},
];
/** Most customers tint the sides and back. Pre-selected on the diagram; the customer can change it. */
export const defaultVehicleWindows = ['front-sides', 'rear-sides', 'quarters', 'back-glass'];

/**
 * Glass area in square feet per window pair, by vehicle type. NOT KNOWN YET: no free, reliable source gives glass sizes
 * by year, make and model. Fill these in with the owner's own measurements (or connect a paid vehicle glass data
 * service). While any value is null, the form shows no square footage for vehicles.
 */
export const vehicleGlassSqFt = {
  Car: {'front-sides': null, 'rear-sides': null, quarters: null, 'back-glass': null, windshield: null, 'sun-strip': null, sunroof: null},
  Truck: {'front-sides': null, 'rear-sides': null, quarters: null, 'back-glass': null, windshield: null, 'sun-strip': null, sunroof: null},
  SUV: {'front-sides': null, 'rear-sides': null, quarters: null, 'back-glass': null, windshield: null, 'sun-strip': null, sunroof: null},
};
/** Total square feet for the picked windows, or null when any size is unknown. */
export function vehicleSqFt(vehicleType, ids) {
  const sizes = vehicleGlassSqFt[vehicleType];
  if (!sizes || !ids.length) return null;
  let total = 0;
  for (const id of ids) {
    if (typeof sizes[id] !== 'number') return null;
    total += sizes[id];
  }
  return Math.round(total * 10) / 10;
}

/** How high up a window is. Higher windows can take more time and equipment to reach. */
export const windowAccess = [
  {id: 'ground', name: 'Reach from the floor', note: 'Standing height'},
  {id: 'ladder', name: 'Needs a ladder', note: 'High windows, transoms'},
  {id: 'lift', name: 'Second story or higher', note: 'May need a lift or scaffold'},
];
export const PANE_LIMITS = {rows: 30, inches: 300, count: 50};
/** Square feet of one row: width x height in inches, times how many. */
export const paneSqFt = pane => (pane.width * pane.height * pane.count) / 144;
export const totalPaneSqFt = panes => Math.round(panes.reduce((sum, pane) => sum + paneSqFt(pane), 0) * 10) / 10;

const optionError = message => Object.assign(new Error(message), {status: 400});
/**
 * Checks product options sent by a form. Returns null when none were sent.
 * Vehicles: {kind: 'vehicle', windows: [ids]}. Homes and businesses: {kind: 'panes', panes: [{width, height, count, access}]}.
 * Throws an error with status 400 for anything else.
 */
export function productOptions(raw, {vehicle}) {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) throw optionError('Invalid window details.');
  if (vehicle) {
    if (raw.kind !== 'vehicle' || !Array.isArray(raw.windows) || raw.windows.length > vehicleWindows.length) throw optionError('Choose windows from the diagram.');
    if (raw.windows.some(id => typeof id !== 'string' || !vehicleWindows.some(window => window.id === id))) throw optionError('Choose windows from the diagram.');
    return {kind: 'vehicle', windows: vehicleWindows.map(window => window.id).filter(id => raw.windows.includes(id))};
  }
  if (raw.kind !== 'panes' || !Array.isArray(raw.panes) || raw.panes.length > PANE_LIMITS.rows) throw optionError('Check the window sizes.');
  const whole = (value, max) => Number.isFinite(value) && value > 0 && value <= max;
  const panes = raw.panes.map(pane => {
    if (!pane || typeof pane !== 'object') throw optionError('Check the window sizes.');
    const width = Number(pane.width), height = Number(pane.height), count = Number(pane.count);
    if (!whole(width, PANE_LIMITS.inches) || !whole(height, PANE_LIMITS.inches)) throw optionError(`Enter each window's width and height in inches, up to ${PANE_LIMITS.inches}.`);
    if (!Number.isInteger(count) || !whole(count, PANE_LIMITS.count)) throw optionError(`Enter how many windows, from 1 to ${PANE_LIMITS.count}.`);
    if (!windowAccess.some(level => level.id === pane.access)) throw optionError('Choose how high up the windows are.');
    // Quarter-inch precision is plenty for a quote.
    return {width: Math.round(width * 4) / 4, height: Math.round(height * 4) / 4, count, access: pane.access};
  });
  return {kind: 'panes', panes};
}

/** One readable line for the dashboard and emails. */
export function productOptionsText(options) {
  if (!options) return '';
  if (options.kind === 'vehicle') return options.windows.map(id => vehicleWindows.find(window => window.id === id)?.name ?? id).join(', ') || 'No side or back windows';
  const rows = options.panes.map(pane => `${pane.count} × ${pane.width}" × ${pane.height}" (${windowAccess.find(level => level.id === pane.access)?.name ?? pane.access})`);
  return `${rows.join('; ')}. Total ${totalPaneSqFt(options.panes)} sq ft`;
}
