"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, BadgeCheck, Building2, Car, ChevronDown, Clock, Home, Layers, Menu, Newspaper, Phone, Users, X } from "lucide-react";
import { business } from "@/lib/business/profile";
import { cn } from "@/lib/layeredfx/utils";
import { announcement, contact, cta, hero, megaMenu, nav } from "./data";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const serviceIcons: Record<string, typeof Car> = { automotive: Car, residential: Home, commercial: Building2 };
const companyIcons = [Users, Newspaper, Layers];

const isCurrent = (href: string, path: string) => !href.includes("#") && (href === path || path.startsWith(`${href}/`));

/** One link row in the mega menu: icon, label and a short note. */
function MenuLink({ href, label, note, Icon, onPick }: { href: string; label: string; note: string; Icon: typeof Car; onPick: () => void }) {
  return (
    <li>
      <Link href={href} onClick={onPick} className="flex items-start gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-[var(--a1z-surface-2)] focus-visible:bg-[var(--a1z-surface-2)] focus-visible:outline-none">
        {/* Plain icon in the text colour: black in light mode, white in dark mode. */}
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--a1z-text)]" aria-hidden />
        <span>
          <span className="block text-sm font-semibold text-[var(--a1z-text)]">{label}</span>
          <span className="block text-xs text-[var(--a1z-muted)]">{note}</span>
        </span>
      </Link>
    </li>
  );
}

