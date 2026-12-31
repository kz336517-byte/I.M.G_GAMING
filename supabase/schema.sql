-- I.M.G Gaming database (version 2). Paste into Supabase > SQL Editor and run.
-- Safe to run again, and upgrades a version 1 database: players keep their coins and items.
-- Players can READ their own row only. Coins, XP and items change only through the functions below.

-- ---------- Tables ----------
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  short_id            text not null unique,
  display_name        text not null default '',
  coins               integer not null default 0 check (coins >= 0),
  achievements        text[] not null default '{}',
  daily_claims        jsonb not null default '{}',
  owned_backgrounds   text[] not null default '{}',
  equipped_background text,
  created_at          timestamptz not null default now()
);
alter table public.profiles
  add column if not exists xp             integer not null default 0 check (xp >= 0),
  add column if not exists level          integer not null default 1,
  add column if not exists is_public      boolean not null default false,
  add column if not exists games_played   text[]  not null default '{}',
  add column if not exists play_minutes   integer not null default 0,
  add column if not exists minutes_today  integer not null default 0,
  add column if not exists minutes_day    date,
  add column if not exists last_beat      timestamptz,
  add column if not exists checkin_streak integer not null default 0,
  add column if not exists checkin_total  integer not null default 0,
  add column if not exists last_checkin   date,
  add column if not exists boost_kind     text,        -- 'xp' (double or 4x XP)
  add column if not exists boost_mult     integer,
  add column if not exists boost_until    timestamptz,
  add column if not exists queued_kind    text,        -- a check-in boost waiting for the current one to end
  add column if not exists queued_mult    integer,
  add column if not exists queued_minutes integer;
create index if not exists profiles_leaderboard on public.profiles (xp desc) where is_public;

create table if not exists public.backgrounds (
  id    text primary key,
  price integer check (price >= 0)
);
alter table public.backgrounds alter column price drop not null;           -- null = not for sale
alter table public.backgrounds
  add column if not exists rarity     text not null default 'common',
  add column if not exists unlock_day integer;

create table if not exists public.achievement_rules (
  id     text primary key,
  rarity text not null,
  metric text not null check (metric in ('games', 'minutes', 'checkins', 'level', 'backgrounds', 'manual', 'master')),
  goal   integer not null default 1,
  coins  integer not null default 0 check (coins >= 0),
  xp     integer not null default 0 check (xp >= 0)
);

create table if not exists public.challenge_rules (
  id     text primary key,
  period text not null check (period in ('daily', 'weekly', 'monthly')),
  metric text not null check (metric in ('minutes', 'days')),
  goal   integer not null check (goal > 0),
  xp     integer not null,
  check (case period when 'daily' then xp between 20 and 100
                     when 'weekly' then xp between 100 and 300
                     else xp between 200 and 500 end)
);

-- The secret achievement's name is readable only by players who unlocked it.
create table if not exists public.secret_achievements (
  id      text primary key,
  name_en text not null, desc_en text not null,
  name_ar text not null, desc_ar text not null
);
alter table public.secret_achievements
  add column if not exists name_ru text,
  add column if not exists desc_ru text;

-- Promo codes were removed. These lines clean up a database that already had them.
drop function if exists public.redeem_promo(text);
drop table if exists public.promo_redemptions, public.promo_codes;
update public.profiles set boost_kind = null, boost_mult = null, boost_until = null where boost_kind = 'coins';

create table if not exists public.coin_packages (
  currency text not null,
  amount   numeric not null check (amount > 0),
  coins    integer not null check (coins > 0),
  primary key (currency, amount)
);

create table if not exists public.donations (
  order_id   text primary key,
  user_id    uuid references public.profiles (id) on delete set null,
  short_id   text,
  amount     numeric not null,
  currency   text not null,
  coins      integer not null default 0,
  status     text not null check (status in ('credited', 'unmatched', 'no_package')),
  payload    jsonb not null,
  created_at timestamptz not null default now()
);

