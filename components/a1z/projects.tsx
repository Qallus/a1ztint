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
  // Custom scrollbar: how much of the row is visible (size) and how far it has scrolled (progress), both 0 to 1.
  const [bar, setBar] = React.useState({ size: 1, progress: 0 });
  const [dragging, setDragging] = React.useState(false);

  const updateEdges = React.useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    const room = el.scrollWidth - el.clientWidth;
    setBar({ size: Math.min(1, el.clientWidth / el.scrollWidth), progress: room > 0 ? Math.min(1, Math.max(0, el.scrollLeft / room)) : 0 });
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
          id="a1z-project-track"
          onScroll={updateEdges}
          aria-label="Project photos"
          className={`mt-10 flex gap-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${dragging ? "" : "snap-x snap-mandatory scroll-smooth motion-reduce:scroll-auto"}`}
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
        <ScrollBar target={track} size={bar.size} progress={bar.progress} onDrag={setDragging} onStep={slide} />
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

/**
 * A fully custom horizontal scrollbar for the project row: a thin rounded track with a red rounded handle and no
 * end arrows. Drag the handle, click the track to jump, or focus the handle and use the arrow, Home and End keys.
 * The browser's own scrollbar is hidden; touch swiping and trackpads still scroll the row as normal.
 */
function ScrollBar({ target, size, progress, onDrag, onStep }: {
  target: React.RefObject<HTMLUListElement | null>;
  size: number;
  progress: number;
  onDrag: (dragging: boolean) => void;
  onStep: (direction: 1 | -1) => void;
}) {
  const rail = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ x: number; left: number } | null>(null);
  if (size >= 0.999) return null;

  const moveTo = (left: number, smooth = false) => target.current?.scrollTo({ left, behavior: smooth ? "smooth" : "instant" });

  return (
    <div
      ref={rail}
      className="group relative mt-6 h-5 cursor-pointer touch-none select-none"
      onPointerDown={(event) => {
        // Clicking the track (not the handle) jumps so the handle centers on the click.
        const el = target.current, box = rail.current?.getBoundingClientRect();
        if (!el || !box || event.target !== event.currentTarget) return;
        const fraction = (event.clientX - box.left) / box.width - size / 2;
        moveTo((fraction / (1 - size)) * (el.scrollWidth - el.clientWidth), true);
      }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[var(--a1z-line)]" />
      <div
        role="scrollbar"
        aria-controls="a1z-project-track"
        aria-label="Scroll the project photos"
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        tabIndex={0}
        className="absolute top-1/2 h-1.5 -translate-y-1/2 cursor-grab rounded-full bg-[var(--a1z-accent)] transition-[height] duration-150 hover:h-2.5 active:cursor-grabbing active:h-2.5 group-hover:h-2.5 focus-visible:h-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--a1z-bg)]"
        style={{ width: `${size * 100}%`, left: `${(1 - size) * progress * 100}%` }}
        onPointerDown={(event) => {
          const el = target.current;
          if (!el) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, left: el.scrollLeft };
          onDrag(true);
        }}
        onPointerMove={(event) => {
          const el = target.current, box = rail.current?.getBoundingClientRect();
          if (!drag.current || !el || !box) return;
          // Moving the handle by the whole free track scrolls the row from start to end.
          const ratio = (el.scrollWidth - el.clientWidth) / (box.width * (1 - size));
          moveTo(drag.current.left + (event.clientX - drag.current.x) * ratio);
        }}
        onPointerUp={() => { drag.current = null; onDrag(false); }}
        onPointerCancel={() => { drag.current = null; onDrag(false); }}
        onKeyDown={(event) => {
          const el = target.current;
          if (!el) return;
          if (event.key === "ArrowRight") onStep(1);
          else if (event.key === "ArrowLeft") onStep(-1);
          else if (event.key === "Home") moveTo(0, true);
          else if (event.key === "End") moveTo(el.scrollWidth, true);
          else return;
          event.preventDefault();
        }}
      />
    </div>
  );
}
