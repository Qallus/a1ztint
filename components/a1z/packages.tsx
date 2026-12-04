import { cn } from "@/lib/layeredfx/utils";
import { packages } from "./data";
import { PlaceholderText } from "./placeholder-text";
import { SectionHeading } from "./section-heading";

export function Packages() {
  return (
    <section id="packages" aria-labelledby="a1z-packages-title" className="border-y border-[var(--a1z-line)] bg-[var(--a1z-surface)]">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHeading id="a1z-packages-title" eyebrow="Good / Better / Best" title={packages.heading} intro={packages.intro} />

        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {packages.tiers.map((tier) => (
            <li
              key={tier.id}
              className={cn(
                // The whole card is a link to /book with this package chosen (the link below stretches over the card).
                "group relative flex flex-col rounded-[var(--a1z-radius)] border bg-[var(--a1z-surface-2)] p-6 transition-[box-shadow,transform] duration-200 hover:-translate-y-1 hover:shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] focus-within:shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                tier.popular ? "border-[var(--a1z-accent)] shadow-[0_0_0_1px_var(--a1z-accent)] hover:shadow-[0_0_0_1px_var(--a1z-accent),0_18px_40px_-12px_rgb(0_0_0/0.45)] lg:-translate-y-2 lg:hover:-translate-y-3" : "border-[var(--a1z-line)] hover:border-[var(--a1z-muted)]",
              )}
            >
              {tier.popular && (
                <span className="absolute -top-3 left-6 rounded-full bg-[var(--a1z-accent)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--a1z-accent-ink)]">
                  Most Popular
                </span>
              )}
              <p className="a1z-eyebrow">{tier.level}</p>
              <h3 className="a1z-display mt-1 text-2xl">{tier.name}</h3>
              <p className="mt-2 text-sm text-[var(--a1z-muted)]">{tier.description}</p>

              <dl className="mb-6 mt-6 space-y-3 border-t border-[var(--a1z-line)] pt-5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[var(--a1z-muted)]">Heat (IR) rejection</dt>
                  <dd className="font-bold"><PlaceholderText value={tier.irRejection} /></dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[var(--a1z-muted)]">UV rejection</dt>
                  <dd className="font-bold"><PlaceholderText value={tier.uvRejection} /></dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[var(--a1z-muted)]">Price</dt>
                  <dd className="font-bold"><PlaceholderText value={tier.price} /></dd>
                </div>
              </dl>

              <a
                href={`/book?service=automotive&tier=${tier.id}`}
                className={cn("a1z-btn mt-auto w-full after:absolute after:inset-0 after:rounded-[var(--a1z-radius)] after:content-['']", tier.popular ? "a1z-btn-primary" : "a1z-btn-ghost")}
                aria-label={`Book ${tier.name}`}
              >
                Book this package
              </a>
            </li>
          ))}
        </ol>

        <p className="mt-8 text-sm text-[var(--a1z-muted)]">
          Warranty: <PlaceholderText value={packages.warranty} />
        </p>
      </div>
    </section>
  );
}