-- Version 1 leftovers (only settings, no player data).
drop function if exists public.claim_reward(text);
drop table if exists public.rewards;

-- ---------- Settings you can edit ----------
-- Price ranges: common 50-100, uncommon 100-500, rare 500-1000, epic 1000-1500,
-- legendary 1500-2000, animated 2500. A null price means check-in reward only.
insert into public.backgrounds (id, price, rarity, unlock_day) values
  ('dark-rubble', 50, 'common', null), ('grey-layers', 60, 'common', null), ('silver-peaks', 70, 'common', null),
  ('glass-panel', 75, 'common', null), ('grey-triangles', 80, 'common', null), ('city', 100, 'common', null),
  ('digital-grid', 150, 'uncommon', null), ('teal-burst', 150, 'uncommon', null), ('green-dots', 250, 'uncommon', null),
  ('green-threads', 250, 'uncommon', null), ('sunset', 300, 'uncommon', null), ('stone-facets', 350, 'uncommon', null),
  ('black-chevrons', 400, 'uncommon', null), ('waves', 600, 'rare', null), ('shadow-peaks', 650, 'rare', null),
  ('pink-splash', 750, 'rare', null), ('forest', 800, 'rare', null), ('gold-waves', 850, 'rare', null),
  ('lightning-crystal', 900, 'rare', null), ('crystal', null, 'rare', 14), ('gold-dust', 1100, 'epic', null),
  ('gold-veins', 1200, 'epic', null), ('gold-rain', 1250, 'epic', null), ('storm-swirl', 1350, 'epic', null),
  ('galaxy', 1500, 'epic', null), ('crystal-bloom', 1700, 'legendary', null), ('royal-marble', 1850, 'legendary', null),
  ('islands', 2000, 'legendary', null), ('aurora', 2500, 'animated', 30)
on conflict (id) do update set price = excluded.price, rarity = excluded.rarity, unlock_day = excluded.unlock_day;

insert into public.achievement_rules (id, rarity, metric, goal, coins, xp) values
  ('player',       'common',    'games',       1,    100,   50),
  ('explorer',     'uncommon',  'games',       3,    250,  100),
  ('arcade',       'rare',      'games',       6,    600,  250),
  ('minutes30',    'common',    'minutes',     30,   100,  100),
  ('minutes300',   'rare',      'minutes',     300,  800,  500),
  ('minutes1500',  'epic',      'minutes',     1500, 1750, 1500),
  ('checkin7',     'uncommon',  'checkins',    7,    300,  100),
  ('checkin30',    'epic',      'checkins',    30,   1500, 500),
  ('level5',       'common',    'level',       5,    100,    0),
  ('level10',      'uncommon',  'level',       10,   400,    0),
  ('level25',      'rare',      'level',       25,   1100,    0),
  ('level50',      'epic',      'level',       50,   2500,   0),
  ('level100',     'legendary', 'level',       100,  5000,  0),
  ('collector',    'common',    'backgrounds', 1,    100,    50),
  ('collector3',   'uncommon',  'backgrounds', 3,    300,  150),
  ('night',        'common',    'manual',      1,    50,    20),
  ('polyglot',     'common',    'manual',      1,    50,    20),
  ('grandmaster',  'ss',        'master',      1,    5000,  0)
on conflict (id) do update set rarity = excluded.rarity, metric = excluded.metric, goal = excluded.goal,
  coins = excluded.coins, xp = excluded.xp;

-- Challenges pay XP only. Play time is measured by play_tick; days are UTC, weeks start on Monday.
insert into public.challenge_rules (id, period, metric, goal, xp) values
  ('d_play1', 'daily', 'minutes', 1, 20),
  ('d_play15', 'daily', 'minutes', 15, 60),
  ('d_play30', 'daily', 'minutes', 30, 100),
  ('w_days3', 'weekly', 'days', 3, 100),
  ('w_days5', 'weekly', 'days', 5, 200),
  ('w_play120', 'weekly', 'minutes', 120, 300),
  ('m_days10', 'monthly', 'days', 10, 200),
  ('m_days20', 'monthly', 'days', 20, 350),
  ('m_play600', 'monthly', 'minutes', 600, 500)
