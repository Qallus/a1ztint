"use client";

// Recent projects: a sliding row of photo cards. Each card opens a lightbox that steps through every photo.
// Photos come from a1ztint.com (resized, with location data removed). Titles describe only what the photo shows.
// [PROJECT DETAILS]: the film and shades used on each vehicle are not known yet. Add them when the owner confirms.
import * as React from "react";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { SectionHeading } from "./section-heading";
import { PlaceholderText } from "./placeholder-text";

type Project = { src: string; title: string; wide: boolean };

const projects: Project[] = [
  { src: "IMG_0017", title: "Rolls-Royce sedan", wide: true },
  { src: "IMG_9728-1", title: "Red McLaren", wide: true },
  { src: "IMG_0436", title: "White luxury sedan", wide: true },
  { src: "IMG_2438", title: "Grey Lamborghini", wide: true },
  { src: "IMG_2437", title: "Silver McLaren", wide: true },
  { src: "IMG_0008", title: "Rolls-Royce grille", wide: false },
  { src: "IMG_9169", title: "Classic red pickup", wide: true },
  { src: "IMG_9023", title: "White Range Rover", wide: false },
  { src: "IMG_8325", title: "White Hummer EV", wide: false },
  { src: "IMG_7740", title: "White Mercedes G-Class, rear", wide: false },
  { src: "IMG_7741", title: "White Mercedes G-Class, front", wide: false },
  { src: "IMG_7649-1", title: "White Ford Bronco", wide: false },
  { src: "IMG_4759", title: "Grey GMC Canyon", wide: false },
  { src: "IMG_4540", title: "White Genesis SUV", wide: false },
  { src: "IMG_0689", title: "Silver Nissan GT-R", wide: false },
];

const photo = (project: Project) => `/a1z/projects/${project.src}.jpg`;

export function Projects() {
  const track = React.useRef<HTMLUListElement>(null);
  const portal = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState<number | null>(null);
  const [edges, setEdges] = React.useState({ start: true, end: false });

  const updateEdges = React.useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);

  React.useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [updateEdges]);

  // Prev/next move the row by about one screen of cards.
  const slide = (direction: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector("li");
    const step = card ? card.getBoundingClientRect().width + 16 : el.clientWidth;
    el.scrollBy({ left: direction * Math.max(step, Math.floor(el.clientWidth / step) * step), behavior: "smooth" });
  };

  const count = projects.length;
  const step = (by: number) => setOpen((index) => (index === null ? index : (index + by + count) % count));
  const current = open === null ? null : projects[open];

  return (
    <section id="projects" aria-labelledby="a1z-projects-title" className="overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading id="a1z-projects-title" eyebrow="Our work" title="Recent projects" intro="A few of the vehicles we've tinted. Tap a photo to see it larger." />
          <div className="flex gap-2">
            <SlideButton label="Previous projects" disabled={edges.start} onClick={() => slide(-1)}><ChevronLeft aria-hidden className="h-5 w-5" /></SlideButton>
            <SlideButton label="Next projects" disabled={edges.end} onClick={() => slide(1)}><ChevronRight aria-hidden className="h-5 w-5" /></SlideButton>
          </div>
        </div>

        <ul
          ref={track}
          onScroll={updateEdges}
          aria-label="Project photos"
          className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-4 [scrollbar-width:thin] motion-reduce:scroll-auto"
        >
          {projects.map((project, index) => (
            <li key={project.src} className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-[31.5%]">
              <button
                type="button"
                onClick={() => setOpen(index)}
                aria-label={`Open photo ${index + 1} of ${count}: ${project.title}`}
                className="group block w-full overflow-hidden rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface-2)] text-left transition-shadow duration-200 hover:shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)]"
              >
                <span className="relative block aspect-[4/3] overflow-hidden">
                  <Image
                    src={photo(project)}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 360px, (min-width: 640px) 46vw, 78vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <span className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Expand aria-hidden className="h-4 w-4" />
                  </span>
                </span>
                <span className="block p-4">
                  <span className="block font-semibold">{project.title}</span>
                  <span className="mt-1 block text-sm text-[var(--a1z-muted)]">Film: <PlaceholderText value="[FILM USED]" /></span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* The lightbox renders inside this section so it keeps the A1Z fonts and theme. */}
      <div ref={portal} />
      <Dialog.Root open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <Dialog.Portal container={portal.current}>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/90 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content
            aria-describedby={undefined}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") step(1);
              if (event.key === "ArrowLeft") step(-1);
            }}
            className="fixed inset-0 z-[61] flex flex-col p-3 text-white focus:outline-none sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <Dialog.Title className="text-sm font-semibold sm:text-base">
                {current?.title} <span className="font-normal text-white/70">· {open === null ? 0 : open + 1} of {count}</span>
              </Dialog.Title>
              <Dialog.Close aria-label="Close" className="rounded-full p-2 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                <X aria-hidden className="h-6 w-6" />
              </Dialog.Close>
            </div>
            <div className="relative mt-3 min-h-0 flex-1">
              {current && (
                <Image
                  key={current.src}
                  src={photo(current)}
                  alt={current.title}
                  fill
                  sizes="100vw"
                  className="object-contain"
                  priority
                />
              )}
              <LightboxButton label="Previous photo" side="left" onClick={() => step(-1)}><ChevronLeft aria-hidden className="h-7 w-7" /></LightboxButton>
              <LightboxButton label="Next photo" side="right" onClick={() => step(1)}><ChevronRight aria-hidden className="h-7 w-7" /></LightboxButton>
            </div>
            <p className="mt-3 text-center text-xs text-white/70">Use the arrow keys or the buttons to move between photos.</p>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}

function SlideButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-11 w-11 place-items-center rounded-full border border-[var(--a1z-line)] bg-[var(--a1z-surface)] text-[var(--a1z-text)] transition-colors hover:border-[var(--a1z-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function LightboxButton({ label, side, onClick, children }: { label: string; side: "left" | "right"; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`absolute top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${side === "left" ? "left-1 sm:left-3" : "right-1 sm:right-3"}`}
    >
      {children}
    </button>
  );
}
