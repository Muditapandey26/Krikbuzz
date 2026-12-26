create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null default 'fan' check (role in ('fan','admin')),
  created_at timestamptz not null default now()
);

create table public.matches (
  id text primary key,
  team_a text not null,
  team_b text not null,
  status text not null default 'scheduled'
    check (status in ('scheduled','live','paused','completed','abandoned')),
  current_innings int not null default 1,
  last_seq int not null default 0,
  state jsonb not null default '{}',
  owner_id uuid references public.profiles(id),
  session_id uuid,
  last_contact_at timestamptz,
  last_ball_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.balls (
  id bigint generated always as identity primary key,
  match_id text not null references public.matches(id) on delete cascade,
  seq int not null,
  innings int not null,
  over_number int not null,
  ball_number int not null,
  batter text not null,
  non_striker text not null,
  bowler text not null,
  runs int not null,
  batter_runs int not null,
  extras int not null,
  extras_type text check (extras_type in ('wide','no_ball','bye','leg_bye')),
  is_wicket boolean not null default false,
  is_legal boolean not null default true,
  wicket_type text,
  dismissed_player text,
  created_at timestamptz not null default now(),
  unique (match_id, seq)
);

create table public.commentaries (
  id bigint generated always as identity primary key,
  match_id text not null references public.matches(id) on delete cascade,
  ball_seq int not null,
  text text not null,
  created_at timestamptz not null default now(),
  unique (match_id, ball_seq)
);

create table public.predictions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  match_id text not null references public.matches(id) on delete cascade,
  innings int not null,
  over_number int not null,
  bucket text not null check (bucket in ('0-5','6-10','11+')),
  points int,
  created_at timestamptz not null default now(),
  unique (user_id, match_id, innings, over_number)
);

create table public.chat_messages (
  id bigint generated always as identity primary key,
  match_id text not null references public.matches(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 300),
  created_at timestamptz not null default now()
);

create table public.chat_attempts (
  id bigint generated always as identity primary key,
  match_id text not null references public.matches(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index chat_attempts_user_time on public.chat_attempts (user_id, created_at);
create index chat_messages_match on public.chat_messages (match_id, id);

create table public.scorecards (
  id bigint generated always as identity primary key,
  match_id text not null,
  team_a text not null,
  team_b text not null,
  result text not null,
  summary jsonb not null,
  leaderboard jsonb not null default '[]',
  last_seq int not null,
  ended_at timestamptz not null default now()
);

-- Every new user becomes a fan
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', 'Fan'));
  return new;
end $$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Browser roles get nothing; only the backend can access data
alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.balls enable row level security;
alter table public.commentaries enable row level security;
alter table public.predictions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_attempts enable row level security;
alter table public.scorecards enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;