on conflict (id) do update set period = excluded.period, metric = excluded.metric, goal = excluded.goal, xp = excluded.xp;

insert into public.secret_achievements values
  ('grandmaster', 'Grand Master', 'You unlocked every other achievement.', 'السيد الأعظم', 'حققت كل الإنجازات الأخرى.')
on conflict (id) do update set name_en = excluded.name_en, desc_en = excluded.desc_en,
  name_ar = excluded.name_ar, desc_ar = excluded.desc_ar;
update public.secret_achievements set name_ru = 'Великий магистр', desc_ru = 'Вы получили все остальные достижения.'
 where id = 'grandmaster';

insert into public.coin_packages (currency, amount, coins) values
  ('EGP', 10, 100), ('EGP', 25, 300), ('EGP', 50, 700), ('EGP', 100, 1500)
on conflict (currency, amount) do update set coins = excluded.coins;

-- ---------- Security ----------
alter table public.profiles            enable row level security;
alter table public.backgrounds         enable row level security;
alter table public.achievement_rules   enable row level security;
alter table public.secret_achievements enable row level security;
alter table public.coin_packages       enable row level security;
alter table public.challenge_rules     enable row level security;
alter table public.donations           enable row level security;   -- no policy: only the server sees it

revoke all on public.profiles, public.backgrounds, public.achievement_rules, public.secret_achievements,
  public.coin_packages, public.donations, public.challenge_rules from anon, authenticated;
grant select on public.profiles, public.secret_achievements to authenticated;
grant select on public.backgrounds, public.achievement_rules, public.coin_packages, public.challenge_rules to anon, authenticated;
grant all on public.profiles, public.backgrounds, public.achievement_rules, public.secret_achievements,
  public.coin_packages, public.donations, public.challenge_rules to service_role;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "read prices" on public.backgrounds;
create policy "read prices" on public.backgrounds for select using (true);
drop policy if exists "read achievements" on public.achievement_rules;
create policy "read achievements" on public.achievement_rules for select using (true);
drop policy if exists "read unlocked secrets" on public.secret_achievements;
create policy "read unlocked secrets" on public.secret_achievements for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and secret_achievements.id = any (p.achievements)));
drop policy if exists "read challenges" on public.challenge_rules;
create policy "read challenges" on public.challenge_rules for select using (true);
drop policy if exists "read packages" on public.coin_packages;
create policy "read packages" on public.coin_packages for select using (true);

-- ---------- New players: Level 1, 0 XP, 0 coins ----------
create or replace function public.new_short_id() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  chars constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  code text;
begin
  loop
    select 'IMG-' || string_agg(substr(chars, 1 + floor(random() * length(chars))::int, 1), '')
      into code from generate_series(1, 6);
    exit when not exists (select 1 from public.profiles where short_id = code);
  end loop;
  return code;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, short_id, display_name)
  values (new.id, public.new_short_id(),
          left(coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1), ''), 24))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

do $$
declare u record;
begin
  for u in select id, email from auth.users where id not in (select id from public.profiles) loop
    insert into public.profiles (id, short_id, display_name)
    values (u.id, public.new_short_id(), left(coalesce(split_part(u.email, '@', 1), ''), 24));
  end loop;
end $$;

-- ---------- Game rules (internal: players cannot call these) ----------
-- XP needed to go from level l to l+1: 100, 150, 200, 200, then 300 at level 5, +100 each level after.
create or replace function public.xp_cost(l integer) returns integer
language sql immutable set search_path = '' as $$
  select case when l = 1 then 100 when l = 2 then 150 when l <= 4 then 200 else 300 + 100 * (l - 5) end
$$;

create or replace function public.level_for(total integer) returns integer
language plpgsql immutable set search_path = '' as $$
declare
  l integer := 1;
  rest integer := total;
begin
  while l < 100 and rest >= public.xp_cost(l) loop
    rest := rest - public.xp_cost(l);
    l := l + 1;
  end loop;
  return l;
