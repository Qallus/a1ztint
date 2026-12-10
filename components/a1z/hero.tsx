"use client";

// Homepage hero: four video slides, 75% of the screen height, with a parallax background.
// Each video plays once, then the next slide starts. A slide whose video can't play shows its poster for 9 seconds.
// Only the slide on screen loads its video. With "reduce motion" turned on, posters show and nothing moves
// until the visitor picks a slide. The pause button stops the video and the slide change (WCAG 2.2.2).
import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Pause, Play, Star } from "lucide-react";
import { cn } from "@/lib/layeredfx/utils";
import { cta, hero, rating } from "./data";

/** How long a slide stays up when its video can't play (reduced motion is off, but the video failed). */
const FALLBACK_MS = 9000;

export function Hero() {
  const slides = hero.slides;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const videoRef = useRef<HTMLVideoElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const slide = slides[index];
  const next = () => setIndex((value) => (value + 1) % slides.length);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Skip videos this browser can't play (for example WebM in Safari), so the slide falls back to its poster and timer.
  useEffect(() => {
    const probe = document.createElement("video");
    const unplayable = Object.fromEntries(slides.filter((item) => !item.sources.some((source) => probe.canPlayType(source.type))).map((item) => [item.id, true]));
    if (Object.keys(unplayable).length) setFailed((prev) => ({ ...prev, ...unplayable }));
  }, [slides]);

  // Parallax: the background moves at a third of the scroll speed while the hero is on screen.
  useEffect(() => {
    if (reduced) {
      if (backdropRef.current) backdropRef.current.style.transform = "";
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const section = sectionRef.current, backdrop = backdropRef.current;
      if (!section || !backdrop) return;
      const top = section.getBoundingClientRect().top;
      if (top > window.innerHeight || -top > section.offsetHeight) return;
      backdrop.style.transform = `translate3d(0, ${Math.round(-top * 0.35)}px, 0)`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reduced]);

  // A new slide starts from the beginning.
  useEffect(() => setProgress(0), [index]);

  // Play or pause the video on screen.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (paused || reduced) video.pause();
    else void video.play().catch(() => setFailed((prev) => ({ ...prev, [slide.id]: true })));
  }, [paused, reduced, index, slide.id]);

  // Progress for slides without a playing video: a timer instead of the video clock.
  const timed = !reduced && Boolean(failed[slide.id]);
  useEffect(() => {
    if (!timed || paused) return;
    const started = performance.now() - progress * FALLBACK_MS;
    let frame = 0;
    const tick = (now: number) => {
      const value = Math.min(1, (now - started) / FALLBACK_MS);
      setProgress(value);
      if (value >= 1) next();
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when the slide, pause or mode changes
  }, [timed, paused, index]);

  const showVideo = !reduced && !failed[slide.id];

  return (
    <section ref={sectionRef} aria-labelledby="a1z-hero-title" aria-roledescription="carousel" className="a1z-force-dark relative isolate flex h-[75vh] min-h-[560px] items-end overflow-hidden bg-[var(--a1z-bg)]">
      <h1 id="a1z-hero-title" className="sr-only">{hero.title}</h1>

      {/* Background: the current slide's video, or its poster. Taller than the hero so the parallax never shows an edge. */}
      <div ref={backdropRef} aria-hidden className="absolute inset-x-0 -top-[15%] -z-20 h-[130%] will-change-transform">
      {/* eslint-disable-next-line @next/next/no-img-element -- full-bleed poster swaps with the video; next/image adds nothing here */}
      <img key={`poster-${slide.id}`} src={slide.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      {showVideo && (
        <video
          key={slide.id}
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          poster={slide.poster}
          muted
          playsInline
          autoPlay={!paused}
          preload="auto"
          onTimeUpdate={(event) => {
            const video = event.currentTarget;
            if (video.duration) setProgress(video.currentTime / video.duration);
          }}
          onEnded={next}
          onError={() => setFailed((prev) => ({ ...prev, [slide.id]: true }))}
        >
          {slide.sources.map((source, i) => (
            // A <video> fires no error when its sources fail, so the last source reports it.
            <source key={source.src} src={source.src} type={source.type} onError={i === slide.sources.length - 1 ? () => setFailed((prev) => ({ ...prev, [slide.id]: true })) : undefined} />
          ))}
        </video>
      )}
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[rgb(var(--a1z-bg-rgb)/0.55)] lg:bg-transparent lg:bg-gradient-to-r lg:from-[rgb(var(--a1z-bg-rgb)/0.85)] lg:via-[rgb(var(--a1z-bg-rgb)/0.45)] lg:to-[rgb(var(--a1z-bg-rgb)/0.15)]" />

      <div className="mx-auto w-full max-w-6xl px-4 pb-10 pt-24 sm:px-6 sm:pb-14">
        <div
          key={slide.id}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${slides.length}`}
          className="max-w-2xl animate-in fade-in-0 slide-in-from-bottom-2 duration-500 motion-reduce:animate-none"
        >
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/90">{slide.eyebrow}</p>
          <h2 className="a1z-display mt-3 text-5xl text-white sm:text-6xl lg:text-7xl">{slide.headline}</h2>
          <p className="mt-4 max-w-xl text-lg text-white/85">{slide.subhead}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href={slide.cta.href} className="a1z-btn a1z-btn-primary h-12 !px-6 !text-base">{slide.cta.label}</a>
            <a href={cta.quote.href} className="a1z-btn a1z-btn-ghost h-12 bg-[rgb(var(--a1z-bg-rgb)/0.55)] !px-6 !text-base">{cta.quote.label}</a>
          </div>
        </div>

        <ul className="mt-8 flex flex-wrap gap-2 text-sm font-semibold">
          <li className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[rgb(var(--a1z-surface-rgb)/0.70)] px-3 py-1.5">
            <BadgeCheck className="h-4 w-4 text-[var(--a1z-accent)]" aria-hidden />
            {hero.badge}
          </li>
          <li className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[rgb(var(--a1z-surface-rgb)/0.70)] px-3 py-1.5">
            <span className="flex text-[var(--a1z-accent)]" aria-hidden>
              {Array.from({ length: 5 }, (_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
            </span>
            {rating.stars} from {rating.count} {rating.source} reviews
          </li>
        </ul>

        {/* Slide controls: a dot for each slide; the current one stretches into a progress bar. */}
        <div className="mt-8 flex items-center gap-4">
          <div className="flex items-center gap-2">
            {slides.map((item, i) => {
              const active = i === index;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Slide ${i + 1}: ${item.headline}`}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "relative h-2 overflow-hidden rounded-full bg-white/35 transition-[width,background-color] duration-300 hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                    active ? "w-40 sm:w-56" : "w-2",
                  )}
                >
                  {active && <span aria-hidden className="absolute inset-y-0 left-0 rounded-full bg-[var(--a1z-accent)]" style={{ width: `${(reduced ? 1 : progress) * 100}%` }} />}
                </button>
              );
            })}
          </div>
          {!reduced && (
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? "Play slideshow" : "Pause slideshow"}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/40 text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {paused ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
