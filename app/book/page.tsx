import { BookingForm } from "@/components/a1z/booking-form";
import { contact } from "@/components/a1z/data";
import { PageHero, PageShell } from "@/components/a1z/page-shell";
import { locations } from "@/lib/business/profile";
import { filmTiers, serviceById } from "@/lib/services/catalog.mjs";

export const metadata = { title: "Book | A1Z Tint", description: "Request a window tint appointment in Mesa or Queen Creek.", alternates: { canonical: "/book" } };

// Links can preselect a choice, such as /book?service=automotive&location=mesa&tier=nano-ceramic.
// A film package (tier) only applies to automotive tint, so it also selects automotive.
export default async function BookPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const tier = filmTiers.find((item) => item.id === query.tier)?.id ?? "";
  const service = tier ? "automotive" : String(query.service ?? "");
  return (
    <PageShell>
      <PageHero eyebrow="Book" title="Request an appointment" intro={`Pick a service, a shop and a weekday time. Prefer to talk? Call or text ${contact.phoneDisplay}.`} />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <BookingForm
          initialService={serviceById(service)?.name}
          initialLocation={locations.find((shop) => shop.id === query.location)?.name}
          initialTier={tier}
        />
      </div>
    </PageShell>
  );
}