end $$;

-- Adds coins and XP, doubled or quadrupled by an active boost. XP stops at level 100 (475,650).
create or replace function public.grant_reward(me public.profiles, p_coins integer, p_xp integer) returns public.profiles
language plpgsql set search_path = '' as $$
begin
  if me.boost_until > now() then
    if me.boost_kind = 'xp' then p_xp := p_xp * me.boost_mult; end if;
  end if;
  me.coins := me.coins + p_coins;
  me.xp := least(me.xp + p_xp, 475650);
  me.level := public.level_for(me.xp);
  return me;
end $$;

-- Clears an expired boost and starts the waiting one.
create or replace function public.settle_boost(me public.profiles) returns public.profiles
language plpgsql set search_path = '' as $$
begin
  if me.boost_until is null or me.boost_until <= now() then
    me.boost_kind  := me.queued_kind;
    me.boost_mult  := me.queued_mult;
    me.boost_until := now() + make_interval(mins => me.queued_minutes);   -- null when nothing waits
    me.queued_kind := null; me.queued_mult := null; me.queued_minutes := null;
  end if;
  return me;
end $$;

-- Only one boost runs at a time; a check-in boost earned meanwhile waits its turn.
create or replace function public.add_boost(me public.profiles, p_kind text, p_mult integer, p_minutes integer) returns public.profiles
language plpgsql set search_path = '' as $$
begin
  if me.boost_until > now() then
    if me.queued_mult is null or p_mult >= me.queued_mult then
      me.queued_kind := p_kind; me.queued_mult := p_mult; me.queued_minutes := p_minutes;
    end if;
  else
    me.boost_kind := p_kind; me.boost_mult := p_mult; me.boost_until := now() + make_interval(mins => p_minutes);
  end if;
  return me;
end $$;

-- Unlocks everything the player now qualifies for, then saves the row.
create or replace function public.save_player(me public.profiles) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  r public.achievement_rules;
  found_one boolean := true;
begin
  while found_one loop
    found_one := false;
    for r in select * from public.achievement_rules order by (metric = 'master'), goal, id loop
      continue when r.id = any (me.achievements);
      continue when not case r.metric
        when 'games'       then cardinality(me.games_played) >= r.goal
        when 'minutes'     then me.play_minutes >= r.goal
        when 'checkins'    then me.checkin_total >= r.goal
        when 'level'       then me.level >= r.goal
        when 'backgrounds' then cardinality(me.owned_backgrounds) >= r.goal
        when 'master'      then not exists (select 1 from public.achievement_rules x
                                 where x.metric <> 'master' and not x.id = any (me.achievements))
        else false end;
      me := public.grant_reward(me, r.coins, r.xp);
      me.achievements := array_append(me.achievements, r.id);
      found_one := true;
    end loop;
  end loop;

  update public.profiles set
    coins = me.coins, xp = me.xp, level = me.level, achievements = me.achievements, daily_claims = me.daily_claims,
    owned_backgrounds = me.owned_backgrounds, games_played = me.games_played, play_minutes = me.play_minutes,
    minutes_today = me.minutes_today, minutes_day = me.minutes_day, last_beat = me.last_beat,
    checkin_streak = me.checkin_streak, checkin_total = me.checkin_total, last_checkin = me.last_checkin,
    boost_kind = me.boost_kind, boost_mult = me.boost_mult, boost_until = me.boost_until,
    queued_kind = me.queued_kind, queued_mult = me.queued_mult, queued_minutes = me.queued_minutes
  where id = me.id returning * into me;
  return me;
end $$;

-- The caller's row, locked so two requests cannot spend or claim twice.
create or replace function public.my_row() returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'not_signed_in'; end if;
  return public.settle_boost(me);
end $$;

-- ---------- Player actions ----------
create or replace function public.sync_player() returns public.profiles
language plpgsql security definer set search_path = '' as $$
begin
  return public.save_player(public.my_row());
end $$;

