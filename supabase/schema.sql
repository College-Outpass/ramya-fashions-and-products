-- Run this SQL once inside your Supabase SQL Editor (https://supabase.com)
-- to enable cloud-synced Orders, Live Stock, and Analytics across all devices.

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text unique not null,
  razorpay_payment_id text,
  razorpay_order_id text,
  customer_name text not null,
  customer_phone text not null,
  address text not null,
  city text not null,
  state text not null,
  pincode text not null,
  items jsonb not null,
  subtotal integer not null,
  shipping integer not null,
  total integer not null,
  status text not null default 'Confirmed', -- Confirmed | Packed | Dispatched | Delivered
  courier_name text default '',
  tracking_id text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_phone on public.orders (customer_phone);
create index if not exists idx_orders_ref on public.orders (order_ref);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null, -- page_view | product_view | add_to_cart | checkout_start | order_paid
  saree_code text,
  saree_name text,
  session_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_type on public.analytics_events (event_type);
create index if not exists idx_analytics_created on public.analytics_events (created_at desc);

create table if not exists public.stock_overrides (
  code text primary key,
  stock integer not null default 10,
  updated_at timestamptz not null default now()
);

alter table public.orders enable row level security;
alter table public.analytics_events enable row level security;
alter table public.stock_overrides enable row level security;
