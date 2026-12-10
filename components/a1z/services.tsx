"use client";

// Homepage service cards in a sliding row: 1.5 cards show on phones, 2.5 on tablets and 3.5 on desktops.
// Swipe or scroll sideways; the arrow buttons move one card at a time.
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";
import { homeCards } from "./data";
import { SectionHeading } from "./section-heading";

export function Services() {
  const rail = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const update = () => setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const move = (direction: 1 | -1) => {
    const el = rail.current;
    const card = el?.querySelector("li");
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: reduced ? "auto" : "smooth" });
  };

  const arrow = "grid h-10 w-10 place-items-center rounded-full border border-[var(--a1z-line)] text-[var(--a1z-text)] transition-colors hover:bg-[var(--a1z-surface-2)] disabled:opacity-35 disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)]";

  return (
    <section id="services" aria-labelledby="a1z-services-title" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="flex items-end justify-between gap-6">
        <SectionHeading
          id="a1z-services-title"
          eyebrow="Services"
          title="Tint for every kind of glass"
          intro="Window film for your truck, your living room, your storefront or your boat."
        />
        <div className="hidden shrink-0 gap-2 sm:flex">
          <button type="button" onClick={() => move(-1)} disabled={edges.start} aria-label="Previous services" aria-controls="a1z-service-rail" className={arrow}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" onClick={() => move(1)} disabled={edges.end} aria-label="More services" aria-controls="a1z-service-rail" className={arrow}>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      <ul
        id="a1z-service-rail"
        ref={rail}
        className="mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {homeCards.map((card) => (
          <li
            key={card.id}
            className="flex w-[calc((100%-1.5rem)/1.5)] shrink-0 snap-start sm:w-[calc((100%-3rem)/2.5)] lg:w-[calc((100%-4.5rem)/3.5)]"
          >
            <article className="group relative flex w-full flex-col overflow-hidden rounded-xl border border-[var(--a1z-line)] bg-[var(--a1z-surface)] shadow-sm transition-[border-color,box-shadow] hover:border-[var(--a1z-muted)] hover:shadow-md has-[>a:focus-visible]:ring-2 has-[>a:focus-visible]:ring-[var(--a1z-accent)]">
              {/* The whole card is one link, laid over everything; the photo credit sits above it. */}
              <a href={card.href} aria-label={card.name} className="absolute inset-0 z-[5] rounded-xl focus-visible:outline-none" />
              {/* Photo with a dark overlay; the eyebrow and title sit on its top section. */}
              <div className="relative aspect-[16/11]">
                <Image src={card.image.src} alt={card.image.alt} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 40vw, 66vw" className={cn("object-cover", card.tone)} />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/35 to-black/10" />
                <div className="absolute inset-x-0 top-0 p-5">
                  <p className="inline-block rounded-full bg-black/90 px-2.5 py-0.5 text-xs font-normal text-white">{card.summary}</p>
                  <h3 className="a1z-display mt-2 text-2xl leading-tight text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.45)]">
                    {card.name}
                  </h3>
                </div>
                {card.credit && (
                  <a href={card.credit.href} target="_blank" rel="noopener noreferrer" className="absolute bottom-1.5 right-2 z-10 rounded bg-black/50 px-1.5 text-[10px] text-white/80 hover:text-white">
                    Photo: {card.credit.name} / Unsplash
                  </a>
                )}
              </div>
              <div className="flex flex-1 flex-col px-3.5 py-3 sm:px-4 sm:py-3.5">
                {/* Short benefits in two columns. Keep each one to about 15 characters so it stays on one line. */}
                <ul className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px] text-[var(--a1z-text)] xl:gap-x-3 xl:text-xs">
                  {card.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-1.5 sm:whitespace-nowrap">
                      <Check className="mt-px h-3 w-3 shrink-0 xl:h-3.5 xl:w-3.5" aria-hidden />
                      {benefit}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
