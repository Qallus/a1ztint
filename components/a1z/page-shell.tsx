import "./a1z.css";
import type { ReactNode } from "react";
import { MobileCallBar } from "./mobile-call-bar";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Header, footer and mobile call bar around every inner public page. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="a1z" id="top">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-[var(--a1z-accent)] focus:px-4 focus:py-2 focus:text-[var(--a1z-accent-ink)]">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <div className="h-20 sm:hidden" aria-hidden />
      <MobileCallBar />
    </div>
  );
}

export function PageHero({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="border-b border-[var(--a1z-line)] bg-[var(--a1z-surface)]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="a1z-eyebrow">{eyebrow}</p>
        <h1 className="a1z-display mt-2 max-w-3xl text-4xl sm:text-6xl">{title}</h1>
        {intro && <div className="mt-5 max-w-2xl text-lg text-[var(--a1z-muted)]">{intro}</div>}
        {children && <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{children}</div>}
      </div>
    </header>
  );
}
