-- Add study-project payment labels without connecting to a real payment gateway.
-- Run this once on a database created from the previous schema version.
begin;

alter table public.orders
  add column if not exists payment_method text not null default 'Cash on Delivery';

drop function if exists public.place_order(jsonb, text, text, text, text, text, text, text, text);

create or replace function public.place_order(
  p_items     jsonb,
  p_full_name text,
  p_phone     text,
  p_province  text,
  p_district  text,
  p_city      text,
  p_ward      text,
  p_address   text,
  p_notes     text default '',
  p_payment_method text default 'Cash on Delivery'
)
returns table (order_id bigint, order_code text, total numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_item     jsonb;
  v_product  public.products%rowtype;
  v_qty      integer;
  v_pid      bigint;
  v_subtotal numeric(10, 2) := 0;
  v_delivery numeric(10, 2) := 0;
  v_total    numeric(10, 2) := 0;
  v_order_id bigint;
  v_code     text;
begin
  if v_uid is null then
    raise exception 'Please log in to place an order.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;

  if coalesce(trim(p_full_name), '') = ''
     or coalesce(trim(p_phone), '') = ''
     or coalesce(trim(p_address), '') = '' then
    raise exception 'Please fill in your name, phone number and delivery address.';
  end if;

  if coalesce(p_payment_method, '') not in ('Cash on Delivery', 'Khalti (Demo)', 'eSewa (Demo)') then
    raise exception 'Please select a supported payment method.';
  end if;

  if (select count(distinct (value ->> 'product_id')) from jsonb_array_elements(p_items))
     <> jsonb_array_length(p_items) then
    raise exception 'Each product should appear only once in an order.';
  end if;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_pid := (v_item ->> 'product_id')::bigint;
    v_qty := coalesce((v_item ->> 'quantity')::integer, 0);

    if v_qty <= 0 then
      raise exception 'Invalid quantity in your cart.';
    end if;

    select * into v_product from public.products where id = v_pid for update;

    if not found or not v_product.is_active then
      raise exception 'One of the products in your cart is no longer available.';
    end if;

    if v_product.stock < v_qty then
      raise exception 'Only % piece(s) of "%" are left in stock.', v_product.stock, v_product.name;
    end if;

    v_subtotal := v_subtotal + (v_product.price * v_qty);
  end loop;

  if v_subtotal >= 5000 then
    v_delivery := 0;
  else
    v_delivery := 150;
  end if;
  v_total := v_subtotal + v_delivery;

  insert into public.orders as o
    (user_id, full_name, phone, province, district, city, ward, address, notes, payment_method, subtotal, delivery_fee, total)
  values
    (v_uid, trim(p_full_name), trim(p_phone), coalesce(p_province, ''), coalesce(p_district, ''),
     coalesce(p_city, ''), coalesce(p_ward, ''), trim(p_address), coalesce(p_notes, ''), p_payment_method,
     v_subtotal, v_delivery, v_total)
  returning o.id, o.order_code into v_order_id, v_code;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_pid := (v_item ->> 'product_id')::bigint;
    v_qty := (v_item ->> 'quantity')::integer;

    select * into v_product from public.products where id = v_pid;

    insert into public.order_items
      (order_id, product_id, product_name, price, quantity, measurements, line_total)
    values
      (v_order_id, v_product.id, v_product.name, v_product.price, v_qty,
       nullif(trim(coalesce(v_item ->> 'measurements', '')), ''),
       v_product.price * v_qty);

    update public.products
      set stock = stock - v_qty, updated_at = now()
      where id = v_pid;
  end loop;

  return query select v_order_id, v_code, v_total;
end;
$$;

revoke all on function public.place_order(jsonb, text, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.place_order(jsonb, text, text, text, text, text, text, text, text, text) to authenticated;

notify pgrst, 'reload schema';

commit;
