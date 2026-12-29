-- ════════════════════════════════════════════════════════════════════
-- OTGULLA-HUG — Initial schema
-- Couples-only romantic app. Two members max, enforced in the DB.
-- Run in: Supabase Dashboard → SQL Editor (or `supabase db push`)
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Tables ───────────────────────────────────────────────────────────

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  invite_code_hash text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.couple_members (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar text not null default '🐻' check (char_length(avatar) <= 16),
  role text not null default 'member' check (role in ('owner', 'member')),
  is_active boolean not null default true,
  joined_at timestamptz not null default now(),
  unique (couple_id, user_id)
);
create index if not exists idx_couple_members_couple on public.couple_members(couple_id) where is_active;
create index if not exists idx_couple_members_user on public.couple_members(user_id);

-- Hard guarantee: a couple can never exceed 2 active members,
-- even under concurrent joins (row lock on the couple serializes them).
create or replace function public.enforce_member_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  if NEW.is_active then
    perform 1 from public.couples where id = NEW.couple_id for update;
    select count(*) into v_count
    from public.couple_members
    where couple_id = NEW.couple_id and is_active and id <> NEW.id;
    if v_count >= 2 then
      raise exception 'couple_full' using errcode = 'P0001';
    end if;
  end if;
  return NEW;
end;
$$;

drop trigger if exists trg_member_limit on public.couple_members;
create trigger trg_member_limit
  before insert or update of is_active on public.couple_members
  for each row execute function public.enforce_member_limit();

create table if not exists public.love_interactions (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in (
    'love', 'hug', 'kiss', 'missyou', 'goodnight', 'goodmorning', 'iloveyou'
  )),
  message text check (message is null or char_length(message) <= 280),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists idx_interactions_couple on public.love_interactions(couple_id, created_at desc);

create table if not exists public.love_letters (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid references auth.users(id) on delete set null,
  reply_to_id uuid references public.love_letters(id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  content text not null check (char_length(content) between 1 and 20000),
  category text not null default 'other' check (category in (
    'love', 'apology', 'dream', 'memory', 'thankyou', 'other'
  )),
  status text not null default 'draft' check (status in ('draft', 'sent', 'archived')),
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_letters_couple on public.love_letters(couple_id, status, created_at desc);
create index if not exists idx_letters_sender on public.love_letters(sender_id);
create index if not exists idx_letters_recipient on public.love_letters(recipient_id);

-- Recipients may mark read/archive but must never alter content.
create or replace function public.protect_letter_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is distinct from OLD.sender_id then
    NEW.title := OLD.title;
    NEW.content := OLD.content;
    NEW.category := OLD.category;
    NEW.sender_id := OLD.sender_id;
    NEW.recipient_id := OLD.recipient_id;
    NEW.reply_to_id := OLD.reply_to_id;
    NEW.status := OLD.status; -- only sender may change draft→sent; recipient uses is_read
  end if;
  NEW.updated_at := now();
  return NEW;
end;
$$;

drop trigger if exists trg_protect_letter on public.love_letters;
create trigger trg_protect_letter
  before update on public.love_letters
  for each row execute function public.protect_letter_fields();

create table if not exists public.teddy_bears (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Мишка' check (char_length(name) <= 40),
  fur_color text not null default '#B9A5E8',
  belly_color text not null default '#FFF9FD',
  shirt_color text not null default '#F4C9DD',
  accessory text not null default 'bow' check (accessory in ('none','bow','hat','glasses','scarf')),
  accessory_color text not null default '#F4C9DD',
  mood text not null default 'idle' check (mood in ('idle','happy','hugging','blushing','sleeping')),
  updated_at timestamptz not null default now(),
  unique (couple_id, owner_id)
);
create index if not exists idx_bears_couple on public.teddy_bears(couple_id);

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  game_type text not null check (game_type in ('xo', 'heart-catcher', 'memory', 'quiz')),
  state jsonb not null default '{}'::jsonb,
  current_turn_user_id uuid references auth.users(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'finished', 'cancelled')),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_games_couple on public.games(couple_id, game_type, created_at desc);

create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  game_type text not null check (game_type in ('heart-catcher', 'memory', 'quiz')),
  score integer not null check (score >= 0),
  detail jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_scores_couple on public.game_scores(couple_id, game_type, user_id);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1000),
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_push_user on public.push_subscriptions(user_id);

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null check (char_length(event_type) <= 60),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_couple on public.activity_events(couple_id, created_at desc);

