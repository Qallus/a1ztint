import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { brand, contact, footer, legalLinks, locations, loginLink, services } from "./data";
import { Logo } from "./logo";
import { PlaceholderText } from "./placeholder-text";
import { SocialLinks } from "./social-links";

const company = [
  { label: "About", href: "/about" },
  { label: "Film packages", href: "/#packages" },
  { label: "Reviews", href: "/#reviews" },
  { label: "In The News", href: "/inspiration" },
  { label: "Contact", href: "/contact" },
  { label: "Book online", href: "/book" },
];

const heading = "a1z-display mb-4 text-lg";
const linkClass = "text-[var(--a1z-muted)] transition-colors hover:text-[var(--a1z-text)]";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--a1z-line)] bg-[var(--a1z-surface)]">
      {/* Brand and links */}
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 grid-cols-2 sm:px-6 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
        <div className="col-span-2 space-y-5 lg:col-span-1">
          <Logo size="lg" />
          <p className="max-w-xs text-sm text-[var(--a1z-muted)]">{footer.blurb}</p>
          <SocialLinks />
        </div>

        <nav aria-label="Services" className="text-sm">
          <h2 className={heading}>Services</h2>
          <ul className="space-y-2.5">
            {services.map((service) => <li key={service.id}><Link href={service.href} className={linkClass}>{service.menuLabel}</Link></li>)}
            <li><Link href="/services" className={linkClass}>All services</Link></li>
          </ul>
        </nav>

        <nav aria-label="Company" className="text-sm">
          <h2 className={heading}>Company</h2>
          <ul className="space-y-2.5">
            {company.map((item) => <li key={item.href}><Link href={item.href} className={linkClass}>{item.label}</Link></li>)}
          </ul>
        </nav>

        <div className="col-span-2 text-sm lg:col-span-1">
          <h2 className={heading}>Offers and tips</h2>
          <p className="text-[var(--a1z-muted)]">Get offers and film care tips by text or email. Stop any time.</p>
          <Link href="/opt-in" className="a1z-btn a1z-btn-ghost mt-4">Sign up for updates <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
      </div>

      {/* Contact row */}
      <div className="border-t border-[var(--a1z-line)]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <h2 className="a1z-display mb-2 text-base">Call or text</h2>
            <a href={contact.tel} className="flex items-center gap-2 font-semibold hover:text-[var(--a1z-accent)]">
              <Phone className="h-4 w-4 text-[var(--a1z-accent)]" aria-hidden /> {contact.phoneDisplay}
            </a>
          </div>
          <div>
            <h2 className="a1z-display mb-2 text-base">Email</h2>
            <p className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0 text-[var(--a1z-accent)]" aria-hidden /> <PlaceholderText value={contact.email} /></p>
          </div>
          {locations.map((location) => (
            <div key={location.id}>
              <h2 className="a1z-display mb-2 text-base">
                {location.name} shop
                {location.statusTone === "soon" && <span className="ml-2 align-middle text-[11px] font-bold normal-case tracking-normal text-[var(--a1z-accent)] [font-family:var(--a1z-font-body)]">{location.status}</span>}
              </h2>
              <a href={location.directions} target="_blank" rel="noopener noreferrer" aria-label={`${location.street}, ${location.cityLine}. Open in Google Maps`} className="flex gap-2 text-[var(--a1z-muted)] hover:text-[var(--a1z-text)]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--a1z-accent)]" aria-hidden />
                <address className="not-italic">{location.street}<br />{location.cityLine}</address>
              </a>
              <p className="mt-1 pl-6 text-xs text-[var(--a1z-muted)]">Hours: <PlaceholderText value={location.hours} /></p>
            </div>
          ))}
        </div>
      </div>

      {/* Sub-footer: one row, copyright left and legal links right. Stacks on small screens. */}
      <div className="border-t border-[var(--a1z-line)] bg-[var(--a1z-bg)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-[var(--a1z-muted)] sm:px-6 md:flex-row md:items-center md:justify-between">
          <p>&copy; {new Date().getFullYear()} {brand.name}. All rights reserved. {brand.filmBrand} is a trademark of its owner.</p>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {[...legalLinks, loginLink].map((item, index) => (
                <li key={item.href} className="flex items-center gap-2">
                  {index > 0 && <span aria-hidden className="text-[var(--a1z-line)]">•</span>}
                  <Link href={item.href} className="hover:text-[var(--a1z-text)]">{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