export function SiteHeader() {
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const megaButton = useRef<HTMLButtonElement>(null);
  const megaWrap = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // When hovering just opened the menu, the click that follows must not close it again.
  const hoverOpenedAt = useRef(0);

  // Mobile menu: lock the page, focus the first link, close on Escape or when the screen gets wide.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    menuRef.current?.querySelector<HTMLElement>("a")?.focus();
    const toggle = toggleRef.current;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onResize() {
      if (window.matchMedia("(min-width: 1024px)").matches) setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      toggle?.focus();
    };
  }, [open]);

  // Mega menu: close on Escape (focus back to Services) or a click anywhere else.
  useEffect(() => {
    if (!megaOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMegaOpen(false);
      megaButton.current?.focus();
    }
    function onPointer(event: PointerEvent) {
      if (!megaWrap.current?.contains(event.target as Node)) setMegaOpen(false);
    }
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [megaOpen]);

  // A new page closes both menus.
  useEffect(() => {
    setMegaOpen(false);
    setOpen(false);
  }, [path]);

  // Mouse users open the mega menu by hovering. A short delay stops it closing while the pointer moves down into it.
  const cancelClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);
  const hoverOpen = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    cancelClose();
    if (!megaOpen) hoverOpenedAt.current = Date.now();
    setMegaOpen(true);
  };
  const hoverClose = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    cancelClose();
    closeTimer.current = setTimeout(() => setMegaOpen(false), 180);
  };
  useEffect(() => cancelClose, [cancelClose]);

  const closeMega = () => setMegaOpen(false);
  const navLink = (active: boolean) =>
    cn("inline-flex items-center gap-1 py-3 transition-colors hover:text-[var(--a1z-text)]", active && "text-[var(--a1z-text)]");
  const servicesActive = path.startsWith("/services");

  return (
    <header className="sticky top-0 z-40">
      {/* Top bar: the XPEL dealer badge and the announcement, side by side in the centre. Phones show the announcement only. */}
      <div className="bg-[var(--a1z-accent)] text-sm text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 px-4 py-2 sm:px-6">
          <p className="hidden items-center gap-1.5 font-semibold sm:inline-flex">
            <BadgeCheck className="h-4 w-4" aria-hidden /> {hero.badge}
          </p>
          <span aria-hidden className="hidden opacity-60 sm:inline">|</span>
          <a href={announcement.href} className="font-bold hover:underline">
            {announcement.text} &rarr;
          </a>
        </div>
      </div>

      <div
        ref={megaWrap}
        onPointerLeave={hoverClose}
        onPointerEnter={() => megaOpen && cancelClose()}
      >
        <div className="border-b border-[var(--a1z-line)] bg-[rgb(var(--a1z-bg-rgb)/0.90)] backdrop-blur">
          <div className="mx-auto flex h-[var(--a1z-header-h)] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Logo />

            <nav aria-label="Main" className="hidden lg:block">
              <ul className="flex items-center gap-6 text-sm font-semibold text-[var(--a1z-muted)]">
                <li
                  className="relative"
                  onPointerEnter={hoverOpen}
                  // Tabbing past the last link in the menu closes it.
                  onBlur={(event) => {
                    if (megaOpen && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setMegaOpen(false);
                  }}
                >
                  <button
                    ref={megaButton}
                    type="button"
                    aria-expanded={megaOpen}
                    aria-controls="a1z-mega-menu"
                    onClick={() => setMegaOpen((value) => (Date.now() - hoverOpenedAt.current < 500 ? true : !value))}
                    className={cn(navLink(servicesActive || megaOpen), "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)] rounded")}
                  >
                    Services
                    <ChevronDown className={cn("h-3.5 w-3.5 transition-transform motion-reduce:transition-none", megaOpen && "rotate-180")} aria-hidden />
                  </button>
                  {/* Services mega menu (wide screens). Three columns: services, company pages, booking call to action.
                    It sits right after the button so Tab moves into it. */}
                  {megaOpen && (
                    // Compact panel under the Services button. The top padding bridges the gap so hovering into it keeps it open.
                    <div id="a1z-mega-menu" className="absolute -left-6 top-full z-10 hidden cursor-auto pt-2 font-normal text-[var(--a1z-text)] lg:block">
                      <div className="grid w-[740px] grid-cols-[1fr_1fr_236px] overflow-hidden rounded-2xl border border-[var(--a1z-line)] bg-[var(--a1z-surface)] shadow-2xl animate-in fade-in-0 slide-in-from-top-1 duration-150 motion-reduce:animate-none">
                        <nav aria-labelledby="mega-services" className="p-4">
                          <p id="mega-services" className="mb-1 px-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--a1z-muted)]">Services</p>
                          <ul>
                            {megaMenu.services.map((service) => (
                              <MenuLink key={service.href} href={service.href} label={service.label} note={service.note} Icon={serviceIcons[service.id] ?? Car} onPick={closeMega} />
                            ))}
                          </ul>
                          <Link href="/services" onClick={closeMega} className="mt-1 inline-flex items-center gap-1 px-2.5 text-xs font-semibold text-[var(--a1z-muted)] hover:text-[var(--a1z-text)]">
                            All services <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                          </Link>
                        </nav>

                        <nav aria-labelledby="mega-company" className="p-4 pl-0">
                          <p id="mega-company" className="mb-1 px-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--a1z-muted)]">A1Z Tint</p>
                          <ul>
                            {megaMenu.company.map((item, index) => (
                              <MenuLink key={item.href} href={item.href} label={item.label} note={item.note} Icon={companyIcons[index] ?? Layers} onPick={closeMega} />
                            ))}
                          </ul>
                        </nav>

                        <div className="flex flex-col border-l border-[var(--a1z-line)] bg-[var(--a1z-surface-2)] p-5">
                          <p className="font-bold">Book your install</p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--a1z-muted)]">Pick a service, a shop and a weekday time online. We confirm before anything is final.</p>
                          <div className="mt-auto pt-4">
                            <Link href="/book" onClick={closeMega} className="a1z-btn a1z-btn-primary w-full">
                              Book now <ArrowRight className="h-4 w-4" aria-hidden />
                            </Link>
                            <a href={contact.tel} className="mt-2 block text-center text-xs font-semibold text-[var(--a1z-muted)] hover:text-[var(--a1z-text)]">or call {contact.phoneDisplay}</a>
                          </div>
                        </div>
                        {/* Hours: one row across the whole menu. */}
                        <div className="col-span-3 flex items-center justify-between gap-4 border-t border-[var(--a1z-line)] bg-[var(--a1z-surface-2)] px-6 py-3 text-xs text-[var(--a1z-muted)]">
                          <p className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                            <span><strong className="font-semibold text-[var(--a1z-text)]">Mon–Fri</strong> {business.hours.weekdays}</span>
                            <span aria-hidden>·</span>
                            <span><strong className="font-semibold text-[var(--a1z-text)]">Weekends</strong> by appointment only</span>
                          </p>
                          <Link href="/contact" onClick={closeMega} className="font-semibold hover:text-[var(--a1z-text)]">Contact us</Link>
                        </div>
                      </div>
                    </div>
                  )}
                </li>
                {nav.map((item) => {
                  const active = isCurrent(item.href, path);
                  return (
                    <li key={item.href} onPointerEnter={(event) => event.pointerType === "mouse" && megaOpen && setMegaOpen(false)}>
                      <Link href={item.href} aria-current={active ? "page" : undefined} className={navLink(active)}>{item.label}</Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="flex items-center gap-3">
              <a
                href={contact.tel}
                className="inline-flex items-center gap-2 text-sm font-semibold transition-colors hover:text-[var(--a1z-accent)] max-sm:hidden"
                aria-label={`Call ${contact.phoneDisplay}`}
              >
                <Phone className="h-4 w-4 text-[var(--a1z-accent)]" aria-hidden />
                {contact.phoneDisplay}
              </a>
              <a href={cta.quote.href} className="a1z-btn a1z-btn-primary max-sm:!hidden">{cta.quote.label}</a>
              <ThemeToggle />
              <button
                ref={toggleRef}
                type="button"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--a1z-line)] lg:hidden"
                aria-expanded={open}
                aria-controls="a1z-mobile-menu"
                aria-label={open ? "Close menu" : "Open menu"}
                onClick={() => setOpen((value) => !value)}
              >
                {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
              </button>
            </div>
          </div>
        </div>

      </div>

      {open && (
        <div
          id="a1z-mobile-menu"
          ref={menuRef}
          className="fixed inset-x-0 bottom-0 top-[calc(var(--a1z-header-h)+36px)] overflow-y-auto bg-[var(--a1z-bg)] px-4 pb-10 pt-4 lg:hidden"
        >
          <nav aria-label="Mobile">
            <ul className="divide-y divide-[var(--a1z-line)] border-y border-[var(--a1z-line)]">
              <li>
                <Link href="/services" onClick={() => setOpen(false)} className="a1z-display block py-4 text-2xl">Services</Link>
                <ul className="flex flex-wrap gap-2 pb-4">
                  {[...megaMenu.services, ...megaMenu.company.filter((item) => !nav.some((top) => top.href === item.href))].map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} onClick={() => setOpen(false)} className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--a1z-line)] px-4 text-sm font-semibold">{item.label}</Link>
                    </li>
                  ))}
                </ul>
              </li>
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} onClick={() => setOpen(false)} aria-current={isCurrent(item.href, path) ? "page" : undefined} className="a1z-display block py-4 text-2xl">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-6 grid gap-3">
            <a href={cta.quote.href} onClick={() => setOpen(false)} className="a1z-btn a1z-btn-primary w-full">{cta.quote.label}</a>
            <a href={contact.tel} className="a1z-btn a1z-btn-ghost w-full">
              <Phone className="h-4 w-4" aria-hidden /> Call {contact.phoneDisplay}
            </a>
            <a href={contact.sms} className="a1z-btn a1z-btn-ghost w-full">Text {contact.phoneDisplay}</a>
          </div>
          <p className="mt-4 flex items-center justify-center gap-2 text-xs text-[var(--a1z-muted)]">
            <Clock className="h-3.5 w-3.5" aria-hidden /> {business.hours.summary}
          </p>
        </div>
      )}
    </header>
  );
}
