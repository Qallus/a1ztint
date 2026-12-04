import "@/components/a1z/a1z.css";
import { SiteHeader } from "@/components/a1z/site-header";

/** Shared public header: the same A1Z header on every page. */
export function Header(props: { studio?: boolean }) {
  return <div className="a1z a1z-chrome" data-studio={props.studio || undefined}><SiteHeader /></div>;
}
