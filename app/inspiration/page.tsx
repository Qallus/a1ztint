import Link from "next/link";
import { PageHero, PageShell } from "@/components/a1z/page-shell";
import { publicPosts } from "@/lib/blog/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "In The News | A1Z Tint", description: "Window tint news and tips from A1Z Tint.", alternates: { canonical: "/inspiration" } };

export default async function Page() {
  const posts = await publicPosts();
  return (
    <PageShell>
      <PageHero eyebrow="Blog" title="In The News" intro="Window tint news and tips from A1Z Tint." />
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        {posts.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link key={post.id} href={`/inspiration/${post.slug}`} className="overflow-hidden rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface)] hover:border-[var(--a1z-muted)]">
                {post.featured_image_url && <img src={post.featured_image_url} alt="" className="aspect-[16/10] w-full object-cover" />}
                <div className="p-6">
                  <p className="a1z-eyebrow">{post.categories.join(" / ")}</p>
                  <h2 className="a1z-display mt-2 text-2xl">{post.title}</h2>
                  <p className="mt-3 text-[var(--a1z-muted)]">{post.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <section className="rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface)] p-8 text-center">
            <h2 className="a1z-display text-3xl">No posts yet</h2>
            <p className="mt-3 text-[var(--a1z-muted)]">Check back soon. Until then, see what we tint.</p>
            <Link href="/services" className="a1z-btn a1z-btn-primary mt-6">See our services</Link>
          </section>
        )}
      </div>
    </PageShell>
  );
}
