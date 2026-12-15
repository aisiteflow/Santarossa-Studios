-- =============================================================================
-- Santarossa Studios - Incremental Migration 002
-- Producer Earnings, Client Analytics, Activity Tracking & Verified Payments
-- Safe for existing production databases: additive only, preserves all data.
-- =============================================================================

-- 1. ADDITIVE SCHEMA EXTENSIONS ------------------------------------------------

alter table public.profiles
  add column if not exists country text not null default '',
  add column if not exists last_active_at timestamptz,
  add column if not exists analytics_access_approved boolean not null default false;

alter table public.orders
  add column if not exists order_source text not null default 'client';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'orders_order_source_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_order_source_check
      check (order_source in ('client', 'gino_personal'));
  end if;
end $$;

-- 2. NON-DESTRUCTIVE GUARD TRIGGERS FOR NEW COLUMNS ----------------------------

create or replace function public.guard_profile_analytics_access()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.analytics_access_approved is distinct from old.analytics_access_approved then
    if auth.uid() is not null and public.current_user_role() <> 'admin' then
      raise exception 'Only admins may modify analytics_access_approved.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_analytics_access on public.profiles;
create trigger trg_profiles_guard_analytics_access
before update on public.profiles
for each row execute function public.guard_profile_analytics_access();

create or replace function public.guard_order_source()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.order_source, 'client') <> 'client'
       and auth.uid() is not null
       and public.current_user_role() <> 'admin'
       and current_setting('app.trusted_order_rpc', true) is distinct from 'true' then
      raise exception 'Only admins may create orders with a custom order_source.';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.order_source is distinct from old.order_source
       and auth.uid() is not null
       and public.current_user_role() <> 'admin'
       and current_setting('app.trusted_order_rpc', true) is distinct from 'true' then
      raise exception 'Only admins may change order_source.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_guard_order_source on public.orders;
create trigger trg_orders_guard_order_source
before insert or update on public.orders
for each row execute function public.guard_order_source();

-- 3. PRODUCER RATE CARDS, EARNINGS, PAYOUTS & VERIFIED PAYMENTS ----------------

create table if not exists public.producer_rate_cards (
  id uuid primary key default gen_random_uuid(),
  order_source text not null check (order_source in ('client', 'gino_personal')),
  duration_seconds integer not null check (duration_seconds in (30, 45, 60)),
  producer_rate_usd numeric(10, 2) not null check (producer_rate_usd >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (order_source, duration_seconds)
);

insert into public.producer_rate_cards (order_source, duration_seconds, producer_rate_usd)
values
  ('client', 30, 43.00),
  ('client', 45, 57.00),
  ('client', 60, 69.00),
  ('gino_personal', 30, 33.00),
  ('gino_personal', 45, 42.00),
  ('gino_personal', 60, 59.00)
on conflict (order_source, duration_seconds) do nothing;

create table if not exists public.producer_earnings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  producer_id uuid not null references public.profiles(id) on delete cascade,
  order_number text not null,
  project_name text not null,
  order_source text not null check (order_source in ('client', 'gino_personal')),
  duration_seconds integer not null check (duration_seconds in (30, 45, 60)),
  rate_snapshot_usd numeric(10, 2) not null check (rate_snapshot_usd >= 0),
  earned_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.producer_payouts (
  id uuid primary key default gen_random_uuid(),
  producer_id uuid not null references public.profiles(id) on delete cascade,
  recorded_by uuid references public.profiles(id) on delete set null,
  amount_usd numeric(10, 2) not null check (amount_usd > 0),
  payment_method text not null default 'Bank Transfer',
  reference_note text not null default '',
  paid_at timestamptz not null default now(),
  status text not null default 'sent' check (status in ('sent', 'confirmed', 'disputed')),
  producer_confirmed_at timestamptz,
  producer_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.verified_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  amount_usd numeric(10, 2) not null check (amount_usd >= 0),
  payment_provider text not null default 'manual_invoice',
  external_reference text not null default '',
  status text not null default 'verified' check (status in ('verified', 'refunded')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. INDEXES FOR FAST ANALYTICS & EARNINGS QUERIES -----------------------------

create index if not exists idx_profiles_role_created_at
  on public.profiles (role, created_at desc);

create index if not exists idx_profiles_last_active_at
  on public.profiles (last_active_at desc nulls last);

create index if not exists idx_profiles_country
  on public.profiles (country);

create index if not exists idx_orders_order_source_status
  on public.orders (order_source, status);

create index if not exists idx_producer_earnings_producer_earned_at
  on public.producer_earnings (producer_id, earned_at desc);

create index if not exists idx_producer_payouts_producer_paid_at
  on public.producer_payouts (producer_id, paid_at desc);

create index if not exists idx_verified_payments_client_status
  on public.verified_payments (client_id, status);

-- 5. SECURITY & WORKFLOW FUNCTIONS ---------------------------------------------

create or replace function public.is_approved_analytics_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and (
        role = 'admin'
        or (role = 'producer' and analytics_access_approved = true)
      )
  );
$$;

create or replace function public.resolve_producer_rate_usd(
  p_order_source text,
  p_duration_seconds integer
)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select producer_rate_usd
      from public.producer_rate_cards
      where order_source = coalesce(p_order_source, 'client')
        and duration_seconds = p_duration_seconds
        and is_active = true
      limit 1
    ),
    case
      when coalesce(p_order_source, 'client') = 'gino_personal' then
        case p_duration_seconds
          when 30 then 33.00
          when 45 then 42.00
          else 59.00
        end
      else
        case p_duration_seconds
          when 30 then 43.00
          when 45 then 57.00
          else 69.00
        end
    end
  );
