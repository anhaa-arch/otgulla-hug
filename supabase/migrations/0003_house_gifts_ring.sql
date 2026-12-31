-- ════════════════════════════════════════════════════════════════════
-- OTGULLA-HUG — House, gifts & ring ball
-- ════════════════════════════════════════════════════════════════════

-- ── Shared house presence (one row per member per couple) ────────────
create table if not exists public.house_presence (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  room text not null default 'living' check (room in ('living','music','bedroom')),
  spot text not null default 'door',
  activity text not null default 'idle' check (activity in ('idle','watching-tv','listening','sleeping','playing')),
  updated_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);
create index if not exists idx_house_presence_couple on public.house_presence(couple_id);

-- ── Shared house state (one row per couple: music, activity invite) ──
create table if not exists public.house_shared (
  couple_id uuid primary key references public.couples(id) on delete cascade,
  music_url text check (music_url is null or char_length(music_url) <= 500),
  music_title text check (music_title is null or char_length(music_title) <= 200),
  activity jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

-- ── Gifts ────────────────────────────────────────────────────────────
create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid references auth.users(id) on delete set null,
  type text not null check (type in ('rose','teddy','cake','letter','stars')),
  message text not null default '' check (char_length(message) <= 500),
  opened_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_gifts_couple on public.gifts(couple_id, created_at desc);

-- ── Ring ball events ─────────────────────────────────────────────────
create table if not exists public.ring_events (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  message text not null default '' check (char_length(message) <= 200),
  status text not null default 'pending' check (status in ('pending','accepted','dismissed','expired')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create index if not exists idx_ring_couple on public.ring_events(couple_id, created_at desc);
-- at most one pending ring per couple
create unique index if not exists idx_ring_one_pending
  on public.ring_events(couple_id) where status = 'pending';

-- ── RLS ──────────────────────────────────────────────────────────────
alter table public.house_presence enable row level security;
alter table public.house_shared enable row level security;
alter table public.gifts enable row level security;
alter table public.ring_events enable row level security;

do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('house_presence','house_shared','gifts','ring_events')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- house_presence: members read all, upsert own row only
create policy hp_select on public.house_presence
  for select using (public.is_couple_member(couple_id));
create policy hp_insert on public.house_presence
  for insert with check (public.is_couple_member(couple_id) and user_id = auth.uid());
create policy hp_update on public.house_presence
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy hp_delete on public.house_presence
  for delete using (user_id = auth.uid());

-- house_shared: members read; any member may update
create policy hs_select on public.house_shared
  for select using (public.is_couple_member(couple_id));
create policy hs_insert on public.house_shared
  for insert with check (public.is_couple_member(couple_id));
create policy hs_update on public.house_shared
  for update using (public.is_couple_member(couple_id)) with check (public.is_couple_member(couple_id));
create policy hs_delete on public.house_shared
  for delete using (public.is_couple_member(couple_id));

-- gifts: members read couple gifts; sender inserts; recipient may set opened_at
create policy gifts_select on public.gifts
  for select using (public.is_couple_member(couple_id));
create policy gifts_insert on public.gifts
  for insert with check (public.is_couple_member(couple_id) and sender_id = auth.uid());
create policy gifts_update on public.gifts
  for update using (
    public.is_couple_member(couple_id)
    and (sender_id = auth.uid() or recipient_id = auth.uid())
  ) with check (public.is_couple_member(couple_id));
create policy gifts_delete on public.gifts
  for delete using (public.is_couple_member(couple_id) and sender_id = auth.uid());

-- ring_events: members read; sender inserts & may update own; recipient may respond
create policy ring_select on public.ring_events
  for select using (public.is_couple_member(couple_id));
create policy ring_insert on public.ring_events
  for insert with check (public.is_couple_member(couple_id) and sender_id = auth.uid());
create policy ring_update on public.ring_events
  for update using (public.is_couple_member(couple_id)) with check (public.is_couple_member(couple_id));
create policy ring_delete on public.ring_events
  for delete using (public.is_couple_member(couple_id) and sender_id = auth.uid());

-- ── Realtime ─────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['house_presence','house_shared','gifts','ring_events'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ── RPC: ring ball with cooldown ─────────────────────────────────────
create or replace function public.send_ring(p_message text default '')
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_couple uuid;
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;

  select m.couple_id into v_couple
  from public.couple_members m
  where m.user_id = auth.uid() and m.is_active limit 1;
  if v_couple is null then raise exception 'not_in_couple'; end if;

  -- cooldown: 1 ring per 90 seconds
  perform public.check_rate_limit('ring:' || auth.uid()::text, 1, 90);

  -- expire stale pending rings older than 5 minutes
  update public.ring_events set status = 'expired', responded_at = now()
  where couple_id = v_couple and status = 'pending'
    and created_at < now() - interval '5 minutes';

  insert into public.ring_events (couple_id, sender_id, message)
  values (v_couple, auth.uid(), left(coalesce(p_message, ''), 200))
  returning id into v_id;

  insert into public.activity_events (couple_id, actor_id, event_type, metadata)
  values (v_couple, auth.uid(), 'ring_sent', '{}'::jsonb);

  return v_id;
end;
$$;

create or replace function public.respond_ring(p_ring_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.ring_events%rowtype;
  v_partner uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;

  select * into v_event from public.ring_events where id = p_ring_id for update;
  if not found then raise exception 'not_found'; end if;
  if v_event.sender_id = auth.uid() then raise exception 'own_ring'; end if;
  if not public.is_couple_member(v_event.couple_id) then raise exception 'forbidden'; end if;
  if v_event.status <> 'pending' then raise exception 'already_responded'; end if;

  update public.ring_events
  set status = case when p_accept then 'accepted' else 'dismissed' end,
      responded_at = now()
  where id = p_ring_id;

  select public.couple_partner_id(v_event.couple_id) into v_partner;
  insert into public.activity_events (couple_id, actor_id, event_type, metadata)
  values (v_event.couple_id, auth.uid(),
    case when p_accept then 'ring_accepted' else 'ring_dismissed' end,
    jsonb_build_object('ringId', p_ring_id::text));
end;
$$;
