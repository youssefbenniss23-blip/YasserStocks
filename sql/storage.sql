-- =============================================================================
-- YasserStocks - Supabase Storage Setup
-- Run this file THIRD (after schema.sql & functions.sql) in Supabase SQL Editor.
-- Creates the public `product-images` bucket and its access policies.
-- =============================================================================

-- Create or update the public storage bucket for product photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880, -- 5 MB max per image
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access so images display cleanly on all devices
drop policy if exists "product_images_public_select" on storage.objects;
create policy "product_images_public_select"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

-- Public upload access (no-login mode explicitly requested by owner)
drop policy if exists "product_images_public_insert" on storage.objects;
create policy "product_images_public_insert"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'product-images');

-- Public update access for replacing product photos
drop policy if exists "product_images_public_update" on storage.objects;
create policy "product_images_public_update"
  on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

-- Public delete access for cleaning up replaced/deleted product photos
drop policy if exists "product_images_public_delete" on storage.objects;
create policy "product_images_public_delete"
  on storage.objects for delete
  to anon, authenticated
  using (bucket_id = 'product-images');
