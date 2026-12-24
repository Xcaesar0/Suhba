-- ============================================================================
-- Suhba (صحبة) — Supabase Schema, RLS Policies, Seed Data & Realtime Setup
-- Paste into Supabase Dashboard → SQL Editor → Run
-- Safe to re-run (idempotent where possible).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Helper: updated_at trigger function
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Tables
-- ----------------------------------------------------------------------------

-- 2.1 profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  is_guest boolean not null default false,
  games_played integer not null default 0 check (games_played >= 0),
  wins integer not null default 0 check (wins >= 0),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Auto-create profile row on auth.users signup (including anonymous guests)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url, is_guest)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      'لاعب'
    ),
    new.raw_user_meta_data ->> 'avatar_url',
    coalesce(new.is_anonymous, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2.2 categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  is_active boolean not null default true
);

-- 2.3 words
create table if not exists public.words (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  word_ar text not null,
  is_active boolean not null default true,
  unique (category_id, word_ar)
);

-- 2.4 rooms
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[0-9]{6}$'),
  host_id uuid not null references auth.users (id) on delete cascade,
  game_id text not null default 'spy',
  status text not null default 'lobby' check (
    status in ('lobby', 'reveal', 'questioning', 'voting', 'tie_vote', 'guess', 'results')
  ),
  settings jsonb not null default '{"category":"أماكن","spiesCount":1,"rounds":2}'::jsonb,
  active_round jsonb,
  kicked_user_ids uuid[] not null default '{}'::uuid[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_rooms_updated_at on public.rooms;
create trigger set_rooms_updated_at
  before update on public.rooms
  for each row execute function public.handle_updated_at();

-- 2.5 room_players
create table if not exists public.room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  avatar_url text,
  is_host boolean not null default false,
  is_ready boolean not null default false,
  joined_at timestamptz not null default now(),
  unique (room_id, user_id)
);

-- 2.6 votes
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  round_number integer not null default 1 check (round_number >= 1),
  voter_id uuid not null references auth.users (id) on delete cascade,
  target_id uuid not null references auth.users (id) on delete cascade,
  is_tie_revote boolean not null default false,
  created_at timestamptz not null default now(),
  unique (room_id, round_number, voter_id, is_tie_revote)
);

-- Helpful indexes
create index if not exists idx_words_category_id on public.words (category_id);
create index if not exists idx_rooms_code on public.rooms (code);
create index if not exists idx_room_players_room_id on public.room_players (room_id);
create index if not exists idx_room_players_user_id on public.room_players (user_id);
create index if not exists idx_votes_room_round on public.votes (room_id, round_number);

-- ----------------------------------------------------------------------------
-- 3. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.words enable row level security;
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.votes enable row level security;

-- Helper: check if current user belongs to a room
create or replace function public.is_room_member(target_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.room_players rp
    where rp.room_id = target_room_id
      and rp.user_id = auth.uid()
  );
$$;

-- profiles policies
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- categories policies (public read of active categories)
drop policy if exists "categories_select_active" on public.categories;
create policy "categories_select_active"
  on public.categories for select
  to anon, authenticated
  using (is_active = true);

-- words policies (public read of active words)
drop policy if exists "words_select_active" on public.words;
create policy "words_select_active"
  on public.words for select
  to anon, authenticated
  using (is_active = true);

-- rooms policies
drop policy if exists "rooms_select_authenticated" on public.rooms;
create policy "rooms_select_authenticated"
  on public.rooms for select
  to authenticated
  using (true);

drop policy if exists "rooms_insert_host" on public.rooms;
create policy "rooms_insert_host"
  on public.rooms for insert
  to authenticated
  with check (auth.uid() = host_id);

drop policy if exists "rooms_update_host" on public.rooms;
create policy "rooms_update_host"
  on public.rooms for update
  to authenticated
  using (auth.uid() = host_id)
  with check (auth.uid() = host_id);

drop policy if exists "rooms_delete_host" on public.rooms;
create policy "rooms_delete_host"
  on public.rooms for delete
  to authenticated
  using (auth.uid() = host_id);

-- room_players policies
drop policy if exists "room_players_select_authenticated" on public.room_players;
create policy "room_players_select_authenticated"
  on public.room_players for select
  to authenticated
  using (true);

drop policy if exists "room_players_insert_self" on public.room_players;
create policy "room_players_insert_self"
  on public.room_players for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "room_players_update_self_or_host" on public.room_players;
create policy "room_players_update_self_or_host"
  on public.room_players for update
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.rooms r
      where r.id = room_id and r.host_id = auth.uid()
    )
  );

drop policy if exists "room_players_delete_self_or_host" on public.room_players;
create policy "room_players_delete_self_or_host"
  on public.room_players for delete
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.rooms r
      where r.id = room_id and r.host_id = auth.uid()
    )
  );

-- votes policies
drop policy if exists "votes_select_room_member" on public.votes;
create policy "votes_select_room_member"
  on public.votes for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "votes_insert_self_in_room" on public.votes;
create policy "votes_insert_self_in_room"
  on public.votes for insert
  to authenticated
  with check (
    auth.uid() = voter_id
    and public.is_room_member(room_id)
  );

drop policy if exists "votes_update_self" on public.votes;
create policy "votes_update_self"
  on public.votes for update
  to authenticated
  using (auth.uid() = voter_id)
  with check (auth.uid() = voter_id);

