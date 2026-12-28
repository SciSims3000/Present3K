create extension if not exists pgcrypto;

create type identity_mode as enum ('anonymous', 'optional', 'named');
create type session_status as enum ('draft', 'live', 'ended');

create table decks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  title text not null,
  description text default '',
  version text not null default '0.1.0',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table slides (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references decks(id) on delete cascade,
  position integer not null,
  type text not null check (type in ('title','content','youtube','webpage','discussion','poll','summary')),
  title text not null,
  body text,
  url text,
  prompt text,
  identity_mode identity_mode,
  settings jsonb not null default '{}'::jsonb
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references decks(id) on delete cascade,
  room_code text not null unique,
  facilitator_key_hash text not null,
  current_slide_index integer not null default 0,
  status session_status not null default 'draft',
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

create table participant_sessions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  anonymous_token_hash text not null,
  display_name text,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique(session_id, anonymous_token_hash)
);

create table responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  slide_id uuid not null references slides(id) on delete cascade,
  participant_session_id uuid references participant_sessions(id) on delete set null,
  content text not null check (char_length(content) between 1 and 1000),
  display_name text,
  is_anonymous boolean not null default true,
  pinned boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index responses_session_slide_idx on responses(session_id, slide_id, created_at);

alter table decks enable row level security;
alter table slides enable row level security;
alter table sessions enable row level security;
alter table participant_sessions enable row level security;
alter table responses enable row level security;

create policy "owners manage decks" on decks for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "owners manage slides" on slides for all using (exists (select 1 from decks where decks.id = slides.deck_id and decks.owner_id = auth.uid())) with check (exists (select 1 from decks where decks.id = slides.deck_id and decks.owner_id = auth.uid()));

-- Production policies for joining sessions and submitting responses should be exposed through
-- narrowly scoped Edge Functions or RPCs. This prevents participants from reading facilitator keys,
-- editing other responses, or linking anonymous responses back to a person.
