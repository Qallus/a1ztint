-- A1Z Tint database, file 6 of 12: Small security and speed fixes.
-- Adds an index for the members table's link to auth.users (advisor 0001).
-- NOT APPLIED. Run the files in order on the new, empty A1Z Tint Supabase project, only after the owner approves.
-- Every table has row level security on and no browser access: only the server (service role) reads and writes.
create index if not exists lfx_ops_members_user_id_idx on public.lfx_ops_members (user_id);
-- Some Supabase projects have a helper, rls_auto_enable(), that turns on row level security for new tables.
-- No file here creates it. If it exists, make sure browsers can't call it (advisors 0028/0029). If not, do nothing.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;
