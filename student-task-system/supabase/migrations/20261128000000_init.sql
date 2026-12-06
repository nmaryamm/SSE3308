-- =====================================================================
-- StudySpace database schema (replaces Firestore + firestore.rules)
-- Run this once: Supabase Dashboard -> SQL Editor -> paste -> Run
-- (or `npx supabase db push` when using the CLI)
-- =====================================================================

-- ---------- tasks: one row per task, all students share this table ----------
create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  uid          uuid not null references auth.users (id) on delete cascade,  -- owner
  title        text not null check (char_length(title) between 1 and 100),
  notes        text not null default '' check (char_length(notes) <= 500),
  subject      text not null default '' check (char_length(subject) <= 40),
  due_date     date check (due_date between date '2000-01-01' and date '2100-12-31'),
  priority     text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  completed    boolean not null default false,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists tasks_uid_idx on public.tasks (uid);

-- ---------- profiles: one row per student (id = auth user id) ----------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 50),
  student_id   text not null default '' check (char_length(student_id) <= 20),
  programme    text not null default '' check (char_length(programme) <= 80),
  avatar_color text not null default 'coral',
  updated_at   timestamptz not null default now()
);

-- =====================================================================
-- SECURITY: Row Level Security (the Supabase version of Security Rules)
-- =====================================================================
alter table public.tasks    enable row level security;
alter table public.profiles enable row level security;

-- READ: a student can only read rows whose uid matches their verified login token.
drop policy if exists "Students read only their own tasks" on public.tasks;
create policy "Students read only their own tasks"
  on public.tasks for select
  to authenticated
  using ((select auth.uid()) = uid);

drop policy if exists "Students read only their own profile" on public.profiles;
create policy "Students read only their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- Table privileges. Newer Supabase projects do not grant these automatically.
--   authenticated (logged-in browser): SELECT only, and RLS above limits it to own rows
--   service_role (Edge Functions on the server): full access
--   anon (not logged in): nothing
grant usage on schema public to authenticated, service_role;
grant select on public.tasks, public.profiles to authenticated;
grant all on public.tasks, public.profiles to service_role;

-- WRITE: there are deliberately NO insert / update / delete policies.
-- With RLS enabled, "no policy" means "denied" for the browser (anon + authenticated roles).
-- On top of that we remove the privileges completely. Only the Edge Functions,
-- which use the service_role key on the server, can write.
revoke insert, update, delete on public.tasks    from anon, authenticated;
revoke insert, update, delete on public.profiles from anon, authenticated;

-- =====================================================================
-- Create an empty profile automatically when a student registers
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
                  split_part(new.email, '@', 1)), 50)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- REALTIME: push task changes to the browser (replaces onSnapshot)
-- Realtime also respects the RLS select policy above.
-- =====================================================================
alter table public.tasks replica identity full;
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
end $$;