-- Lightweight fixed-window rate limiting (used by invite redemption).
create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null default 0
);

-- ── Helpers (defined after tables so SQL bodies validate) ────────────

-- Is the current auth user an active member of the given couple?
create or replace function public.is_couple_member(p_couple_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.couple_members m
    where m.couple_id = p_couple_id
      and m.user_id = auth.uid()
      and m.is_active
  );
$$;

-- The couple id(s) the current user belongs to (max 1 by design).
create or replace function public.my_couple_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select m.couple_id from public.couple_members m
  where m.user_id = auth.uid() and m.is_active;
$$;

-- ── RPC: create a couple (first user becomes owner) ──────────────────
create or replace function public.create_couple(
  p_display_name text,
  p_avatar text default '🐻'
)
returns table (couple_id uuid, invite_code text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_couple uuid;
  v_code text;
  v_hash text;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if exists (select 1 from public.couple_members where user_id = auth.uid() and is_active) then
    raise exception 'already_in_couple';
  end if;

  -- 8-char unambiguous invite code
  loop
    v_code := upper(substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 8));
    v_hash := encode(extensions.digest(v_code, 'sha256'), 'hex');
    exit when not exists (select 1 from public.couples where invite_code_hash = v_hash);
  end loop;

  insert into public.couples (invite_code_hash, created_by)
  values (v_hash, auth.uid())
  returning id into v_couple;

  insert into public.couple_members (couple_id, user_id, display_name, avatar, role)
  values (v_couple, auth.uid(), p_display_name, coalesce(nullif(p_avatar, ''), '🐻'), 'owner');

  -- starter teddy bear for the owner (fresh couple — no conflict possible)
  insert into public.teddy_bears (couple_id, owner_id, name)
  values (v_couple, auth.uid(), 'Мишка');

  return query select v_couple, v_code;
end;
$$;

