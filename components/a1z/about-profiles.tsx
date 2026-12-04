import type { PublicProfile, PublicProfileGroup } from "@/lib/profiles/public";

// Team and partner profiles published from the dashboard. Renders nothing when none are public.
export function AboutProfiles({ groups }: { groups: PublicProfileGroup[] }) {
  return groups
    .filter((group) => group.profiles.length)
    .map((group) => (
      <section key={group.group} aria-labelledby={`about-${group.group}`} className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <h2 id={`about-${group.group}`} className="a1z-display text-4xl">{group.group === "team" ? "Meet the team" : group.plural}</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {group.profiles.map((profile) => <ProfileCard key={profile.id} profile={profile} />)}
        </div>
      </section>
    ));
}

function ProfileCard({ profile }: { profile: PublicProfile }) {
  const role = [profile.title, profile.company].filter(Boolean).join(" · ");
  return (
    <article className="rounded-[var(--a1z-radius)] border border-[var(--a1z-line)] bg-[var(--a1z-surface)] p-6">
      {profile.photoUrl && <img src={profile.photoUrl} alt={`Portrait of ${profile.name}`} loading="lazy" className="mb-4 h-24 w-24 rounded-full object-cover" />}
      <h3 className="a1z-display text-xl">{profile.name}</h3>
      {role && <p className="font-semibold">{role}</p>}
      {[profile.location, profile.tagline, profile.bio].filter(Boolean).map((line) => <p key={line} className="mt-2 text-sm text-[var(--a1z-muted)]">{line}</p>)}
      {profile.attributes.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2 text-xs">
          {profile.attributes.map((item) => <li key={item} className="rounded-full border border-[var(--a1z-line)] px-3 py-1">{item}</li>)}
        </ul>
      )}
      <p className="mt-3 grid gap-1 text-sm font-semibold">
        {profile.website && <a href={profile.website} target="_blank" rel="noopener noreferrer">Visit website</a>}
        {profile.email && <a href={`mailto:${profile.email}`}>{profile.email}</a>}
        {profile.phone && <a href={`tel:${profile.phone}`}>{profile.phone}</a>}
      </p>
    </article>
  );
}
