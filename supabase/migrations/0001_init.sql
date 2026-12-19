-- HWSec Hub schema. Every row belongs to one user (owner). Ids are client-generated text,
-- so the primary key is (owner, id). Row-level security restricts each user to their own rows;
-- a supervisor or friend can be given read access through the `shares` table.

create table if not exists public.shares (
  owner uuid not null references auth.users (id) on delete cascade,
  viewer uuid not null references auth.users (id) on delete cascade,
  role text not null default 'viewer' check (role in ('viewer', 'supervisor')),
  created_at timestamptz not null default now(),
  primary key (owner, viewer)
);

create or replace function public.can_read(row_owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select row_owner = auth.uid()
      or exists (select 1 from public.shares s where s.owner = row_owner and s.viewer = auth.uid());
$$;

create table if not exists public.documents (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  title text not null,
  authors text not null default '',
  year int,
  venue text,
  category text not null,
  tags text[] not null default '{}',
  url text,
  file_path text,
  file_name text,
  file_size bigint,
  notes text not null default '',
  status text not null default 'to-read',
  rating int,
  chapter_links int[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);

create table if not exists public.phd_items (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  title text not null,
  description text not null default '',
  kind text not null check (kind in ('task', 'milestone')),
  phase text not null default '',
  status text not null check (status in ('todo', 'in-progress', 'done', 'blocked')),
  start date not null,
  due date not null,
  progress int not null default 0 check (progress between 0 and 100),
  depends_on text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);

create table if not exists public.quiz_attempts (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  quiz_id text not null,
  score int not null,
  total int not null,
  answers jsonb not null default '{}',
  created_at timestamptz not null default now(),
  primary key (owner, id)
);

create table if not exists public.reading_marks (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  chapter int not null,
  section text not null,
  done_at timestamptz not null default now(),
  primary key (owner, id)
);

create table if not exists public.news_bookmarks (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  news_id text not null,
  item jsonb not null,
  created_at timestamptz not null default now(),
  primary key (owner, id)
);

do $$
declare t text;
begin
  foreach t in array array['documents', 'phd_items', 'quiz_attempts', 'reading_marks', 'news_bookmarks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "read own or shared" on public.%I', t);
    execute format('create policy "read own or shared" on public.%I for select using (public.can_read(owner))', t);
    execute format('drop policy if exists "write own" on public.%I', t);
    execute format('create policy "write own" on public.%I for all using (owner = auth.uid()) with check (owner = auth.uid())', t);
  end loop;
end $$;

alter table public.shares enable row level security;
drop policy if exists "owner manages shares" on public.shares;
create policy "owner manages shares" on public.shares for all using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "viewer sees own grants" on public.shares;
create policy "viewer sees own grants" on public.shares for select using (viewer = auth.uid());

-- Private storage bucket for uploaded PDFs: objects live under "<user id>/<key>".
insert into storage.buckets (id, name, public) values ('library', 'library', false)
on conflict (id) do nothing;

drop policy if exists "library read own or shared" on storage.objects;
create policy "library read own or shared" on storage.objects for select
  using (bucket_id = 'library' and public.can_read(((storage.foldername(name))[1])::uuid));
drop policy if exists "library write own" on storage.objects;
create policy "library write own" on storage.objects for insert
  with check (bucket_id = 'library' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "library update own" on storage.objects;
create policy "library update own" on storage.objects for update
  using (bucket_id = 'library' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "library delete own" on storage.objects;
create policy "library delete own" on storage.objects for delete
  using (bucket_id = 'library' and (storage.foldername(name))[1] = auth.uid()::text);