-- 50 coins a day. Day 7: +500 coins and 2x XP. Day 14: a rare background. Day 30: the animated one and 4x XP.
-- Days are UTC. Missing a day restarts the 30-day cycle.
create or replace function public.check_in() returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := public.my_row();
  today date := (now() at time zone 'utc')::date;
  day integer;
begin
  if me.last_checkin = today then raise exception 'already_checked_in'; end if;
  me.checkin_streak := case when me.last_checkin = today - 1 then me.checkin_streak + 1 else 1 end;
  me.checkin_total  := me.checkin_total + 1;
  me.last_checkin   := today;
  day := (me.checkin_streak - 1) % 30 + 1;

  me := public.grant_reward(me, case when day = 7 then 550 else 50 end, 0);
  if day = 7 then
    me := public.add_boost(me, 'xp', 2, 60);
  elsif day = 14 and not 'crystal' = any (me.owned_backgrounds) then
    me.owned_backgrounds := array_append(me.owned_backgrounds, 'crystal');
  elsif day = 30 then
    if not 'aurora' = any (me.owned_backgrounds) then
      me.owned_backgrounds := array_append(me.owned_backgrounds, 'aurora');
    end if;
    me := public.add_boost(me, 'xp', 4, 60);
  end if;
  return public.save_player(me);
end $$;

-- Counts one played minute towards the challenges and pays the finished ones.
-- daily_claims holds the week and month counters and the period each challenge was last paid in.
create or replace function public.count_challenges(me public.profiles, today date) returns public.profiles
language plpgsql set search_path = '' as $$
declare
  c  jsonb := me.daily_claims;
  wk text := to_char(today, 'IYYY-"W"IW');
  mo text := to_char(today, 'YYYY-MM');
  r  public.challenge_rules;
  period_key text;
  progress integer;
begin
  if c ->> 'week' is distinct from wk then c := c || jsonb_build_object('week', wk, 'week_minutes', 0, 'week_days', 0); end if;
  if c ->> 'month' is distinct from mo then c := c || jsonb_build_object('month', mo, 'month_minutes', 0, 'month_days', 0); end if;
  c := c || jsonb_build_object('week_minutes', (c ->> 'week_minutes')::integer + 1, 'month_minutes', (c ->> 'month_minutes')::integer + 1);
  if me.minutes_today = 1 then   -- the first minute of the day
    c := c || jsonb_build_object('week_days', (c ->> 'week_days')::integer + 1, 'month_days', (c ->> 'month_days')::integer + 1);
  end if;

  for r in select * from public.challenge_rules order by id loop
    period_key := case r.period when 'daily' then today::text when 'weekly' then wk else mo end;
    continue when c ->> r.id = period_key;
    progress := case
      when r.period = 'daily'  then me.minutes_today
      when r.period = 'weekly' then (c ->> ('week_' || r.metric))::integer
      else (c ->> ('month_' || r.metric))::integer end;
    continue when progress < r.goal;
    c := c || jsonb_build_object(r.id, period_key);
    me := public.grant_reward(me, 0, r.xp);
  end loop;
  me.daily_claims := c;
  return me;
end $$;

-- The site calls this when a game opens and every minute while it stays open.
-- 20 XP per minute, at most 120 minutes a day, never faster than one minute per 55 seconds.
create or replace function public.play_tick(p_game text) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := public.my_row();
  today date := (now() at time zone 'utc')::date;
  gap interval;
begin
  if p_game !~ '^[a-z0-9-]{1,40}$' then raise exception 'unknown_game'; end if;
  if me.minutes_day is distinct from today then me.minutes_day := today; me.minutes_today := 0; end if;
  if not p_game = any (me.games_played) and cardinality(me.games_played) < 100 then
    me.games_played := array_append(me.games_played, p_game);
  end if;

  gap := now() - me.last_beat;
  if gap is null or gap > interval '150 seconds' then
    me.last_beat := now();                               -- a new session starts counting
  elsif gap >= interval '55 seconds' then
    me.last_beat := now();
    if me.minutes_today < 120 then
      me.minutes_today := me.minutes_today + 1;
      me.play_minutes  := me.play_minutes + 1;
      me := public.grant_reward(me, 0, 20);
      me := public.count_challenges(me, today);
    end if;
  end if;
  return public.save_player(me);
