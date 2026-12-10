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
  // Page heading for search engines and screen readers. The slides below carry the visible headlines.
  title: "A1Z Tint: XPEL window film in Mesa and Queen Creek",
  badge: "XPEL Certified Dealer",
  /**
   * Video slides. Videos and copy are XPEL marketing material (xpel.com). A1Z sells XPEL as a dealer:
   * CONFIRM A1Z may use them, and that A1Z offers paint protection film and marine film before going live.
   * Each video is about 8 to 9 seconds; the slide moves on when it ends. All four are H.264 MP4, which every browser plays,
   * converted from the originals in docs/xpel/videos (no sound, at most 1920 px wide).
   */
  slides: [
    { id: "ppf", eyebrow: "Paint protection film", headline: "Armor for Your Auto", subhead: "Keep your ride looking slick and scratch-free.", sources: [{ src: "/a1z/hero/ppf.mp4", type: "video/mp4" }], poster: "/a1z/hero/ppf-poster.jpg", cta: { label: "Ask about PPF", href: "/contact?topic=quote#message" } },
    { id: "tint", eyebrow: "Window tint", headline: "Cooler, Outside and In", subhead: "Block the glare and cruise in style.", sources: [{ src: "/a1z/hero/window-tint.mp4", type: "video/mp4" }], poster: "/a1z/hero/window-tint-poster.jpg", cta: { label: "Explore window tint", href: "/services/automotive" } },
    { id: "live-fully", eyebrow: "Built for real life.", headline: "Live Fully", subhead: "Nice things are meant to be part of real life, not saved for special occasions.", sources: [{ src: "/a1z/hero/live-fully.mp4", type: "video/mp4" }], poster: "/a1z/hero/live-fully-poster.jpg", cta: { label: "Learn more", href: "/about" } },
    { id: "marine", eyebrow: "Marine, boats & watercraft", headline: "Smooth Sailing", subhead: "Shield your boat, stay calm, and sail on.", sources: [{ src: "/a1z/hero/marine.mp4", type: "video/mp4" }], poster: "/a1z/hero/marine-poster.jpg", cta: { label: "Ask about marine film", href: "/contact?topic=quote#message" } },
  ],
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
// Homepage service card photos, from XPEL marketing material (confirm A1Z may use them). Service pages keep the larger
// photos above: the residential card photo is only 375 px wide, too small for a half-page image.
const cardImages: Partial<Record<ServiceId, { src: string; alt: string }>> = {
  automotive: { src: "/a1z/service-auto-xpel.jpg", alt: "Yellow sports sedan parked on a hillside road, its driver stepping out" },
  residential: { src: "/a1z/service-residential-xpel.jpg", alt: "Parent and child on a sofa beside floor-to-ceiling windows" },
};
export const services = catalog.map((service) => ({ ...service, href: servicePath(service), image: serviceImages[service.id], cardImage: cardImages[service.id] }));

// Homepage service cards: the three services plus a marine card. Marine has no service page or booking option yet,
// so it links to the quote form. CONFIRM A1Z offers marine film and may use the XPEL photo before going live.
// Short card versions of each service's benefits (the service pages keep the full wording).
const cardBenefits: Record<string, string[]> = {
  automotive: ["Eliminate Glare", "Reduce Temps", "UV Protection", "Improve Privacy"],
  residential: ["Less Heat", "Less Glare", "Slows Fading", "Privacy"],
  commercial: ["Less Heat", "Screen Glare", "Uniform Look", "Privacy"],
};
export const homeCards = [
  ...services.map((service) => ({
    id: service.id as string,
    name: service.name,
    summary: service.summary,
    body: service.body,
    benefits: cardBenefits[service.id] ?? service.benefits,
    href: service.href,
    image: service.cardImage ?? { src: service.image.src, alt: service.image.alt },
    tone: service.cardImage ? undefined : service.image.tone,
    credit: service.cardImage ? undefined : service.image.credit,
  })),
  {
    id: "marine",
    name: "Marine Film",
    summary: "Boats and watercraft",
    body: "Film for your boat, to help with sun and wear out on the water.",
    benefits: ["Boats", "Watercraft", "Sun & Wear", "Call or Text"],
    href: "/contact?topic=quote#message",
    image: { src: "/a1z/hero/marine-poster.jpg", alt: "Installer applying clear film to the hull of a boat on a trailer" },
    tone: undefined as string | undefined,
    credit: undefined as { name: string; href: string } | undefined,
  },
];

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

