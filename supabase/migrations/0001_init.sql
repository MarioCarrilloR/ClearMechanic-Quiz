-- ====================================================================
-- ClearMechanic Quiz — initial schema
-- ====================================================================
-- Run this in the Supabase SQL editor (or via the Supabase CLI).
-- It creates the schema, Row Level Security policies, helper functions
-- and the trigger that mirrors auth.users into public.users.
-- ====================================================================

-- Needed for gen_random_bytes (share tokens) — usually already enabled.
create extension if not exists "pgcrypto";

-- --------------------------------------------------------------------
-- Enums
-- --------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('master', 'admin', 'participant');
exception when duplicate_object then null; end $$;

do $$ begin
  create type question_type as enum ('multiple', 'truefalse');
exception when duplicate_object then null; end $$;

-- --------------------------------------------------------------------
-- users — application profile, 1:1 with auth.users
-- --------------------------------------------------------------------
create table if not exists public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  first_name  text,
  last_name   text,
  role        user_role not null default 'participant',
  revoked     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- --------------------------------------------------------------------
-- quizzes
-- --------------------------------------------------------------------
create table if not exists public.quizzes (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  description     text,
  category        text,
  cover_image_url text,
  created_by      uuid references public.users (id) on delete set null,
  starts_at       timestamptz,
  expires_at      timestamptz,
  allow_retries   boolean not null default false,
  archived        boolean not null default false,
  share_token     text not null unique default encode(gen_random_bytes(8), 'hex'),
  created_at      timestamptz not null default now()
);

-- --------------------------------------------------------------------
-- questions
-- --------------------------------------------------------------------
create table if not exists public.questions (
  id           uuid primary key default gen_random_uuid(),
  quiz_id      uuid references public.quizzes (id) on delete cascade,
  prompt       text not null,
  type         question_type not null default 'multiple',
  image_url    text,
  time_limit   int not null default 30,
  position     int not null default 0,
  in_bank      boolean not null default true,
  category     text,
  created_at   timestamptz not null default now()
);

-- --------------------------------------------------------------------
-- options
-- --------------------------------------------------------------------
create table if not exists public.options (
  id           uuid primary key default gen_random_uuid(),
  question_id  uuid not null references public.questions (id) on delete cascade,
  text         text not null,
  is_correct   boolean not null default false,
  position     int not null default 0
);

-- --------------------------------------------------------------------
-- attempts — one participant run of a quiz (no auth account)
-- --------------------------------------------------------------------
create table if not exists public.attempts (
  id                    uuid primary key default gen_random_uuid(),
  quiz_id               uuid not null references public.quizzes (id) on delete cascade,
  participant_first_name text not null,
  participant_last_name  text not null,
  participant_email      text not null,
  total_score           int not null default 0,
  total_time            int not null default 0,
  completed             boolean not null default false,
  created_at            timestamptz not null default now()
);

-- --------------------------------------------------------------------
-- attempt_answers — one answer within an attempt
-- --------------------------------------------------------------------
create table if not exists public.attempt_answers (
  id            uuid primary key default gen_random_uuid(),
  attempt_id    uuid not null references public.attempts (id) on delete cascade,
  question_id   uuid not null references public.questions (id) on delete cascade,
  option_id     uuid references public.options (id) on delete set null,
  answer_time   int not null default 0,
  points        int not null default 0,
  is_correct    boolean not null default false
);

-- --------------------------------------------------------------------
-- Indexes
-- --------------------------------------------------------------------
create index if not exists idx_questions_quiz on public.questions (quiz_id);
create index if not exists idx_questions_bank on public.questions (in_bank);
create index if not exists idx_options_question on public.options (question_id);
create index if not exists idx_attempts_quiz on public.attempts (quiz_id);
create index if not exists idx_attempts_email on public.attempts (participant_email);
create index if not exists idx_attempt_answers_attempt on public.attempt_answers (attempt_id);

-- --------------------------------------------------------------------
-- Helper: is the current authed user an admin or master (and not revoked)?
-- SECURITY DEFINER so policies on public.users do not recurse.
-- --------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users u
    where u.id = auth.uid()
      and u.role in ('admin', 'master')
      and u.revoked = false
  );
$$;

create or replace function public.is_master()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users u
    where u.id = auth.uid()
      and u.role = 'master'
      and u.revoked = false
  );
$$;

-- --------------------------------------------------------------------
-- Trigger: mirror new auth.users into public.users
-- New OAuth signups default to 'participant'.
-- --------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, first_name, last_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'given_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'family_name',
    'participant'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ====================================================================
-- Row Level Security
-- ====================================================================
alter table public.users           enable row level security;
alter table public.quizzes         enable row level security;
alter table public.questions       enable row level security;
alter table public.options         enable row level security;
alter table public.attempts        enable row level security;
alter table public.attempt_answers enable row level security;

-- users -------------------------------------------------------------
drop policy if exists "users self read" on public.users;
create policy "users self read" on public.users
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "users master write" on public.users;
create policy "users master write" on public.users
  for update using (public.is_master()) with check (public.is_master());

-- quizzes -----------------------------------------------------------
drop policy if exists "quizzes admin all" on public.quizzes;
create policy "quizzes admin all" on public.quizzes
  for all using (public.is_admin()) with check (public.is_admin());

-- questions ---------------------------------------------------------
drop policy if exists "questions admin all" on public.questions;
create policy "questions admin all" on public.questions
  for all using (public.is_admin()) with check (public.is_admin());

-- options -----------------------------------------------------------
drop policy if exists "options admin all" on public.options;
create policy "options admin all" on public.options
  for all using (public.is_admin()) with check (public.is_admin());

-- attempts / attempt_answers ----------------------------------------
-- Participants are anonymous; all participant writes/reads go through
-- server actions using the service role key (which bypasses RLS).
-- Admins may read attempts for the results dashboard.
drop policy if exists "attempts admin read" on public.attempts;
create policy "attempts admin read" on public.attempts
  for select using (public.is_admin());

drop policy if exists "attempt_answers admin read" on public.attempt_answers;
create policy "attempt_answers admin read" on public.attempt_answers
  for select using (public.is_admin());
