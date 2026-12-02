-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
--
-- Design: the browser can READ scores but can never INSERT them directly.
-- Writes go through two functions that run on the server and check the result:
--   start_challenge()  -> server records the start time and returns a one-time session id
--   submit_score()     -> server measures elapsed time itself, validates, then stores the score

create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  deck_id     text        not null,
  player_name text        not null check (char_length(player_name) between 2 and 20),
  correct     int         not null,
  total       int         not null,
  duration_ms int         not null,
  score       int         not null,
  created_at  timestamptz not null default now()
);
create index if not exists scores_deck_score_idx on public.scores (deck_id, score desc);

create table if not exists public.sessions (
  id         uuid        primary key default gen_random_uuid(),
  deck_id    text        not null,
  started_at timestamptz not null default now(),
  used       boolean     not null default false
);

alter table public.scores   enable row level security;
alter table public.sessions enable row level security;

-- Anyone may read the leaderboard. No insert/update/delete policies exist,
-- so direct writes from the browser are rejected. sessions has no policies at all.
drop policy if exists "public read scores" on public.scores;
create policy "public read scores" on public.scores for select using (true);

create or replace function public.start_challenge(p_deck text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if p_deck is null or char_length(p_deck) not between 1 and 64 then
    raise exception 'invalid deck';
  end if;
  insert into sessions (deck_id) values (p_deck) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.submit_score(
  p_session uuid, p_name text, p_correct int, p_total int
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  s        sessions;
  v_name   text := btrim(coalesce(p_name, ''));
  v_ms     int;
  v_score  int;
begin
  select * into s from sessions where id = p_session for update;
  if not found or s.used then
    raise exception 'invalid or already used session';
  end if;

  if v_name !~ '^[A-Za-z0-9 _.-]{2,20}$' then
    raise exception 'name must be 2-20 letters, numbers, spaces, . _ -';
  end if;
  if p_total < 1 or p_total > 50 or p_correct < 0 or p_correct > p_total then
    raise exception 'invalid result';
  end if;

  v_ms := (extract(epoch from (now() - s.started_at)) * 1000)::int;
  if v_ms < p_total * 1500 then raise exception 'finished too fast'; end if;
  if v_ms > 30 * 60 * 1000 then raise exception 'session expired'; end if;

  -- 100 points per correct answer, plus a speed bonus scaled by accuracy.
  v_score := p_correct * 100
           + ((greatest(0, p_total * 15000 - v_ms)::bigint * p_correct / p_total) / 500)::int;

  update sessions set used = true where id = p_session;
  insert into scores (deck_id, player_name, correct, total, duration_ms, score)
  values (s.deck_id, v_name, p_correct, p_total, v_ms, v_score);

  return v_score;
end;
$$;

revoke all on function public.start_challenge(text) from public;
revoke all on function public.submit_score(uuid, text, int, int) from public;
grant execute on function public.start_challenge(text) to anon, authenticated;
grant execute on function public.submit_score(uuid, text, int, int) to anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.scores to anon, authenticated;