end $$;

-- Achievements the server cannot measure (theme and language).
create or replace function public.unlock_manual(p_id text) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := public.my_row();
  r  public.achievement_rules;
begin
  select * into r from public.achievement_rules where id = p_id and metric = 'manual';
  if not found then raise exception 'unknown_achievement'; end if;
  if not p_id = any (me.achievements) then
    me := public.grant_reward(me, r.coins, r.xp);
    me.achievements := array_append(me.achievements, p_id);
  end if;
  return public.save_player(me);
end $$;

create or replace function public.buy_background(p_id text) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := public.my_row();
  b  public.backgrounds;
begin
  select * into b from public.backgrounds where id = p_id;
  if not found then raise exception 'unknown_background'; end if;
  if p_id = any (me.owned_backgrounds) then return me; end if;
  if b.price is null then raise exception 'not_for_sale'; end if;
  if me.coins < b.price then raise exception 'not_enough_coins'; end if;
  me.coins := me.coins - b.price;
  me.owned_backgrounds := array_append(me.owned_backgrounds, p_id);
  return public.save_player(me);
end $$;

create or replace function public.equip_background(p_id text) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare me public.profiles;
begin
  update public.profiles set equipped_background = p_id
   where id = auth.uid() and (p_id is null or p_id = any (owned_backgrounds))
   returning * into me;
  if not found then raise exception 'not_owned'; end if;
  return me;
end $$;

create or replace function public.set_display_name(p_name text) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare me public.profiles;
begin
  update public.profiles set display_name = left(btrim(coalesce(p_name, '')), 24)
   where id = auth.uid() returning * into me;
  if not found then raise exception 'not_signed_in'; end if;
  return me;
end $$;

-- "Public Profile": only players who switch it on appear on the leaderboard.
create or replace function public.set_public(p_public boolean) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare me public.profiles;
begin
  update public.profiles set is_public = coalesce(p_public, false) where id = auth.uid() returning * into me;
  if not found then raise exception 'not_signed_in'; end if;
  return me;
end $$;

-- Top 50 public players, plus your own place if you are lower. Never returns IDs or emails.
-- The title columns are filled only for players who hold the secret achievement.
drop function if exists public.leaderboard();
create function public.leaderboard()
returns table (rank bigint, name text, level integer, xp integer, is_me boolean, title_en text, title_ar text, title_ru text)
language sql stable security definer set search_path = '' as $$
  select t.rank, t.name, t.level, t.xp, t.is_me, s.name_en, s.name_ar, s.name_ru from (
    select row_number() over (order by p.xp desc, p.created_at) as rank,
           coalesce(nullif(p.display_name, ''), 'Player') as name, p.level, p.xp,
           coalesce(p.id = auth.uid(), false) as is_me,
           'grandmaster' = any (p.achievements) as master
      from public.profiles p where p.is_public
  ) t
  left join public.secret_achievements s on t.master and s.id = 'grandmaster'
  where t.rank <= 50 or t.is_me
  order by t.rank
$$;

-- The "Players" card: a number only, never who they are.
create or replace function public.player_count() returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from public.profiles
$$;

