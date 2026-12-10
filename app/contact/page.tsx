import Link from "next/link";
import { ArrowDown, ArrowRight, CalendarCheck, Clock, Layers, Mail, MessageSquare, Phone } from "lucide-react";
import { ContactRequest } from "@/components/a1z/contact-request";
import { contact, locations } from "@/components/a1z/data";
import { LocationMaps } from "@/components/a1z/location-maps";
import { PageHero, PageShell } from "@/components/a1z/page-shell";
import { PlaceholderText } from "@/components/a1z/placeholder-text";
import { SocialLinks } from "@/components/a1z/social-links";
import { topicById, type ContactTopicId } from "@/lib/contact/topics";

export const metadata = { title: "Contact | A1Z Tint", description: "Call, text or message A1Z Tint. Shops in Mesa and, from Jan. 1, 2027, Queen Creek.", alternates: { canonical: "/contact" } };

const card = "rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface)] p-5";

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  // /contact?topic=appointment opens the form on that topic.
  const initialTopic = topicById((await searchParams).topic)?.id as ContactTopicId | undefined;
  // Every shop shares the same hours today. If they differ, show each shop's own hours.
  const hours = [...new Set(locations.map((shop) => shop.hours))];

  return (
    <PageShell>
      <PageHero eyebrow="Get in touch" title="Let's talk tint" intro="Pricing a new install, changing a booked visit, a question about film you already have, or tint for your business: tell us what you need.">
        <a href="#message" className="a1z-btn a1z-btn-primary">Send us a message <ArrowDown className="h-4 w-4" aria-hidden /></a>
        <a href={contact.tel} className="a1z-btn a1z-btn-ghost"><Phone className="h-4 w-4" aria-hidden /> Call {contact.phoneDisplay}</a>
        <a href={contact.sms} className="a1z-btn a1z-btn-ghost"><MessageSquare className="h-4 w-4" aria-hidden /> Text us</a>
      </PageHero>

      <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-10">
        <ContactRequest initialTopic={initialTopic} />

        {/* Stays in view while the form scrolls. Kept short enough to fit a laptop screen. */}
        <aside aria-label="Other ways to reach us" className="grid gap-3 lg:sticky lg:top-[calc(var(--a1z-header-h)+3.5rem)]">
          <section className={card} aria-labelledby="reach-title">
            <h2 id="reach-title" className="font-bold">Reach us</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--a1z-accent)]" aria-hidden />
                <span>
                  <span className="block font-semibold">Call or text</span>
                  <a href={contact.tel} className="text-[var(--a1z-muted)] hover:text-[var(--a1z-text)]">{contact.phoneDisplay}</a>
                </span>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[var(--a1z-accent)]" aria-hidden />
                <span>
                  <span className="block font-semibold">Email</span>
                  <span className="text-[var(--a1z-muted)]"><PlaceholderText value={contact.email} /></span>
                </span>
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--a1z-accent)]" aria-hidden />
                <span>
                  <span className="block font-semibold">Hours</span>
                  {hours.length === 1
                    ? <span className="text-[var(--a1z-muted)]"><PlaceholderText value={hours[0]} /></span>
                    : locations.map((shop) => <span key={shop.id} className="block text-[var(--a1z-muted)]">{shop.name}: <PlaceholderText value={shop.hours} /></span>)}
                </span>
              </li>
            </ul>
            <div className="mt-5">
              <LocationMaps />
            </div>
            <div className="mt-5 flex items-center justify-between gap-4 border-t border-[var(--a1z-line)] pt-5">
              <h3 className="text-sm font-bold">Follow us</h3>
              <SocialLinks />
            </div>
          </section>

          <nav aria-label="Next steps" className="divide-y divide-[var(--a1z-line)] overflow-hidden rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface)]">
            {[
              { href: "/book", Icon: CalendarCheck, title: "Ready to book?", note: "Pick a shop and a weekday time online." },
              { href: "/#packages", Icon: Layers, title: "Comparing films?", note: "See the four vehicle packages side by side." },
            ].map(({ href, Icon, title, note }) => (
              <Link key={href} href={href} className="group flex items-center gap-3 px-5 py-4 transition-colors hover:bg-[var(--a1z-surface-2)]">
                <Icon className="h-4 w-4 shrink-0 text-[var(--a1z-accent)]" aria-hidden />
                <span className="flex-1">
                  <span className="block text-sm font-bold">{title}</span>
                  <span className="block text-xs text-[var(--a1z-muted)]">{note}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--a1z-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--a1z-text)]" aria-hidden />
              </Link>
            ))}
          </nav>
        </aside>
      </div>
    </PageShell>
  );
}
