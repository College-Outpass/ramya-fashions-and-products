-- Run this SQL once inside your Supabase SQL Editor (https://supabase.com)
-- to enable cloud-synced Orders, Live Stock, and Analytics across all devices.

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text unique not null,
  razorpay_payment_id text,
  razorpay_order_id text,
  customer_name text not null,
  customer_phone text not null,
  customer_email text default '',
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

-- Grant API role permissions (required when "Grant API access to new tables automatically" is off)
grant all on table public.orders to service_role;
grant all on table public.analytics_events to service_role;
grant all on table public.stock_overrides to service_role;

grant select, insert, update on table public.orders to anon, authenticated;
grant select, insert, delete on table public.analytics_events to anon, authenticated;
grant select, insert, update on table public.stock_overrides to anon, authenticated;

-- Explicit RLS policies so API reads/writes succeed safely
drop policy if exists "allow_all_orders" on public.orders;
create policy "allow_all_orders" on public.orders for all using (true) with check (true);

drop policy if exists "allow_all_analytics" on public.analytics_events;
create policy "allow_all_analytics" on public.analytics_events for all using (true) with check (true);

drop policy if exists "allow_all_stock" on public.stock_overrides;
create policy "allow_all_stock" on public.stock_overrides for all using (true) with check (true);

-- Safe migration if public.orders already existed before email receipts were added
alter table public.orders add column if not exists customer_email text default '';

-- Cloud-synced Admin P&L / GST / HSN settings (service_role only — zero public access)
create table if not exists public.admin_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.admin_settings enable row level security;
revoke all on table public.admin_settings from anon, authenticated;
grant all on table public.admin_settings to service_role;

drop policy if exists "allow_service_admin_settings" on public.admin_settings;
create policy "allow_service_admin_settings" on public.admin_settings
  for all to service_role using (true) with check (true);

-- Customer Reviews with optional photo upload (compressed data URL)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  city text default '',
  collection_name text default '',
  rating integer not null default 5 check (rating >= 1 and rating <= 5),
  comment text not null,
  photo_data text default '',
  approved boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_created on public.reviews (created_at desc);

alter table public.reviews enable row level security;
grant all on table public.reviews to service_role;
grant select, insert on table public.reviews to anon, authenticated;

drop policy if exists "allow_all_reviews" on public.reviews;
create policy "allow_all_reviews" on public.reviews for all using (true) with check (true);

-- Checkout Leads: customers who entered delivery address & clicked Pay Now (service_role only — zero public access)
create table if not exists public.checkout_leads (
  id uuid primary key default gen_random_uuid(),
  order_ref text unique not null,
  razorpay_order_id text default '',
  customer_name text not null,
  customer_phone text not null,
  customer_email text default '',
  address text not null,
  city text not null,
  state text not null,
  pincode text not null,
  items jsonb not null default '[]'::jsonb,
  subtotal integer not null default 0,
  shipping integer not null default 0,
  total integer not null default 0,
  status text not null default 'ready_to_pay', -- ready_to_pay | razorpay_opened | dismissed | failed | paid
  failure_reason text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_checkout_leads_updated on public.checkout_leads (updated_at desc);
create index if not exists idx_checkout_leads_status on public.checkout_leads (status);

alter table public.checkout_leads enable row level security;
revoke all on table public.checkout_leads from anon, authenticated;
grant all on table public.checkout_leads to service_role;

drop policy if exists "allow_service_checkout_leads" on public.checkout_leads;
create policy "allow_service_checkout_leads" on public.checkout_leads
  for all to service_role using (true) with check (true);
