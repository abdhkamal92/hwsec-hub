-- Android updates from inside the app: a private bucket that signed-in people can read. Only the publish-app function
-- writes to it (with the service role). The APK is stored in parts because the free plan limits a file to 50 MB.
insert into storage.buckets (id, name, public, file_size_limit) values ('app-updates', 'app-updates', false, 50 * 1024 * 1024) on conflict (id) do nothing;

drop policy if exists "signed-in people read app updates" on storage.objects;
create policy "signed-in people read app updates" on storage.objects for select to authenticated using (bucket_id = 'app-updates');
