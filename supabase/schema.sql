-- EduBridge Supabase Setup (Username + Password Table — No Email Verification Needed)
-- Paste this entire file into Supabase Dashboard -> SQL Editor -> Run

-- 1. Editable Users Table (View & edit usernames/passwords anytime in Supabase -> Table Editor -> app_users)
create table if not exists public.app_users (
  username text primary key,
  password text not null,
  role text not null check (role in ('teacher', 'student')),
  full_name text not null,
  student_id text not null default 'student-rudra',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.app_users enable row level security;

drop policy if exists "Deny direct anon select on app_users" on public.app_users;
create policy "Deny direct anon select on app_users"
  on public.app_users for select
  using (false);

-- Seed initial Teacher (radheya) and Student (rudra) accounts
-- You can change these passwords anytime in Supabase Table Editor -> app_users!
insert into public.app_users (username, password, role, full_name, student_id, active)
values
  ('radheya', 'radheya123', 'teacher', 'Radheya', 'student-rudra', true),
  ('rudra', 'rudra123', 'student', 'Rudra', 'student-rudra', true)
on conflict (username) do nothing;

-- 2. Unified Synced Records Table (all 22 academic modules + multi-student ready)
create table if not exists public.edu_records (
  store_name text not null,
  id text not null,
  student_id text not null default 'student-rudra',
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (store_name, id)
);

create index if not exists idx_edu_records_store on public.edu_records(store_name);
alter table public.edu_records enable row level security;

drop policy if exists "Select records with strict teacher-student RBAC" on public.edu_records;
drop policy if exists "Insert records with role enforcement" on public.edu_records;
drop policy if exists "Update records with role enforcement" on public.edu_records;
drop policy if exists "Delete records (teacher or own student uploads)" on public.edu_records;
drop policy if exists "Anon realtime select non-private" on public.edu_records;

-- Realtime notification visibility (blocks private stores from direct anon select)
create policy "Anon realtime select non-private"
  on public.edu_records for select
  using (
    store_name not in ('fees', 'activityLogs', 'studentProfiles')
    and not (store_name = 'presentations' and coalesce((data->>'isPrivateTeacherOnly')::boolean, false) = true)
  );

-- 3. Secure RPC: Username + Password Login
create or replace function public.login_with_username(p_username text, p_password text)
returns table (
  username text,
  role text,
  full_name text,
  student_id text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select u.username, u.role, u.full_name, u.student_id
  from public.app_users u
  where lower(u.username) = lower(trim(p_username))
    and u.password = p_password
    and u.active = true
  limit 1;
end;
$$;

-- Helper: Verify credentials inside RPCs
create or replace function public._verify_user_role(p_username text, p_password text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select u.role
  from public.app_users u
  where lower(u.username) = lower(trim(p_username))
    and u.password = p_password
    and u.active = true
  limit 1;
$$;

-- 4. Secure RPC: Fetch Allowed Records for Role (Strictly enforces Student privacy!)
create or replace function public.fetch_role_records(p_username text, p_password text)
returns table (
  store_name text,
  id text,
  data jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  v_role := public._verify_user_role(p_username, p_password);
  if v_role is null then
    raise exception 'Invalid username or password';
  end if;

  if v_role = 'teacher' then
    return query
    select r.store_name, r.id, r.data
    from public.edu_records r;
  else
    return query
    select
      r.store_name,
      r.id,
      (r.data - 'privateTeacherNote' - 'privateRemarks' - 'privateTeacherRemarks') as data
    from public.edu_records r
    where r.store_name not in ('fees', 'activityLogs', 'studentProfiles')
      and not (r.store_name = 'presentations' and coalesce((r.data->>'isPrivateTeacherOnly')::boolean, false) = true);
  end if;
end;
$$;

-- 5. Secure RPC: Upsert Record with Role Enforcement
create or replace function public.upsert_role_record(
  p_username text,
  p_password text,
  p_store_name text,
  p_id text,
  p_data jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  v_role := public._verify_user_role(p_username, p_password);
  if v_role is null then
    raise exception 'Unauthorized session';
  end if;

  if v_role <> 'teacher' and p_store_name not in (
    'chapters',
    'textbookPages',
    'schoolUpdates',
    'homework',
    'weeklyTests',
    'modelPapers',
    'mockTests',
    'quizzes',
    'messages',
    'notifications',
    'activityLogs'
  ) then
    raise exception 'Access denied: student cannot write to %', p_store_name;
  end if;

  insert into public.edu_records (store_name, id, student_id, data, updated_at)
  values (p_store_name, p_id, 'student-rudra', p_data, now())
  on conflict (store_name, id) do update
    set data = excluded.data,
        updated_at = now();
end;
$$;

-- 6. Secure RPC: Delete Record with Role Enforcement
create or replace function public.delete_role_record(
  p_username text,
  p_password text,
  p_store_name text,
  p_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_uploaded_by text;
begin
  v_role := public._verify_user_role(p_username, p_password);
  if v_role is null then
    raise exception 'Unauthorized session';
  end if;

  if v_role = 'teacher' then
    delete from public.edu_records where store_name = p_store_name and id = p_id;
  else
    if p_store_name not in ('textbookPages', 'modelPapers') then
      raise exception 'Access denied';
    end if;
    select data->>'uploadedBy' into v_uploaded_by
    from public.edu_records where store_name = p_store_name and id = p_id;
    if v_uploaded_by = 'student' then
      delete from public.edu_records where store_name = p_store_name and id = p_id;
    else
      raise exception 'Students can only delete their own uploads';
    end if;
  end if;
end;
$$;

-- 7. Secure RPC: Teacher-Only Academic Year Wipe
create or replace function public.wipe_academic_year(
  p_username text,
  p_password text,
  p_stores text[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  v_role := public._verify_user_role(p_username, p_password);
  if v_role <> 'teacher' then
    raise exception 'Only Teacher can reset academic year';
  end if;
  delete from public.edu_records where store_name = any(p_stores);
end;
$$;

-- 8. File Metadata Table + Storage Bucket
create table if not exists public.edu_files (
  id text primary key,
  name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  storage_path text not null,
  category text not null,
  uploaded_by text not null check (uploaded_by in ('teacher', 'student')),
  created_at timestamptz not null default now()
);

alter table public.edu_files enable row level security;

drop policy if exists "Authenticated users can read files" on public.edu_files;
drop policy if exists "Authenticated users can upload files" on public.edu_files;
drop policy if exists "Teacher or owner can delete files" on public.edu_files;
drop policy if exists "App read edu_files" on public.edu_files;
drop policy if exists "App write edu_files" on public.edu_files;
drop policy if exists "App delete edu_files" on public.edu_files;

create policy "App read edu_files" on public.edu_files for select using (true);
create policy "App write edu_files" on public.edu_files for insert with check (true);
create policy "App update edu_files" on public.edu_files for update using (true);
create policy "App delete edu_files" on public.edu_files for delete using (true);

insert into storage.buckets (id, name, public)
values ('edubridge-files', 'edubridge-files', false)
on conflict (id) do nothing;

drop policy if exists "Authenticated read storage" on storage.objects;
drop policy if exists "Authenticated upload storage" on storage.objects;
drop policy if exists "Authenticated update storage" on storage.objects;
drop policy if exists "Teacher delete storage" on storage.objects;
drop policy if exists "EduBridge read storage" on storage.objects;
drop policy if exists "EduBridge upload storage" on storage.objects;
drop policy if exists "EduBridge update storage" on storage.objects;
drop policy if exists "EduBridge delete storage" on storage.objects;

create policy "EduBridge read storage"
  on storage.objects for select
  using (bucket_id = 'edubridge-files');

create policy "EduBridge upload storage"
  on storage.objects for insert
  with check (bucket_id = 'edubridge-files');

create policy "EduBridge update storage"
  on storage.objects for update
  using (bucket_id = 'edubridge-files');

create policy "EduBridge delete storage"
  on storage.objects for delete
  using (bucket_id = 'edubridge-files');

-- 9. Enable Realtime for instant India <-> Dubai live updates
do $$
begin
  alter publication supabase_realtime add table public.edu_records;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.edu_files;
exception when duplicate_object then null;
end $$;
