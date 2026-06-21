create extension if not exists pgcrypto;

create type public.swipe_decision as enum ('like', 'pass', 'super_like');
create type public.verification_status as enum ('pending', 'verified', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  college_email text not null unique,
  phone_number text not null unique,
  college_name text not null,
  graduation_year integer not null,
  major text not null,
  pronouns text,
  bio text not null default '',
  looking_for text not null default 'Meaningful campus connections',
  avatar_url text,
  photo_urls text[] not null default '{}',
  interests text[] not null default '{}',
  prompts jsonb not null default '[]'::jsonb,
  dealbreakers text[] not null default '{}',
  latitude double precision,
  longitude double precision,
  is_visible boolean not null default true,
  is_paused boolean not null default false,
  verification verification_status not null default 'pending',
  date_of_birth date not null default '2000-01-01'::date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (graduation_year between 2000 and 2100)
);

create table public.swipes (
  id uuid primary key default gen_random_uuid(),
  swiper_id uuid not null references public.profiles(id) on delete cascade,
  swiped_id uuid not null references public.profiles(id) on delete cascade,
  decision public.swipe_decision not null,
  compatibility_score integer not null default 0,
  created_at timestamptz not null default now(),
  unique (swiper_id, swiped_id),
  check (swiper_id <> swiped_id),
  check (compatibility_score between 0 and 100)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_one uuid not null references public.profiles(id) on delete cascade,
  user_two uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active',
  matched_at timestamptz not null default now(),
  last_message_at timestamptz,
  unique (user_one, user_two),
  check (user_one < user_two),
  check (status in ('active', 'unmatched', 'blocked'))
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (char_length(btrim(body)) between 1 and 2000)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  notes text,
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_id),
  check (char_length(btrim(reason)) between 1 and 200)
);

create index profiles_discovery_idx
  on public.profiles (college_name, is_visible, is_paused);
create index profiles_interests_idx
  on public.profiles using gin (interests);
create index swipes_received_idx
  on public.swipes (swiped_id, decision);
create index matches_user_one_activity_idx
  on public.matches (user_one, last_message_at desc nulls last);
create index matches_user_two_activity_idx
  on public.matches (user_two, last_message_at desc nulls last);
create index messages_match_timeline_idx
  on public.messages (match_id, created_at desc);
create index reports_reported_idx
  on public.reports (reported_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

create policy "Public visible profiles are discoverable"
  on public.profiles for select
  using (is_visible = true and is_paused = false);

create policy "Students can manage their own profile"
  on public.profiles for all
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Students can create their own swipes"
  on public.swipes for insert
  with check ((select auth.uid()) = swiper_id);

create policy "Students can read swipes they made"
  on public.swipes for select
  using ((select auth.uid()) = swiper_id);

create policy "Matched students can see their matches"
  on public.matches for select
  using ((select auth.uid()) = user_one or (select auth.uid()) = user_two);

create policy "Matched students can read messages"
  on public.messages for select
  using (
    exists (
      select 1 from public.matches
      where matches.id = messages.match_id
      and (matches.user_one = (select auth.uid()) or matches.user_two = (select auth.uid()))
    )
  );

create policy "Matched students can send messages"
  on public.messages for insert
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.matches
      where matches.id = messages.match_id
      and matches.status = 'active'
      and (matches.user_one = (select auth.uid()) or matches.user_two = (select auth.uid()))
    )
  );

create policy "Students can submit reports"
  on public.reports for insert
  with check ((select auth.uid()) = reporter_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.create_match_after_mutual_like()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  a uuid;
  b uuid;
begin
  if new.decision not in ('like', 'super_like') then
    return new;
  end if;

  if exists (
    select 1 from public.swipes
    where swiper_id = new.swiped_id
      and swiped_id = new.swiper_id
      and decision in ('like', 'super_like')
  ) then
    a := least(new.swiper_id, new.swiped_id);
    b := greatest(new.swiper_id, new.swiped_id);

    insert into public.matches (user_one, user_two)
    values (a, b)
    on conflict (user_one, user_two) do nothing;
  end if;

  return new;
end;
$$;

create trigger on_mutual_like_create_match
after insert on public.swipes
for each row execute function public.create_match_after_mutual_like();

create or replace function public.touch_match_after_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.matches
  set last_message_at = new.created_at
  where id = new.match_id;

  return new;
end;
$$;

create trigger on_message_touch_match
after insert on public.messages
for each row execute function public.touch_match_after_message();
