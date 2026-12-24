-- =============================================================================
-- YasserStocks - Migration: Custom Categories (Car Accessories)
-- Run this script ONCE in Supabase SQL Editor on your existing database.
-- =============================================================================

-- 1. Create the categories table (starts completely empty)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create unique index if not exists idx_categories_name_unique_lower
  on public.categories (lower(trim(name)));

create index if not exists idx_categories_created_at
  on public.categories (created_at asc);

-- 2. Remove the old fixed smartphone/tablet/computer category check constraint
do $$
declare
  v_con record;
begin
  for v_con in
    select conname
    from pg_constraint
    where conrelid = 'public.products'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%smartphones%'
  loop
    execute format('alter table public.products drop constraint if exists %I', v_con.conname);
  end loop;
end;
$$;

-- Add a flexible constraint allowing any owner-created category name
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.products'::regclass
      and conname = 'chk_products_category_nonempty'
  ) then
    alter table public.products
      add constraint chk_products_category_nonempty
      check (char_length(trim(category)) between 1 and 80);
  end if;
end;
$$;

-- 3. Enable RLS & public policies on categories (no-login mode)
alter table public.categories enable row level security;

drop policy if exists "categories_public_select" on public.categories;
create policy "categories_public_select"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "categories_public_insert" on public.categories;
create policy "categories_public_insert"
  on public.categories for insert
  to anon, authenticated
  with check (true);

drop policy if exists "categories_public_update" on public.categories;
create policy "categories_public_update"
  on public.categories for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "categories_public_delete" on public.categories;
create policy "categories_public_delete"
  on public.categories for delete
  to anon, authenticated
  using (true);

grant select, insert, update, delete on table public.categories to anon, authenticated;

-- 4. Atomic helper to rename a category and update matching products together
create or replace function public.rename_category(
  p_category_id uuid,
  p_new_name text
)
returns public.categories
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old public.categories%rowtype;
  v_updated public.categories%rowtype;
  v_clean text;
begin
  v_clean := trim(coalesce(p_new_name, ''));
  if char_length(v_clean) < 1 or char_length(v_clean) > 80 then
    raise exception 'INVALID_CATEGORY_NAME' using errcode = 'P0001';
  end if;

  select * into v_old
  from public.categories
  where id = p_category_id
  for update;

  if not found then
    raise exception 'CATEGORY_NOT_FOUND' using errcode = 'P0002';
  end if;

  update public.categories
  set name = v_clean
  where id = p_category_id
  returning * into v_updated;

  update public.products
  set category = v_clean,
      updated_at = now()
  where lower(trim(category)) = lower(trim(v_old.name));

  return v_updated;
end;
$$;

revoke all on function public.rename_category(uuid, text) from public;
grant execute on function public.rename_category(uuid, text) to anon, authenticated;

-- 5. Enable Realtime for categories
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'categories'
    ) then
      alter publication supabase_realtime add table public.categories;
    end if;
  end if;
end;
$$;
