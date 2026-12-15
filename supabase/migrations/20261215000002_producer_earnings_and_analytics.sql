-- =============================================================================
-- Santarossa Studios - Final Incremental Migration 002
-- Joint Partner Access, Producer Earnings (8/mo Personal Cap), Client Analytics,
-- Activity Tracking, Refund Status Support & Verified Payments
-- Safe for existing production databases: transactional & additive only.
-- =============================================================================

begin;

-- 1. ADDITIVE SCHEMA EXTENSIONS ------------------------------------------------

alter table public.profiles
  add column if not exists country text not null default '',
  add column if not exists last_active_at timestamptz;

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

-- Update orders.payment_status CHECK constraint to support 'refunded'
do $$
declare
  v_con text;
begin
  for v_con in
    select conname
    from pg_constraint
    where conrelid = 'public.orders'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%payment_status%'
  loop
    execute format('alter table public.orders drop constraint %I', v_con);
  end loop;

  alter table public.orders
    add constraint orders_payment_status_check
    check (payment_status in ('unpaid', 'pending', 'paid', 'monthly_plan', 'refunded'));
end $$;

-- 2. PARTNER AUTH HELPER & NULL-SAFE GUARD TRIGGERS ----------------------------

create or replace function public.is_authorized_partner()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(
    exists (
      select 1
      from public.profiles p
      join auth.users u on u.id = p.id
      where p.id = auth.uid()
        and p.role in ('admin', 'producer')
        and u.email_confirmed_at is not null
        and (u.banned_until is null or u.banned_until <= now())
    ),
    false
  );
$$;

-- Defense-in-depth trigger ensuring non-admins cannot alter roles or customer tiers
create or replace function public.guard_profile_client_role_integrity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_admin boolean := coalesce(
    (auth.uid() is null)
    or (coalesce(public.current_user_role(), '') = 'admin'),
    false
  );
begin
  if not coalesce(v_is_admin, false) then
    if new.role is distinct from old.role
       or new.customer_tier is distinct from old.customer_tier then
      raise exception 'Only administrators can modify user roles or customer tiers.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_analytics_access on public.profiles;
drop trigger if exists trg_profiles_guard_client_role_integrity on public.profiles;
create trigger trg_profiles_guard_client_role_integrity
before update on public.profiles
for each row execute function public.guard_profile_client_role_integrity();

create or replace function public.guard_order_source_and_completion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_privileged boolean := coalesce(
    (auth.uid() is null)
    or (coalesce(public.current_user_role(), '') = 'admin')
    or (coalesce(current_setting('app.trusted_order_rpc', true), '') = 'true'),
    false
  );
begin
  if tg_op = 'INSERT' then
    if coalesce(new.order_source, 'client') <> 'client'
       and not coalesce(v_is_privileged, false) then
      raise exception 'Only admins may create orders with a custom order_source.';
    end if;

    if new.status = 'completed'
       and not coalesce(v_is_privileged, false) then
      raise exception 'Only an admin or client delivery approval can mark an order as completed.';
    end if;

    if new.completed_at is not null
       and not coalesce(v_is_privileged, false) then
      raise exception 'Only an admin or client delivery approval can set completed_at.';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.order_source is distinct from old.order_source
       and not coalesce(v_is_privileged, false) then
      raise exception 'Only admins may change order_source.';
    end if;

    if new.status = 'completed'
       and old.status is distinct from 'completed'
       and not coalesce(v_is_privileged, false) then
      raise exception 'Only an admin or client delivery approval can mark an order as completed.';
    end if;

    if new.completed_at is distinct from old.completed_at
       and not coalesce(v_is_privileged, false) then
      raise exception 'Only an admin or client delivery approval can modify completed_at.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_orders_guard_order_source on public.orders;
drop trigger if exists trg_orders_guard_source_and_completion on public.orders;
create trigger trg_orders_guard_source_and_completion
before insert or update on public.orders
for each row execute function public.guard_order_source_and_completion();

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
  applied_rate_tier text not null default 'client' check (applied_rate_tier in ('client', 'gino_personal')),
  duration_seconds integer not null check (duration_seconds in (30, 45, 60)),
  rate_snapshot_usd numeric(10, 2) not null check (rate_snapshot_usd >= 0),
  earned_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.producer_earnings
  add column if not exists applied_rate_tier text not null default 'client';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'producer_earnings_applied_rate_tier_check'
      and conrelid = 'public.producer_earnings'::regclass
  ) then
    alter table public.producer_earnings
      add constraint producer_earnings_applied_rate_tier_check
      check (applied_rate_tier in ('client', 'gino_personal'));
  end if;
