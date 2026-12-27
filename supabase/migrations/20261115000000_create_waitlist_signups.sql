-- Run this once in the Supabase SQL editor for the project used by Scout.
-- Public visitors can insert a signup, but cannot read, update, or delete rows.

create table if not exists public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role text not null check (role in ('player', 'coach', 'trainer', 'scout', 'team')),
  created_at timestamptz not null default now(),
  constraint waitlist_signups_email_unique unique (email)
);

create index if not exists waitlist_signups_created_at_idx
  on public.waitlist_signups (created_at desc);

alter table public.waitlist_signups enable row level security;

drop policy if exists "Public can join the waitlist" on public.waitlist_signups;

create policy "Public can join the waitlist"
  on public.waitlist_signups
  for insert
  to anon, authenticated
  with check (true);

grant insert on public.waitlist_signups to anon, authenticated;

comment on table public.waitlist_signups is
  'Scout waitlist signups with role selection; insert-only for public clients.';
