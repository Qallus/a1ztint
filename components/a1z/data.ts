// A1Z Tint website copy. Business name, phone, email and locations come from lib/business/profile.ts.
// Services and film tiers come from lib/services/catalog.mjs.
// Anything in [BRACKETS] is a placeholder that still needs real content from the owner.
// Items marked `confirm: true` came from the current a1ztint site and should be confirmed before presenting.

import { addressLine, appleMapsUrl, business, directionsUrl, googleDirectionsUrl, isPlaceholder, locations as shops, type BusinessLocation } from "@/lib/business/profile";
import { filmTiers, propertyTypes, serviceChoices, servicePath, services as catalog, type ServiceId } from "@/lib/services/catalog.mjs";

export { isPlaceholder };

export const brand = {
  name: business.name,
  tagline: business.headline,
  region: business.serviceArea.label,
  filmBrand: "XPEL",
};

export const contact = {
  phoneDisplay: business.phone.display,
  tel: business.phone.href,
  sms: business.sms.href,
  email: business.email as string,
};

export const rating = {
  stars: "5.0",
  count: 78,
  source: "Google",
  confirm: true, // confirm the current star rating and review count before presenting
  reviewLink: "[GOOGLE REVIEW LINK]",
};

export const socials = [
  { label: "Instagram", href: "[INSTAGRAM URL]" },
  { label: "Facebook", href: "[FACEBOOK URL]" },
  { label: "TikTok", href: "[TIKTOK URL]" },
];

export type NavItem = { label: string; href: string };
// Top bar, after the Services mega menu.
export const nav: NavItem[] = [
  { label: "Packages", href: "/#packages" },
  { label: "Book", href: "/book" },
  { label: "Contact", href: "/contact" },
  { label: "Login", href: "/login" },
];

// Services mega menu: services, then company pages, then a booking call to action.
export const megaMenu = {
  services: catalog.map((service) => ({ id: service.id, label: service.menuLabel, note: service.summary, href: servicePath(service) })),
  company: [
    { label: "About Us", note: "Who we are and how we work", href: "/about" },
    { label: "In The News", note: "Our blog: tint news and tips", href: "/inspiration" },
    { label: "Packages", note: "Compare the four film tiers", href: "/#packages" },
  ],
};

export const cta = {
  quote: { label: "Get a Free Quote", href: "/#quote" },
  call: `Call or Text ${business.phone.display}`,
  pricing: "Get pricing for your vehicle",
};

export const announcement = {
  text: "Queen Creek opens Friday, Jan. 1, 2027",
  href: "/#locations",
};

export const hero = {
  eyebrow: "East Valley window tint",
  headline: "Built for Arizona Heat.",
  subhead:
    "Certified XPEL window film for cars, homes and storefronts. Cooler cabins, less glare and up to 99% UV protection, installed by a local shop in Mesa and Queen Creek.",
  badge: "XPEL Certified Dealer",
  // Stock photo (Unsplash License, free for commercial use). Replace with a photo of an A1Z Tint install when available.
  image: {
    src: "/a1z/hero-vehicle.jpg",
    alt: "Black SUV with glowing headlights, front view, on a dark studio floor",
    credit: { name: "Rob Wingate", href: "https://unsplash.com/photos/RSiiCx2RYK8" },
  },
};

// Stock photos (Unsplash License). Replace with photos of real A1Z Tint installs when available.
const serviceImages: Record<ServiceId, { src: string; alt: string; credit: { name: string; href: string }; tone?: string }> = {
  automotive: {
    src: "/a1z/service-auto.jpg",
    alt: "Close-up of a black car's side mirror reflecting the car's dark glass and traffic behind",
    credit: { name: "Waldemar Brandt", href: "https://unsplash.com/photos/5m1AJTzf9d4" },
    // Mutes the bright green foliage so it sits with the darker photos. Remove for a real install photo.
    tone: "saturate-[.35] brightness-[.85]",
  },
  residential: {
    src: "/a1z/service-residential.jpg",
    alt: "Open-plan living and dining room with floor-to-ceiling windows and soft daylight",
    credit: { name: "Monaz Hastam", href: "https://unsplash.com/photos/V8mu0tk85VQ" },
  },
  commercial: {
    src: "/a1z/service-commercial.jpg",
    alt: "Angular office building with a reflective blue glass facade against a cloudy sky",
    credit: { name: "ETA+", href: "https://unsplash.com/photos/D5l_ka0rbEo" },
  },
};
export const services = catalog.map((service) => ({ ...service, href: servicePath(service), image: serviceImages[service.id] }));

