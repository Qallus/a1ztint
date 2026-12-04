import Link from "next/link";
import { MessageSquare, Navigation, Phone } from "lucide-react";
import { ContactForm } from "@/components/a1z/contact-form";
import { contact, locations } from "@/components/a1z/data";
import { PageHero, PageShell } from "@/components/a1z/page-shell";
import { PlaceholderText } from "@/components/a1z/placeholder-text";

export const metadata = { title: "Contact | A1Z Tint", description: "Call, text or message A1Z Tint. Shops in Mesa and, from Jan. 1, 2027, Queen Creek.", alternates: { canonical: "/contact" } };

export default function Page() {
  return (
    <PageShell>
      <PageHero eyebrow="Contact" title="Talk to A1Z Tint" intro="Call, text or send a message.">
        <a href={contact.tel} className="a1z-btn a1z-btn-primary"><Phone className="h-4 w-4" aria-hidden /> Call {contact.phoneDisplay}</a>
        <a href={contact.sms} className="a1z-btn a1z-btn-ghost"><MessageSquare className="h-4 w-4" aria-hidden /> Text {contact.phoneDisplay}</a>
        <Link href="/book" className="a1z-btn a1z-btn-ghost">Book an appointment</Link>
      </PageHero>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.3fr_1fr]">
        <ContactForm />
        <div className="grid content-start gap-6">
          <p className="text-sm">Email: <PlaceholderText value={contact.email} /></p>
          {locations.map((shop) => (
            <section key={shop.id} aria-label={`${shop.name} location`} className="overflow-hidden rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface)]">
              <iframe title={`Map of A1Z Tint ${shop.name}`} src={shop.mapEmbed} loading="lazy" referrerPolicy="no-referrer" className="block h-56 w-full border-0" />
              <div className="p-5 text-sm">
                <h2 className="a1z-display text-2xl">{shop.name}</h2>
                <p className="mt-1 font-semibold">{shop.status}</p>
                <address className="mt-2 not-italic text-[var(--a1z-muted)]">{shop.street}<br />{shop.cityLine}</address>
                <p className="mt-2 text-[var(--a1z-muted)]">Hours: <PlaceholderText value={shop.hours} /></p>
                <a href={shop.directions} target="_blank" rel="noopener noreferrer" aria-label={`Get directions to A1Z Tint ${shop.name}`} className="mt-3 inline-flex items-center gap-2 font-semibold text-[var(--a1z-accent)] hover:underline"><Navigation className="h-4 w-4" aria-hidden /> Get directions</a>
              </div>
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
