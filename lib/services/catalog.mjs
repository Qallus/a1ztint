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
