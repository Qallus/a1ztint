# Launching A1Z Tint

**Status:** the app is ready to deploy. Nothing has been pushed or deployed yet. Each step marked **(needs your OK)** waits for you.

Do the steps in order. Always deploy to a **test address** first.

## Before you start
- The Supabase project is set up and the 12 database files have run (see `docs/supabase-setup.md`).
- You have the A1Z domain, and access to its DNS settings.
- You have a Coolify server.

## 1. Put the code on GitHub (needs your OK)
- The code goes to the A1Z repo only: `https://github.com/Qallus/a1ztint.git`. The LayeredFX repo is never used.
- Private settings (`.env.local`), local test data and build files are never uploaded. A scan of the files found no keys or passwords.

## 2. Create the Coolify app
1. In Coolify, add a new app from the GitHub repo `Qallus/a1ztint`, branch `main`.
2. Build pack: **Dockerfile** (the repo has one).
3. Port: **3000**.
4. Health check path: `/api/health?live=1`. The Dockerfile already uses this.

## 3. Enter the settings in Coolify
You enter the secret values yourself. Never paste them into chat.

**Build settings** (Coolify: tick "Build Variable"):
| Setting | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | The address for this deploy, with `https://` and no slash at the end. For the test deploy, use the test address. |
| `ALLOW_INDEXING` | `false` |

The build stops with an error if `NEXT_PUBLIC_SITE_URL` is missing. That's on purpose.

**Runtime settings:**
| Setting | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Same as above |
| `ALLOW_INDEXING` | `false` until the owner approves launch |
| `LFX_SUPABASE_URL` | Supabase: Project Settings > API > Project URL |
| `LFX_SUPABASE_ANON_KEY` | Supabase: the public "anon" key |
| `LFX_SUPABASE_SERVICE_ROLE_KEY` | Supabase: the secret "service_role" key |
| `LFX_OPERATIONS_ORG_ID` | The organization ID from the first-admin step |
| `LFX_ALLOWED_ORIGINS` | Only if the site answers on both `www` and no-`www`: the other form, for example `https://www.[A1Z DOMAIN]` |

Optional (booking emails): `LFX_RESEND_API_KEY`, `LFX_EMAIL_FROM`, `LFX_BOOKING_ALERT_EMAIL`. Without them, bookings still save, but no emails are sent.

Leave `LFX_OPERATIONS_MODE` and `LFX_PORTAL_MODE` unset. A production server always uses the database, whatever they say.

## 4. Deploy to a test address (needs your OK)
1. In DNS, point a test name (for example `test.[A1Z DOMAIN]`) at the Coolify server.
2. In Coolify, set that as the app's domain, and deploy.
3. In Supabase (Authentication > URL Configuration), add the test address's `/login` and `/reset-password` pages.

## 5. Check the test address
- `https://<test address>/api/health` shows `"database":"ok"`.
- The homepage, Services, About, Contact and Book pages load, in light and dark.
- `/admin` asks for a sign-in. The first admin can sign in.
- A test booking appears in `/admin/bookings`. Delete it afterwards.
- A test customer can sign up, sign in, and add a profile photo.
- The page source has no LayeredFX, Scottsdale or old phone numbers.
- Search engines are blocked: `/robots.txt` says `Disallow: /`.

## 6. Go live (needs your OK)
1. Point the real domain at Coolify, and set it as the app's domain.
2. Change `NEXT_PUBLIC_SITE_URL` (build **and** runtime) to the real address, and deploy again. It's built into the app, so a new deploy is needed.
3. Update the Supabase Site URL and redirect addresses to the real domain.
4. Only when the owner approves: set `ALLOW_INDEXING=true` and deploy again.

## Health check
| Address | Use | Reply |
|---|---|---|
| `/api/health?live=1` | Docker and Coolify: is the app running? | Always 200 while the app answers |
| `/api/health` | Uptime monitors: is the app running **and** the database reachable? | 200 when both are fine, 503 if the database is down or not set up |

Neither reply ever shows addresses, keys or error messages.