drop policy if exists "votes_delete_self_or_host" on public.votes;
create policy "votes_delete_self_or_host"
  on public.votes for delete
  to authenticated
  using (
    auth.uid() = voter_id
    or exists (
      select 1 from public.rooms r
      where r.id = room_id and r.host_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 4. Seed Categories (5) & Starter Arabic Words (~10 each = 50 words)
-- ----------------------------------------------------------------------------
insert into public.categories (slug, name_ar, is_active) values
  ('places', 'أماكن', true),
  ('foods', 'أكلات', true),
  ('jobs', 'مهن', true),
  ('animals', 'حيوانات', true),
  ('celebrities', 'مشاهير', true)
on conflict (slug) do update
  set name_ar = excluded.name_ar,
      is_active = excluded.is_active;

-- أماكن (places)
insert into public.words (category_id, word_ar)
select c.id, w.word_ar
from public.categories c
cross join (values
  ('المطار'),
  ('المستشفى'),
  ('المدرسة'),
  ('الشاطئ'),
  ('المول'),
  ('المطعم'),
  ('السينما'),
  ('الحديقة'),
  ('المتحف'),
  ('المكتبة')
) as w(word_ar)
where c.slug = 'places'
on conflict (category_id, word_ar) do nothing;

-- أكلات (foods)
insert into public.words (category_id, word_ar)
select c.id, w.word_ar
from public.categories c
cross join (values
  ('كبسة'),
  ('شاورما'),
  ('بيتزا'),
  ('برجر'),
  ('فلافل'),
  ('كشري'),
  ('سوشي'),
  ('مندي'),
  ('ورق عنب'),
  ('كنافة')
) as w(word_ar)
where c.slug = 'foods'
on conflict (category_id, word_ar) do nothing;

-- مهن (jobs)
insert into public.words (category_id, word_ar)
select c.id, w.word_ar
from public.categories c
cross join (values
  ('طبيب'),
  ('مهندس'),
  ('معلم'),
  ('طيار'),
  ('محامي'),
  ('طباخ'),
  ('شرطي'),
  ('مصمم'),
  ('صحفي'),
  ('صيدلي')
) as w(word_ar)
where c.slug = 'jobs'
on conflict (category_id, word_ar) do nothing;

-- حيوانات (animals)
insert into public.words (category_id, word_ar)
select c.id, w.word_ar
from public.categories c
cross join (values
  ('أسد'),
  ('فيل'),
  ('زرافة'),
  ('دلفين'),
  ('صقر'),
  ('جمل'),
  ('باندا'),
  ('بطريق'),
  ('ذئب'),
  ('حصان')
) as w(word_ar)
where c.slug = 'animals'
on conflict (category_id, word_ar) do nothing;

-- مشاهير (celebrities)
insert into public.words (category_id, word_ar)
select c.id, w.word_ar
from public.categories c
cross join (values
  ('محمد صلاح'),
  ('كريستيانو رونالدو'),
  ('ليونيل ميسي'),
  ('عمرو دياب'),
  ('فيروز'),
  ('توم كروز'),
  ('ويل سميث'),
  ('أحمد حلمي'),
  ('محمد رمضان'),
  ('نيمار')
) as w(word_ar)
where c.slug = 'celebrities'
on conflict (category_id, word_ar) do nothing;

-- ----------------------------------------------------------------------------
-- 5. Enable Supabase Realtime on rooms, room_players, votes
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table public.rooms;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_players'
  ) then
    alter publication supabase_realtime add table public.room_players;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'votes'
  ) then
    alter publication supabase_realtime add table public.votes;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
end $$;

-- Ensure filtered DELETE events carry room_id in WAL payloads
alter table public.room_players replica identity full;
alter table public.votes replica identity full;

