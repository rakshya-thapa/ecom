-- ============================================================
--  HAMRO POSHAK  |  Database schema for Supabase (PostgreSQL)
--  Run this whole file once in: Supabase Dashboard -> SQL Editor
-- ============================================================

-- ---------- Clean start (safe to re-run on a fresh project) ----------
drop table if exists public.order_items cascade;
drop table if exists public.orders cascade;
drop table if exists public.product_matches cascade;
drop table if exists public.products cascade;
drop table if exists public.categories cascade;
drop table if exists public.cultures cascade;
drop table if exists public.occasions cascade;
drop table if exists public.profiles cascade;
drop sequence if exists public.order_code_seq;

-- ============================================================
--  1. TABLES
-- ============================================================

-- Cultural communities (Newar, Gurung, Magar ...)
create table public.cultures (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  nepali_name text,
  slug        text not null unique,
  region      text,
  description text,
  created_at  timestamptz not null default now()
);

-- Product categories. type tells us if it is a dress or jewelry.
create table public.categories (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  slug        text not null unique,
  type        text not null check (type in ('dress', 'jewelry')),
  description text,
  created_at  timestamptz not null default now()
);

-- Festivals / occasions
create table public.occasions (
  id         bigint generated always as identity primary key,
  name       text not null unique,
  slug       text not null unique,
  created_at timestamptz not null default now()
);

-- One profile row for every registered user (linked to Supabase Auth)
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null default '',
  phone      text,
  role       text not null default 'customer' check (role in ('customer', 'admin')),
  province   text,
  district   text,
  city       text,
  ward       text,
  address    text,
  created_at timestamptz not null default now()
);

