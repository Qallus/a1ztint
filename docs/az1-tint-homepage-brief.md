# A1Z Tint — Pitch Homepage on LayeredFX

## Prompt for Claude Code

> Read this whole file before writing any code. Then explore the LayeredFX repo and reply with a short plan: the route you'll add, the files you'll create or touch, and the existing components you'll reuse. **Wait for my approval before building.** After I approve, build one step at a time and stop after each step so I can review.

---

## 1. Objective

Build **one standalone homepage** for **A1Z Tint**, a window tint company in the East Valley. It runs inside the existing LayeredFX app as its own route. It's a **pitch demo** I'll show the owner to win two projects:

1. **A print package** for their new Queen Creek location: banners, parking signs, point-of-purchase signs and similar pieces.
2. **A full-stack web app** like LayeredFX: a marketing frontend plus an admin dashboard for running the business.

The page has to look like a real, finished A1Z Tint site, so the owner can picture his business on this platform.

### Scope rules

- **One page only.** Don't build a dashboard, auth, database tables or new APIs for A1Z Tint.
- **Don't break LayeredFX.** Don't change the LayeredFX homepage, global nav, footer, theme or shared components. If a shared component needs changes, copy it into the A1Z folder instead.
- **No LayeredFX branding** on this page. Hide the LayeredFX header and footer on this route and give it its own A1Z header and footer.
- Keep it clean and functional. Don't over-engineer it.
- Use static content in one config/data file so I can edit the copy easily.

---

## 2. Route and file placement

- Suggested route: `/a1ztint` (or `/demo/a1ztint`, whichever fits the repo's routing).
- Put all A1Z files in one folder, for example `app/(demos)/a1ztint/` plus `components/demos/a1ztint/`.
- Add `noindex, nofollow` metadata so the demo doesn't compete in search.
- Follow the repo's existing stack, styling approach and conventions. Check them first; don't introduce new libraries unless they're needed.

---

## 3. Business facts (use exactly)

| Item | Value |
|---|---|
| Brand name | **A1Z Tint** (use this spelling everywhere; the current site mixes "A1ZTint" and "A1Z Tint") |
| Main headline on current site | "Certified XPEL Window Film. Built for Arizona Heat." |
| Phone / text | 480-343-4281 |
| Location 1 (current) | 916 E Baseline Rd, Suite 117, Mesa, AZ 85204 |
| Location 2 (opening soon) | 18704 E Marketplace Dr, Suite 101, Queen Creek, AZ 85142 |
| Film brand | XPEL (certified dealer) |
| Reviews | 5.0 stars, 78 Google reviews (confirm before presenting) |
| Email, hours, socials, warranty, pricing | **Unknown.** Use clearly marked placeholders such as `[EMAIL]` or `[HOURS]` in the data file. |

### Services

- **Automotive tint:** cars, trucks and SUVs
- **Residential window film**
- **Commercial / architectural tint:** storefronts and offices

### Film tiers (from the current site)

1. Budget / Dyed
2. Hybrid
3. Nano Ceramic
4. Premium Ceramic Plus (multi-layer nano ceramic XPEL)

Performance claims: up to 99% UV rejection and up to 96% IR rejection. Nano Ceramic is listed at 78% IR. Show the tiers as a clear "good / better / best" comparison, and put the specs in the data file so the owner can confirm them.

---

## 4. Page sections (in order)

1. **Header:** A1Z Tint logo (text wordmark is fine), anchor nav (Services, Packages, Locations, Reviews, Contact), "Call" and "Get a Free Quote" buttons. Make it sticky with a working mobile menu.
2. **Hero:** "Built for Arizona Heat" message, XPEL certified badge, 5.0★ from 78 reviews, primary CTA "Get a Free Quote" and secondary "Call or Text 480-343-4281". Add a small banner: **"Now opening in Queen Creek."**
3. **Services:** three cards (Auto, Residential, Commercial) with short, benefit-led copy (heat, glare, UV, privacy, energy savings).
4. **Film packages:** four-tier comparison with heat rejection, UV, and a "Most Popular" highlight on Nano Ceramic. CTA: "Get pricing for your vehicle."
5. **Why A1Z:** XPEL certified, 5-star reviews, professional install, local East Valley shop.
6. **Two locations:** side-by-side cards for Mesa and Queen Creek. Mark Queen Creek "Grand Opening" or "Coming Soon". Each card gets a "Get Directions" link to Google Maps and placeholder hours.
7. **How it works:** 1) Request a quote, 2) Pick your film, 3) Book your install.
8. **Reviews:** three or four review cards (placeholder text, clearly marked to replace with real Google reviews) and a "Leave a Google Review" link.
9. **Quote form:** name, phone, email, vehicle or property type, service, preferred location (Mesa / Queen Creek), message. **Front-end only for the demo:** validate and show a success state, but don't save or send anything.
10. **Footer:** both addresses, phone, placeholder hours and socials, quick links, © A1Z Tint.
11. **Mobile sticky bar:** "Call" and "Text" buttons fixed at the bottom on small screens.

### Optional section: "Grand Opening print preview"

A small gallery showing simple mockups of the Queen Creek print pieces (grand opening banner, reserved parking sign, counter POP sign, window decal). Use clean HTML/CSS mockups or placeholder images with labels. This lets me pitch the print package on the same page. Build it last, and only if I approve it.

---

## 5. Design direction

- Look: bold, modern, high-contrast automotive feel. Dark base (near-black / charcoal) with one strong accent color, and clean white type. Keep it in line with the quality of LayeredFX, but with its own identity.
- Put brand colors and fonts in one theme object or CSS variables in the A1Z folder, so I can swap them once the owner gives me his brand assets.
- Use large, sharp vehicle and building imagery. Use placeholder images for now, stored in `public/demos/a1ztint/`, and list each one so I can replace it.
- Mobile-first. Most of their traffic will be people on phones calling or texting.

---

## 6. Fix what's weak on the current site

- Phone links must use `tel:4803434281` (the current site uses `tel://`, which can break) and `sms:4803434281`.
- Use one consistent brand name and consistent film tier names.
- Give every image unique, descriptive alt text.
- Put the quote CTA near the top, not only at the bottom.
- Show both locations clearly (the current site only mentions Mesa).
- Leave clear placeholders for hours, email, warranty and pricing ranges, which the current site is missing.

---

## 7. Done when

- [ ] `/a1ztint` loads, and the LayeredFX homepage and other routes are unchanged.
- [ ] No LayeredFX header, footer or branding shows on the A1Z page.
- [ ] All copy, contact info and tiers come from one data file.
- [ ] Phone, text and directions links work on mobile.
- [ ] The page is responsive at 375px, 768px and 1440px.
- [ ] The page has `noindex` metadata.
- [ ] Lint and build pass.
- [ ] You give me a short list of every placeholder that still needs real content from the owner.
