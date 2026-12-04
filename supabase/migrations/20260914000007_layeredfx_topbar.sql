-- A1Z Tint database, file 8 of 12: Top bar announcement items, stored per organization. Server-only access.
-- NOT APPLIED. Run the files in order on the new, empty A1Z Tint Supabase project, only after the owner approves.
-- Every table has row level security on and no browser access: only the server (service role) reads and writes.
create table if not exists public.lfx_topbar_store (
 org_id uuid primary key,
 revision bigint not null default 0 check (revision >= 0),
 items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array')
);
alter table public.lfx_topbar_store enable row level security;
revoke all on public.lfx_topbar_store from public, anon, authenticated;
grant select, insert, update, delete on public.lfx_topbar_store to service_role;
