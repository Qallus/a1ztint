import Link from "next/link";
import { AboutProfiles } from "@/components/a1z/about-profiles";
import { Locations } from "@/components/a1z/locations";
import { PageHero, PageShell } from "@/components/a1z/page-shell";
import { PlaceholderText } from "@/components/a1z/placeholder-text";
import { business } from "@/lib/business/profile";
import { aboutProfiles } from "@/lib/profiles/server";

export const metadata = { title: "About | A1Z Tint", description: business.description, alternates: { canonical: "/about" } };
// Profiles are published and unpublished from the dashboard, so render on each request.
export const dynamic = "force-dynamic";

export default async function Page() {
  const groups = await aboutProfiles();
  return (
    <PageShell>
      <PageHero eyebrow="About A1Z Tint" title={business.headline} intro={business.description}>
        <Link href="/services" className="a1z-btn a1z-btn-primary">See our services</Link>
        <Link href="/contact" className="a1z-btn a1z-btn-ghost">Contact us</Link>
      </PageHero>
      <section aria-labelledby="about-story" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 id="about-story" className="a1z-display text-4xl">Our story</h2>
        <p className="mt-4"><PlaceholderText value="[COMPANY HISTORY]" /></p>
        {!groups.length && <><h2 className="a1z-display mt-10 text-4xl">Our team</h2><p className="mt-4"><PlaceholderText value="[STAFF]" /></p></>}
      </section>
      <AboutProfiles groups={groups} />
      <Locations />
    </PageShell>
  );
}
