import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero, PageShell } from "@/components/a1z/page-shell";
import { cleanHtml } from "@/lib/blog/model";
import { publicPosts } from "@/lib/blog/server";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return (await publicPosts()).find((post) => post.slug === slug);
};

export async function generateMetadata({ params }: Props) {
  const post = await find(params);
  return post
    ? { title: `${post.meta_title || post.title} | A1Z Tint`, description: post.meta_description || post.excerpt, alternates: { canonical: `/inspiration/${post.slug}` } }
    : { title: "Post not found | A1Z Tint" };
}

export default async function Page({ params }: Props) {
  const post = await find(params);
  if (!post) notFound();
  return (
    <PageShell>
      <PageHero eyebrow={post.categories.join(" / ") || "In The News"} title={post.title} intro={post.excerpt || undefined} />
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        {post.published_at && (
          <time dateTime={post.published_at} className="text-sm text-[var(--a1z-muted)]">
            {new Date(post.published_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Phoenix" })}
          </time>
        )}
        {post.featured_image_url && <img src={post.featured_image_url} alt={post.title} className="mt-4 w-full rounded-[var(--a1z-radius)]" />}
        <div className="a1z-prose mt-6" dangerouslySetInnerHTML={{ __html: cleanHtml(post.content) }} />
        {post.gallery.map((item, index) => (
          <figure key={index} className="mt-6"><img src={item.url} alt={item.alt} className="rounded-[var(--a1z-radius)]" /><figcaption className="mt-2 text-sm text-[var(--a1z-muted)]">{item.caption}</figcaption></figure>
        ))}
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link href="/book" className="a1z-btn a1z-btn-primary">Book an appointment</Link>
          <Link href="/inspiration" className="a1z-btn a1z-btn-ghost">All posts</Link>
        </div>
      </article>
    </PageShell>
  );
}
