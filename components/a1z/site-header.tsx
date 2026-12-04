"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, Phone, X } from "lucide-react";
import { announcement, contact, cta, loginLink, nav } from "./data";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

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

  return (
    <header className="sticky top-0 z-40">
      <a
        href={announcement.href}
        className="block bg-[var(--a1z-accent)] px-4 py-2 text-center text-sm font-bold text-[var(--a1z-accent-ink)] hover:underline"
      >
        {announcement.text} &rarr;
      </a>
      <div className="border-b border-[var(--a1z-line)] bg-[rgb(var(--a1z-bg-rgb)/0.90)] backdrop-blur">
        <div className="mx-auto flex h-[var(--a1z-header-h)] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-5 text-sm font-semibold text-[var(--a1z-muted)]">
              {nav.map((item) => (
                <li key={item.href} className="group relative">
                  <a href={item.href} className="inline-flex items-center gap-1 py-3 transition-colors hover:text-[var(--a1z-text)]">
                    {item.label}
                    {item.children && <ChevronDown className="h-3.5 w-3.5" aria-hidden />}
                  </a>
                  {item.children && (
                    <ul className="invisible absolute -left-4 top-full w-48 rounded-xl border border-[var(--a1z-line)] bg-[var(--a1z-surface)] p-2 opacity-0 shadow-lg transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                      {item.children.map((child) => (
                        <li key={child.href}><a href={child.href} className="block rounded-lg px-3 py-2 hover:bg-[var(--a1z-surface-2)] hover:text-[var(--a1z-text)]">{child.label}</a></li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <a href={contact.tel} className="a1z-btn a1z-btn-ghost max-sm:!hidden" aria-label={`Call ${contact.phoneDisplay}`}>
              <Phone className="h-4 w-4" aria-hidden />
              <span className="hidden md:inline">{contact.phoneDisplay}</span>
              <span className="md:hidden">Call</span>
            </a>
            <a href={loginLink.href} className="hidden text-sm font-semibold text-[var(--a1z-muted)] hover:text-[var(--a1z-text)] xl:inline">{loginLink.label}</a>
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

      {open && (
        <div
          id="a1z-mobile-menu"
          ref={menuRef}
          className="fixed inset-x-0 bottom-0 top-[calc(var(--a1z-header-h)+36px)] overflow-y-auto bg-[var(--a1z-bg)] px-4 pb-10 pt-4 lg:hidden"
        >
          <nav aria-label="Mobile">
            <ul className="divide-y divide-[var(--a1z-line)] border-y border-[var(--a1z-line)]">
              {nav.map((item) => (
                <li key={item.href}>
                  <a href={item.href} onClick={() => setOpen(false)} className="a1z-display block py-4 text-2xl">
                    {item.label}
                  </a>
                  {item.children && (
                    <ul className="flex flex-wrap gap-2 pb-4">
                      {item.children.map((child) => (
                        <li key={child.href}><a href={child.href} onClick={() => setOpen(false)} className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--a1z-line)] px-4 text-sm font-semibold">{child.label}</a></li>
                      ))}
                    </ul>
                  )}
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
            <a href={loginLink.href} className="a1z-btn a1z-btn-ghost w-full">{loginLink.label}</a>
          </div>
        </div>
      )}
    </header>
  );
}