-- Products = traditional dresses + matching jewelry
create table public.products (
  id                  bigint generated always as identity primary key,
  name                text not null,
  description         text not null default '',
  cultural_background text not null default '',
  price               numeric(10, 2) not null check (price >= 0),
  stock               integer not null default 0 check (stock >= 0),
  image_url           text not null default '',
  culture_id          bigint references public.cultures (id) on delete restrict,
  category_id         bigint references public.categories (id) on delete restrict,
  occasion_id         bigint references public.occasions (id) on delete set null,
  is_featured         boolean not null default false,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- "Complete Look": which jewelry goes with which dress
create table public.product_matches (
  dress_id   bigint not null references public.products (id) on delete cascade,
  jewelry_id bigint not null references public.products (id) on delete cascade,
  primary key (dress_id, jewelry_id),
  check (dress_id <> jewelry_id)
);

create sequence public.order_code_seq start 1;

-- Orders (Cash on Delivery)
create table public.orders (
  id             bigint generated always as identity primary key,
  order_code     text not null unique default (
                   'HP-' || to_char(now(), 'YYYY') || '-' ||
                   lpad(nextval('public.order_code_seq')::text, 4, '0')
                 ),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  full_name      text not null,
  phone          text not null,
  province       text not null default '',
  district       text not null default '',
  city           text not null default '',
  ward           text not null default '',
  address        text not null,
  notes          text not null default '',
  payment_method text not null default 'Cash on Delivery',
  subtotal       numeric(10, 2) not null default 0,
  delivery_fee   numeric(10, 2) not null default 0,
  total          numeric(10, 2) not null default 0,
  status         text not null default 'Pending'
                 check (status in ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Items inside an order (price + name saved as a snapshot)
create table public.order_items (
  id            bigint generated always as identity primary key,
  order_id      bigint not null references public.orders (id) on delete cascade,
  product_id    bigint references public.products (id) on delete set null,
  product_name  text not null,
  price         numeric(10, 2) not null,
  quantity      integer not null check (quantity > 0),
  measurements  text,
  line_total    numeric(10, 2) not null,
  created_at    timestamptz not null default now()
);

create index on public.products (culture_id);
create index on public.products (category_id);
create index on public.products (occasion_id);
create index on public.product_matches (jewelry_id);
create index on public.orders (user_id);
create index on public.order_items (order_id);

-- ============================================================
--  2. HELPER FUNCTIONS + TRIGGERS
-- ============================================================

-- Is the logged-in user an admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- When someone signs up, automatically create their profile row.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Customers can edit their own profile, but they cannot make themselves admin.
-- (When auth.uid() is null the change comes from the service role / SQL editor, which is allowed.)
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only an admin can change user roles.';
  end if;
  return new;
end;
$$;

create trigger protect_profile_role
before update on public.profiles
for each row execute function public.protect_profile_role();

-- If an order becomes Cancelled, put its items back into stock.
create or replace function public.restock_cancelled_order()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item record;
begin
  if new.status = 'Cancelled' and old.status <> 'Cancelled' then
    for v_item in select product_id, quantity from public.order_items where order_id = new.id loop
      if v_item.product_id is not null then
        update public.products
          set stock = stock + v_item.quantity, updated_at = now()
          where id = v_item.product_id;
      end if;
    end loop;
  end if;
  return new;
end;
$$;

create trigger restock_cancelled_order
after update on public.orders
for each row execute function public.restock_cancelled_order();

-- ============================================================
--  3. ROW LEVEL SECURITY (who can read / write what)
-- ============================================================
alter table public.profiles        enable row level security;
alter table public.cultures        enable row level security;
alter table public.categories      enable row level security;
alter table public.occasions       enable row level security;
alter table public.products        enable row level security;
alter table public.product_matches enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;

-- ---- profiles ----
create policy "profiles: read own or admin"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

create policy "profiles: update own or admin"
  on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy "profiles: insert own"
  on public.profiles for insert
  with check (id = auth.uid());

-- ---- cultures / categories / occasions (everyone reads, admin writes) ----
create policy "cultures: public read"   on public.cultures   for select using (true);
create policy "cultures: admin write"   on public.cultures   for all using (public.is_admin()) with check (public.is_admin());

create policy "categories: public read" on public.categories for select using (true);
create policy "categories: admin write" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "occasions: public read"  on public.occasions  for select using (true);
create policy "occasions: admin write"  on public.occasions  for all using (public.is_admin()) with check (public.is_admin());

-- ---- products ----
create policy "products: active are public, admin sees all"
  on public.products for select
  using (is_active = true or public.is_admin());

create policy "products: admin insert" on public.products for insert with check (public.is_admin());
create policy "products: admin update" on public.products for update using (public.is_admin()) with check (public.is_admin());
create policy "products: admin delete" on public.products for delete using (public.is_admin());

-- ---- product_matches ----
create policy "matches: public read"  on public.product_matches for select using (true);
create policy "matches: admin write"  on public.product_matches for all using (public.is_admin()) with check (public.is_admin());

-- ---- orders ----
create policy "orders: customer sees own, admin sees all"
  on public.orders for select
  using (user_id = auth.uid() or public.is_admin());

create policy "orders: admin update"
  on public.orders for update
  using (public.is_admin()) with check (public.is_admin());

create policy "orders: admin delete"
  on public.orders for delete
  using (public.is_admin());

-- ---- order_items ----
create policy "order_items: read with the order"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (o.user_id = auth.uid() or public.is_admin())
    )
  );

create policy "order_items: admin write"
  on public.order_items for all
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================
--  4. BACKEND LOGIC (called from JavaScript with supabase.rpc)
-- ============================================================

-- Place an order with COD or a simulated online payment option.
-- The browser only sends product ids, quantities and measurement notes.
-- Prices, delivery fee and totals are calculated HERE so they cannot be faked.
drop function if exists public.place_order(jsonb, text, text, text, text, text, text, text, text);

create or replace function public.place_order(
  p_items     jsonb,      -- [{"product_id": 1, "quantity": 1, "measurements": "..."}]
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

  -- No duplicate products in one order
  if (select count(distinct (value ->> 'product_id')) from jsonb_array_elements(p_items))
     <> jsonb_array_length(p_items) then
    raise exception 'Each product should appear only once in an order.';
  end if;

  -- First pass: lock the products, check stock, calculate the subtotal
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_pid := (v_item ->> 'product_id')::bigint;
    v_qty := coalesce((v_item ->> 'quantity')::integer, 0);

    if v_qty <= 0 then
      raise exception 'Invalid quantity in your cart.';
    end if;

    if v_qty > 20 then
      raise exception 'You can order at most 20 pieces of each product.';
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

  -- Delivery: Rs. 150 inside Nepal, free for orders of Rs. 5,000 or more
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
  -- table alias "o" avoids confusion with the OUT parameter named order_code
  returning o.id, o.order_code into v_order_id, v_code;

  -- Second pass: save order items and reduce stock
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

-- Cancel a PENDING order (customer action). Stock is restored by the trigger above.
create or replace function public.cancel_order(p_order_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Please log in first.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if v_order.user_id <> auth.uid() then
    raise exception 'You can only cancel your own orders.';
  end if;

  if v_order.status <> 'Pending' then
    raise exception 'Only pending orders can be cancelled.';
  end if;

  update public.orders
    set status = 'Cancelled', updated_at = now()
    where id = p_order_id;
end;
$$;

-- Only logged-in users may call the two functions above
revoke all on function public.cancel_order(bigint) from public, anon;
revoke all on function public.place_order(jsonb, text, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.place_order(jsonb, text, text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.cancel_order(bigint) to authenticated;

notify pgrst, 'reload schema';
