-- Supabase schema for Soft Window Calculator SaaS
-- 1) Open Supabase SQL Editor
-- 2) Paste and run this file

create extension if not exists pgcrypto;

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  company_name text not null,
  domain text,
  status text not null default 'trial' check (status in ('trial','active','past_due','blocked','cancelled')),
  plan text not null default 'start' check (plan in ('start','business','pro')),
  paid_until timestamptz,
  price_per_m2 numeric not null default 1800,
  edging_price_per_m numeric not null default 80,
  zipper_price_per_m numeric not null default 120,
  install_price_per_m2 numeric not null default 300,
  telegram_bot_token text,
  telegram_chat_id text,
  logo_url text,
  payment_link text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  customer_name text,
  customer_phone text,
  customer_messenger text,
  windows_data jsonb not null default '[]'::jsonb,
  total_price numeric not null default 0,
  source_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  provider text not null default 'manual',
  provider_payment_id text,
  amount numeric not null default 0,
  status text not null default 'paid',
  period_days integer not null default 30,
  paid_at timestamptz not null default now(),
  raw_payload jsonb
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists clients_touch_updated_at on public.clients;
create trigger clients_touch_updated_at
before update on public.clients
for each row execute function public.touch_updated_at();

-- Example client. Change values after running.
insert into public.clients (slug, company_name, status, plan, paid_until, price_per_m2, domain, payment_link)
values ('demo', 'Демо мягкие окна', 'active', 'business', now() + interval '14 days', 1800, null, 'https://your-payment-link.example')
on conflict (slug) do nothing;
