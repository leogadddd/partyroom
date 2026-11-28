-- Partyroom foundation schema.
-- All access goes through Next.js server routes using the service role.
-- RLS is on with no policies, so the anon key can read nothing.

create table rooms (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique,
  game_type       text not null default 'santa',
  host_token_hash text not null unique,
  settings        jsonb not null default '{}'::jsonb,
  status          text not null default 'lobby' check (status in ('lobby', 'drawn')),
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null default now() + interval '30 days'
);
create index rooms_expires_at_idx on rooms (expires_at);

create table players (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 20),
  name_key    text not null,            -- lower(trim(name)), for uniqueness
  avatar      text not null,
  token_hash  text not null unique,
  token_enc   text not null,            -- player token encrypted with a key derived from the host token
  is_manual   boolean not null default false,
  is_host     boolean not null default false,
  link_sent   boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (room_id, name_key)
);
create index players_room_idx on players (room_id);

-- Secret Santa (Phase 2) tables, created now so the data model is in one place.
create table exclusions (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms (id) on delete cascade,
  giver_id    uuid not null references players (id) on delete cascade,
  receiver_id uuid not null references players (id) on delete cascade,
  check (giver_id <> receiver_id),
  unique (room_id, giver_id, receiver_id)
);

create table assignments (
  room_id     uuid not null references rooms (id) on delete cascade,
  giver_id    uuid not null references players (id) on delete cascade,
  receiver_id uuid not null references players (id) on delete cascade,
  primary key (room_id, giver_id),
  unique (room_id, receiver_id)
);

create table wishlist (
  id          uuid primary key default gen_random_uuid(),
  player_id   uuid not null references players (id) on delete cascade,
  slot        smallint not null check (slot between 1 and 3),
  title       text not null check (char_length(title) between 1 and 60),
  url         text check (url is null or url ~* '^https?://'),
  note        text check (note is null or char_length(note) <= 140),
  updated_at  timestamptz not null default now(),
  unique (player_id, slot)
);

-- Fixed-window rate limiting, keyed by e.g. 'join:<ip>'.
create table rate_limits (
  key          text primary key,
  window_start timestamptz not null,
  count        integer not null
);

create or replace function hit_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
as $$
declare
  v_count integer;
begin
  insert into rate_limits as r (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update
    set count = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.count + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning count into v_count;
  return v_count <= p_max;
end;
$$;

-- Daily cleanup: rooms (and everything in them, via cascade) after 30 days.
create or replace function cleanup_expired()
returns integer
language plpgsql
as $$
declare
  v_deleted integer;
begin
  delete from rooms where expires_at < now();
  get diagnostics v_deleted = row_count;
  delete from rate_limits where window_start < now() - interval '1 day';
  return v_deleted;
end;
$$;

alter table rooms       enable row level security;
alter table players     enable row level security;
alter table exclusions  enable row level security;
alter table assignments enable row level security;
alter table wishlist    enable row level security;
alter table rate_limits enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke execute on function hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke execute on function cleanup_expired() from public, anon, authenticated;
