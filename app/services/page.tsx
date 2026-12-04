import Link from "next/link";
import { Packages } from "@/components/a1z/packages";
import { PageHero, PageShell } from "@/components/a1z/page-shell";
import { Services } from "@/components/a1z/services";

export const metadata = { title: "Services | A1Z Tint", description: "Automotive, residential and commercial window film in Mesa and Queen Creek, Arizona.", alternates: { canonical: "/services" } };

export default function Page() {
  return (
    <PageShell>
      <PageHero eyebrow="Services" title="Window film for vehicles, homes and businesses" intro="Choose a service to see how it helps and what to send us for a quote.">
        <Link href="/book" className="a1z-btn a1z-btn-primary">Book an appointment</Link>
        <Link href="/contact" className="a1z-btn a1z-btn-ghost">Ask a question</Link>
      </PageHero>
      <Services />
      <Packages />
    </PageShell>
  );
}
