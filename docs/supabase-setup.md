# Setting up the A1Z Tint database (Supabase)

**Status:** the database files are ready and tested on a blank local copy of Supabase. Nothing has been run on the real A1Z project yet.

Do these steps in order. Steps 2 and 3 change the live database, so run them only when you're ready.

## 1. Create the project
- Create a **new** Supabase project for A1Z Tint. Never reuse the LayeredFX project.
- Send Claude the new project ID (it's in the project's web address). Claude checks it before anything runs.

## 2. Create the tables (12 files)
The files are in `supabase/migrations/`. Run them in name order. Each name starts with a number, so the order is clear.

Choose one way:
- **SQL editor (simplest):** open each file, paste it into Supabase's SQL editor, and click Run. Do it 12 times, in order.
- **Supabase CLI:** `npx supabase link --project-ref <A1Z project ID>`, then `npx supabase db push`. This runs all 12 in order and remembers which ones ran.

What the files create:
- 16 tables. Every table has row level security on, and browsers have no access. Only the app's server can read or write.
- 3 storage buckets:
  - card images (public, 8 MB)
  - job log files (private, 25 MB)
  - portal photos, videos, profile photos and logos (private, 20 MB)
- The booking rules: no double booking at the same shop, and add-ons from the list only.

## 3. Make the first admin
Follow the steps in `supabase/bootstrap-example.sql`. In short:
1. Add the admin as a user under **Authentication > Users**, and copy their UID.
2. Make an organization ID with `select gen_random_uuid();`.
3. Run the insert in the file with those two values and the admin's name and email.

## 4. Sign-in settings (Authentication > URL Configuration)
- **Site URL:** the A1Z web address, for example `https://[A1Z DOMAIN]`.
- **Redirect URLs:** add both of these:
  - `https://[A1Z DOMAIN]/login` (email confirmation)
  - `https://[A1Z DOMAIN]/reset-password` (password reset)
- For a test address, add the same two pages for that address too.

## 5. Sign-in emails
- Templates: copy each one from `supabase/templates/` into **Authentication > Email Templates**. `supabase/templates/README.md` says which file goes where.
- Sending: Supabase's built-in email is only for testing. For real use, add your own email service under **Authentication > SMTP Settings**, using an address on the A1Z domain.

## 6. App settings (you enter the secret values)
| Setting | Where to find it |
|---|---|
| `LFX_SUPABASE_URL` | Project Settings > API > Project URL |
| `LFX_SUPABASE_ANON_KEY` | Project Settings > API (the public "anon" key) |
| `LFX_SUPABASE_SERVICE_ROLE_KEY` | Project Settings > API (the secret "service_role" key; never share it) |
| `LFX_OPERATIONS_ORG_ID` | The organization ID from step 3 |
| `LFX_OPERATIONS_MODE` / `LFX_PORTAL_MODE` | `supabase` on the live site. Keep `demo` on this computer until testing is planned. |

Booking emails also need `LFX_RESEND_API_KEY`, `LFX_EMAIL_FROM` and `LFX_BOOKING_ALERT_EMAIL`. Without them, bookings still save but no email is sent.

## Safety checks before going live
- In Supabase, open **Advisors > Security** and confirm there are no errors.
- Make one test booking and confirm it appears in the A1Z dashboard. Then delete it.
- Keep `ALLOW_INDEXING=false` until the owner approves launch.
