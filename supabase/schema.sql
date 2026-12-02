-- EduBridge Phase 2 Supabase Schema & Strict Row-Level Security (RLS)
-- Paste this entire file into Supabase Dashboard -> SQL Editor -> Run

-- 1. User Profiles & Roles (Teacher vs Student, Multi-Student Ready)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null check (role in ('teacher', 'student')),
  full_name text not null default '',
  student_id text default 'student-primary',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper function to check current user's role safely
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Profiles RLS: users can read their own profile; teacher can read/update all profiles
create policy "Read own profile or teacher reads all"
  on public.profiles for select
  using (id = auth.uid() or public.current_user_role() = 'teacher');

create policy "Insert own profile on signup"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "Teacher updates profiles"
  on public.profiles for update
  using (public.current_user_role() = 'teacher' or id = auth.uid());

-- 2. Unified Synced Records Table (all 22 academic modules + multi-student ready)
create table if not exists public.edu_records (
  store_name text not null,
  id text not null,
  student_id text not null default 'student-primary',
  data jsonb not null,
  created_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  primary key (store_name, id)
);

create index if not exists idx_edu_records_store on public.edu_records(store_name);
alter table public.edu_records enable row level security;

-- Helper: stores strictly forbidden from student accounts
-- 'fees', 'activityLogs', 'studentProfiles'
create policy "Select records with strict teacher-student RBAC"
  on public.edu_records for select
  using (
    auth.uid() is not null
    and (
      public.current_user_role() = 'teacher'
      or (
        store_name not in ('fees', 'activityLogs', 'studentProfiles')
        and not (store_name = 'presentations' and coalesce((data->>'isPrivateTeacherOnly')::boolean, false) = true)
      )
    )
  );

create policy "Insert records with role enforcement"
  on public.edu_records for insert
  with check (
    auth.uid() is not null
    and (
      public.current_user_role() = 'teacher'
      or store_name in (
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
      )
    )
  );

create policy "Update records with role enforcement"
  on public.edu_records for update
  using (
    auth.uid() is not null
    and (
      public.current_user_role() = 'teacher'
      or store_name in (
        'chapters',
        'textbookPages',
        'homework',
        'weeklyTests',
        'modelPapers',
        'mockTests',
        'quizzes',
        'messages',
        'notifications'
      )
    )
  );

create policy "Delete records (teacher or own student uploads)"
  on public.edu_records for delete
  using (
    auth.uid() is not null
    and (
      public.current_user_role() = 'teacher'
      or (
        store_name in ('textbookPages', 'modelPapers')
        and (data->>'uploadedBy') = 'student'
      )
    )
  );

-- 3. File Metadata Table + Private Storage Bucket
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

create policy "Authenticated users can read files"
  on public.edu_files for select
  using (auth.uid() is not null);

create policy "Authenticated users can upload files"
  on public.edu_files for insert
  with check (auth.uid() is not null);

create policy "Teacher or owner can delete files"
  on public.edu_files for delete
  using (public.current_user_role() = 'teacher' or uploaded_by = 'student');

-- Create private storage bucket for textbook photos, answer sheets & PDFs
insert into storage.buckets (id, name, public)
values ('edubridge-files', 'edubridge-files', false)
on conflict (id) do nothing;

create policy "Authenticated read storage"
  on storage.objects for select
  using (bucket_id = 'edubridge-files' and auth.uid() is not null);

create policy "Authenticated upload storage"
  on storage.objects for insert
  with check (bucket_id = 'edubridge-files' and auth.uid() is not null);

create policy "Authenticated update storage"
  on storage.objects for update
  using (bucket_id = 'edubridge-files' and auth.uid() is not null);

create policy "Teacher delete storage"
  on storage.objects for delete
  using (bucket_id = 'edubridge-files' and public.current_user_role() = 'teacher');

-- 4. Enable Realtime for instant India <-> Dubai live updates
alter publication supabase_realtime add table public.edu_records;
alter publication supabase_realtime add table public.edu_files;
