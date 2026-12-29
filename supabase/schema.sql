-- نسخة احتياطية مشفّرة واحدة لكل حساب. التشفير يتم على الجهاز قبل الرفع.
create table if not exists public.backups (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload text not null check (octet_length(payload) <= 15000000),
  updated_at timestamptz not null default now()
);
alter table public.backups enable row level security;
revoke all on public.backups from anon;
grant select, insert, update, delete on public.backups to authenticated;
create policy "own backup" on public.backups for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
