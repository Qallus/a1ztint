import "@/components/a1z/a1z.css";
import { MobileCallBar } from "@/components/a1z/mobile-call-bar";
import { SiteFooter } from "@/components/a1z/site-footer";

/** Shared public footer: the same A1Z footer and mobile call bar on every page. */
export function Footer() {
  return <div className="a1z a1z-chrome"><SiteFooter /><div className="h-20 sm:hidden" aria-hidden /><MobileCallBar /></div>;
}