-- ---------- Top-ups (called only by the Edge Function; boosts never change paid coins) ----------
create or replace function public.credit_donation(
  p_order_id text, p_short_id text, p_amount numeric, p_currency text, p_payload jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  player uuid;
  pack   public.coin_packages;
  gained integer := 0;
  result text;
begin
  select id into player from public.profiles where short_id = upper(p_short_id);
  select * into pack from public.coin_packages
   where currency = upper(p_currency) and amount <= p_amount
   order by amount desc limit 1;

  if player is null then result := 'unmatched';
  elsif pack.coins is null then result := 'no_package';
  else
    result := 'credited';
    gained := floor(p_amount * pack.coins / pack.amount)::integer;
  end if;

  insert into public.donations (order_id, user_id, short_id, amount, currency, coins, status, payload)
  values (p_order_id, player, upper(p_short_id), p_amount, upper(p_currency), gained, result, p_payload)
  on conflict (order_id) do nothing;
  if not found then return jsonb_build_object('status', 'duplicate', 'coins', 0); end if;

  if result = 'credited' then
    update public.profiles set coins = coins + gained where id = player;
  end if;
  return jsonb_build_object('status', result, 'coins', gained);
end $$;

--   select public.assign_donation('ORDER_ID_FROM_donations_TABLE', 'IMG-XXXXXX');
create or replace function public.assign_donation(p_order_id text, p_short_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d public.donations;
begin
  delete from public.donations where order_id = p_order_id and status <> 'credited' returning * into d;
  if not found then raise exception 'no_uncredited_donation_with_that_id'; end if;
  return public.credit_donation(d.order_id, p_short_id, d.amount, d.currency, d.payload);
end $$;

-- ---------- Who may call what ----------
revoke execute on function
  public.new_short_id(), public.handle_new_user(), public.xp_cost(integer), public.level_for(integer),
  public.grant_reward(public.profiles, integer, integer), public.settle_boost(public.profiles),
  public.add_boost(public.profiles, text, integer, integer), public.save_player(public.profiles), public.my_row(),
  public.count_challenges(public.profiles, date),
  public.sync_player(), public.check_in(), public.play_tick(text), public.unlock_manual(text),
  public.buy_background(text), public.equip_background(text),
  public.set_display_name(text), public.set_public(boolean), public.leaderboard(), public.player_count(),
  public.credit_donation(text, text, numeric, text, jsonb), public.assign_donation(text, text)
  from public, anon, authenticated;
grant execute on function
  public.sync_player(), public.check_in(), public.play_tick(text), public.unlock_manual(text),
  public.buy_background(text), public.equip_background(text),
  public.set_display_name(text), public.set_public(boolean)
  to authenticated;
grant execute on function public.leaderboard(), public.player_count() to anon, authenticated;
grant execute on function public.credit_donation(text, text, numeric, text, jsonb) to service_role;

-- ---------- Guest progress moves into a new account, once ----------
-- Guest data lives in the player's browser and can be edited there, so every number is checked and capped:
-- coins + background prices up to 5,000, XP up to 20,000. No coins are paid for achievements during the move.
alter table public.profiles add column if not exists guest_imported_at timestamptz;

create or replace function public.guest_int(p jsonb, p_key text, p_max integer) returns integer
language sql immutable set search_path = '' as $$
  select case when p ->> p_key ~ '^[0-9]{1,9}$' then least((p ->> p_key)::integer, p_max) else 0 end
$$;

create or replace function public.guest_list(p jsonb, p_key text) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array(select distinct x from jsonb_array_elements_text(
    case when jsonb_typeof(p -> p_key) = 'array' then p -> p_key else '[]'::jsonb end) x), '{}')
$$;

create or replace function public.import_guest(p jsonb) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  me     public.profiles := public.my_row();
  today  date := (now() at time zone 'utc')::date;
  budget integer := 5000;   -- coins and bought backgrounds together
  src    jsonb := p -> 'daily_claims';
  claims jsonb := '{}';
  b      record;
  r      public.challenge_rules;
  equip  text;
  pname  text := left(btrim(coalesce(p ->> 'display_name', '')), 24);
begin
  -- Only an account that has not been used yet, and only once.
  if me.guest_imported_at is not null or me.checkin_total > 0 or me.play_minutes > 0
     or cardinality(me.owned_backgrounds) > 0 then return me; end if;

  me.checkin_total := public.guest_int(p, 'checkin_total', 60);
  me.last_checkin  := case p ->> 'last_checkin' when today::text then today when (today - 1)::text then today - 1 end;
  me.checkin_streak := case when me.last_checkin is null then 0
                            else least(public.guest_int(p, 'checkin_streak', 60), me.checkin_total) end;
  me.play_minutes  := public.guest_int(p, 'play_minutes', 1200);
  if p ->> 'minutes_day' = today::text then
    me.minutes_day := today;
    me.minutes_today := public.guest_int(p, 'minutes_today', 120);
  end if;
  me.games_played := array(select distinct g from unnest(me.games_played || public.guest_list(p, 'games_played')) g
                           where g ~ '^[a-z0-9-]{1,40}$' limit 20);

  for b in select id, case when unlock_day <= me.checkin_total then 0 else price end as cost
             from public.backgrounds where id = any (public.guest_list(p, 'owned_backgrounds'))
            order by 2, 1 loop
    continue when b.cost is null or b.cost > budget;
    budget := budget - b.cost;
    me.owned_backgrounds := array_append(me.owned_backgrounds, b.id);
  end loop;
  equip := case when p ->> 'equipped_background' = any (me.owned_backgrounds) then p ->> 'equipped_background' end;

  me.coins := greatest(me.coins, public.guest_int(p, 'coins', budget));
  me.xp    := greatest(me.xp, public.guest_int(p, 'xp', 20000));
  me.level := public.level_for(me.xp);

  -- Challenges the guest was already paid for must not pay again.
  if jsonb_typeof(src) = 'object' then
    for r in select * from public.challenge_rules loop
      if src ->> r.id ~ '^[0-9W-]{7,10}$' then claims := claims || jsonb_build_object(r.id, src ->> r.id); end if;
    end loop;
    if src ->> 'week' ~ '^[0-9]{4}-W[0-9]{2}$' then
      claims := claims || jsonb_build_object('week', src ->> 'week',
        'week_minutes', public.guest_int(src, 'week_minutes', 10080), 'week_days', public.guest_int(src, 'week_days', 7));
    end if;
    if src ->> 'month' ~ '^[0-9]{4}-[0-9]{2}$' then
      claims := claims || jsonb_build_object('month', src ->> 'month',
        'month_minutes', public.guest_int(src, 'month_minutes', 44640), 'month_days', public.guest_int(src, 'month_days', 31));
    end if;
    me.daily_claims := claims;
  end if;

  -- A running XP boost, at most one hour.
  if p ->> 'boost_kind' = 'xp' and p ->> 'boost_mult' in ('2', '4')
     and p ->> 'boost_until' ~ '^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|1[0-9]|2[0-8])T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](\.[0-9]+)?Z$'
     and (p ->> 'boost_until')::timestamptz > now() then
    me.boost_kind := 'xp'; me.boost_mult := (p ->> 'boost_mult')::integer;
    me.boost_until := least((p ->> 'boost_until')::timestamptz, now() + interval '1 hour');
  end if;

  -- Whatever the moved numbers already earned is marked as done; its coins are part of the moved coins.
  me.achievements := array(
    select unnest(me.achievements)
    union
    select a.id from public.achievement_rules a where case a.metric
      when 'games'       then cardinality(me.games_played) >= a.goal
      when 'minutes'     then me.play_minutes >= a.goal
      when 'checkins'    then me.checkin_total >= a.goal
      when 'level'       then me.level >= a.goal
      when 'backgrounds' then cardinality(me.owned_backgrounds) >= a.goal
      when 'manual'      then a.id = any (public.guest_list(p, 'achievements'))
      else false end);

  me := public.save_player(me);
  update public.profiles set guest_imported_at = now(), equipped_background = coalesce(equip, equipped_background),
         display_name = coalesce(nullif(pname, ''), display_name)
   where id = me.id returning * into me;
  return me;
end $$;

revoke execute on function public.guest_int(jsonb, text, integer), public.guest_list(jsonb, text), public.import_guest(jsonb)
  from public, anon, authenticated;
grant execute on function public.import_guest(jsonb) to authenticated;

-- ---------- Live balance updates ----------
do $$
begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object or undefined_object then null;
end $$;