end $$;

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

create index if not exists idx_producer_earnings_tier_earned_at
  on public.producer_earnings (applied_rate_tier, earned_at desc);

create index if not exists idx_producer_payouts_producer_paid_at
  on public.producer_payouts (producer_id, paid_at desc);

create index if not exists idx_verified_payments_client_status
  on public.verified_payments (client_id, status);

-- 5. WORKFLOW FUNCTIONS & TRIGGERS ---------------------------------------------

create or replace function public.resolve_producer_rate_usd(
  p_rate_tier text,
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
      where order_source = coalesce(p_rate_tier, 'client')
        and duration_seconds = p_duration_seconds
        and is_active = true
      limit 1
    ),
    case
      when coalesce(p_rate_tier, 'client') = 'gino_personal' then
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
  v_earned_at timestamptz;
  v_month_start timestamptz;
  v_personal_count integer := 0;
  v_applied_tier text := 'client';
  v_rate numeric(10, 2);
  v_is_authorized boolean := coalesce(
    (auth.uid() is null)
    or (coalesce(public.current_user_role(), '') = 'admin')
    or (coalesce(current_setting('app.trusted_order_rpc', true), '') = 'true'),
    false
  );
  v_is_producer boolean := false;
begin
  if new.status = 'completed' and new.assigned_producer_id is not null then
    if not coalesce(v_is_authorized, false) then
      raise exception 'Unauthorized completion action cannot generate producer earnings.';
    end if;

    v_is_producer := coalesce(
      (
        select exists (
          select 1
          from public.profiles p
          where p.id = new.assigned_producer_id
            and p.role = 'producer'
        )
      ),
      false
    );

    if not coalesce(v_is_producer, false) then
      return new;
    end if;

    v_earned_at := coalesce(new.completed_at, now());
    v_month_start := date_trunc('month', v_earned_at at time zone 'UTC');

    -- Enforce Gino's personal discounted rate limit of 8 videos per UTC calendar month
    if coalesce(new.order_source, 'client') = 'gino_personal' then
      perform pg_advisory_xact_lock(
        hashtext('gino_personal_quota:' || to_char(v_month_start, 'YYYY-MM'))
      );

      select count(*)
      into v_personal_count
      from public.producer_earnings pe
      where pe.applied_rate_tier = 'gino_personal'
        and date_trunc('month', pe.earned_at at time zone 'UTC') = v_month_start
        and pe.order_id <> new.id;

      if coalesce(v_personal_count, 0) < 8 then
        v_applied_tier := 'gino_personal';
      else
        v_applied_tier := 'client';
      end if;
    else
      v_applied_tier := 'client';
    end if;

    v_rate := public.resolve_producer_rate_usd(v_applied_tier, new.duration_seconds);

    insert into public.producer_earnings (
      order_id,
      producer_id,
      order_number,
      project_name,
      order_source,
      applied_rate_tier,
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
      v_applied_tier,
      new.duration_seconds,
      v_rate,
      v_earned_at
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
  elsif new.payment_status in ('unpaid', 'pending') then
    delete from public.verified_payments
     where order_id = new.id
       and payment_provider = 'admin_verified';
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
  v_role text := coalesce(public.current_user_role(), '');
  v_is_partner boolean := coalesce(public.is_authorized_partner(), false);
  v_row public.producer_payouts;
begin
  if v_uid is null or not coalesce(v_is_partner, false) then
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

  if coalesce(v_role, '') <> 'admin' and v_row.producer_id <> v_uid then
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

drop function if exists public.is_approved_analytics_staff();
revoke all on function public.is_authorized_partner() from public, anon;
revoke all on function public.resolve_producer_rate_usd(text, integer) from public, anon, authenticated;
revoke all on function public.confirm_producer_payout(uuid, text, text) from public, anon;
revoke all on function public.touch_user_activity(text) from public, anon;

grant execute on function public.is_authorized_partner() to authenticated;
grant execute on function public.confirm_producer_payout(uuid, text, text) to authenticated;
grant execute on function public.touch_user_activity(text) to authenticated;

alter table public.producer_rate_cards enable row level security;
alter table public.producer_earnings enable row level security;
alter table public.producer_payouts enable row level security;
alter table public.verified_payments enable row level security;

-- Rate cards: permanent partner read access; admin manage. Clients get 0 rows.
drop policy if exists producer_rate_cards_staff_select on public.producer_rate_cards;
drop policy if exists producer_rate_cards_partner_select on public.producer_rate_cards;
create policy producer_rate_cards_partner_select
on public.producer_rate_cards
for select
to authenticated
using (coalesce(public.is_authorized_partner(), false));

drop policy if exists producer_rate_cards_admin_all on public.producer_rate_cards;
create policy producer_rate_cards_admin_all
on public.producer_rate_cards
for all
to authenticated
using (coalesce(public.current_user_role(), '') = 'admin')
with check (coalesce(public.current_user_role(), '') = 'admin');

-- Producer earnings: admin sees all; producer sees own rows only. Clients get 0 rows.
drop policy if exists producer_earnings_select on public.producer_earnings;
create policy producer_earnings_select
on public.producer_earnings
for select
to authenticated
using (
  coalesce(public.is_authorized_partner(), false)
  and (
    coalesce(public.current_user_role(), '') = 'admin'
    or producer_id = auth.uid()
  )
);

-- Producer payouts: admin manages all; producer sees own payouts (updates via RPC only).
drop policy if exists producer_payouts_select on public.producer_payouts;
create policy producer_payouts_select
on public.producer_payouts
for select
to authenticated
using (
  coalesce(public.is_authorized_partner(), false)
  and (
    coalesce(public.current_user_role(), '') = 'admin'
    or producer_id = auth.uid()
  )
);

drop policy if exists producer_payouts_admin_all on public.producer_payouts;
create policy producer_payouts_admin_all
on public.producer_payouts
for all
to authenticated
using (coalesce(public.current_user_role(), '') = 'admin')
with check (coalesce(public.current_user_role(), '') = 'admin');

-- Verified payments: admin manages all; partners read transparently; clients see own only.
drop policy if exists verified_payments_select on public.verified_payments;
create policy verified_payments_select
on public.verified_payments
for select
to authenticated
using (
  coalesce(public.is_authorized_partner(), false)
  or client_id = auth.uid()
);

drop policy if exists verified_payments_admin_all on public.verified_payments;
create policy verified_payments_admin_all
on public.verified_payments
for all
to authenticated
using (coalesce(public.current_user_role(), '') = 'admin')
with check (coalesce(public.current_user_role(), '') = 'admin');

-- Partner transparency policies for client analytics & order visibility
drop policy if exists profiles_approved_analytics_select_policy on public.profiles;
drop policy if exists profiles_partner_select_policy on public.profiles;
create policy profiles_partner_select_policy
on public.profiles
for select
to authenticated
using (coalesce(public.is_authorized_partner(), false));

drop policy if exists orders_approved_analytics_select_policy on public.orders;
drop policy if exists orders_partner_select_policy on public.orders;
create policy orders_partner_select_policy
on public.orders
for select
to authenticated
using (coalesce(public.is_authorized_partner(), false));

-- 7. SAFE BACKFILLS (PRESERVES ALL EXISTING USERS, ROLES & RECORDS) ------------

-- Idempotently backfill earnings respecting the 8-video/month Gino personal cap
with ranked_orders as (
  select
    o.id as order_id,
    o.assigned_producer_id as producer_id,
    o.order_number,
    o.project_name,
    coalesce(o.order_source, 'client') as order_source,
    o.duration_seconds,
    coalesce(o.completed_at, o.updated_at, o.created_at) as earned_at,
    row_number() over (
      partition by
        coalesce(o.order_source, 'client'),
        date_trunc('month', coalesce(o.completed_at, o.updated_at, o.created_at) at time zone 'UTC')
      order by coalesce(o.completed_at, o.updated_at, o.created_at) asc, o.id asc
    ) as monthly_source_rank
  from public.orders o
  join public.profiles p on p.id = o.assigned_producer_id
  where o.status = 'completed'
    and o.assigned_producer_id is not null
    and p.role = 'producer'
),
resolved_orders as (
  select
    r.order_id,
    r.producer_id,
    r.order_number,
    r.project_name,
    r.order_source,
    case
      when r.order_source = 'gino_personal' and r.monthly_source_rank <= 8 then 'gino_personal'
      else 'client'
    end as applied_rate_tier,
    r.duration_seconds,
    r.earned_at
  from ranked_orders r
)
insert into public.producer_earnings (
  order_id,
  producer_id,
  order_number,
  project_name,
  order_source,
  applied_rate_tier,
  duration_seconds,
  rate_snapshot_usd,
  earned_at
)
select
  ro.order_id,
  ro.producer_id,
  ro.order_number,
  ro.project_name,
  ro.order_source,
  ro.applied_rate_tier,
  ro.duration_seconds,
  public.resolve_producer_rate_usd(ro.applied_rate_tier, ro.duration_seconds),
  ro.earned_at
from resolved_orders ro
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

commit;
