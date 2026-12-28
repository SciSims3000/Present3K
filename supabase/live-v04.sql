-- Present3K pilot. Run in a dedicated Supabase project, as a single migration.
-- Do not run the historical schema.sql first; this is independent of it.
begin;
create schema if not exists present3k_private;
revoke all on schema present3k_private from public, anon, authenticated;
create table if not exists present3k_private.facilitators (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists present3k_private.rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references present3k_private.facilitators(user_id) on delete cascade,
  code text unique not null check (code ~ '^[A-F0-9]{10}$'),
  deck jsonb not null,
  slide_index integer not null default 0,
  submissions_open boolean not null default true,
  ended boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '6 hours'
);
create table if not exists present3k_private.participants (
  room_id uuid not null references present3k_private.rooms(id) on delete cascade,
  token_hash text not null,
  primary key(room_id,token_hash)
);
create table if not exists present3k_private.notes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references present3k_private.rooms(id) on delete cascade,
  token_hash text not null,
  slide_id text not null,
  content text not null check (char_length(content) between 1 and 280),
  display_name text check (char_length(display_name)<=60),
  hidden boolean not null default true,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key(room_id,token_hash) references present3k_private.participants(room_id,token_hash) on delete cascade
);
alter table present3k_private.facilitators enable row level security;
alter table present3k_private.rooms enable row level security;
alter table present3k_private.participants enable row level security;
alter table present3k_private.notes enable row level security;
revoke all on all tables in schema present3k_private from public,anon,authenticated;