// Good / better / best comparison. Confirm every value with the owner.
export const packages = {
  heading: "Film packages",
  intro: "Four tiers for vehicles. Pick the heat rejection that fits your vehicle and budget.",
  confirm: true,
  tiers: filmTiers,
  warranty: "[WARRANTY DETAILS]",
};

export const why = [
  { title: "XPEL Certified", body: "Certified installer of XPEL window film." },
  { title: "5-Star Rated", body: "Rated 5.0 by 78 customers on Google." },
  { title: "Professional Install", body: "Careful prep and clean edges on every window." },
  { title: "Local East Valley Shop", body: "Shops in Mesa and, from Jan. 1, 2027, Queen Creek." },
];

const mapEmbedUrl = (shop: BusinessLocation) => `https://www.google.com/maps?q=${encodeURIComponent(addressLine(shop))}&output=embed`;

const shopImages = {
  mesa: { src: "/a1z/location-mesa.jpg", alt: "A1Z Tint Mesa shop: a tan building with a red tile awning and an open service bay" },
  "queen-creek": { src: "/a1z/location-queen-creek.jpg", alt: "A1Z Tint Queen Creek shop: a white building with an open service bay and visitor parking" },
};

export const locations = shops.map((shop) => ({
  id: shop.id,
  mapEmbed: mapEmbedUrl(shop),
  name: shop.name,
  status: shop.statusLabel,
  statusTone: shop.status === "open" ? ("open" as const) : ("soon" as const),
  street: shop.address.street,
  cityLine: `${shop.address.city}, ${shop.address.region} ${shop.address.postalCode}`,
  hours: shop.hours as string,
  image: shopImages[shop.id],
  directions: directionsUrl(shop),
  googleDirections: googleDirectionsUrl(shop),
  appleMaps: appleMapsUrl(shop),
  address: addressLine(shop),
}));

export const legalLinks = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Text/email opt-in", href: "/opt-in" },
  { label: "Opt-out", href: "/opt-out" },
];
export const loginLink = { label: "Log in", href: "/login" };

export const steps = [
  { title: "Request a quote", body: "Tell us about your vehicle or property. We reply with options and pricing." },
  { title: "Pick your film", body: "Compare tiers in person or by text and choose the heat rejection you want." },
  { title: "Book your install", body: "Pick a shop and a weekday time. We confirm before anything is final." },
];

// Placeholder cards only. Replace each with a real Google review (name, text) before presenting.
export const reviews = [
  { author: "[CUSTOMER NAME]", detail: "[VEHICLE / SERVICE]", text: "[Replace with a real Google review]" },
  { author: "[CUSTOMER NAME]", detail: "[VEHICLE / SERVICE]", text: "[Replace with a real Google review]" },
  { author: "[CUSTOMER NAME]", detail: "[VEHICLE / SERVICE]", text: "[Replace with a real Google review]" },
];

export const quoteForm = {
  heading: "Get a free quote",
  intro: "Send us the basics and we'll get back to you with options and pricing.",
  propertyTypes,
  services: serviceChoices,
  locations: shops.map((shop) => shop.name) as string[],
  success: "Thanks! Your request is in. We'll call or text to confirm your appointment and pricing.",
};

// Shop hours live in lib/business/profile.ts. Online booking times (weekdays, 9 AM to 3 PM start times) live in lib/bookings/hours.ts.

export const footer = {
  blurb: "Certified XPEL window film for vehicles, homes and businesses across the East Valley.",
};

