import { PageHero, PageShell } from "./page-shell";
import { PlaceholderText } from "./placeholder-text";

export type LegalSection = { title: string; body: string[] };

/** Splits out [PLACEHOLDERS] so they stand out in running text. */
function withPlaceholders(text: string) {
  return text.split(/(\[[A-Z][A-Z ,/&-]*\])/).map((part, index) => (index % 2 ? <PlaceholderText key={index} value={part} /> : part));
}

export function DraftNotice() {
  return (
    <p role="note" className="rounded-xl border border-[var(--a1z-accent)] px-4 py-3 text-sm font-semibold">
      Draft for legal review. Not final until a lawyer and the owner approve it.
    </p>
  );
}

export function LegalPage({ title, sections }: { title: string; sections: LegalSection[] }) {
  return (
    <PageShell>
      <PageHero eyebrow="Legal" title={title} />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <DraftNotice />
        <p className="mt-6 text-sm text-[var(--a1z-muted)]">Effective date: <PlaceholderText value="[EFFECTIVE DATE]" /></p>
        <article className="a1z-prose mt-4">
          {sections.map((section) => (
            <section key={section.title}>
              <h2>{section.title}</h2>
              {section.body.map((paragraph) => <p key={paragraph} className="mt-3">{withPlaceholders(paragraph)}</p>)}
            </section>
          ))}
        </article>
      </div>
    </PageShell>
  );
}
