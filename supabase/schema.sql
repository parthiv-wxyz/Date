create extension if not exists pgcrypto;

create type swipe_decision as enum ('like', 'pass', 'super_like');
create type verification_status as enum ('pending', 'verified', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  college_email text not null unique,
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.swipes (
  id uuid primary key default gen_random_uuid(),
  swiper_id uuid not null references public.profiles(id) on delete cascade,
  swiped_id uuid not null references public.profiles(id) on delete cascade,
  decision swipe_decision not null,
  compatibility_score integer not null default 0,
  created_at timestamptz not null default now(),
  unique (swiper_id, swiped_id)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_one uuid not null references public.profiles(id) on delete cascade,
  user_two uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active',
  matched_at timestamptz not null default now(),
  last_message_at timestamptz,
  unique (user_one, user_two),
  check (user_one < user_two)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  notes text,
  created_at timestamptz not null default now()
);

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
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Students can create their own swipes"
  on public.swipes for insert
  with check (auth.uid() = swiper_id);

create policy "Students can read swipes they made"
  on public.swipes for select
  using (auth.uid() = swiper_id);

create policy "Matched students can see their matches"
  on public.matches for select
  using (auth.uid() = user_one or auth.uid() = user_two);

create policy "Matched students can read messages"
  on public.messages for select
  using (
    exists (
      select 1 from public.matches
      where matches.id = messages.match_id
      and (matches.user_one = auth.uid() or matches.user_two = auth.uid())
    )
  );

create policy "Matched students can send messages"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.matches
      where matches.id = messages.match_id
      and (matches.user_one = auth.uid() or matches.user_two = auth.uid())
    )
  );

create policy "Students can submit reports"
  on public.reports for insert
  with check (auth.uid() = reporter_id);

create or replace function public.create_match_after_mutual_like()
returns trigger
language plpgsql
security definer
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