$$;

create or replace function public.record_producer_earning_on_completion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rate numeric(10, 2);
begin
  if new.status = 'completed' and new.assigned_producer_id is not null then
    v_rate := public.resolve_producer_rate_usd(new.order_source, new.duration_seconds);

    insert into public.producer_earnings (
      order_id,
      producer_id,
      order_number,
      project_name,
      order_source,
      duration_seconds,
      rate_snapshot_usd,
      earned_at
    )
    values (
      new.id,
      new.assigned_producer_id,
      new.order_number,
      new.project_name,
      coalesce(new.order_source, 'client'),
      new.duration_seconds,
      v_rate,
      coalesce(new.completed_at, now())
    )
    on conflict (order_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_orders_record_producer_earning on public.orders;
create trigger trg_orders_record_producer_earning
after insert or update of status, assigned_producer_id on public.orders
for each row execute function public.record_producer_earning_on_completion();

create or replace function public.sync_verified_payment_on_order_paid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.payment_status = 'paid' then
    insert into public.verified_payments (
      order_id,
      client_id,
      amount_usd,
      payment_provider,
      status,
      verified_at
    )
    values (
      new.id,
      new.client_id,
      new.price_usd,
      'admin_verified',
      'verified',
      coalesce(new.updated_at, now())
    )
    on conflict (order_id) do update
      set amount_usd = excluded.amount_usd,
          status = 'verified',
          updated_at = now();
  elsif new.payment_status = 'refunded' then
    update public.verified_payments
       set status = 'refunded',
           updated_at = now()
     where order_id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_orders_sync_verified_payment on public.orders;
create trigger trg_orders_sync_verified_payment
after insert or update of payment_status on public.orders
for each row execute function public.sync_verified_payment_on_order_paid();

create or replace function public.confirm_producer_payout(
  p_payout_id uuid,
  p_status text default 'confirmed',
  p_note text default ''
)
returns public.producer_payouts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_row public.producer_payouts;
begin
  if v_uid is null or v_role not in ('producer', 'admin') then
    raise exception 'Unauthorized.';
  end if;

  if p_status not in ('confirmed', 'disputed') then
    raise exception 'Invalid confirmation status.';
  end if;

  select * into v_row
  from public.producer_payouts
  where id = p_payout_id;

  if not found then
    raise exception 'Payout record not found.';
  end if;

  if v_role <> 'admin' and v_row.producer_id <> v_uid then
    raise exception 'You can only confirm your own payouts.';
  end if;

  update public.producer_payouts
     set status = p_status,
         producer_confirmed_at = case when p_status = 'confirmed' then now() else null end,
         producer_note = case when length(trim(coalesce(p_note, ''))) > 0 then trim(p_note) else producer_note end,
         updated_at = now()
   where id = p_payout_id
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.touch_user_activity(
  p_country text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return;
  end if;

  update public.profiles
     set last_active_at = now(),
         country = case
           when coalesce(trim(p_country), '') <> '' and coalesce(trim(country), '') = ''
             then trim(p_country)
           else country
         end
   where id = v_uid;
end;
$$;

-- 6. LEAST-PRIVILEGE GRANTS & ROW LEVEL SECURITY -------------------------------

revoke all on public.producer_rate_cards from public, anon, authenticated;
revoke all on public.producer_earnings from public, anon, authenticated;
revoke all on public.producer_payouts from public, anon, authenticated;
revoke all on public.verified_payments from public, anon, authenticated;

grant select, insert, update, delete on public.producer_rate_cards to authenticated;
grant select on public.producer_earnings to authenticated;
grant select, insert, update, delete on public.producer_payouts to authenticated;
grant select, insert, update, delete on public.verified_payments to authenticated;

revoke all on function public.is_approved_analytics_staff() from public, anon;
revoke all on function public.resolve_producer_rate_usd(text, integer) from public, anon, authenticated;
revoke all on function public.confirm_producer_payout(uuid, text, text) from public, anon;
revoke all on function public.touch_user_activity(text) from public, anon;

grant execute on function public.is_approved_analytics_staff() to authenticated;
grant execute on function public.confirm_producer_payout(uuid, text, text) to authenticated;
grant execute on function public.touch_user_activity(text) to authenticated;

alter table public.producer_rate_cards enable row level security;
alter table public.producer_earnings enable row level security;
alter table public.producer_payouts enable row level security;
alter table public.verified_payments enable row level security;

-- Rate cards: staff read only; admin manage. Never exposed to clients.
drop policy if exists producer_rate_cards_staff_select on public.producer_rate_cards;
create policy producer_rate_cards_staff_select
on public.producer_rate_cards
for select
to authenticated
using (public.current_user_role() in ('producer', 'admin'));

drop policy if exists producer_rate_cards_admin_all on public.producer_rate_cards;
create policy producer_rate_cards_admin_all
on public.producer_rate_cards
for all
to authenticated
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- Producer earnings: admin sees all; producer sees own rows only. Never exposed to clients.
drop policy if exists producer_earnings_select on public.producer_earnings;
create policy producer_earnings_select
on public.producer_earnings
for select
to authenticated
using (
  public.current_user_role() = 'admin'
  or (public.current_user_role() = 'producer' and producer_id = auth.uid())
);

-- Producer payouts: admin manages all; producer sees own payouts (updates via RPC only).
drop policy if exists producer_payouts_select on public.producer_payouts;
create policy producer_payouts_select
on public.producer_payouts
for select
to authenticated
using (
  public.current_user_role() = 'admin'
  or (public.current_user_role() = 'producer' and producer_id = auth.uid())
);

drop policy if exists producer_payouts_admin_all on public.producer_payouts;
create policy producer_payouts_admin_all
on public.producer_payouts
for all
to authenticated
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- Verified payments: admin manages all; approved analytics staff can read; client sees own only.
drop policy if exists verified_payments_select on public.verified_payments;
create policy verified_payments_select
on public.verified_payments
for select
to authenticated
using (
  public.is_approved_analytics_staff()
  or client_id = auth.uid()
);

drop policy if exists verified_payments_admin_all on public.verified_payments;
create policy verified_payments_admin_all
on public.verified_payments
for all
to authenticated
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

-- Additive RLS policies so approved analytics producers can view client profiles & orders
drop policy if exists profiles_approved_analytics_select_policy on public.profiles;
create policy profiles_approved_analytics_select_policy
on public.profiles
for select
to authenticated
using (public.is_approved_analytics_staff());

drop policy if exists orders_approved_analytics_select_policy on public.orders;
create policy orders_approved_analytics_select_policy
on public.orders
for select
to authenticated
using (public.is_approved_analytics_staff());

-- 7. SAFE BACKFILLS & PRODUCER APPROVAL ---------------------------------------

-- Approve verified producer account (aisiteflow@gmail.com) and admins for analytics access
update public.profiles
   set analytics_access_approved = true
 where lower(email) = 'aisiteflow@gmail.com'
    or role = 'admin';

-- Idempotently backfill earnings for any already-completed assigned orders
insert into public.producer_earnings (
  order_id,
  producer_id,
  order_number,
  project_name,
  order_source,
  duration_seconds,
  rate_snapshot_usd,
  earned_at
)
select
  o.id,
  o.assigned_producer_id,
  o.order_number,
  o.project_name,
  coalesce(o.order_source, 'client'),
  o.duration_seconds,
  public.resolve_producer_rate_usd(o.order_source, o.duration_seconds),
  coalesce(o.completed_at, o.updated_at, o.created_at)
from public.orders o
where o.status = 'completed'
  and o.assigned_producer_id is not null
on conflict (order_id) do nothing;

-- Idempotently backfill verified payments for any already-paid or refunded orders
insert into public.verified_payments (
  order_id,
  client_id,
  amount_usd,
  payment_provider,
  status,
  verified_at
)
select
  o.id,
  o.client_id,
  o.price_usd,
  'admin_verified',
  case when o.payment_status = 'refunded' then 'refunded' else 'verified' end,
  coalesce(o.updated_at, o.created_at)
from public.orders o
where o.payment_status in ('paid', 'refunded')
on conflict (order_id) do nothing;

-- 8. REALTIME PUBLICATION ------------------------------------------------------

do $$
declare
  v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array[
      'profiles',
      'orders',
      'verified_payments',
      'producer_earnings',
      'producer_payouts'
    ] loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = v_table
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      end if;
    end loop;
  end if;
end $$;
