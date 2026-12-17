-- Mand — shopping list. Run once in Qorvexa's Supabase project (SQL editor).
-- Creates only mand_* objects. It never touches gym_data (Qorvexa) or morsel_* (Morsel). Safe to run again: existing lists and recipes are kept.
--
-- Security: every row carries the list's secret key (256-bit, made on the device). Row-level security only
-- returns or changes rows whose list_key equals the x-list-key header the app sends, so the public anon key
-- on its own can read nothing, and one list can never see another.

create extension if not exists pgcrypto;

create table if not exists public.mand_items (
  id        uuid primary key default gen_random_uuid(),
  list_key  text not null check (char_length(list_key) between 32 and 128),
  name      text not null check (char_length(name) between 1 and 160),
  name_nl   text check (char_length(name_nl) <= 160),
  qty       numeric check (qty is null or (qty >= 0 and qty < 100000)),
  unit      text check (char_length(unit) <= 24),
  aisle     text check (char_length(aisle) <= 60),
  recipe    text check (char_length(recipe) <= 200),
  estimated boolean not null default false,
  added_at  timestamptz not null default now()
);
create index if not exists mand_items_list_key_idx on public.mand_items (list_key);

create or replace function public.mand_list_key() returns text
  language sql stable
  set search_path = ''
as $$ select coalesce(current_setting('request.headers', true)::json ->> 'x-list-key', '') $$;

alter table public.mand_items enable row level security;
alter table public.mand_items force row level security;

drop policy if exists mand_items_own_list on public.mand_items;
create policy mand_items_own_list on public.mand_items
  for all to anon, authenticated
  using (list_key = public.mand_list_key() and char_length(list_key) >= 32)
  with check (list_key = public.mand_list_key() and char_length(list_key) >= 32);

revoke all on public.mand_items from anon, authenticated;
grant select, insert, update, delete on public.mand_items to anon, authenticated;
revoke all on function public.mand_list_key() from public;
grant execute on function public.mand_list_key() to anon, authenticated;

-- 1.1: recipes sent from Mise, so they can be cooked from Mand anywhere (same list-key protection).
create table if not exists public.mand_recipes (
  id         uuid primary key default gen_random_uuid(),
  list_key   text not null check (char_length(list_key) between 32 and 128),
  mise_id    text not null check (char_length(mise_id) between 1 and 64),
  title      text not null check (char_length(title) between 1 and 200),
  data       jsonb not null check (pg_column_size(data) < 300000),
  updated_at timestamptz not null default now(),
  unique (list_key, mise_id)
);
create index if not exists mand_recipes_list_key_idx on public.mand_recipes (list_key);

alter table public.mand_recipes enable row level security;
alter table public.mand_recipes force row level security;

drop policy if exists mand_recipes_own_list on public.mand_recipes;
create policy mand_recipes_own_list on public.mand_recipes
  for all to anon, authenticated
  using (list_key = public.mand_list_key() and char_length(list_key) >= 32)
  with check (list_key = public.mand_list_key() and char_length(list_key) >= 32);

revoke all on public.mand_recipes from anon, authenticated;
grant select, insert, update, delete on public.mand_recipes to anon, authenticated;

-- 1.4: “Not found” — the item leaves the list but is kept to buy somewhere else (synced between phones).
alter table public.mand_items add column if not exists missing boolean not null default false;
