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

/**
 * Vehicle film tiers. Each tier is matched to an XPEL PRIME line; the IR numbers come from XPEL's spec sheet
 * (see xpelLines below). CONFIRM with the owner that each tier is the XPEL line named here. Prices stay placeholders.
 */
export const filmTiers = [
  {id: 'dyed', name: 'Budget / Dyed', level: 'Good', description: 'Entry-level privacy and glare reduction.', xpel: 'XPEL PRIME CS Black', irRejection: '12%', uvRejection: 'Up to 99%', price: '[PRICE RANGE]', popular: false},
  {id: 'hybrid', name: 'Hybrid', level: 'Better', description: 'A step up from dyed film.', xpel: 'XPEL PRIME HP Black', irRejection: '32%', uvRejection: 'Up to 99%', price: '[PRICE RANGE]', popular: false},
  {id: 'nano-ceramic', name: 'Nano Ceramic', level: 'Best value', description: 'Ceramic heat rejection for daily Arizona driving.', xpel: 'XPEL PRIME XR', irRejection: '78%', uvRejection: 'Up to 99%', price: '[PRICE RANGE]', popular: true},
  {id: 'premium-ceramic-plus', name: 'Premium Ceramic Plus', level: 'Best', description: 'Multi-layer nano ceramic XPEL, our highest heat rejection tier.', xpel: 'XPEL PRIME XR PLUS', irRejection: 'Up to 96%', uvRejection: 'Up to 99%', price: '[PRICE RANGE]', popular: false},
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

// ── XPEL PRIME automotive film, from "XPEL PRIME USA Specification Sheet" (R0523), xpel.com/product-specifications ──
// Each row: [shade name, VLT % (light let through), TSER % (total heat rejected), IR rejection % at 1025 nm].
// UV rejection is 99% for every shade. XPEL publishes no prices.
export const XPEL_SOURCE = 'XPEL PRIME USA Specification Sheet, R0523';
export const xpelLines = {
  'xr-plus': {name: 'PRIME XR PLUS', color: 'Black', note: 'Multi-layer nano ceramic. Highest heat rejection.', shades: [[5, 5, 71, 96], [15, 12, 69, 96], [20, 18, 66, 96], [30, 31, 61, 96], [35, 38, 59, 96], [45, 45, 58, 96], [55, 57, 53, 96], [70, 67, 52, 92]]},
  'xr-black': {name: 'PRIME XR Black', color: 'Black', note: 'Nano ceramic in a neutral black.', shades: [[5, 5, 66, 78], [15, 15, 65, 78], [20, 20, 64, 78], [30, 30, 58, 78], [35, 36, 59, 78], [45, 46, 52, 78], [55, 54, 50, 78], [70, 68, 49, 85]]},
  'xr-blue': {name: 'PRIME XR Blue', color: 'Blue', note: 'Nano ceramic with a light blue tint. Light shades only.', shades: [[70, 69, 47, 85], [80, 78, 42, 73]]},
  'hp-black': {name: 'PRIME HP Black', color: 'Black', note: 'Hybrid film in a neutral black.', shades: [[5, 4, 59, 32], [15, 13, 53, 32], [20, 17, 53, 32], [35, 34, 49, 32], [50, 54, 36, 32]]},
  'cs-black': {name: 'PRIME CS Black', color: 'Black', note: 'Entry-level film in a neutral black.', shades: [[5, 5, 45, 12], [15, 16, 41, 12], [20, 22, 42, 12], [30, 32, 36, 12], [35, 34, 36, 12], [43, 43, 33, 12], [50, 51, 29, 12], [55, 55, 29, 12], [70, 70, 24, 12], [88, 86, 27, 35]]},
};
/** XPEL lines offered for each tier. The first is the default. */
export const tierLines = {'dyed': ['cs-black'], 'hybrid': ['hp-black'], 'nano-ceramic': ['xr-black', 'xr-blue'], 'premium-ceramic-plus': ['xr-plus']};
export const shadeInfo = (lineId, shade) => {
  const row = xpelLines[lineId]?.shades.find(item => item[0] === shade);
  return row ? {shade: row[0], vlt: row[1], tser: row[2], ir: row[3]} : null;
};
/**
 * Arizona (ARS 28-959.01, A.1) allows front side window film with light transmission of 33% plus or minus 3%.
 * Darker front side film needs a medical exemption (subsection G). Rear side and back windows have no light limit.
 */
export const AZ_FRONT_MIN_VLT = 30;

// ── Product options: which windows, film and shade (vehicles), or window sizes and film type (homes and businesses) ──
// Stored on a booking as `product_options`. Checked again by the server (productOptions below).

/** Vehicle windows a customer can pick on the diagram. Left and right are tinted as a pair. */
export const vehicleWindows = [
  {id: 'front-sides', name: 'Front door windows'},
  {id: 'rear-sides', name: 'Rear door windows'},
  {id: 'quarters', name: 'Rear quarter windows'},
  {id: 'back-glass', name: 'Back glass'},
];
/** Windows each vehicle type has. Most pickups have no rear quarter windows. */
export const windowsFor = vehicleType => vehicleType === 'Truck' ? ['front-sides', 'rear-sides', 'back-glass'] : vehicleWindows.map(window => window.id);
/** Most customers tint the sides and back, so those start ticked. */
export const defaultVehicleWindows = vehicleType => windowsFor(vehicleType);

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
/** Kinds of XPEL Home & Office film, from the groups on xpel.com/product-specifications. */
export const homeFilmTypes = [
  {id: 'solar', name: 'Heat and glare control', note: 'Neutral to dark films that cut heat and glare.'},
  {id: 'clear-view', name: 'Clear view', note: 'Lighter films that keep the view bright while cutting heat.'},
  {id: 'reflective', name: 'Reflective', note: 'Metallic, mirror-like films for daytime privacy.'},
  {id: 'decorative', name: 'Frosted or blackout', note: 'Privacy for bathrooms, offices and doors.'},
  {id: 'safety', name: 'Safety and security', note: 'Thicker clear films and anti-graffiti film.'},
];
export const homeShades = [
  {id: 'light', name: 'Light'},
  {id: 'medium', name: 'Medium'},
  {id: 'dark', name: 'Dark'},
];
export const PANE_LIMITS = {rows: 30, inches: 300, count: 50};
/** Square feet of one row: width x height in inches, times how many. */
export const paneSqFt = pane => (pane.width * pane.height * pane.count) / 144;
export const totalPaneSqFt = panes => Math.round(panes.reduce((sum, pane) => sum + paneSqFt(pane), 0) * 10) / 10;

const optionError = message => Object.assign(new Error(message), {status: 400});
const oneOf = (value, ids, message) => {
  if (value === undefined || value === null || value === '') return null;
  if (!ids.includes(value)) throw optionError(message);
  return value;
};
/**
 * Checks product options sent by a form. Returns null when none were sent. Throws an error with status 400 otherwise.
 * Vehicles: {kind: 'vehicle', windows, line, front, rear}. `line` must be an XPEL line of the chosen `tier`, and each
 * shade one that line comes in; leave them null for "help me choose".
 * Homes and businesses: {kind: 'panes', panes: [{width, height, count, access}], filmType, shade}. No panes means
 * "measure on site".
 */
export function productOptions(raw, {vehicle, tier = null, vehicleType = ''}) {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) throw optionError('Invalid window details.');
  if (vehicle) {
    const allowed = windowsFor(vehicleType);
    if (raw.kind !== 'vehicle' || !Array.isArray(raw.windows) || raw.windows.length > vehicleWindows.length) throw optionError('Choose windows from the diagram.');
    if (raw.windows.some(id => typeof id !== 'string' || !allowed.includes(id))) throw optionError('Choose windows from the diagram.');
    const line = oneOf(raw.line, tier ? tierLines[tier] ?? [] : [], 'Choose a film colour for this package.');
    const shades = line ? xpelLines[line].shades.map(row => row[0]) : [];
    const shade = (value, label) => oneOf(value === undefined || value === null ? null : Number(value), shades, `Choose a ${label} shade this film comes in.`);
    return {
      kind: 'vehicle',
      windows: vehicleWindows.map(window => window.id).filter(id => raw.windows.includes(id)),
      line, front: shade(raw.front, 'front window'), rear: shade(raw.rear, 'rear window'),
    };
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
  return {
    kind: 'panes', panes,
    filmType: oneOf(raw.filmType, homeFilmTypes.map(type => type.id), 'Choose a film type.'),
    shade: oneOf(raw.shade, homeShades.map(item => item.id), 'Choose a shade.'),
  };
}

const shadeText = (line, shade) => {
  const info = shadeInfo(line, shade);
  return info ? `${info.shade}% (${info.vlt}% light, ${info.tser}% heat rejected)` : 'help me choose';
};
/** One readable line for the dashboard and emails. */
export function productOptionsText(options) {
  if (!options) return '';
  if (options.kind === 'vehicle') {
    const windows = options.windows.map(id => vehicleWindows.find(window => window.id === id)?.name ?? id).join(', ') || 'No side or back windows';
    if (!options.line) return windows;
    const parts = [windows, `XPEL ${xpelLines[options.line].name}`];
    if (options.windows.includes('front-sides')) parts.push(`front ${shadeText(options.line, options.front)}`);
    if (options.windows.some(id => id !== 'front-sides')) parts.push(`rear ${shadeText(options.line, options.rear)}`);
    return parts.join('. ');
  }
  const rows = options.panes.map(pane => `${pane.count} × ${pane.width}" × ${pane.height}" (${windowAccess.find(level => level.id === pane.access)?.name ?? pane.access})`);
  const sizes = rows.length ? `${rows.join('; ')}. Total ${totalPaneSqFt(options.panes)} sq ft` : 'Measure on site';
  const film = [homeFilmTypes.find(type => type.id === options.filmType)?.name, homeShades.find(item => item.id === options.shade)?.name.toLowerCase()].filter(Boolean).join(', ');
  return film ? `${sizes}. Film: ${film}` : sizes;
}
