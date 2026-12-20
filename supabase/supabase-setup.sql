-- MediNexus Tasks - Supabase database setup
-- Intended for a NEW Supabase project, not to be run blindly against
-- the existing production database.
--
-- This script creates the public tables, ownership constraints, indexes,
-- RLS policies, and the new-auth-user trigger documented for MediNexus Tasks.
-- It does not create auth.users; Supabase Auth manages that table.

begin;

-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    display_name text,
    created_at timestamptz default now()
);

create table if not exists public.task_lists (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    name text not null,
    created_at timestamptz default now(),
    constraint task_lists_id_user_id_key unique (id, user_id)
);

create table if not exists public.tasks (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    list_id uuid not null,
    title text not null,
    description text,
    category text,
    priority text not null default 'Medium',
    is_completed boolean not null default false,
    created_at timestamptz default now(),
    updated_at timestamptz default now(),

    constraint tasks_priority_check
        check (priority in ('Low', 'Medium', 'High')),

    constraint tasks_list_user_fkey
        foreign key (list_id, user_id)
        references public.task_lists (id, user_id)
        on delete cascade
);

-- ---------------------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------------------

create index if not exists task_lists_user_id_idx
    on public.task_lists (user_id);

create index if not exists tasks_user_id_idx
    on public.tasks (user_id);

create index if not exists tasks_list_id_idx
    on public.tasks (list_id);

-- ---------------------------------------------------------------------
-- 3. Row Level Security
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.task_lists enable row level security;
alter table public.tasks enable row level security;

-- Drop these named policies first so this section can be re-applied
-- without creating duplicate policies.
drop policy if exists "Users manage their own profiles"
    on public.profiles;
create policy "Users manage their own profiles"
    on public.profiles
    for all
    to authenticated
    using ((select auth.uid()) = id)
    with check ((select auth.uid()) = id);

drop policy if exists "Users manage their own task lists"
    on public.task_lists;
create policy "Users manage their own task lists"
    on public.task_lists
    for all
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their own tasks"
    on public.tasks;
create policy "Users manage their own tasks"
    on public.tasks
    for all
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- 4. Create a profile and default task list for each new Auth user
-- ---------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
    -- Create the user's profile.
    insert into public.profiles (id, display_name)
    values (
        new.id,
        coalesce(
            nullif(new.raw_user_meta_data ->> 'display_name', ''),
            'User'
        )
    )
    on conflict (id) do nothing;

    -- Create the default task list if it does not already exist.
    insert into public.task_lists (user_id, name)
    select new.id, 'My Tasks'
    where not exists (
        select 1
        from public.task_lists
        where user_id = new.id
          and name = 'My Tasks'
    );

    return new;
end;
$function$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

commit;

-- ---------------------------------------------------------------------
-- Notes
-- ---------------------------------------------------------------------
-- 1. Run this in the SQL Editor of a NEW Supabase project.
-- 2. Do not run it blindly against the existing production project.
-- 3. This script sets updated_at when a task is inserted. The available
--    inspection did not establish an automatic updated_at-on-update trigger.
--    If the application requires that behaviour, verify and add it separately.
-- 4. Verify the project's Auth email-confirmation and redirect settings
--    in the Supabase Dashboard; those settings are not configured by SQL.
-- 5. Test with two separate accounts before using the new project.
