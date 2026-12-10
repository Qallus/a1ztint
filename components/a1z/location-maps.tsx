"use client";

// Contact page map tiles. Each tile is a drawn street map in the site colours. Clicking it opens a side panel
// with the real Google map and buttons for directions, Google Maps and Apple Maps.
// The Google map loads only when the panel opens, so visitors who never open it send nothing to Google.
import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, ExternalLink, Navigation, X } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";
import { locations } from "./data";
import { PlaceholderText } from "./placeholder-text";

type Shop = (typeof locations)[number];

/** A simple street grid with a main road and a pin. Decoration only: two layouts so the tiles look different. */
function MapArt({ variant }: { variant: number }) {
  const diagonal = variant % 2 === 1;
  return (
    <svg viewBox="0 0 240 132" aria-hidden className="block h-full w-full" preserveAspectRatio="xMidYMid slice">
      <rect width="240" height="132" fill="var(--a1z-surface-2)" />
      {/* Blocks: parks */}
      <rect x={diagonal ? 18 : 168} y={diagonal ? 14 : 86} width="34" height="26" rx="3" fill="var(--a1z-success)" opacity="0.18" />
      <rect x={diagonal ? 182 : 22} y={diagonal ? 92 : 18} width="26" height="20" rx="3" fill="var(--a1z-success)" opacity="0.12" />
      {/* Side streets */}
      <g stroke="var(--a1z-line)" strokeWidth="5">
        {[40, 92, 144, 196].map((x) => <line key={`v${x}`} x1={x} y1="0" x2={x} y2="132" />)}
        {[30, 100].map((y) => <line key={`h${y}`} x1="0" y1={y} x2="240" y2={y} />)}
      </g>
      {/* Main road */}
      {diagonal
        ? <path d="M150 -4 C 128 40, 112 80, 92 136" fill="none" stroke="var(--a1z-accent)" strokeOpacity="0.35" strokeWidth="9" strokeLinecap="round" />
        : <line x1="0" y1="66" x2="240" y2="66" stroke="var(--a1z-accent)" strokeOpacity="0.35" strokeWidth="9" />}
      {/* Pin */}
      <g transform={diagonal ? "translate(122 40)" : "translate(118 40)"}>
        <ellipse cx="0" cy="27" rx="7" ry="2.5" fill="#000" opacity="0.25" />
        <path d="M0 26 C -9 14, -11 9, -11 4 a11 11 0 0 1 22 0 c0 5 -2 10 -11 22z" fill="var(--a1z-accent)" />
        <circle cx="0" cy="4" r="4" fill="var(--a1z-surface)" />
      </g>
    </svg>
  );
}

export function LocationMaps() {
  // The last shop shown stays set while the panel slides closed, so its content doesn't vanish mid-animation.
  const [shop, setShop] = useState<Shop | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  // The panel opens in the page wrapper (.a1z), where the site's button and theme styles apply. Not next to the tiles:
  // the sticky column would trap it under the site header.
  const anchor = useRef<HTMLDivElement>(null);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  useEffect(() => setContainer(anchor.current?.closest<HTMLElement>(".a1z") ?? null), []);
  // The tile that opened the panel gets focus back when it closes.
  const trigger = useRef<HTMLButtonElement | null>(null);
  const open = shop;
  return (
    <>
      <div ref={anchor} hidden />
      <ul className="grid grid-cols-2 gap-3">
        {locations.map((place, index) => (
          <li key={place.id} className="h-full">
            <button
              type="button"
              onClick={(event) => { trigger.current = event.currentTarget; setShop(place); setIsOpen(true); }}
              aria-label={`View the map for A1Z Tint ${place.name}`}
              className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-[var(--a1z-line)] bg-[var(--a1z-surface)] text-left transition hover:border-[var(--a1z-muted)] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)]"
            >
              <span className="block h-20 w-full shrink-0 overflow-hidden">
                <span className="block h-full transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none">
                  <MapArt variant={index} />
                </span>
              </span>
              <span className="flex flex-1 items-start justify-between gap-2 border-t border-[var(--a1z-line)] px-3 py-2.5">
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{place.name}</span>
                  <span className="block text-[11px] text-[var(--a1z-muted)]">{place.status}</span>
                </span>
                <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[var(--a1z-muted)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--a1z-accent)]" aria-hidden />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
        <Dialog.Portal container={container}>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/60 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
          {open && (
            <Dialog.Content
              aria-describedby={undefined}
              onCloseAutoFocus={(event) => { event.preventDefault(); trigger.current?.focus(); }}
              className={cn(
                "fixed inset-y-0 right-0 z-[61] flex w-full max-w-xl flex-col border-l border-[var(--a1z-line)] bg-[var(--a1z-surface)] text-[var(--a1z-text)] shadow-2xl [font-family:var(--a1z-font-body)]",
                "data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right duration-300 motion-reduce:animate-none",
              )}
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--a1z-line)] px-6 py-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Dialog.Title className="a1z-display text-2xl">
                      A1Z Tint {open.name}
                    </Dialog.Title>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider",
                        open.statusTone === "soon" ? "bg-[var(--a1z-accent)] text-[var(--a1z-accent-ink)]" : "bg-[var(--a1z-success)] text-[#0b0c0e]",
                      )}
                    >
                      {open.status}
                    </span>
                  </div>
                  <address className="mt-1 text-sm not-italic text-[var(--a1z-muted)]">{open.address}</address>
                  <p className="mt-1 text-sm text-[var(--a1z-muted)]">Hours: <PlaceholderText value={open.hours} /></p>
                </div>
                <Dialog.Close aria-label="Close map" className="rounded-full p-2 text-[var(--a1z-muted)] hover:bg-[var(--a1z-surface-2)] hover:text-[var(--a1z-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)]">
                  <X className="h-5 w-5" aria-hidden />
                </Dialog.Close>
              </div>
              <iframe
                title={`Google map of A1Z Tint ${open.name}`}
                src={open.mapEmbed}
                referrerPolicy="no-referrer"
                className="block min-h-0 w-full flex-1 border-0 bg-[var(--a1z-surface-2)]"
              />
              <div className="grid gap-3 border-t border-[var(--a1z-line)] p-5 sm:grid-cols-2">
                <a href={open.googleDirections} target="_blank" rel="noopener noreferrer" className="a1z-btn a1z-btn-primary sm:col-span-2">
                  <Navigation className="h-4 w-4" aria-hidden /> Get directions
                </a>
                <a href={open.directions} target="_blank" rel="noopener noreferrer" className="a1z-btn a1z-btn-ghost">
                  Open in Google Maps <ExternalLink className="h-4 w-4" aria-hidden />
                </a>
                <a href={open.appleMaps} target="_blank" rel="noopener noreferrer" className="a1z-btn a1z-btn-ghost">
                  Apple Maps <ExternalLink className="h-4 w-4" aria-hidden />
                </a>
              </div>
            </Dialog.Content>
          )}
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
