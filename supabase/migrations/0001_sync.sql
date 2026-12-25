-- Sync between one person's devices. Every synced record (paper, note, task, quiz result, lesson progress...) is one
-- row of JSON, so a new field in the app needs no migration. `rev` grows with every change and is both the cursor
-- that devices pull from and the version they must name to overwrite a row (see src/lib/sync.ts).

create table if not exists public.shares (
  owner uuid not null references auth.users (id) on delete cascade,
  viewer uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner, viewer)
);

create sequence if not exists public.sync_rev;
create table if not exists public.sync_items (
  owner uuid not null references auth.users (id) on delete cascade,
  collection text not null,
  id text not null,
  data jsonb, -- null: deleted
  rev bigint not null,
  updated_at timestamptz not null default now(),
  primary key (owner, collection, id)
);
create unique index if not exists sync_items_cursor on public.sync_items (owner, rev);

alter table public.shares enable row level security;
alter table public.sync_items enable row level security;
revoke all on public.shares, public.sync_items from anon, authenticated;
revoke all on sequence public.sync_rev from anon, authenticated;
grant select, insert, delete on public.shares to authenticated;
grant select on public.sync_items to authenticated;

drop policy if exists "owner manages shares" on public.shares;
create policy "owner manages shares" on public.shares for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists "viewer sees own grants" on public.shares;
create policy "viewer sees own grants" on public.shares for select to authenticated using (viewer = (select auth.uid()));

create or replace function public.can_read(row_owner uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select row_owner = auth.uid()
      or exists (select 1 from public.shares s where s.owner = row_owner and s.viewer = auth.uid());
$$;
revoke all on function public.can_read(uuid) from public, anon;
grant execute on function public.can_read(uuid) to authenticated;

drop policy if exists "read own or shared" on public.sync_items;
create policy "read own or shared" on public.sync_items for select to authenticated using (public.can_read(owner));

-- The only way to write. Each item is {collection, id, data, rev}, where rev is the version the device last saw
-- (0: none). If another device changed the row since, nothing is written for it and rev comes back null: the device
-- pulls, merges and tries again. The lock makes one person's revs become visible in order, so no pull skips a row.
create or replace function public.push_items(items jsonb)
returns table (collection text, id text, rev bigint)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  it jsonb;
  new_rev bigint;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if jsonb_array_length(items) > 500 then raise exception 'too many items'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  for it in select value from jsonb_array_elements(items) loop
    new_rev := null;
    insert into public.sync_items as s (owner, collection, id, data, rev)
      values (me, it ->> 'collection', it ->> 'id', nullif(it -> 'data', 'null'::jsonb), nextval('public.sync_rev'))
      on conflict (owner, collection, id) do update
        set data = excluded.data, rev = excluded.rev, updated_at = now()
        where s.rev = coalesce((it ->> 'rev')::bigint, 0)
      returning s.rev into new_rev;
    collection := it ->> 'collection'; id := it ->> 'id'; rev := new_rev;
    return next;
  end loop;
end $$;
revoke all on function public.push_items(jsonb) from public, anon;
grant execute on function public.push_items(jsonb) to authenticated;

-- Free projects pause after a week without activity; the daily news workflow calls this.
create or replace function public.ping() returns timestamptz language sql stable set search_path = '' as $$ select now() $$;
grant execute on function public.ping() to anon, authenticated;

-- Private bucket for uploaded PDFs: objects live under "<user id>/<key>".
insert into storage.buckets (id, name, public) values ('library', 'library', false) on conflict (id) do nothing;

drop policy if exists "library read own or shared" on storage.objects;
create policy "library read own or shared" on storage.objects for select to authenticated
  using (bucket_id = 'library' and public.can_read(((storage.foldername(name))[1])::uuid));
drop policy if exists "library write own" on storage.objects;
create policy "library write own" on storage.objects for insert to authenticated
  with check (bucket_id = 'library' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "library update own" on storage.objects;
create policy "library update own" on storage.objects for update to authenticated
  using (bucket_id = 'library' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "library delete own" on storage.objects;
create policy "library delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'library' and (storage.foldername(name))[1] = (select auth.uid())::text);
