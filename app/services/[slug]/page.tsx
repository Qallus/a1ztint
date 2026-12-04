import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { contact, services } from "@/components/a1z/data";
import { Packages } from "@/components/a1z/packages";
import { PageHero, PageShell } from "@/components/a1z/page-shell";
import { PlaceholderText } from "@/components/a1z/placeholder-text";
import { cn } from "@/lib/layeredfx/utils";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => services.map(({ id }) => ({ slug: id }));
const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return services.find(({ id }) => id === slug);
};

export async function generateMetadata({ params }: Props) {
  const service = await find(params);
  return service ? { title: `${service.name} | A1Z Tint`, description: service.intro, alternates: { canonical: service.href } } : {};
}

export default async function ServicePage({ params }: Props) {
  const service = await find(params);
  if (!service) notFound();
  const list = (items: string[]) => (
    <ul className="mt-4 grid gap-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-[var(--a1z-accent)]" aria-hidden />{item}</li>
      ))}
    </ul>
  );
  return (
    <PageShell>
      <PageHero eyebrow={service.summary} title={service.name} intro={service.intro}>
        <Link href={`/book?service=${service.id}`} className="a1z-btn a1z-btn-primary">Book an appointment</Link>
        <a href={contact.tel} className="a1z-btn a1z-btn-ghost">Call {contact.phoneDisplay}</a>
        <a href={contact.sms} className="a1z-btn a1z-btn-ghost">Text us</a>
      </PageHero>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--a1z-radius)]">
          <Image src={service.image.src} alt={service.image.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className={cn("object-cover", service.image.tone)} />
          <a href={service.image.credit.href} target="_blank" rel="noopener noreferrer" className="absolute bottom-1.5 right-2 rounded bg-black/50 px-1.5 text-[10px] text-white/80 hover:text-white">
            Photo: {service.image.credit.name} / Unsplash
          </a>
        </div>
        <div className="grid content-start gap-10">
          <section><h2 className="a1z-display text-3xl">How it helps</h2>{list(service.benefits)}</section>
          <section><h2 className="a1z-display text-3xl">What to send for a quote</h2>{list(service.quoteTips)}</section>
          {service.filmOptions !== "tiers" && (
            <section><h2 className="a1z-display text-3xl">Film options</h2><p className="mt-4"><PlaceholderText value={service.filmOptions} /></p></section>
          )}
        </div>
      </div>
      {service.filmOptions === "tiers" && <Packages />}
      <nav aria-label="Other services" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="a1z-display text-2xl">Other services</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          {services.filter(({ id }) => id !== service.id).map((other) => <Link key={other.id} href={other.href} className="a1z-btn a1z-btn-ghost">{other.name}</Link>)}
        </div>
      </nav>
    </PageShell>
  );
}
