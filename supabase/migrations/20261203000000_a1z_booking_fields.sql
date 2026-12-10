-- A1Z Tint database, file 12 of 12: booking request details, the no-double-booking rule and booking photos.
-- NOT APPLIED. Run the files in order on the new, empty A1Z Tint Supabase project, only after the owner approves.
-- Written for a new project with no bookings yet: the NOT NULL columns below fail if old rows exist, on purpose,
-- so that no booking is silently given a made-up shop or service.

-- Needed so one constraint can compare the org and shop (equality) and the time range (overlap) together.
create extension if not exists btree_gist with schema extensions;

alter table public.lfx_bookings
  add column location_id text not null check (location_id in ('mesa', 'queen-creek')),
  add column service_id text not null check (service_id in ('automotive', 'residential', 'commercial', 'not-sure')),
  add column property_type text not null check (length(property_type) between 1 and 60),
  add column film_tier text check (film_tier in ('dyed', 'hybrid', 'nano-ceramic', 'premium-ceramic-plus')),
  add column vehicle_year smallint check (vehicle_year between 1950 and 2100),
  add column vehicle_make text not null default '' check (length(vehicle_make) <= 40),
  add column vehicle_model text not null default '' check (length(vehicle_model) <= 60),
  -- Optional extras (ids from lib/services/catalog.mjs), automotive only, and whether the customer wants to pay a deposit.
  -- The app does not take payments; the team follows up on deposits.
  add column addons text[] not null default '{}' check (cardinality(addons) <= 10 and addons <@ array['windshield', 'sun-strip', 'sunroof', 'film-removal']::text[]),
  add column deposit_requested boolean not null default false,
  -- Product options, checked by the app (lib/services/catalog.mjs productOptions): which vehicle windows, or the
  -- width, height, count and height-off-the-ground of each window for a home or business. Null when not given.
  add column product_options jsonb check (product_options is null or (jsonb_typeof(product_options) = 'object' and product_options->>'kind' in ('vehicle', 'panes') and pg_column_size(product_options) <= 8000)),
  add constraint lfx_bookings_addons_automotive check (cardinality(addons) = 0 or service_id = 'automotive'),
  -- A film tier is only chosen for automotive tint.
  add constraint lfx_bookings_film_tier_automotive check (film_tier is null or service_id = 'automotive'),
  -- No double-booking: two bookings that still hold their time cannot overlap at the same shop.
  -- Canceled, completed and no-show bookings free their slot. The app turns this error (23P01) into
  -- "That time was just taken at this location."
  add constraint lfx_bookings_no_double_booking exclude using gist (
    org_id with =,
    location_id with =,
    tstzrange(start_time, end_time, '[)') with &&
  ) where (status not in ('canceled', 'completed', 'no_show'));

-- The public availability check reads start and end times for one shop.
create index lfx_bookings_org_location_start on public.lfx_bookings (org_id, location_id, start_time);

comment on column public.lfx_bookings.location_id is 'A1Z shop id from lib/business/profile.ts.';
comment on column public.lfx_bookings.service_id is 'Service id from lib/services/catalog.mjs.';
comment on column public.lfx_bookings.film_tier is 'Film tier id from lib/services/catalog.mjs; null = not chosen yet.';

-- Access is unchanged: RLS stays on and only the server's service role can read or write bookings.

-- Photos a customer adds to a request (up to three images, 2 MB each, checked by the server).
-- Kept apart from the booking so booking lists stay small. Only the server's service role can read them.
create table public.lfx_booking_photos (
  org_id uuid not null,
  booking_id uuid not null,
  files jsonb not null check (jsonb_typeof(files) = 'array' and jsonb_array_length(files) between 1 and 3 and pg_column_size(files) <= 9000000),
  created_at timestamptz not null default now(),
  primary key (org_id, booking_id),
  foreign key (org_id, booking_id) references public.lfx_bookings(org_id, id) on delete cascade
);
alter table public.lfx_booking_photos enable row level security;
revoke all on public.lfx_booking_photos from public, anon, authenticated;
grant select, insert, delete on public.lfx_booking_photos to service_role;
