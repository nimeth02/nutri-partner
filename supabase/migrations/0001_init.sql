-- Nutri Partner schema: saved foods, the daily food log and user profiles.
-- Nutrient amounts are stored as JSON keyed by the nutrient ids in
-- lib/nutrients.ts (carbs, protein, vitC, ...), so adding a nutrient needs no
-- schema change.

-- Saved foods. user_id null = built-in food, visible to every signed-in user.
create table public.foods (
  id          bigint generated always as identity primary key,
  user_id     uuid default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  category    text not null check (category in (
                'fruit', 'rice-grains', 'meat-fish', 'dairy',
                'vegetables', 'drinks', 'snacks', 'other')),
  portion     text not null check (char_length(portion) between 1 and 80),
  kcal        integer not null check (kcal >= 0), -- per portion
  nutrients   jsonb not null default '{}'::jsonb check (jsonb_typeof(nutrients) = 'object'),
  notes       text not null default '' check (char_length(notes) <= 500),
  created_at  timestamptz not null default now()
);

create index foods_user_idx on public.foods (user_id);

-- Food log: one row per food eaten. Holds its own totals (already multiplied
-- by qty), so editing or deleting the saved food later does not change history.
create table public.log_entries (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on    date not null,
  meal        text not null check (meal in (
                'breakfast', 'morning-tea', 'lunch', 'evening-tea', 'dinner', 'others')),
  name        text not null check (char_length(name) between 1 and 120),
  portion     text not null check (char_length(portion) between 1 and 80),
  qty         numeric(6, 2) not null check (qty > 0),
  kcal        integer not null check (kcal >= 0),
  nutrients   jsonb not null default '{}'::jsonb check (jsonb_typeof(nutrients) = 'object'),
  created_at  timestamptz not null default now()
);

create index log_entries_user_day_idx on public.log_entries (user_id, eaten_on);

-- One row per user: who they are and their daily targets.
create table public.profiles (
  user_id     uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name        text not null default '' check (char_length(name) <= 80),
  age         integer check (age between 1 and 130),
  sex         text not null default 'unspecified' check (sex in ('male', 'female', 'unspecified')),
  height_cm   numeric(5, 1) check (height_cm > 0),
  weight_kg   numeric(5, 1) check (weight_kg > 0),
  activity    text not null default 'light' check (activity in ('sedentary', 'light', 'moderate', 'active')),
  kcal_goal   integer not null check (kcal_goal > 0),
  targets     jsonb not null check (jsonb_typeof(targets) = 'object'),
  updated_at  timestamptz not null default now()
);

-- Row level security: each user reads and changes only their own rows.
-- Built-in foods are read-only for everyone.
alter table public.foods enable row level security;
alter table public.log_entries enable row level security;
alter table public.profiles enable row level security;

create policy "Read built-in and own foods" on public.foods
  for select to authenticated
  using (user_id is null or (select auth.uid()) = user_id);
create policy "Add own foods" on public.foods
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own foods" on public.foods
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own foods" on public.foods
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Read own log" on public.log_entries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add to own log" on public.log_entries
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own log" on public.log_entries
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete from own log" on public.log_entries
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- API access. New Supabase projects do not grant these automatically.
-- Signed-out visitors (anon) get nothing.
grant select, insert, update, delete on public.foods, public.log_entries to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant all on public.foods, public.log_entries, public.profiles to service_role;
