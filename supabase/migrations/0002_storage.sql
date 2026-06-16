-- ====================================================================
-- Storage bucket for quiz / question images
-- ====================================================================
-- Public-read bucket. Only admins may upload/update/delete.
-- ====================================================================

insert into storage.buckets (id, name, public)
values ('quiz-images', 'quiz-images', true)
on conflict (id) do nothing;

drop policy if exists "quiz-images public read" on storage.objects;
create policy "quiz-images public read" on storage.objects
  for select using (bucket_id = 'quiz-images');

drop policy if exists "quiz-images admin write" on storage.objects;
create policy "quiz-images admin write" on storage.objects
  for insert with check (bucket_id = 'quiz-images' and public.is_admin());

drop policy if exists "quiz-images admin update" on storage.objects;
create policy "quiz-images admin update" on storage.objects
  for update using (bucket_id = 'quiz-images' and public.is_admin());

drop policy if exists "quiz-images admin delete" on storage.objects;
create policy "quiz-images admin delete" on storage.objects
  for delete using (bucket_id = 'quiz-images' and public.is_admin());