-- ----------------------------------------------------------------------------
-- 6. RPC: Atomic non-host-safe readyForQuestions update (avoids loosening rooms RLS)
-- ----------------------------------------------------------------------------
create or replace function public.mark_ready_for_questions(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_member boolean;
  v_room record;
  v_round jsonb;
  v_ready jsonb;
  v_updated jsonb;
  v_total_players int;
  v_ready_count int;
  v_next_status text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select exists (
    select 1
    from public.room_players rp
    where rp.room_id = p_room_id
      and rp.user_id = v_uid
  ) into v_is_member;

  if not v_is_member then
    raise exception 'Not a member of this room';
  end if;

  select *
    into v_room
  from public.rooms r
  where r.id = p_room_id
  for update;

  if not found or v_room.active_round is null then
    raise exception 'No active round';
  end if;

  if v_room.status <> 'reveal' then
    return v_room.active_round;
  end if;

  v_round := v_room.active_round;
  v_ready := coalesce(v_round -> 'readyForQuestions', '[]'::jsonb);

  if not (v_ready ? v_uid::text) then
    v_ready := v_ready || to_jsonb(v_uid::text);
  end if;

  v_updated := jsonb_set(v_round, '{readyForQuestions}', v_ready, true);

  select count(*)::int,
         count(*) filter (where v_ready ? rp.user_id::text)::int
    into v_total_players, v_ready_count
  from public.room_players rp
  where rp.room_id = p_room_id;

  v_next_status := v_room.status;
  if v_total_players > 0 and v_ready_count >= v_total_players then
    v_next_status := 'questioning';
  end if;

  update public.rooms
  set status = v_next_status,
      active_round = v_updated
  where id = p_room_id;

  return v_updated;
end;
$$;

revoke all on function public.mark_ready_for_questions(uuid) from public;
grant execute on function public.mark_ready_for_questions(uuid) to authenticated;

create or replace function public.cast_vote_and_maybe_advance(
  p_room_id uuid,
  p_target_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_round jsonb;
  v_is_tie boolean;
  v_round_number int;
  v_is_member boolean;
  v_target_member boolean;
  v_total_voters int;
  v_votes_count int;
  v_max_votes int;
  v_top_ids text[];
  v_caught_id text;
  v_caught_name text;
  v_is_spy boolean;
  v_next_status text;
  v_updated jsonb;
  v_advanced boolean := false;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select exists (
    select 1
    from public.room_players rp
    where rp.room_id = p_room_id
      and rp.user_id = v_uid
  ) into v_is_member;

  if not v_is_member then
    raise exception 'Not a member of this room';
  end if;

  if p_target_id = v_uid then
    raise exception 'Cannot vote for yourself';
  end if;

  select exists (
    select 1
    from public.room_players rp
    where rp.room_id = p_room_id
      and rp.user_id = p_target_id
  ) into v_target_member;

  if not v_target_member then
    raise exception 'Target player is not in this room';
  end if;

  select *
    into v_room
  from public.rooms r
  where r.id = p_room_id
  for update;

  if not found or v_room.active_round is null then
    raise exception 'No active round';
  end if;

  if v_room.status not in ('voting', 'tie_vote') then
    raise exception 'Room is not in voting phase';
  end if;

  v_round := v_room.active_round;
  v_is_tie := (v_room.status = 'tie_vote');
  v_round_number := coalesce((v_round ->> 'roundNumber')::int, 1);

  if v_is_tie then
    if not (coalesce(v_round -> 'tiedPlayerIds', '[]'::jsonb) ? p_target_id::text) then
      raise exception 'Target player is not among tied players';
    end if;
  end if;

  insert into public.votes (room_id, round_number, voter_id, target_id, is_tie_revote)
  values (p_room_id, v_round_number, v_uid, p_target_id, v_is_tie)
  on conflict (room_id, round_number, voter_id, is_tie_revote)
  do update set target_id = excluded.target_id;

  select count(*)::int
    into v_total_voters
  from public.room_players rp
  where rp.room_id = p_room_id;

  select count(distinct v.voter_id)::int
    into v_votes_count
  from public.votes v
  join public.room_players rp
    on rp.room_id = v.room_id
   and rp.user_id = v.voter_id
  where v.room_id = p_room_id
    and v.round_number = v_round_number
    and v.is_tie_revote = v_is_tie;

  v_next_status := v_room.status;
  v_updated := v_round;

  if v_total_voters > 0 and v_votes_count >= v_total_voters then
    with tally as (
      select v.target_id::text as pid, count(*)::int as cnt
      from public.votes v
      join public.room_players rp
        on rp.room_id = v.room_id
       and rp.user_id = v.voter_id
      where v.room_id = p_room_id
        and v.round_number = v_round_number
        and v.is_tie_revote = v_is_tie
      group by v.target_id
    )
    select max(cnt) into v_max_votes from tally;

    with tally as (
      select v.target_id::text as pid, count(*)::int as cnt
      from public.votes v
      join public.room_players rp
        on rp.room_id = v.room_id
       and rp.user_id = v.voter_id
      where v.room_id = p_room_id
        and v.round_number = v_round_number
        and v.is_tie_revote = v_is_tie
      group by v.target_id
    )
    select array_agg(pid order by pid)
      into v_top_ids
    from tally
    where cnt = v_max_votes;

    if coalesce(array_length(v_top_ids, 1), 0) > 1 then
      v_next_status := 'tie_vote';
      v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', to_jsonb(v_top_ids), true);
      if v_is_tie then
        delete from public.votes
        where room_id = p_room_id
          and round_number = v_round_number
          and is_tie_revote = true;
      end if;
    elsif coalesce(array_length(v_top_ids, 1), 0) = 1 then
      v_caught_id := v_top_ids[1];
      v_is_spy := coalesce(v_round -> 'spyIds', '[]'::jsonb) ? v_caught_id;

      v_updated := jsonb_set(v_updated, '{caughtPlayerId}', to_jsonb(v_caught_id), true);
      v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', '[]'::jsonb, true);

      if v_is_spy then
        v_next_status := 'guess';
      else
        select rp.display_name
          into v_caught_name
        from public.room_players rp
        where rp.room_id = p_room_id
          and rp.user_id::text = v_caught_id;

        v_next_status := 'results';
        v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
        v_updated := jsonb_set(
          v_updated,
          '{winReason}',
          to_jsonb(
            case
              when v_caught_name is not null and length(trim(v_caught_name)) > 0
                then format('تم التصويت على %s وهو مواطن بريء!', v_caught_name)
              else 'تم التصويت خطأً على مواطن بريء!'
            end
          ),
          true
        );
      end if;
    end if;

    update public.rooms
    set status = v_next_status,
        active_round = v_updated
    where id = p_room_id;

    v_advanced := true;
  end if;

  return jsonb_build_object(
    'status', v_next_status,
    'advanced', v_advanced,
    'votes_count', v_votes_count,
    'total_voters', v_total_voters
  );
end;
$$;

revoke all on function public.cast_vote_and_maybe_advance(uuid, uuid) from public;
grant execute on function public.cast_vote_and_maybe_advance(uuid, uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 7. Batch A & B RPCs & Hardened RLS (advance_questioning_turn, leave_room, stats)
-- ----------------------------------------------------------------------------
create or replace function public.advance_questioning_turn(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_round jsonb;
  v_turn_order jsonb;
  v_total_players int;
  v_idx int;
  v_q_round int;
  v_total_q_rounds int;
  v_active_asker text;
  v_next_status text;
  v_updated jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.status <> 'questioning' or v_room.active_round is null then
    raise exception 'Room is not in questioning phase';
  end if;
  v_round := v_room.active_round;
  v_turn_order := coalesce(v_round -> 'turnOrder', '[]'::jsonb);
  v_total_players := jsonb_array_length(v_turn_order);
  if v_total_players = 0 then raise exception 'Empty turn order'; end if;
  v_idx := greatest(0, least(coalesce((v_round ->> 'currentAskerIndex')::int, 0), v_total_players - 1));
  v_active_asker := v_turn_order ->> v_idx;
  if v_uid <> v_room.host_id and v_uid::text <> v_active_asker then
    raise exception 'Only the host or current active asker can advance the turn';
  end if;
  v_q_round := coalesce((v_round ->> 'currentQuestionRound')::int, 1);
  v_total_q_rounds := coalesce((v_round ->> 'totalQuestionRounds')::int, 1);
  v_idx := v_idx + 1;
  v_next_status := v_room.status;
  if v_idx >= v_total_players then
    if v_q_round < v_total_q_rounds then
      v_idx := 0;
      v_q_round := v_q_round + 1;
    else
      v_idx := v_total_players - 1;
      v_next_status := 'voting';
    end if;
  end if;
  v_updated := jsonb_set(v_round, '{currentAskerIndex}', to_jsonb(v_idx), true);
  v_updated := jsonb_set(v_updated, '{currentQuestionRound}', to_jsonb(v_q_round), true);
  if v_next_status = 'voting' then
    v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', '[]'::jsonb, true);
  end if;
  update public.rooms set status = v_next_status, active_round = v_updated where id = p_room_id;
  return jsonb_build_object('status', v_next_status, 'active_round', v_updated);
end;
$$;

revoke all on function public.advance_questioning_turn(uuid) from public;
grant execute on function public.advance_questioning_turn(uuid) to authenticated;

create or replace function public.leave_room(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_next_host_id uuid;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then return jsonb_build_object('deleted_room', true, 'new_host_id', null); end if;
  delete from public.room_players where room_id = p_room_id and user_id = v_uid;
  if v_room.host_id = v_uid then
    select rp.user_id into v_next_host_id
    from public.room_players rp
    where rp.room_id = p_room_id
    order by rp.joined_at asc
    limit 1;
    if v_next_host_id is not null then
      update public.room_players set is_host = (user_id = v_next_host_id) where room_id = p_room_id;
      update public.rooms set host_id = v_next_host_id where id = p_room_id;
      return jsonb_build_object('deleted_room', false, 'new_host_id', v_next_host_id);
    else
      delete from public.rooms where id = p_room_id;
      return jsonb_build_object('deleted_room', true, 'new_host_id', null);
    end if;
  end if;
  return jsonb_build_object('deleted_room', false, 'new_host_id', v_room.host_id);
end;
$$;

revoke all on function public.leave_room(uuid) from public;
grant execute on function public.leave_room(uuid) to authenticated;

create or replace function public.record_spy_round_results(p_room_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room record;
  v_round jsonb;
  v_winner text;
  v_spy_ids jsonb;
begin
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found or v_room.status <> 'results' or v_room.active_round is null then return false; end if;
  v_round := v_room.active_round;
  if coalesce((v_round ->> 'statsRecorded')::boolean, false) then return false; end if;
  v_winner := v_round ->> 'winner';
  v_spy_ids := coalesce(v_round -> 'spyIds', '[]'::jsonb);
  if v_winner not in ('spy', 'citizens') then return false; end if;
  update public.profiles p
  set games_played = p.games_played + 1,
      wins = p.wins + case
        when v_winner = 'spy' and (v_spy_ids ? p.id::text) then 1
        when v_winner = 'citizens' and not (v_spy_ids ? p.id::text) then 1
        else 0
      end
  where p.is_guest = false
    and exists (select 1 from public.room_players rp where rp.room_id = p_room_id and rp.user_id = p.id);
  update public.rooms set active_round = jsonb_set(v_round, '{statsRecorded}', 'true'::jsonb, true) where id = p_room_id;
  return true;
end;
$$;

revoke all on function public.record_spy_round_results(uuid) from public;
grant execute on function public.record_spy_round_results(uuid) to authenticated;

create or replace function public.trg_record_spy_results()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'results'
     and (old.status is distinct from 'results')
     and new.active_round is not null
     and not coalesce((new.active_round ->> 'statsRecorded')::boolean, false) then
    perform public.record_spy_round_results(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists on_room_results_record_stats on public.rooms;
create trigger on_room_results_record_stats
  after update of status on public.rooms
  for each row execute function public.trg_record_spy_results();

-- ----------------------------------------------------------------------------
-- 8. RPC: transfer_host(p_room_id, p_new_host_id)
-- ----------------------------------------------------------------------------
create or replace function public.transfer_host(p_room_id uuid, p_new_host_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_target_exists boolean;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.host_id <> v_uid then
    raise exception 'Only the current host can transfer host status';
  end if;
  if p_new_host_id = v_uid then
    return jsonb_build_object('ok', true, 'new_host_id', v_uid);
  end if;
  select exists (
    select 1 from public.room_players rp
    where rp.room_id = p_room_id and rp.user_id = p_new_host_id
  ) into v_target_exists;
  if not v_target_exists then
    raise exception 'Target player is not in this room';
  end if;
  update public.room_players set is_host = (user_id = p_new_host_id) where room_id = p_room_id;
  update public.rooms set host_id = p_new_host_id where id = p_room_id;
  return jsonb_build_object('ok', true, 'new_host_id', p_new_host_id);
end;
$$;

revoke all on function public.transfer_host(uuid, uuid) from public;
grant execute on function public.transfer_host(uuid, uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 9. RPC: force_start_questions(p_room_id)
-- Host-only unblock from 'reveal' -> 'questioning' when players disconnect.
-- ----------------------------------------------------------------------------
create or replace function public.force_start_questions(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_room from public.rooms where id = p_room_id for update;
  if not found or v_room.active_round is null then raise exception 'No active round'; end if;
  if v_uid <> v_room.host_id then raise exception 'Only the host can force start questioning'; end if;
  if v_room.status <> 'reveal' then
    return jsonb_build_object('status', v_room.status, 'advanced', false);
  end if;
  update public.rooms set status = 'questioning' where id = p_room_id;
  return jsonb_build_object('status', 'questioning', 'advanced', true);
end;
$$;

revoke all on function public.force_start_questions(uuid) from public;
grant execute on function public.force_start_questions(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 10. RPC: force_tally_votes(p_room_id)
-- Host-only unblock from 'voting'/'tie_vote' when players disconnect.
-- Tallies existing cast votes (>= 1) using the same rules as cast_vote_and_maybe_advance.
-- ----------------------------------------------------------------------------
create or replace function public.force_tally_votes(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_round jsonb;
  v_elim jsonb;
  v_spies jsonb;
  v_is_tie boolean;
  v_tie_count int;
  v_round_number int;
  v_q_round int;
  v_total_q_rounds int;
  v_votes_count int;
  v_max_votes int;
  v_top_ids text[];
  v_caught_id text;
  v_caught_name text;
  v_is_spy boolean;
  v_alive_spies int;
  v_alive_citizens int;
  v_next_status text;
  v_updated jsonb;
  v_last_elim jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select * into v_room from public.rooms r where r.id = p_room_id for update;
  if not found or v_room.active_round is null then raise exception 'No active round'; end if;
  if v_uid <> v_room.host_id then raise exception 'Only the host can force tally votes'; end if;
  if v_room.status not in ('voting', 'tie_vote') then
    return jsonb_build_object('status', v_room.status, 'advanced', false);
  end if;

  v_round := v_room.active_round;
  v_elim := coalesce(v_round -> 'eliminatedPlayerIds', '[]'::jsonb);
  v_spies := coalesce(v_round -> 'spyIds', '[]'::jsonb);
  v_is_tie := (v_room.status = 'tie_vote');
  v_tie_count := coalesce((v_round ->> 'tieCount')::int, 0);
  v_round_number := coalesce((v_round ->> 'roundNumber')::int, 1);
  v_q_round := coalesce((v_round ->> 'currentQuestionRound')::int, 1);
  v_total_q_rounds := coalesce((v_round ->> 'totalQuestionRounds')::int, 1);

  select count(distinct v.voter_id)::int into v_votes_count
  from public.votes v
  join public.room_players rp on rp.room_id = v.room_id and rp.user_id = v.voter_id
  where v.room_id = p_room_id
    and v.round_number = v_round_number
    and v.is_tie_revote = v_is_tie
    and not (v_elim ? v.voter_id::text);

  if v_votes_count < 1 then
    raise exception 'No votes have been cast yet';
  end if;

  v_next_status := v_room.status;
  v_updated := v_round;

  with tally as (
    select v.target_id::text as pid, count(*)::int as cnt
    from public.votes v
    join public.room_players rp on rp.room_id = v.room_id and rp.user_id = v.voter_id
    where v.room_id = p_room_id
      and v.round_number = v_round_number
      and v.is_tie_revote = v_is_tie
      and not (v_elim ? v.voter_id::text)
      and not (v_elim ? v.target_id::text)
    group by v.target_id
  )
  select max(cnt) into v_max_votes from tally;

  with tally as (
    select v.target_id::text as pid, count(*)::int as cnt
    from public.votes v
    join public.room_players rp on rp.room_id = v.room_id and rp.user_id = v.voter_id
    where v.room_id = p_room_id
      and v.round_number = v_round_number
      and v.is_tie_revote = v_is_tie
      and not (v_elim ? v.voter_id::text)
      and not (v_elim ? v.target_id::text)
    group by v.target_id
  )
  select array_agg(pid order by pid) into v_top_ids from tally where cnt = v_max_votes;

  if coalesce(array_length(v_top_ids, 1), 0) > 1 then
    if v_tie_count < 1 then
      v_next_status := 'tie_vote';
      v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', to_jsonb(v_top_ids), true);
      v_updated := jsonb_set(v_updated, '{tieCount}', to_jsonb(v_tie_count + 1), true);
      delete from public.votes where room_id = p_room_id and round_number = v_round_number and is_tie_revote = true;
    else
      delete from public.votes where room_id = p_room_id and round_number = v_round_number;
      v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', '[]'::jsonb, true);
      v_updated := jsonb_set(v_updated, '{tieCount}', '0'::jsonb, true);
      v_updated := jsonb_set(v_updated, '{caughtPlayerId}', 'null'::jsonb, true);
      if v_q_round < v_total_q_rounds then
        v_next_status := 'questioning';
        v_updated := jsonb_set(v_updated, '{currentQuestionRound}', to_jsonb(v_q_round + 1), true);
        v_updated := jsonb_set(v_updated, '{currentAskerIndex}', '0'::jsonb, true);
      else
        v_next_status := 'results';
        v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
        v_updated := jsonb_set(v_updated, '{winReason}', to_jsonb('انتهت جولات الأسئلة بتعادل ولا يزال هناك جواسيس!'::text), true);
      end if;
    end if;
  elsif coalesce(array_length(v_top_ids, 1), 0) = 1 then
    v_caught_id := v_top_ids[1];
    v_is_spy := v_spies ? v_caught_id;
    if not (v_elim ? v_caught_id) then
      v_elim := v_elim || to_jsonb(v_caught_id);
    end if;
    v_updated := jsonb_set(v_updated, '{eliminatedPlayerIds}', v_elim, true);
    v_updated := jsonb_set(v_updated, '{caughtPlayerId}', to_jsonb(v_caught_id), true);
    v_updated := jsonb_set(v_updated, '{tiedPlayerIds}', '[]'::jsonb, true);
    v_updated := jsonb_set(v_updated, '{tieCount}', '0'::jsonb, true);

    if v_is_spy then
      v_next_status := 'guess';
    else
      delete from public.votes where room_id = p_room_id and round_number = v_round_number;
      select rp.display_name into v_caught_name from public.room_players rp where rp.room_id = p_room_id and rp.user_id::text = v_caught_id;
      select count(*) filter (where v_spies ? rp.user_id::text)::int,
             count(*) filter (where not (v_spies ? rp.user_id::text))::int
        into v_alive_spies, v_alive_citizens
      from public.room_players rp
      where rp.room_id = p_room_id and not (v_elim ? rp.user_id::text);

      v_last_elim := jsonb_build_object(
        'playerId', v_caught_id,
        'playerName', coalesce(v_caught_name, 'لاعب'),
        'role', 'innocent',
        'reason', 'voted_out',
        'round', v_q_round,
        'remainingSpies', v_alive_spies,
        'remainingCitizens', v_alive_citizens,
        'at', now()
      );
      v_updated := jsonb_set(v_updated, '{lastElimination}', v_last_elim, true);

      if v_alive_spies >= v_alive_citizens then
        v_next_status := 'results';
        v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
        v_updated := jsonb_set(v_updated, '{winReason}', to_jsonb(
          case when v_caught_name is not null and length(trim(v_caught_name)) > 0
            then format('تم التصويت على %s (مواطن بريء) — وصل الجواسيس إلى التكافؤ!', v_caught_name)
            else 'تم التصويت خطأً على مواطن بريء ووصل الجواسيس إلى التكافؤ!'
          end
        ), true);
      elsif v_q_round >= v_total_q_rounds then
        v_next_status := 'results';
        v_updated := jsonb_set(v_updated, '{winner}', to_jsonb('spy'::text), true);
        v_updated := jsonb_set(v_updated, '{winReason}', to_jsonb('انتهت جولات الأسئلة ولا يزال هناك جواسيس لم يُكشفوا!'::text), true);
      else
        v_next_status := 'vote_result';
        v_updated := jsonb_set(v_updated, '{currentQuestionRound}', to_jsonb(v_q_round + 1), true);
        v_updated := jsonb_set(v_updated, '{currentAskerIndex}', '0'::jsonb, true);
        v_updated := jsonb_set(v_updated, '{caughtPlayerId}', 'null'::jsonb, true);
      end if;
    end if;
  end if;

  update public.rooms set status = v_next_status, active_round = v_updated where id = p_room_id;
  return jsonb_build_object('status', v_next_status, 'advanced', true, 'votes_count', v_votes_count);
end;
$$;

revoke all on function public.force_tally_votes(uuid) from public;
grant execute on function public.force_tally_votes(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 11. Harden public.friendships RLS (Google-verified non-anonymous users only)
-- ----------------------------------------------------------------------------
drop policy if exists friendships_insert_requester on public.friendships;
create policy friendships_insert_requester on public.friendships
  for insert to authenticated
  with check (
    auth.uid() = requester_id
    and requester_id <> addressee_id
    and status = 'pending'
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is false
    and exists (select 1 from public.profiles p where p.id = requester_id and p.is_guest = false)
    and exists (select 1 from public.profiles p where p.id = addressee_id and p.is_guest = false)
  );

drop policy if exists friendships_select_own on public.friendships;
create policy friendships_select_own on public.friendships
  for select to authenticated
  using (
    coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is false
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_guest = false)
    and (auth.uid() = requester_id or auth.uid() = addressee_id)
  );

drop policy if exists friendships_update_addressee_accept on public.friendships;
create policy friendships_update_addressee_accept on public.friendships
  for update to authenticated
  using (
    coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is false
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_guest = false)
    and auth.uid() = addressee_id
  )
  with check (
    coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is false
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_guest = false)
    and auth.uid() = addressee_id
    and status = 'accepted'
  );

drop policy if exists friendships_delete_own on public.friendships;
create policy friendships_delete_own on public.friendships
  for delete to authenticated
  using (
    coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is false
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_guest = false)
    and (auth.uid() = requester_id or auth.uid() = addressee_id)
  );

-- ----------------------------------------------------------------------------
-- 12. Real In-App Friend Room Invites (public.room_invites)
-- ----------------------------------------------------------------------------
create table if not exists public.room_invites (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  room_code text not null,
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  invitee_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null default 'spy',
  category_name text,
  player_count integer not null default 1,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '5 minutes')
);

create index if not exists idx_room_invites_invitee on public.room_invites(invitee_id, created_at desc);
create index if not exists idx_room_invites_room on public.room_invites(room_id);

alter table public.room_invites enable row level security;
alter table public.room_invites replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_invites'
  ) then
    alter publication supabase_realtime add table public.room_invites;
  end if;
end $$;

drop policy if exists room_invites_insert_friend on public.room_invites;
create policy room_invites_insert_friend on public.room_invites
  for insert to authenticated
  with check (
    auth.uid() = inviter_id
    and inviter_id <> invitee_id
    and status = 'pending'
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is false
    and exists (select 1 from public.profiles p where p.id = inviter_id and p.is_guest = false)
    and exists (select 1 from public.profiles p where p.id = invitee_id and p.is_guest = false)
    and exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and (
          (f.requester_id = inviter_id and f.addressee_id = invitee_id)
          or (f.requester_id = invitee_id and f.addressee_id = inviter_id)
        )
    )
  );

drop policy if exists room_invites_select_own on public.room_invites;
create policy room_invites_select_own on public.room_invites
  for select to authenticated
  using (auth.uid() = inviter_id or auth.uid() = invitee_id);

drop policy if exists room_invites_update_invitee on public.room_invites;
create policy room_invites_update_invitee on public.room_invites
  for update to authenticated
  using (auth.uid() = invitee_id)
  with check (auth.uid() = invitee_id and status in ('accepted', 'declined'));

drop policy if exists room_invites_delete_own on public.room_invites;
create policy room_invites_delete_own on public.room_invites
  for delete to authenticated
  using (auth.uid() = inviter_id or auth.uid() = invitee_id);


-- ----------------------------------------------------------------------------
-- 13. Smart Lobby Sync, Anti-Duplicate Invites & Presence (read_at + RPCs)
-- ----------------------------------------------------------------------------
alter table public.room_invites
  add column if not exists read_at timestamptz;

create unique index if not exists room_invites_unique_pending
  on public.room_invites (room_id, invitee_id)
  where status = 'pending';

drop policy if exists room_invites_insert_friend on public.room_invites;
create policy room_invites_insert_friend on public.room_invites
  for insert to authenticated
  with check (
    auth.uid() = inviter_id
    and inviter_id <> invitee_id
    and status = 'pending'
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is false
    and exists (select 1 from public.profiles p where p.id = inviter_id and p.is_guest = false)
    and exists (select 1 from public.profiles p where p.id = invitee_id and p.is_guest = false)
    and exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and (
          (f.requester_id = inviter_id and f.addressee_id = invitee_id)
          or (f.requester_id = invitee_id and f.addressee_id = inviter_id)
        )
    )
    and exists (
      select 1 from public.rooms r
      where r.id = room_id and r.status = 'lobby'
    )
    and not exists (
      select 1 from public.room_players rp
      where rp.room_id = room_id and rp.user_id = invitee_id
    )
  );

drop policy if exists room_invites_update_invitee on public.room_invites;
create policy room_invites_update_invitee on public.room_invites
  for update to authenticated
  using (auth.uid() = invitee_id)
  with check (auth.uid() = invitee_id and status in ('pending', 'accepted', 'declined', 'expired'));

create or replace function public.trg_accept_invites_on_room_join()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.room_invites
  set status = 'accepted',
      read_at = coalesce(read_at, now())
  where room_id = new.room_id
    and invitee_id = new.user_id
    and status = 'pending';
  return new;
end;
$$;

drop trigger if exists on_room_player_join_accept_invites on public.room_players;
create trigger on_room_player_join_accept_invites
  after insert on public.room_players
  for each row execute function public.trg_accept_invites_on_room_join();

create or replace function public.send_room_invite(
  p_room_id uuid,
  p_invitee_id uuid,
  p_game_id text default 'spy',
  p_category_name text default 'عشوائي',
  p_player_count integer default 1
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room record;
  v_existing record;
  v_new_id uuid;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول أولاً';
  end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'اربط حسابك بـ Google لإرسال الدعوات';
  end if;
  if v_uid = p_invitee_id then
    raise exception 'لا يمكنك دعوة نفسك';
  end if;

  if not exists (select 1 from public.profiles where id = v_uid and is_guest = false)
     or not exists (select 1 from public.profiles where id = p_invitee_id and is_guest = false) then
    raise exception 'الدعوات متاحة لحسابات Google الموثقة فقط';
  end if;

  if not exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and (
        (f.requester_id = v_uid and f.addressee_id = p_invitee_id)
        or (f.requester_id = p_invitee_id and f.addressee_id = v_uid)
      )
  ) then
    raise exception 'يمكنك دعوة الأصدقاء المقبولين فقط';
  end if;

  select id, code, status into v_room
  from public.rooms
  where id = p_room_id;

  if not found or v_room.status <> 'lobby' then
    raise exception 'الغرفة لم تعد متاحة للانضمام';
  end if;

  if exists (
    select 1 from public.room_players rp
    where rp.room_id = p_room_id and rp.user_id = p_invitee_id
  ) then
    raise exception 'اللاعب موجود في الغرفة بالفعل';
  end if;

  select id, expires_at into v_existing
  from public.room_invites
  where room_id = p_room_id
    and invitee_id = p_invitee_id
    and status = 'pending'
  limit 1;

  if found then
    if v_existing.expires_at > now() then
      return jsonb_build_object(
        'ok', true,
        'already_invited', true,
        'invite_id', v_existing.id
      );
    else
      update public.room_invites
      set status = 'expired'
      where id = v_existing.id;
    end if;
  end if;

  insert into public.room_invites (
    room_id, room_code, inviter_id, invitee_id,
    game_id, category_name, player_count, status
  )
  values (
    p_room_id,
    v_room.code,
    v_uid,
    p_invitee_id,
    coalesce(nullif(trim(p_game_id), ''), 'spy'),
    coalesce(nullif(trim(p_category_name), ''), 'عشوائي'),
    greatest(1, coalesce(p_player_count, 1)),
    'pending'
  )
  returning id into v_new_id;

  return jsonb_build_object(
    'ok', true,
    'already_invited', false,
    'invite_id', v_new_id
  );
end;
$$;

revoke all on function public.send_room_invite(uuid, uuid, text, text, integer) from public;
grant execute on function public.send_room_invite(uuid, uuid, text, text, integer) to authenticated;

create or replace function public.get_friends_lobby_presence(
  p_current_room_id uuid default null
)
returns table (
  friend_id uuid,
  lobby_status text,
  has_pending_invite boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then return; end if;
  if not exists (select 1 from public.profiles where id = v_uid and is_guest = false) then return; end if;

  return query
  with my_friends as (
    select case when f.requester_id = v_uid then f.addressee_id else f.requester_id end as fid
    from public.friendships f
    where f.status = 'accepted'
      and (f.requester_id = v_uid or f.addressee_id = v_uid)
  )
  select
    mf.fid as friend_id,
    case
      when p_current_room_id is not null and exists (
        select 1 from public.room_players rp
        where rp.room_id = p_current_room_id and rp.user_id = mf.fid
      ) then 'in_this_room'
      when exists (
        select 1 from public.room_players rp
        join public.rooms r on r.id = rp.room_id
        where rp.user_id = mf.fid
          and (p_current_room_id is null or rp.room_id <> p_current_room_id)
          and r.status in ('lobby', 'reveal', 'questioning', 'voting', 'tie_vote', 'vote_result', 'guess')
      ) then 'in_other_room'
      when exists (
        select 1 from public.profiles p
        where p.id = mf.fid
          and p.last_seen_at is not null
          and p.last_seen_at > now() - interval '5 minutes'
      ) then 'online'
      else 'offline'
    end as lobby_status,
    case
      when p_current_room_id is not null and exists (
        select 1 from public.room_invites ri
        where ri.room_id = p_current_room_id
          and ri.invitee_id = mf.fid
          and ri.status = 'pending'
          and ri.expires_at > now()
      ) then true
      else false
    end as has_pending_invite
  from my_friends mf;
end;
$$;

revoke all on function public.get_friends_lobby_presence(uuid) from public;
grant execute on function public.get_friends_lobby_presence(uuid) to authenticated;

-- ============================================================================
-- Coup (الانقلاب) Slice 3 — Server-Authoritative Backend (mirrored migration)
-- Migration: coup_slice3_backend
-- Pure additive migration: zero changes to Spy RPCs or Spy gameplay tables.
-- ============================================================================

alter table public.rooms drop constraint if exists rooms_status_check;
alter table public.rooms
  add constraint rooms_status_check check (
    status = any (array[
      'lobby'::text,
      'reveal'::text,
      'questioning'::text,
      'voting'::text,
      'tie_vote'::text,
      'guess'::text,
      'vote_result'::text,
      'results'::text,
      'playing'::text
    ])
  );

create table if not exists public.coup_public_state (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  phase text not null check (
    phase in (
      'reveal',
      'action_select',
      'response_window',
      'card_swap_draw',
      'ambassador_exchange',
      'lose_influence',
      'turn_outcome',
      'results'
    )
  ),
  turn_order uuid[] not null,
  active_player_index int not null default 0,
  state_version int not null default 1,
  deck_count int not null default 0 check (deck_count >= 0),
  pending_action jsonb,
  pending_block jsonb,
  passed_user_ids uuid[] not null default '{}'::uuid[],
  lose_influence_queue jsonb not null default '[]'::jsonb,
  card_swap_target jsonb,
  deadline_at timestamptz,
  public_players jsonb not null default '[]'::jsonb,
  last_log jsonb,
  winner_id uuid,
  standings jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_coup_public_state_updated_at on public.coup_public_state;
create trigger set_coup_public_state_updated_at
  before update on public.coup_public_state
  for each row execute function public.handle_updated_at();

alter table public.coup_public_state enable row level security;

drop policy if exists "coup_public_state_select_member" on public.coup_public_state;
create policy "coup_public_state_select_member"
  on public.coup_public_state for select
  to authenticated
  using (public.is_room_member(room_id));

revoke insert, update, delete on public.coup_public_state from anon, authenticated;
grant select on public.coup_public_state to authenticated;
alter table public.coup_public_state replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'coup_public_state'
  ) then
    alter publication supabase_realtime add table public.coup_public_state;
  end if;
end $$;

create table if not exists public.coup_private_state (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  deck text[] not null,
  hands jsonb not null default '{}'::jsonb,
  exchange_pool jsonb
);

alter table public.coup_private_state enable row level security;
revoke all on public.coup_private_state from public, anon, authenticated;

-- Grants note (full function bodies applied in Supabase migration coup_slice3_backend):
-- Internal helpers revoked from public/anon/authenticated:
--   _coup_role_label, _coup_deck_copies, _coup_shuffle, _coup_build_deck,
--   _coup_get_player_obj, _coup_get_player_name, _coup_patch_player,
--   _coup_hand_array, _coup_finish_if_winner, _coup_advance_turn, _coup_execute_action
-- Public SECURITY DEFINER RPCs granted to authenticated only:
--   start_coup_round(uuid), coup_get_my_hand(uuid), coup_mark_ready(uuid),
--   coup_declare_action(uuid, text, uuid), coup_respond(uuid, text, text),
--   coup_draw_replacement(uuid), coup_confirm_exchange(uuid, int[]),
--   coup_lose_influence(uuid, int), coup_resolve_timeout(uuid),
--   force_coup_skip_disconnected(uuid, uuid), switch_room_game(uuid, text)
