-- =============================================================================
-- YasserStocks - Atomic PostgreSQL Functions (RPC)
-- Run this file SECOND (after schema.sql) in Supabase SQL Editor.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. REGISTER_SALE
-- Atomically registers a sale, locks the product row to prevent race conditions
-- across multiple devices, prevents insufficient stock, enforces idempotency
-- via client_request_id, computes revenue/cost/profit on the server, snapshots
-- current prices & name, and decrements stock in a single transaction.
-- -----------------------------------------------------------------------------
create or replace function public.register_sale(
  p_product_id uuid,
  p_quantity integer,
  p_client_request_id text default null
)
returns public.sales
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product public.products%rowtype;
  v_existing public.sales%rowtype;
  v_sale public.sales%rowtype;
  v_req_id text;
  v_revenue numeric(14, 2);
  v_cost numeric(14, 2);
  v_profit numeric(14, 2);
begin
  if p_product_id is null then
    raise exception 'PRODUCT_REQUIRED' using errcode = 'P0001';
  end if;

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'INVALID_QUANTITY' using errcode = 'P0001';
  end if;

  v_req_id := nullif(trim(coalesce(p_client_request_id, '')), '');

  -- Idempotency check: prevent duplicate sale if a request is retried
  if v_req_id is not null then
    select * into v_existing
    from public.sales
    where client_request_id = v_req_id;

    if found then
      return v_existing;
    end if;
  end if;

  -- Lock the product row until the end of this transaction
  select * into v_product
  from public.products
  where id = p_product_id
  for update;

  if not found then
    raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0002';
  end if;

  if v_product.quantity < p_quantity then
    raise exception 'INSUFFICIENT_STOCK:%', v_product.quantity using errcode = 'P0001';
  end if;

  -- Financial calculations (server-side authoritative)
  v_revenue := round(v_product.selling_price * p_quantity, 2);
  v_cost := round(v_product.purchase_price * p_quantity, 2);
  v_profit := round(v_revenue - v_cost, 2);

  -- Decrement product stock atomically
  update public.products
  set quantity = quantity - p_quantity,
      updated_at = now()
  where id = p_product_id;

  -- Record immutable historical snapshot
  insert into public.sales (
    product_id,
    product_name_snapshot,
    product_image_snapshot,
    purchase_price_snapshot,
    selling_price_snapshot,
    quantity,
    revenue,
    cost,
    profit,
    client_request_id
  )
  values (
    v_product.id,
    v_product.name,
    v_product.image_url,
    v_product.purchase_price,
    v_product.selling_price,
    p_quantity,
    v_revenue,
    v_cost,
    v_profit,
    v_req_id
  )
  returning * into v_sale;

  return v_sale;

exception
  when unique_violation then
    if v_req_id is not null then
      select * into v_existing
      from public.sales
      where client_request_id = v_req_id;
      if found then
        return v_existing;
      end if;
    end if;
    raise;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. ADJUST_PRODUCT_STOCK
-- Atomically increments or decrements a product's stock using a row lock so
-- concurrent +/- clicks across smartphone and computer stay exact.
-- -----------------------------------------------------------------------------
create or replace function public.adjust_product_stock(
  p_product_id uuid,
  p_delta integer
)
returns public.products
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product public.products%rowtype;
  v_new_quantity integer;
begin
  if p_product_id is null then
    raise exception 'PRODUCT_REQUIRED' using errcode = 'P0001';
  end if;

  if p_delta is null or p_delta = 0 then
    raise exception 'INVALID_DELTA' using errcode = 'P0001';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id
  for update;

  if not found then
    raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_new_quantity := v_product.quantity + p_delta;

  if v_new_quantity < 0 then
    raise exception 'INSUFFICIENT_STOCK:%', v_product.quantity using errcode = 'P0001';
  end if;

  update public.products
  set quantity = v_new_quantity,
      updated_at = now()
  where id = p_product_id
  returning * into v_product;

  return v_product;
end;
$$;

-- Lock down default PUBLIC execute and explicitly grant to anon/authenticated
revoke all on function public.register_sale(uuid, integer, text) from public;
grant execute on function public.register_sale(uuid, integer, text) to anon, authenticated;

revoke all on function public.adjust_product_stock(uuid, integer) from public;
grant execute on function public.adjust_product_stock(uuid, integer) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. RENAME_CATEGORY
-- Atomically renames a custom category and updates matching products together.
-- -----------------------------------------------------------------------------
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