-- Internal projection: participants never receive the deck, future slides, notes or hidden reveal steps.
create or replace function present3k_private.state(r present3k_private.rooms, teacher boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare s jsonb; result jsonb; active boolean;
begin
  s := r.deck->'slides'->r.slide_index;
  active := not r.ended and r.expires_at>now();
  if not teacher then
    if not active then s := jsonb_build_object('id','ended','type','summary','title','Session ended');
    else
      s := jsonb_strip_nulls(jsonb_build_object('id',s->'id','type',s->'type','title',s->'title','body',s->'body','prompt',s->'prompt','identityMode',s->'identityMode','url',case when s->>'type' in ('webpage','youtube') then s->'url' end,'imageUrl',case when s->>'type'='image' then s->'imageUrl' end,'imageAlt',case when s->>'type'='image' then s->'imageAlt' end));
    end if;
  end if;
  result := jsonb_build_object('roomCode',r.code,'index',r.slide_index,
    'total',jsonb_array_length(r.deck->'slides'),'status',case when active then 'live' else 'ended' end,
    'slide',s,'submissionsOpen',active and r.submissions_open,
    'count',(select count(*) from present3k_private.participants p where p.room_id=r.id));
  if teacher then
    result := result || jsonb_build_object('notes',coalesce((
      select jsonb_agg(jsonb_build_object('id',n.id,'sessionId',r.id,'slideId',n.slide_id,
        'content',n.content,'displayName',n.display_name,'isAnonymous',n.display_name is null,
        'hidden',n.hidden,'pinned',n.pinned,'createdAt',n.created_at) order by n.created_at)
      from present3k_private.notes n where n.room_id=r.id),'[]'::jsonb));
  end if;
  return result;
end $$;
revoke all on function present3k_private.state(present3k_private.rooms,boolean) from public,anon,authenticated;

create or replace function public.p3k_create_room(p_deck jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r present3k_private.rooms; me uuid := auth.uid(); s jsonb; slide_count integer;
begin
  -- Lock the allowlist row to prevent parallel room creation bypassing the cap.
  perform 1 from present3k_private.facilitators where user_id=me for update;
  if not found then raise exception 'Facilitator not approved.'; end if;
  if p_deck is null or octet_length(p_deck::text)>2000000 or jsonb_typeof(p_deck->'slides') is distinct from 'array' then raise exception 'Invalid or oversized deck (2 MB maximum).'; end if;
  slide_count:=jsonb_array_length(p_deck->'slides');
  if slide_count not between 1 and 200 then raise exception 'Deck must contain 1–200 slides.'; end if;
  for s in select value from jsonb_array_elements(p_deck->'slides') loop
    if jsonb_typeof(s) is distinct from 'object' or coalesce(length(s->>'id'),0) not between 1 and 128
      or jsonb_typeof(s->'title') is distinct from 'string'
      or coalesce(s->>'type','') not in ('title','content','youtube','webpage','discussion','poll','summary','image','reveal','timer')
      or (s ? 'submissionsOpen' and jsonb_typeof(s->'submissionsOpen') is distinct from 'boolean')
      or (s ? 'identityMode' and coalesce(s->>'identityMode','') not in ('anonymous','optional','named'))
      then raise exception 'Invalid slide.'; end if;
  end loop;
  if (select count(distinct value->>'id') from jsonb_array_elements(p_deck->'slides'))<>slide_count then raise exception 'Duplicate slide IDs.'; end if;
  if (select count(*) from present3k_private.rooms where owner_id=me and not ended and expires_at>now())>=3 then raise exception 'End a room before opening another.'; end if;
  insert into present3k_private.rooms(owner_id,code,deck,submissions_open)
    values(me,upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),p_deck,coalesce((p_deck->'slides'->0->>'submissionsOpen')::boolean,true))
    returning * into r;
  return present3k_private.state(r,true);
end $$;

create or replace function public.p3k_teacher_state(p_code text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r present3k_private.rooms;
begin
  select * into r from present3k_private.rooms where code=p_code and owner_id=auth.uid();
  if not found then raise exception 'Room unavailable.'; end if;
  return present3k_private.state(r,true);
end $$;

create or replace function public.p3k_control(p_code text,p_index integer,p_open boolean,p_end boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r present3k_private.rooms;
begin
  select * into r from present3k_private.rooms where code=p_code and owner_id=auth.uid() for update;
  if not found or r.ended or r.expires_at<=now() then raise exception 'Room unavailable.'; end if;
  if p_index is null or p_index<0 or p_index>=jsonb_array_length(r.deck->'slides') or p_open is null or p_end is null then raise exception 'Invalid session command.'; end if;
  update present3k_private.rooms set slide_index=p_index,
    submissions_open=case when p_end then false when p_index<>r.slide_index then coalesce((r.deck->'slides'->p_index->>'submissionsOpen')::boolean,true) else p_open end,
    ended=p_end where id=r.id returning * into r;
  return present3k_private.state(r,true);
end $$;

create or replace function public.p3k_moderate(p_code text,p_id uuid,p_hidden boolean,p_pinned boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r present3k_private.rooms;
begin
  select * into r from present3k_private.rooms where code=p_code and owner_id=auth.uid() for update;
  if not found or r.ended or r.expires_at<=now() then raise exception 'Room unavailable.'; end if;
  if p_hidden is null or p_pinned is null then raise exception 'Invalid moderation command.'; end if;
  update present3k_private.notes set hidden=p_hidden,pinned=p_pinned and not p_hidden where id=p_id and room_id=r.id;
  if not found then raise exception 'Response unavailable.'; end if;
  return present3k_private.state(r,true);
end $$;

create or replace function public.p3k_join_room(p_code text,p_participant uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r present3k_private.rooms; h text;
begin
  select * into r from present3k_private.rooms where code=p_code for update;
  if not found or r.ended or r.expires_at<=now() or p_participant is null then raise exception 'Room unavailable.'; end if;
  h:=md5(p_participant::text);
  if not exists(select 1 from present3k_private.participants where room_id=r.id and token_hash=h) then
    if (select count(*) from present3k_private.participants where room_id=r.id)>=80 then raise exception 'Room is full.'; end if;
    insert into present3k_private.participants values(r.id,h);
  end if;
  return present3k_private.state(r,false);
end $$;

create or replace function public.p3k_student_state(p_code text,p_participant uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r present3k_private.rooms;
begin
  select * into r from present3k_private.rooms where code=p_code;
  if not found or not exists(select 1 from present3k_private.participants where room_id=r.id and token_hash=md5(p_participant::text)) then raise exception 'Room unavailable.'; end if;
  return present3k_private.state(r,false);
end $$;

create or replace function public.p3k_respond(p_code text,p_participant uuid,p_slide_id text,p_content text,p_name text)
returns boolean language plpgsql security definer set search_path='' as $$
declare r present3k_private.rooms; s jsonb; h text; mode text; n text;
begin
  select * into r from present3k_private.rooms where code=p_code for update;
  h:=md5(p_participant::text);
  if not found or r.ended or r.expires_at<=now() or not r.submissions_open
    or not exists(select 1 from present3k_private.participants where room_id=r.id and token_hash=h) then raise exception 'Submissions unavailable.'; end if;
  s:=r.deck->'slides'->r.slide_index;
  if s->>'type'<>'discussion' or s->>'id' is distinct from p_slide_id then raise exception 'This slide is no longer accepting responses.'; end if;
  if p_content is null or char_length(trim(p_content)) not between 1 and 280 then raise exception 'Response must contain 1–280 characters.'; end if;
  mode:=coalesce(s->>'identityMode','anonymous');
  n:=case when mode='anonymous' then null else nullif(trim(p_name),'') end;
  if mode='named' and n is null then raise exception 'A name is required.'; end if;
  if char_length(n)>60 then raise exception 'Name is too long.'; end if;
  if (select count(*) from present3k_private.notes where room_id=r.id)>=500 then raise exception 'Room response limit reached.'; end if;
  if (select count(*) from present3k_private.notes where room_id=r.id and token_hash=h and slide_id=p_slide_id)>=3 then raise exception 'Three responses per slide are allowed.'; end if;
  insert into present3k_private.notes(room_id,token_hash,slide_id,content,display_name)
    values(r.id,h,p_slide_id,trim(p_content),n);
  return true;
end $$;

revoke all on function public.p3k_create_room(jsonb),public.p3k_teacher_state(text),public.p3k_control(text,integer,boolean,boolean),public.p3k_moderate(text,uuid,boolean,boolean),public.p3k_join_room(text,uuid),public.p3k_student_state(text,uuid),public.p3k_respond(text,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.p3k_create_room(jsonb),public.p3k_teacher_state(text),public.p3k_control(text,integer,boolean,boolean),public.p3k_moderate(text,uuid,boolean,boolean) to authenticated;
grant execute on function public.p3k_join_room(text,uuid),public.p3k_student_state(text,uuid),public.p3k_respond(text,uuid,text,text,text) to anon,authenticated;
commit;

-- After creating an email/password user manually in the dedicated project's Auth dashboard:
-- insert into present3k_private.facilitators(user_id) values ('the-auth-user-uuid');
-- Disable open user registration. Set access token lifetime for the pilot.
-- Retention: schedule explicit deletion of expired rooms AFTER approved export/retention review.
-- This migration does not install a destructive automatic cleanup job.
