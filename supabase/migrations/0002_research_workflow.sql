-- v0.9: paper identifiers, structured notes, collections, highlights
alter table public.documents
  add column if not exists doi text,
  add column if not exists arxiv_id text,
  add column if not exists abstract text,
  add column if not exists collection_ids text[] not null default '{}',
  add column if not exists structured jsonb,
  add column if not exists zotero_key text,
  add column if not exists zotero_version int;
create index if not exists documents_doi on public.documents (owner, doi);
create index if not exists documents_arxiv on public.documents (owner, arxiv_id);

create table if not exists public.doc_collections (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  name text not null,
  color text not null default '#d6954d',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);

create table if not exists public.highlights (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  kind text not null check (kind in ('book', 'doc')),
  chapter int,
  section text,
  doc_id text,
  page int,
  text text not null,
  note text not null default '',
  color text not null default '#f59e0b',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);

do $$
declare t text;
begin
  foreach t in array array['doc_collections', 'highlights'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "read own or shared" on public.%I', t);
    execute format('create policy "read own or shared" on public.%I for select using (public.can_read(owner))', t);
    execute format('drop policy if exists "write own" on public.%I', t);
    execute format('create policy "write own" on public.%I for all using (owner = auth.uid()) with check (owner = auth.uid())', t);
  end loop;
end $$;
