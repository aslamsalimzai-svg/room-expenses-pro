-- Room Expenses Pro: run this entire file in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null,
 username text not null unique,
 email text,
 is_admin boolean not null default false,
 is_active boolean not null default true,
 can_add boolean not null default true,
 can_edit boolean not null default true,
 can_delete boolean not null default true,
 created_at timestamptz not null default now(),
 constraint username_format check (username ~ '^[A-Za-z0-9._-]{3,30}$')
);
create table if not exists public.expenses (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 amount numeric(12,2) not null check (amount > 0),
 description text not null,
 spent_on date not null default current_date,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists expenses_user_id_idx on public.expenses(user_id);
create index if not exists expenses_spent_on_idx on public.expenses(spent_on);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and is_admin=true and is_active=true); $$;
create or replace function public.is_active_user() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and is_active=true); $$;
create or replace function public.my_profile() returns public.profiles language sql stable security definer set search_path=public as $$ select p from public.profiles p where p.id=auth.uid() and p.is_active=true; $$;
alter table public.profiles enable row level security;
alter table public.expenses enable row level security;
drop policy if exists "profiles readable by active users" on public.profiles;
create policy "profiles readable by active users" on public.profiles for select to authenticated using (is_active=true and public.is_active_user());
drop policy if exists "admin updates profiles" on public.profiles;
create policy "admin updates profiles" on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "expenses readable by active users" on public.expenses;
create policy "expenses readable by active users" on public.expenses for select to authenticated using (exists(select 1 from public.profiles me where me.id=auth.uid() and me.is_active=true));
drop policy if exists "insert own expenses when allowed" on public.expenses;
create policy "insert own expenses when allowed" on public.expenses for insert to authenticated with check (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_active=true and (p.is_admin or p.can_add)));
drop policy if exists "update own expenses or admin" on public.expenses;
create policy "update own expenses or admin" on public.expenses for update to authenticated using (public.is_admin() or (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_active=true and p.can_edit))) with check (public.is_admin() or (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_active=true and p.can_edit)));
drop policy if exists "delete own expenses or admin" on public.expenses;
create policy "delete own expenses or admin" on public.expenses for delete to authenticated using (public.is_admin() or (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_active=true and p.can_delete)));
grant select on public.profiles, public.expenses to authenticated;
grant insert,update,delete on public.expenses to authenticated;
grant update on public.profiles to authenticated;
-- Bootstrap admin after creating the first Auth user (instructions in README-PS.md):
-- insert into public.profiles(id,full_name,username,is_admin,can_add,can_edit,can_delete)
-- values ('AUTH_USER_UUID','محمد اسلم سلیم زي','aslam',true,true,true,true);
