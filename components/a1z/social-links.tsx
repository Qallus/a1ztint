// Round social icon buttons. A link that is still a [PLACEHOLDER] shows as a dashed, inactive icon,
// so the owner can see which links are missing without visitors landing on a broken page.
import { Facebook, Instagram } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";
import { isPlaceholder, socials } from "./data";

function TikTok({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-2.59-2.59c.27 0 .53.04.77.12V9.77a5.7 5.7 0 1 0 4.91 5.63V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48z" />
    </svg>
  );
}

const ICONS: Record<string, (props: { className?: string }) => React.ReactNode> = {
  Instagram: (props) => <Instagram {...props} aria-hidden />,
  Facebook: (props) => <Facebook {...props} aria-hidden />,
  TikTok,
};

export function SocialLinks({ className }: { className?: string }) {
  const base = "grid h-10 w-10 place-items-center rounded-xl border transition";
  return (
    <ul className={cn("flex gap-2", className)}>
      {socials.map((social) => {
        const Icon = ICONS[social.label];
        const icon = Icon ? <Icon className="h-4 w-4" /> : <span className="text-xs font-bold">{social.label[0]}</span>;
        return (
          <li key={social.label}>
            {isPlaceholder(social.href) ? (
              <span
                className={cn(base, "border-dashed border-[var(--a1z-line)] text-[var(--a1z-muted)] opacity-60")}
                title={`${social.label}: link needed ${social.href}`}
                aria-label={`${social.label} (link coming soon)`}
                role="img"
              >
                {icon}
              </span>
            ) : (
              <a
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`A1Z Tint on ${social.label}`}
                className={cn(base, "border-[var(--a1z-line)] hover:border-[var(--a1z-accent)] hover:text-[var(--a1z-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--a1z-accent)]")}
              >
                {icon}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