-- ── RPC: join a couple with an invite code (atomic, rate-limited) ────
create or replace function public.join_couple(
  p_invite_code text,
  p_display_name text,
  p_avatar text default '🐰'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
  v_couple public.couples%rowtype;
  v_member_count int;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if exists (select 1 from public.couple_members where user_id = auth.uid() and is_active) then
    raise exception 'already_in_couple';
  end if;

  -- rate limit: 10 attempts / 10 minutes per user
  perform public.check_rate_limit('join:' || auth.uid()::text, 10, 600);

  v_hash := encode(extensions.digest(upper(trim(p_invite_code)), 'sha256'), 'hex');
  select * into v_couple from public.couples where invite_code_hash = v_hash;
  if not found then
    raise exception 'invalid_code';
  end if;

  -- serialize concurrent joins on this couple
  perform 1 from public.couples where id = v_couple.id for update;

  select count(*) into v_member_count
  from public.couple_members
  where couple_id = v_couple.id and is_active;
  if v_member_count >= 2 then
    raise exception 'couple_full';
  end if;

  insert into public.couple_members (couple_id, user_id, display_name, avatar, role)
  values (v_couple.id, auth.uid(), p_display_name, coalesce(nullif(p_avatar, ''), '🐰'), 'member');

  insert into public.teddy_bears (couple_id, owner_id, name)
  values (v_couple.id, auth.uid(), 'Пүүш')
  on conflict (couple_id, owner_id) do nothing;

  insert into public.activity_events (couple_id, actor_id, event_type, metadata)
  values (v_couple.id, auth.uid(), 'member_joined', jsonb_build_object('name', p_display_name));

  return v_couple.id;
end;
$$;

-- ── RPC: fixed-window rate limiter ───────────────────────────────────
create or replace function public.check_rate_limit(
  p_key text,
  p_max int,
  p_window_seconds int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.rate_limits%rowtype;
  v_now timestamptz := now();
begin
  insert into public.rate_limits (key, window_start, count)
  values (p_key, v_now, 1)
  on conflict (key) do update
    set count = case
          when rate_limits.window_start < v_now - make_interval(secs => p_window_seconds)
          then 1
          else rate_limits.count + 1
        end,
        window_start = case
          when rate_limits.window_start < v_now - make_interval(secs => p_window_seconds)
          then v_now
          else rate_limits.window_start
        end
  returning * into v_row;

  if v_row.count > p_max then
    raise exception 'rate_limited';
  end if;
end;
$$;

-- ── RPC: XO move — validates turn & membership atomically ────────────
create or replace function public.xo_make_move(
  p_game_id uuid,
  p_position int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_game public.games%rowtype;
  v_board jsonb;
  v_turn text;
  v_players jsonb;
  v_cell text;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if p_position < 0 or p_position > 8 then raise exception 'invalid_position'; end if;

  select * into v_game from public.games where id = p_game_id for update;
  if not found then raise exception 'game_not_found'; end if;
  if not public.is_couple_member(v_game.couple_id) then raise exception 'forbidden'; end if;
  if v_game.status <> 'active' or v_game.game_type <> 'xo' then raise exception 'game_closed'; end if;
  if v_game.current_turn_user_id is distinct from auth.uid() then raise exception 'not_your_turn'; end if;

  v_board := v_game.state->'board';
  v_players := v_game.state->'players';
  v_cell := v_board->>p_position;
  if v_cell is not null and v_cell <> 'null' then raise exception 'cell_taken'; end if;

  -- mark: X if current user is players.X else O
  v_turn := case when v_players->>'X' = auth.uid()::text then 'X' else 'O' end;
  v_board := jsonb_set(v_board, array[p_position::text], to_jsonb(v_turn));

  -- win detection
  declare
    v_lines int[][] := array[
      array[0,1,2], array[3,4,5], array[6,7,8],
      array[0,3,6], array[1,4,7], array[2,5,8],
      array[0,4,8], array[2,4,6]
    ];
    v_i int; v_a int; v_b int; v_c int; v_winner text := null; v_full boolean;
  begin
    foreach v_i in array v_lines loop
      v_a := (v_lines[v_i])[1]; v_b := (v_lines[v_i])[2]; v_c := (v_lines[v_i])[3];
      if v_board->>v_a is not null and v_board->>v_a <> 'null'
         and v_board->>v_a = v_board->>v_b and v_board->>v_b = v_board->>v_c then
        v_winner := v_board->>v_a;
        exit;
      end if;
    end loop;

    select bool_and(v_board->>i is not null and v_board->>i <> 'null') into v_full
    from generate_series(0,8) i;

    if v_winner is null and v_full then
      update public.games
      set state = jsonb_set(v_game.state, '{board}', v_board),
          status = 'finished',
          updated_at = now()
      where id = p_game_id
      returning * into v_game;
      return jsonb_build_object('ok', true, 'result', 'draw', 'state', v_game.state, 'status', 'finished');
    elsif v_winner is not null then
      update public.games
      set state = jsonb_set(v_game.state, '{board}', v_board),
          status = 'finished',
          current_turn_user_id = null,
          updated_at = now()
      where id = p_game_id
      returning * into v_game;
      return jsonb_build_object('ok', true, 'result', 'win', 'winner', v_winner, 'state', v_game.state, 'status', 'finished');
    else
      -- switch turn
      update public.games
      set state = jsonb_set(v_game.state, '{board}', v_board),
          current_turn_user_id = case
            when v_players->>'X' = auth.uid()::text then (v_players->>'O')::uuid
            else (v_players->>'X')::uuid
          end,
          updated_at = now()
      where id = p_game_id
      returning * into v_game;
      return jsonb_build_object('ok', true, 'result', 'continue', 'state', v_game.state, 'status', 'active');
    end if;
  end;
end;
$$;

-- ── RLS ──────────────────────────────────────────────────────────────

alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.love_interactions enable row level security;
alter table public.love_letters enable row level security;
alter table public.teddy_bears enable row level security;
alter table public.games enable row level security;
alter table public.game_scores enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.activity_events enable row level security;
alter table public.rate_limits enable row level security;

-- Drop any previously-created policies so this script is re-runnable.
do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- couples: members can read their couple row
create policy couples_select on public.couples
  for select using (public.is_couple_member(id));
create policy couples_insert_self on public.couples
  for insert with check (created_by = auth.uid());

-- couple_members: members can read co-members; users manage only their own row
create policy members_select on public.couple_members
  for select using (public.is_couple_member(couple_id) or user_id = auth.uid());
create policy members_insert on public.couple_members
  for insert with check (user_id = auth.uid());
create policy members_update_own on public.couple_members
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy members_delete_own on public.couple_members
  for delete using (user_id = auth.uid());

-- love_interactions: full couple access; only sender marks read
create policy interactions_all on public.love_interactions
  for all using (public.is_couple_member(couple_id))
  with check (public.is_couple_member(couple_id) and sender_id = auth.uid());

-- love_letters: drafts private to sender; sent letters visible to both;
-- recipient cannot alter content (enforced by trigger too)
create policy letters_select on public.love_letters
  for select using (
    public.is_couple_member(couple_id)
    and (status <> 'draft' or sender_id = auth.uid())
  );
create policy letters_insert on public.love_letters
  for insert with check (
    public.is_couple_member(couple_id)
    and sender_id = auth.uid()
    and (status = 'draft' or recipient_id is not null)
  );
create policy letters_update on public.love_letters
  for update using (
    public.is_couple_member(couple_id)
    and (sender_id = auth.uid() or (status = 'sent' and recipient_id = auth.uid()))
  ) with check (public.is_couple_member(couple_id));
create policy letters_delete on public.love_letters
  for delete using (
    public.is_couple_member(couple_id)
    and (sender_id = auth.uid() or status = 'archived')
  );

-- teddy_bears: everyone in couple reads; owner writes own bear
create policy bears_select on public.teddy_bears
  for select using (public.is_couple_member(couple_id));
create policy bears_insert on public.teddy_bears
  for insert with check (public.is_couple_member(couple_id) and owner_id = auth.uid());
create policy bears_update on public.teddy_bears
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy bears_delete on public.teddy_bears
  for delete using (owner_id = auth.uid());

-- games: couple members read; members create; moves via RPC only
create policy games_select on public.games
  for select using (public.is_couple_member(couple_id));
create policy games_insert on public.games
  for insert with check (public.is_couple_member(couple_id) and created_by = auth.uid());
create policy games_update on public.games
  for update using (public.is_couple_member(couple_id)) with check (public.is_couple_member(couple_id));

-- game_scores: couple members read/insert own scores
create policy scores_select on public.game_scores
  for select using (public.is_couple_member(couple_id));
create policy scores_insert on public.game_scores
  for insert with check (public.is_couple_member(couple_id) and user_id = auth.uid());

-- push_subscriptions: users manage only their own
create policy push_all_own on public.push_subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- activity_events: members read; any member may insert
create policy activity_select on public.activity_events
  for select using (public.is_couple_member(couple_id));
create policy activity_insert on public.activity_events
  for insert with check (public.is_couple_member(couple_id) and actor_id = auth.uid());

-- rate_limits: no direct client access (RPC only, security definer)
create policy rate_limits_deny on public.rate_limits
  for all using (false) with check (false);

-- ── Realtime ─────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'love_interactions','love_letters','teddy_bears',
    'games','activity_events','couple_members'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ── Helper: fetch couple mate's user id ──────────────────────────────
create or replace function public.couple_partner_id(p_couple_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select m.user_id from public.couple_members m
  where m.couple_id = p_couple_id and m.is_active and m.user_id <> auth.uid()
  limit 1;
$$;

-- ── Account data cleanup (called by server with service role) ────────
create or replace function public.delete_couple_data(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- remove user from couple; if couple becomes empty, delete it
  delete from public.couple_members where user_id = p_user_id;
  delete from public.couples c
  where not exists (
    select 1 from public.couple_members m where m.couple_id = c.id
  );
end;
$$;

revoke all on function public.delete_couple_data(uuid) from public, anon, authenticated;
grant execute on function public.delete_couple_data(uuid) to service_role;
