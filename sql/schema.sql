-- =============================================================================
-- YasserStocks - Database Schema (Supabase / PostgreSQL)
-- Run this file FIRST in Supabase SQL Editor.
-- =============================================================================

-- Enable UUID generation (available by default in Supabase)
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. PRODUCTS TABLE
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 180),
  category text not null check (category in ('smartphones', 'tablets', 'computers', 'accessories', 'other')),
  image_url text,
  purchase_price numeric(12, 2) not null check (purchase_price >= 0),
  selling_price numeric(12, 2) not null check (selling_price >= 0),
  quantity integer not null default 0 check (quantity >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically maintain updated_at on every update
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row
  execute function public.set_updated_at();

-- Indexes for fast search, filter, sort
create index if not exists idx_products_category on public.products (category);
create index if not exists idx_products_name_lower on public.products (lower(name));
create index if not exists idx_products_quantity on public.products (quantity);
create index if not exists idx_products_created_at on public.products (created_at desc);

-- -----------------------------------------------------------------------------
-- 2. SALES TABLE (Historical Snapshot - Immutable Financial Ledger)
-- -----------------------------------------------------------------------------
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products (id) on delete set null,
  product_name_snapshot text not null check (char_length(trim(product_name_snapshot)) between 1 and 180),
  product_image_snapshot text,
  purchase_price_snapshot numeric(12, 2) not null check (purchase_price_snapshot >= 0),
  selling_price_snapshot numeric(12, 2) not null check (selling_price_snapshot >= 0),
  quantity integer not null check (quantity > 0),
  revenue numeric(14, 2) not null check (revenue >= 0),
  cost numeric(14, 2) not null check (cost >= 0),
  profit numeric(14, 2) not null,
  client_request_id text unique,
  created_at timestamptz not null default now(),
  constraint chk_sales_revenue check (revenue = round(selling_price_snapshot * quantity, 2)),
  constraint chk_sales_cost check (cost = round(purchase_price_snapshot * quantity, 2)),
  constraint chk_sales_profit check (profit = round(revenue - cost, 2))
);

create index if not exists idx_sales_created_at on public.sales (created_at desc);
create index if not exists idx_sales_product_id on public.sales (product_id);

-- -----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
--
-- IMPORTANT SECURITY NOTICE:
-- The owner explicitly requested NO login page and NO PIN.
-- Therefore, the policies below allow public (anon) access for the operations
-- required by the app. Anyone with the website URL or Supabase anon key can:
--   - Read, create, edit, and delete products.
--   - Read sales history.
--   - Register sales ONLY through the atomic RPC function `register_sale`
--     (direct INSERT/UPDATE/DELETE on `sales` is intentionally blocked so
--     financial snapshots cannot be tampered with or forged directly).
-- -----------------------------------------------------------------------------
alter table public.products enable row level security;
alter table public.sales enable row level security;

-- Products: public read & write (no login mode)
drop policy if exists "products_public_select" on public.products;
create policy "products_public_select"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "products_public_insert" on public.products;
create policy "products_public_insert"
  on public.products for insert
  to anon, authenticated
  with check (true);

drop policy if exists "products_public_update" on public.products;
create policy "products_public_update"
  on public.products for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "products_public_delete" on public.products;
create policy "products_public_delete"
  on public.products for delete
  to anon, authenticated
  using (true);

-- Sales: public read only; mutations happen exclusively via register_sale() RPC
drop policy if exists "sales_public_select" on public.sales;
create policy "sales_public_select"
  on public.sales for select
  to anon, authenticated
  using (true);

-- Explicit table grants
grant select, insert, update, delete on table public.products to anon, authenticated;
grant select on table public.sales to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. SUPABASE REALTIME PUBLICATION
-- -----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'products'
    ) then
      alter publication supabase_realtime add table public.products;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'sales'
    ) then
      alter publication supabase_realtime add table public.sales;
    end if;
  end if;
end;
$$;
