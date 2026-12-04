import { ContactForm } from "@/components/a1z/contact-form";
import { contact } from "@/components/a1z/data";
import { DraftNotice } from "@/components/a1z/legal-page";
import { PageHero, PageShell } from "@/components/a1z/page-shell";

export const metadata = { title: "Opt out of updates | A1Z Tint", alternates: { canonical: "/opt-out" } };

export default function Page() {
  return (
    <PageShell>
      <PageHero eyebrow="Text and email" title="Opt out of updates" intro={`For texts, reply HELP for help or STOP to stop. You can also call ${contact.phoneDisplay}.`} />
      <div className="mx-auto grid max-w-3xl gap-6 px-4 py-12 sm:px-6">
        <DraftNotice />
        <ContactForm kind="opt-out" />
      </div>
    </PageShell>
  );
}
