-- =============================================================================
-- Santarossa Studios - Complete Final Incremental Migration 002
-- Compatible with Migration 001 | Transactional & Safely Repeatable
-- Roles: client / worker / exclusive producer (aisiteflow@gmail.com) / admin
-- Features: Partner Analytics, Producer Earnings (8/mo Gino Personal Cap),
--           Delegation Preservation, Payouts, Verified Payments, Deliverable
--           & File Validation, Post-Revision New Version Gate, Refunds,
--           Automatic Worker Delivery Notifications, Activity Tracking & RLS
-- =============================================================================

begin;

-- 1. ADDITIVE SCHEMA EXTENSIONS & CHECK CONSTRAINTS ---------------------------

alter table public.profiles
  add column if not exists country text not null default '',
  add column if not exists last_active_at timestamptz;

do $$
declare
  v_con text;
begin
  for v_con in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint %I', v_con);
  end loop;

  alter table public.profiles
    add constraint profiles_role_check
    check (role in ('client', 'admin', 'producer', 'worker'));
end $$;

alter table public.orders
  add column if not exists order_source text not null default 'client',
  add column if not exists assigned_worker_id uuid references public.profiles(id) on delete set null;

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

-- 2. NULL-SAFE SECURITY HELPERS (ZERO RLS RECURSION) ---------------------------

create or replace function public.safe_uuid(p_text text)
returns uuid
language plpgsql
immutable
as $$
begin
  if p_text is null or length(trim(p_text)) = 0 then
    return null;
  end if;
  return trim(p_text)::uuid;
exception
  when invalid_text_representation then
    return null;
end;
$$;

create or replace function public.get_exclusive_producer_id()
returns uuid
language sql
stable
security definer
set search_path = public, auth
as $$
  select p.id
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.role = 'producer'
    and lower(u.email) = 'aisiteflow@gmail.com'
    and u.email_confirmed_at is not null
    and (u.banned_until is null or u.banned_until <= now())
  order by p.created_at asc
  limit 1;
$$;

-- Permanent partner helper: admin OR exclusive verified producer (aisiteflow@gmail.com)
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
        and u.email_confirmed_at is not null
        and (u.banned_until is null or u.banned_until <= now())
        and (
          p.role = 'admin'
          or (p.role = 'producer' and lower(u.email) = 'aisiteflow@gmail.com')
        )
    ),
    false
  );
$$;

-- Strict worker order scope helper (verified worker assigned to exact non-cancelled order)
create or replace function public.is_assigned_worker_for_order(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(
    p_order_id is not null
    and exists (
      select 1
      from public.orders o
      join public.profiles p on p.id = auth.uid()
      join auth.users u on u.id = p.id
      where o.id = p_order_id
        and o.assigned_worker_id = auth.uid()
        and o.status <> 'cancelled'
        and p.role = 'worker'
        and u.email_confirmed_at is not null
        and (u.banned_until is null or u.banned_until <= now())
    ),
    false
  );
$$;

create or replace function public.is_order_client(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    p_order_id is not null
    and exists (
      select 1
      from public.orders o
      where o.id = p_order_id
        and o.client_id = auth.uid()
    ),
    false
  );
$$;

create or replace function public.has_valid_deliverable_since(
  p_order_id uuid,
  p_since timestamptz default null
)
returns boolean
language sql
stable
security definer
set search_path = public, storage
as $$
  select coalesce(
    p_order_id is not null
    and exists (
      select 1
      from public.order_deliverables d
      where d.order_id = p_order_id
        and (p_since is null or d.created_at > p_since)
        and (
          (
            d.delivery_type = 'upload'
            and coalesce(trim(d.storage_path), '') <> ''
            and exists (
              select 1
              from storage.objects so
              where so.bucket_id = 'order-deliverables'
                and so.name = d.storage_path
            )
          )
          or (
            d.delivery_type = 'drive_link'
            and coalesce(trim(d.external_url), '') ~* '^https://([a-z0-9-]+\.)+[a-z]{2,}(/[^\s]*)?$'
            and coalesce(trim(d.external_url), '') !~* '^https://(localhost|127\.0\.0\.1)([/:]|$)'
          )
        )
    ),
    false
  );
$$;

create or replace function public.has_valid_deliverable(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.has_valid_deliverable_since(p_order_id, null), false);
$$;

-- Enforces that if a revision was requested, at least one new valid deliverable was uploaded afterward
create or replace function public.has_deliverable_for_review(p_order_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_rev_created_at timestamptz;
begin
  if p_order_id is null then
    return false;
  end if;

  select r.created_at
  into v_rev_created_at
  from public.order_revisions r
  where r.order_id = p_order_id
  order by r.created_at desc
  limit 1;

  return coalesce(public.has_valid_deliverable_since(p_order_id, v_rev_created_at), false);
end;
$$;

-- 3. INTEGRITY & VALIDATION GUARD TRIGGERS -------------------------------------

create or replace function public.guard_profile_role_integrity()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_is_admin boolean := coalesce(
    (auth.uid() is null)
    or (coalesce(public.current_user_role(), '') = 'admin'),
    false
  );
  v_is_reserved_producer boolean := false;
begin
  if tg_op = 'UPDATE' and not coalesce(v_is_admin, false) then
    if new.role is distinct from old.role
       or new.customer_tier is distinct from old.customer_tier then
      raise exception 'Only administrators can modify user roles or customer tiers.';
    end if;
  end if;

  if new.role = 'producer' then
    v_is_reserved_producer := coalesce(
      (
        select exists (
          select 1
          from auth.users u
          where u.id = new.id
            and lower(u.email) = 'aisiteflow@gmail.com'
            and u.email_confirmed_at is not null
            and (u.banned_until is null or u.banned_until <= now())
        )
      ),
      false
    );

    if not coalesce(v_is_reserved_producer, false) then
      raise exception 'The producer role is exclusively reserved for the verified aisiteflow@gmail.com account.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_analytics_access on public.profiles;
drop trigger if exists trg_profiles_guard_client_role_integrity on public.profiles;
drop trigger if exists trg_profiles_guard_role_integrity on public.profiles;
create trigger trg_profiles_guard_role_integrity
before insert or update on public.profiles
for each row execute function public.guard_profile_role_integrity();

create or replace function public.validate_order_asset()
returns trigger
language plpgsql
security definer
set search_path = public, storage
as $$
begin
  if coalesce(trim(new.storage_path), '') = '' then
    raise exception 'Asset storage_path is required.';
  end if;

  if auth.uid() is not null then
    if not coalesce(
      (
        select exists (
          select 1
          from storage.objects so
          where so.bucket_id = 'client-assets'
            and so.name = new.storage_path
        )
      ),
      false
    ) then
      raise exception 'Asset file must be uploaded to private storage before registering.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_order_assets_validate on public.order_assets;
create trigger trg_order_assets_validate
before insert on public.order_assets
for each row execute function public.validate_order_asset();

create or replace function public.validate_order_deliverable()
returns trigger
language plpgsql
security definer
set search_path = public, storage
as $$
begin
  if new.delivery_type = 'upload' then
    new.storage_path := nullif(trim(coalesce(new.storage_path, '')), '');
    new.external_url := null;
    if new.storage_path is null then
      raise exception 'Uploaded deliverables require a valid storage_path.';
    end if;

    if auth.uid() is not null then
      if not coalesce(
        (
          select exists (
            select 1
            from storage.objects so
            where so.bucket_id = 'order-deliverables'
              and so.name = new.storage_path
          )
        ),
        false
      ) then
        raise exception 'Finished video file must exist in private storage before saving deliverable.';
      end if;
    end if;
  elsif new.delivery_type = 'drive_link' then
    new.external_url := nullif(trim(coalesce(new.external_url, '')), '');
    new.storage_path := null;
    if new.external_url is null
       or new.external_url !~* '^https://([a-z0-9-]+\.)+[a-z]{2,}(/[^\s]*)?$'
       or new.external_url ~* '^https://(localhost|127\.0\.0\.1)([/:]|$)' then
      raise exception 'External delivery link must be a valid public https:// URL.';
    end if;
  else
    raise exception 'Invalid deliverable type.';
  end if;

  if tg_op = 'INSERT' then
    new.created_at := clock_timestamp();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_order_deliverables_validate on public.order_deliverables;
create trigger trg_order_deliverables_validate
before insert or update on public.order_deliverables
for each row execute function public.validate_order_deliverable();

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
  v_is_partner boolean := coalesce(public.is_authorized_partner(), false);
  v_target_is_worker boolean := false;
  v_has_deliverable boolean := false;
begin
  if tg_op = 'INSERT' then
    if coalesce(new.order_source, 'client') <> 'client'
       and not coalesce(v_is_privileged, false) then
      raise exception 'Only admins may create orders with a custom order_source.';
    end if;

    if new.status in ('ready_for_review', 'completed') then
      if new.status = 'completed' and not coalesce(v_is_privileged, false) then
        raise exception 'Only an admin or client delivery approval can mark an order as completed.';
      end if;
      if auth.uid() is not null then
        raise exception 'New orders cannot be inserted directly as % without a valid deliverable.', new.status;
      end if;
    end if;

    if new.completed_at is not null
       and not coalesce(v_is_privileged, false) then
      raise exception 'Only an admin or client delivery approval can set completed_at.';
    end if;

    if new.assigned_worker_id is not null
       and not (coalesce(v_is_privileged, false) or coalesce(v_is_partner, false)) then
      raise exception 'Only authorized partners may assign a worker.';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.order_source is distinct from old.order_source
       and not coalesce(v_is_privileged, false) then
      raise exception 'Only admins may change order_source.';
    end if;

    if new.status = 'ready_for_review' and old.status is distinct from 'ready_for_review' then
      if auth.uid() is not null then
        v_has_deliverable := coalesce(public.has_deliverable_for_review(new.id), false);
        if not coalesce(v_has_deliverable, false) then
          raise exception 'Cannot mark order Ready for Review without a valid video uploaded for this stage (a new version is required after a revision request).';
        end if;
      end if;
    end if;

    if new.status = 'completed' and old.status is distinct from 'completed' then
      if not coalesce(v_is_privileged, false) then
        raise exception 'Only an admin or client delivery approval can mark an order as completed.';
      end if;

      if auth.uid() is not null then
        v_has_deliverable := coalesce(public.has_deliverable_for_review(new.id), false);
        if not coalesce(v_has_deliverable, false) then
          raise exception 'Cannot complete order without a valid delivered video (a new version is required after a revision request).';
        end if;
      end if;

      if new.completed_at is null then
        new.completed_at := now();
      end if;
    end if;

    if new.completed_at is distinct from old.completed_at
       and not coalesce(v_is_privileged, false) then
      raise exception 'Only an admin or client delivery approval can modify completed_at.';
    end if;

    if new.assigned_worker_id is distinct from old.assigned_worker_id
       and not (coalesce(v_is_privileged, false) or coalesce(v_is_partner, false)) then
      raise exception 'Only authorized partners may assign or reassign a worker.';
    end if;
  end if;

  if new.assigned_worker_id is not null then
    v_target_is_worker := coalesce(
      (
        select exists (
          select 1
          from public.profiles p
          where p.id = new.assigned_worker_id
            and p.role = 'worker'
        )
      ),
      false
    );

    if not coalesce(v_target_is_worker, false) then
      raise exception 'assigned_worker_id must reference a profile with role = worker.';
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

-- 4. PRODUCER RATE CARDS, EARNINGS, PAYOUTS & VERIFIED PAYMENTS ----------------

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

-- 5. INDEXES -------------------------------------------------------------------

create index if not exists idx_profiles_role_created_at
  on public.profiles (role, created_at desc);

create index if not exists idx_profiles_last_active_at
  on public.profiles (last_active_at desc nulls last);

create index if not exists idx_profiles_country
  on public.profiles (country);

create index if not exists idx_orders_order_source_status
  on public.orders (order_source, status);

create index if not exists idx_orders_assigned_worker_status
  on public.orders (assigned_worker_id, status);

create index if not exists idx_producer_earnings_producer_earned_at
  on public.producer_earnings (producer_id, earned_at desc);

create index if not exists idx_producer_earnings_tier_earned_at
  on public.producer_earnings (applied_rate_tier, earned_at desc);

create index if not exists idx_producer_payouts_producer_paid_at
  on public.producer_payouts (producer_id, paid_at desc);

create index if not exists idx_verified_payments_client_status
  on public.verified_payments (client_id, status);

-- 6. EARNINGS, PAYMENTS, ORDER WORKFLOW & SANITIZED WORKER RPCs ----------------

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

-- Preserves producer earnings even when delegated to workers; enforces 8/mo UTC personal cap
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
  v_producer_id uuid;
  v_is_authorized boolean := coalesce(
    (auth.uid() is null)
    or (coalesce(public.current_user_role(), '') = 'admin')
    or (coalesce(current_setting('app.trusted_order_rpc', true), '') = 'true'),
    false
  );
begin
  if new.status = 'completed'
     and (new.assigned_producer_id is not null or new.assigned_worker_id is not null) then
    if not coalesce(v_is_authorized, false) then
      raise exception 'Unauthorized completion action cannot generate producer earnings.';
    end if;

    if new.assigned_producer_id is not null then
      select p.id
      into v_producer_id
      from public.profiles p
      where p.id = new.assigned_producer_id
        and p.role = 'producer';
    end if;

    if v_producer_id is null and new.assigned_worker_id is not null then
      v_producer_id := public.get_exclusive_producer_id();
    end if;

    if v_producer_id is null then
      return new;
    end if;

    v_earned_at := coalesce(new.completed_at, now());
    v_month_start := date_trunc('month', v_earned_at at time zone 'UTC');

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
      v_producer_id,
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
after insert or update of status, assigned_producer_id, assigned_worker_id on public.orders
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

create or replace function public.guard_producer_payout_confirmation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status := 'sent';
    new.producer_confirmed_at := null;
    new.producer_note := '';
  elsif tg_op = 'UPDATE' then
    if coalesce(current_setting('app.trusted_payout_rpc', true), '') is distinct from 'true' then
      if new.status is distinct from old.status
         or new.producer_confirmed_at is distinct from old.producer_confirmed_at
         or new.producer_note is distinct from old.producer_note then
        raise exception 'Only the producer can confirm or dispute payout receipt via confirm_producer_payout.';
      end if;
    end if;
    new.updated_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_producer_payouts_guard_confirmation on public.producer_payouts;
create trigger trg_producer_payouts_guard_confirmation
before insert or update on public.producer_payouts
for each row execute function public.guard_producer_payout_confirmation();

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
  if v_uid is null
     or not coalesce(v_is_partner, false)
     or coalesce(v_role, '') <> 'producer' then
    raise exception 'Only the exclusive producer account can confirm or dispute payouts.';
  end if;

  if p_status not in ('confirmed', 'disputed') then
    raise exception 'Invalid confirmation status.';
  end if;

  select * into v_row
  from public.producer_payouts
  where id = p_payout_id
  for update;

  if not found then
    raise exception 'Payout record not found.';
  end if;

  if v_row.producer_id <> v_uid then
    raise exception 'You can only confirm your own payouts.';
  end if;

  perform set_config('app.trusted_payout_rpc', 'true', true);
  update public.producer_payouts
     set status = p_status,
         producer_confirmed_at = case when p_status = 'confirmed' then now() else null end,
         producer_note = case when length(trim(coalesce(p_note, ''))) > 0 then trim(p_note) else producer_note end,
         updated_at = now()
   where id = p_payout_id
  returning * into v_row;
  perform set_config('app.trusted_payout_rpc', '', true);

  return v_row;
end;
$$;

-- Hardened Migration 001 workflow RPCs (1-revision limit, new-version gate & notifications)
create or replace function public.request_single_revision(
  p_order_id uuid,
  p_feedback text,
  p_timestamp_code text default ''
)
returns public.order_revisions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_rev public.order_revisions;
  v_admin record;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;

  if length(trim(coalesce(p_feedback, ''))) < 3 then
    raise exception 'Please describe the revision you need.';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if v_order.client_id <> auth.uid() then
    raise exception 'Only the order owner can request a revision.';
  end if;

  if v_order.status <> 'ready_for_review' then
    raise exception 'Revisions can only be requested when the order is Ready for Review.';
  end if;

  if not coalesce(public.has_valid_deliverable(p_order_id), false) then
    raise exception 'No video preview is attached to this order yet.';
  end if;

  if v_order.revisions_used >= 1 then
    raise exception 'The included revision for this order has already been used.';
  end if;

  insert into public.order_revisions (order_id, client_id, feedback, timestamp_code)
  values (p_order_id, auth.uid(), trim(p_feedback), trim(coalesce(p_timestamp_code, '')))
  returning * into v_rev;

  perform set_config('app.trusted_order_rpc', 'true', true);
  update public.orders
  set status = 'revision_requested',
      revisions_used = 1,
      updated_at = now()
  where id = p_order_id;
  perform set_config('app.trusted_order_rpc', '', true);

  if v_order.assigned_producer_id is not null then
    insert into public.notifications (recipient_id, order_id, title, body)
    values (
      v_order.assigned_producer_id,
      p_order_id,
      'Revision requested',
      v_order.order_number || ': ' || left(trim(p_feedback), 120)
    );
  end if;

  if v_order.assigned_worker_id is not null
     and v_order.assigned_worker_id is distinct from v_order.assigned_producer_id then
    insert into public.notifications (recipient_id, order_id, title, body)
    values (
      v_order.assigned_worker_id,
      p_order_id,
      'Revision requested',
      v_order.order_number || ': ' || left(trim(p_feedback), 120)
    );
  end if;

  for v_admin in select id from public.profiles where role = 'admin' loop
    insert into public.notifications (recipient_id, order_id, title, body)
    values (
      v_admin.id,
      p_order_id,
      'Client revision submitted',
      v_order.order_number || ' (' || v_order.project_name || ') requested 1 revision.'
    );
  end loop;

  return v_rev;
end;
$$;

create or replace function public.approve_order_delivery(p_order_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_latest_id uuid;
  v_admin record;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if v_order.client_id <> auth.uid() then
    raise exception 'Only the order owner can approve delivery.';
  end if;

  if v_order.status <> 'ready_for_review' then
    raise exception 'Order must be Ready for Review before approval.';
  end if;

  if not coalesce(public.has_deliverable_for_review(p_order_id), false) then
    raise exception 'Cannot approve delivery until a valid video file or HTTPS link is uploaded for this stage.';
  end if;

  select id into v_latest_id
  from public.order_deliverables
  where order_id = p_order_id
  order by version_number desc, created_at desc
  limit 1;

  if v_latest_id is not null then
    update public.order_deliverables
    set is_final = true
    where id = v_latest_id;
  end if;

  perform set_config('app.trusted_order_rpc', 'true', true);
  update public.orders
  set status = 'completed',
      completed_at = now(),
      updated_at = now()
  where id = p_order_id
  returning * into v_order;
  perform set_config('app.trusted_order_rpc', '', true);

  if v_order.assigned_producer_id is not null then
    insert into public.notifications (recipient_id, order_id, title, body)
    values (
      v_order.assigned_producer_id,
      p_order_id,
      'Client approved final delivery',
      v_order.order_number || ' (' || v_order.project_name || ') is now completed.'
    );
  end if;

  if v_order.assigned_worker_id is not null
     and v_order.assigned_worker_id is distinct from v_order.assigned_producer_id then
    insert into public.notifications (recipient_id, order_id, title, body)
    values (
      v_order.assigned_worker_id,
      p_order_id,
      'Assigned order completed',
      v_order.order_number || ' (' || v_order.project_name || ') was approved and completed.'
    );
  end if;

  for v_admin in select id from public.profiles where role = 'admin' loop
    insert into public.notifications (recipient_id, order_id, title, body)
    values (
      v_admin.id,
      p_order_id,
      'Order completed',
      v_order.order_number || ' (' || v_order.project_name || ') was approved by client.'
    );
  end loop;

  return v_order;
end;
$$;

create or replace function public.notify_client_order_update(
  p_order_id uuid,
  p_title text,
  p_body text default ''
)
returns public.notifications
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_notif public.notifications;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;

  if not coalesce(public.is_authorized_partner(), false) then
    raise exception 'Only authorized partners may notify clients directly.';
  end if;

  select * into v_order from public.orders where id = p_order_id;
  if not found then
    raise exception 'Order not found.';
  end if;

  insert into public.notifications (recipient_id, order_id, title, body)
  values (
    v_order.client_id,
    p_order_id,
    coalesce(nullif(trim(p_title), ''), 'Order update'),
    trim(coalesce(p_body, ''))
  )
  returning * into v_notif;

  return v_notif;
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

-- Sanitized worker RPCs: zero access to pricing, payments, or client contact PII
create or replace function public.get_worker_orders()
returns table (
  id uuid,
  order_number text,
  project_name text,
  business_name text,
  category text,
  duration_seconds integer,
  format text,
  request_additional_formats boolean,
  language text,
  idea_description text,
  no_script_need_creation boolean,
  storyline_or_script text,
  creative_style text,
  music_option text,
  voiceover_option text,
  call_to_action text,
  special_instructions text,
  reference_link text,
  status text,
  revisions_used integer,
  created_at timestamptz,
  updated_at timestamptz,
  completed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_role text := coalesce(public.current_user_role(), '');
  v_is_partner boolean := coalesce(public.is_authorized_partner(), false);
  v_is_verified_worker boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  if coalesce(v_is_partner, false) then
    return query
    select
      o.id, o.order_number, o.project_name, o.business_name, o.category,
      o.duration_seconds, o.format, o.request_additional_formats, o.language,
      o.idea_description, o.no_script_need_creation, o.storyline_or_script,
      o.creative_style, o.music_option, o.voiceover_option, o.call_to_action,
      o.special_instructions, o.reference_link, o.status, o.revisions_used,
      o.created_at, o.updated_at, o.completed_at
    from public.orders o
    where o.assigned_worker_id is not null
      and o.status <> 'cancelled'
    order by o.updated_at desc;
    return;
  end if;

  v_is_verified_worker := coalesce(
    v_role = 'worker'
    and exists (
      select 1
      from auth.users u
      where u.id = v_uid
        and u.email_confirmed_at is not null
        and (u.banned_until is null or u.banned_until <= now())
    ),
    false
  );

  if not coalesce(v_is_verified_worker, false) then
    raise exception 'Unauthorized.';
  end if;

  return query
  select
    o.id, o.order_number, o.project_name, o.business_name, o.category,
    o.duration_seconds, o.format, o.request_additional_formats, o.language,
    o.idea_description, o.no_script_need_creation, o.storyline_or_script,
    o.creative_style, o.music_option, o.voiceover_option, o.call_to_action,
    o.special_instructions, o.reference_link, o.status, o.revisions_used,
    o.created_at, o.updated_at, o.completed_at
  from public.orders o
  where o.assigned_worker_id = v_uid
    and o.status <> 'cancelled'
  order by o.updated_at desc;
end;
$$;

create or replace function public.get_worker_order(p_order_id uuid)
returns table (
  id uuid,
  order_number text,
  project_name text,
  business_name text,
  category text,
  duration_seconds integer,
  format text,
  request_additional_formats boolean,
  language text,
  idea_description text,
  no_script_need_creation boolean,
  storyline_or_script text,
  creative_style text,
  music_option text,
  voiceover_option text,
  call_to_action text,
  special_instructions text,
  reference_link text,
  status text,
  revisions_used integer,
  created_at timestamptz,
  updated_at timestamptz,
  completed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not (
    coalesce(public.is_assigned_worker_for_order(p_order_id), false)
    or coalesce(public.is_authorized_partner(), false)
  ) then
    return;
  end if;

  return query
  select
    o.id, o.order_number, o.project_name, o.business_name, o.category,
    o.duration_seconds, o.format, o.request_additional_formats, o.language,
    o.idea_description, o.no_script_need_creation, o.storyline_or_script,
    o.creative_style, o.music_option, o.voiceover_option, o.call_to_action,
    o.special_instructions, o.reference_link, o.status, o.revisions_used,
    o.created_at, o.updated_at, o.completed_at
  from public.orders o
  where o.id = p_order_id
    and o.status <> 'cancelled';
end;
$$;

create or replace function public.get_worker_order_revision(p_order_id uuid)
returns table (
  id uuid,
  order_id uuid,
  feedback text,
  timestamp_code text,
  status text,
  created_at timestamptz,
  resolved_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not (
    coalesce(public.is_assigned_worker_for_order(p_order_id), false)
    or coalesce(public.is_authorized_partner(), false)
  ) then
    return;
  end if;

  return query
  select
    r.id, r.order_id, r.feedback, r.timestamp_code,
    r.status, r.created_at, r.resolved_at
  from public.order_revisions r
  where r.order_id = p_order_id
  limit 1;
end;
$$;

create or replace function public.worker_update_order_status(
  p_order_id uuid,
  p_status text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_status text;
begin
  if not (
    coalesce(public.is_assigned_worker_for_order(p_order_id), false)
    or coalesce(public.is_authorized_partner(), false)
  ) then
    raise exception 'Not authorized to update this order.';
  end if;

  if p_status not in ('in_production', 'ready_for_review') then
    raise exception 'Workers may only update production status to In Production or Ready for Review.';
  end if;

  select status into v_current_status
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if v_current_status in ('completed', 'cancelled') then
    raise exception 'Completed or cancelled orders cannot be modified by workers.';
  end if;

  if p_status = 'ready_for_review'
     and not coalesce(public.has_deliverable_for_review(p_order_id), false) then
    raise exception 'Cannot mark Ready for Review without uploading a new valid video deliverable first.';
  end if;

  perform set_config('app.trusted_order_rpc', 'true', true);
  update public.orders
     set status = p_status,
         updated_at = now()
   where id = p_order_id;
  perform set_config('app.trusted_order_rpc', '', true);

  return p_status;
end;
$$;

create or replace function public.worker_submit_deliverable(
  p_order_id uuid,
  p_delivery_type text,
  p_storage_path text default null,
  p_external_url text default null,
  p_file_name text default '',
  p_notes text default ''
)
returns public.order_deliverables
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_uid uuid := auth.uid();
  v_order public.orders;
  v_next_version integer := 1;
  v_deliv public.order_deliverables;
  v_admin record;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  if not (
    coalesce(public.is_assigned_worker_for_order(p_order_id), false)
    or coalesce(public.is_authorized_partner(), false)
  ) then
    raise exception 'Not authorized to submit deliverables for this order.';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found or v_order.status in ('completed', 'cancelled') then
    raise exception 'Order is not open for deliverable submission.';
  end if;

  if p_delivery_type = 'upload' then
    if coalesce(trim(p_storage_path), '') = ''
       or trim(p_storage_path) not like ('worker/' || p_order_id::text || '/%') then
      raise exception 'Invalid worker upload storage path.';
    end if;

    if not coalesce(
      (
        select exists (
          select 1
          from storage.objects so
          where so.bucket_id = 'order-deliverables'
            and so.name = trim(p_storage_path)
        )
      ),
      false
    ) then
      raise exception 'Uploaded deliverable video does not exist in storage.';
    end if;
  elsif p_delivery_type = 'drive_link' then
    if coalesce(trim(p_external_url), '') = ''
       or trim(p_external_url) !~* '^https://([a-z0-9-]+\.)+[a-z]{2,}(/[^\s]*)?$'
       or trim(p_external_url) ~* '^https://(localhost|127\.0\.0\.1)([/:]|$)' then
      raise exception 'External delivery link must be a valid public https:// URL.';
    end if;
  else
    raise exception 'Invalid delivery type.';
  end if;

  select coalesce(max(version_number), 0) + 1
    into v_next_version
  from public.order_deliverables
  where order_id = p_order_id;

  insert into public.order_deliverables (
    order_id,
    uploaded_by,
    version_number,
    delivery_type,
    storage_path,
    external_url,
    file_name,
    notes,
    is_final
  )
  values (
    p_order_id,
    v_uid,
    v_next_version,
    p_delivery_type,
    case when p_delivery_type = 'upload' then trim(p_storage_path) else null end,
    case when p_delivery_type = 'drive_link' then trim(p_external_url) else null end,
    coalesce(nullif(trim(p_file_name), ''), 'Version ' || v_next_version::text),
    trim(coalesce(p_notes, '')),
    false
  )
  returning * into v_deliv;

  update public.order_revisions
     set status = 'resolved',
         resolved_at = now()
   where order_id = p_order_id
     and status <> 'resolved';

  perform set_config('app.trusted_order_rpc', 'true', true);
  update public.orders
     set status = 'ready_for_review',
         updated_at = now()
   where id = p_order_id;
  perform set_config('app.trusted_order_rpc', '', true);

  -- Notify the client automatically when a worker delivers a video
  if v_order.client_id is not null and v_order.client_id <> v_uid then
    insert into public.notifications (recipient_id, order_id, title, body)
    values (
      v_order.client_id,
      p_order_id,
      'Your video preview is ready',
      v_order.order_number || ' (' || v_order.project_name || ') Version ' || v_next_version::text || ' is ready for review in your dashboard.'
    );
  end if;

  if v_order.assigned_producer_id is not null and v_order.assigned_producer_id <> v_uid then
    insert into public.notifications (recipient_id, order_id, title, body)
    values (
      v_order.assigned_producer_id,
      p_order_id,
      'Worker uploaded Version ' || v_next_version::text,
      v_order.order_number || ' (' || v_order.project_name || ') is ready for review.'
    );
  end if;

  for v_admin in select id from public.profiles where role = 'admin' and id <> v_uid loop
    insert into public.notifications (recipient_id, order_id, title, body)
    values (
      v_admin.id,
      p_order_id,
      'Worker uploaded Version ' || v_next_version::text,
      v_order.order_number || ' (' || v_order.project_name || ') is ready for review.'
    );
  end loop;

  return v_deliv;
end;
$$;

create or replace function public.list_workers()
returns table (
  id uuid,
  full_name text,
  email text
)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not coalesce(public.is_authorized_partner(), false) then
    raise exception 'Unauthorized.';
  end if;

  return query
  select p.id, p.full_name, p.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.role = 'worker'
    and u.email_confirmed_at is not null
    and (u.banned_until is null or u.banned_until <= now())
  order by p.full_name asc, p.email asc;
end;
$$;

-- Preserves exclusive producer ownership/earnings when delegating orders to workers
create or replace function public.assign_order_worker(
  p_order_id uuid,
  p_worker_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_target_ok boolean := false;
  v_exclusive_producer uuid;
begin
  if not coalesce(public.is_authorized_partner(), false) then
    raise exception 'Only authorized partners may assign workers.';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if p_worker_id is not null then
    v_target_ok := coalesce(
      (
        select exists (
          select 1
          from public.profiles p
          where p.id = p_worker_id
            and p.role = 'worker'
        )
      ),
      false
    );

    if not coalesce(v_target_ok, false) then
      raise exception 'Selected account is not a worker.';
    end if;
  end if;

  v_exclusive_producer := coalesce(v_order.assigned_producer_id, public.get_exclusive_producer_id());

  perform set_config('app.trusted_order_rpc', 'true', true);
  update public.orders
     set assigned_worker_id = p_worker_id,
         assigned_producer_id = case
           when p_worker_id is not null and assigned_producer_id is null then v_exclusive_producer
           else assigned_producer_id
         end,
         updated_at = now()
   where id = p_order_id;
  perform set_config('app.trusted_order_rpc', '', true);

  if p_worker_id is not null then
    insert into public.notifications (recipient_id, order_id, title, body)
    values (
      p_worker_id,
      p_order_id,
      'New production order assigned',
      v_order.order_number || ' (' || v_order.project_name || ') has been assigned to you.'
    );
  end if;
end;
$$;

-- 7. LEAST-PRIVILEGE GRANTS & UNIFIED RLS POLICIES -----------------------------

revoke all on public.producer_rate_cards from public, anon, authenticated;
revoke all on public.producer_earnings from public, anon, authenticated;
revoke all on public.producer_payouts from public, anon, authenticated;
revoke all on public.verified_payments from public, anon, authenticated;

grant select, insert, update, delete on public.producer_rate_cards to authenticated;
grant select on public.producer_earnings to authenticated;
grant select, insert, update, delete on public.producer_payouts to authenticated;
grant select, insert, update, delete on public.verified_payments to authenticated;

drop function if exists public.is_approved_analytics_staff();

revoke all on function public.safe_uuid(text) from public, anon;
revoke all on function public.get_exclusive_producer_id() from public, anon, authenticated;
revoke all on function public.is_authorized_partner() from public, anon;
revoke all on function public.is_assigned_worker_for_order(uuid) from public, anon;
revoke all on function public.is_order_client(uuid) from public, anon;
revoke all on function public.has_valid_deliverable_since(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.has_deliverable_for_review(uuid) from public, anon, authenticated;
revoke all on function public.has_valid_deliverable(uuid) from public, anon, authenticated;
revoke all on function public.resolve_producer_rate_usd(text, integer) from public, anon, authenticated;
revoke all on function public.confirm_producer_payout(uuid, text, text) from public, anon;
revoke all on function public.touch_user_activity(text) from public, anon;
revoke all on function public.get_worker_orders() from public, anon;
revoke all on function public.get_worker_order(uuid) from public, anon;
revoke all on function public.get_worker_order_revision(uuid) from public, anon;
revoke all on function public.worker_update_order_status(uuid, text) from public, anon;
revoke all on function public.worker_submit_deliverable(uuid, text, text, text, text, text) from public, anon;
revoke all on function public.list_workers() from public, anon;
revoke all on function public.assign_order_worker(uuid, uuid) from public, anon;

grant execute on function public.safe_uuid(text) to authenticated;
grant execute on function public.is_authorized_partner() to authenticated;
grant execute on function public.is_assigned_worker_for_order(uuid) to authenticated;
grant execute on function public.is_order_client(uuid) to authenticated;
grant execute on function public.confirm_producer_payout(uuid, text, text) to authenticated;
grant execute on function public.touch_user_activity(text) to authenticated;
grant execute on function public.get_worker_orders() to authenticated;
grant execute on function public.get_worker_order(uuid) to authenticated;
grant execute on function public.get_worker_order_revision(uuid) to authenticated;
grant execute on function public.worker_update_order_status(uuid, text) to authenticated;
grant execute on function public.worker_submit_deliverable(uuid, text, text, text, text, text) to authenticated;
grant execute on function public.list_workers() to authenticated;
grant execute on function public.assign_order_worker(uuid, uuid) to authenticated;

alter table public.producer_rate_cards enable row level security;
alter table public.producer_earnings enable row level security;
alter table public.producer_payouts enable row level security;
alter table public.verified_payments enable row level security;

-- Rate cards: partners read only; admin manages. Clients & workers get 0 rows.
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

-- Producer earnings: admin sees all; exclusive producer sees own rows only. Clients & workers get 0 rows.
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

-- Producer payouts: admin logs/deletes; exclusive producer views & confirms own payouts via RPC. Clients & workers get 0 rows.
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

-- Verified payments: admin manages all; partners read transparently; clients see own only; workers get 0 rows.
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

-- Unified non-recursive policies on core tables (preserve Migration 001 boundaries + partner visibility)
drop policy if exists profiles_approved_analytics_select_policy on public.profiles;
drop policy if exists profiles_partner_select_policy on public.profiles;
drop policy if exists "profiles_select_policy" on public.profiles;
create policy "profiles_select_policy"
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or coalesce(public.is_authorized_partner(), false)
);

drop policy if exists orders_approved_analytics_select_policy on public.orders;
drop policy if exists orders_partner_select_policy on public.orders;
drop policy if exists "orders_select_policy" on public.orders;
create policy "orders_select_policy"
on public.orders
for select
to authenticated
using (
  client_id = auth.uid()
  or coalesce(public.is_authorized_partner(), false)
);

drop policy if exists "orders_update_policy" on public.orders;
create policy "orders_update_policy"
on public.orders
for update
to authenticated
using (coalesce(public.is_authorized_partner(), false))
with check (coalesce(public.is_authorized_partner(), false));

drop policy if exists "order_assets_select_policy" on public.order_assets;
create policy "order_assets_select_policy"
on public.order_assets
for select
to authenticated
using (
  coalesce(public.is_authorized_partner(), false)
  or coalesce(public.is_order_client(order_assets.order_id), false)
  or coalesce(public.is_assigned_worker_for_order(order_assets.order_id), false)
);

drop policy if exists "order_deliverables_select_policy" on public.order_deliverables;
create policy "order_deliverables_select_policy"
on public.order_deliverables
for select
to authenticated
using (
  coalesce(public.is_authorized_partner(), false)
  or coalesce(public.is_order_client(order_deliverables.order_id), false)
  or coalesce(public.is_assigned_worker_for_order(order_deliverables.order_id), false)
);

drop policy if exists "order_deliverables_insert_policy" on public.order_deliverables;
create policy "order_deliverables_insert_policy"
on public.order_deliverables
for insert
to authenticated
with check (
  uploaded_by = auth.uid()
  and coalesce(public.is_authorized_partner(), false)
);

drop policy if exists "order_deliverables_update_policy" on public.order_deliverables;
create policy "order_deliverables_update_policy"
on public.order_deliverables
for update
to authenticated
using (coalesce(public.is_authorized_partner(), false))
with check (coalesce(public.is_authorized_partner(), false));

drop policy if exists "order_revisions_select_policy" on public.order_revisions;
create policy "order_revisions_select_policy"
on public.order_revisions
for select
to authenticated
using (
  client_id = auth.uid()
  or coalesce(public.is_authorized_partner(), false)
);

drop policy if exists "order_revisions_update_policy" on public.order_revisions;
create policy "order_revisions_update_policy"
on public.order_revisions
for update
to authenticated
using (coalesce(public.is_authorized_partner(), false))
with check (coalesce(public.is_authorized_partner(), false));

-- Storage RLS updates (no recursion, assigned worker download/upload, client download own order deliverables)
drop policy if exists "client_assets_select" on storage.objects;
create policy "client_assets_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'client-assets'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or coalesce(public.is_authorized_partner(), false)
    or coalesce(
      public.is_assigned_worker_for_order(public.safe_uuid((storage.foldername(name))[2])),
      false
    )
  )
);

drop policy if exists "order_deliverables_insert" on storage.objects;
create policy "order_deliverables_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'order-deliverables'
  and (
    coalesce(public.is_authorized_partner(), false)
    or (
      (storage.foldername(name))[1] = 'worker'
      and coalesce(
        public.is_assigned_worker_for_order(public.safe_uuid((storage.foldername(name))[2])),
        false
      )
    )
  )
);

drop policy if exists "order_deliverables_select" on storage.objects;
create policy "order_deliverables_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'order-deliverables'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or coalesce(public.is_order_client(public.safe_uuid((storage.foldername(name))[2])), false)
    or coalesce(public.is_authorized_partner(), false)
    or coalesce(
      public.is_assigned_worker_for_order(public.safe_uuid((storage.foldername(name))[2])),
      false
    )
  )
);

-- 8. SAFE IDEMPOTENT BACKFILLS (PRESERVES ALL EXISTING USERS & RECORDS) ---------

with ranked_orders as (
  select
    o.id as order_id,
    coalesce(
      case when p.role = 'producer' then p.id else null end,
      case when o.assigned_worker_id is not null then public.get_exclusive_producer_id() else null end
    ) as producer_id,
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
  left join public.profiles p on p.id = o.assigned_producer_id
  where o.status = 'completed'
    and (
      p.role = 'producer'
      or o.assigned_worker_id is not null
    )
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
  where r.producer_id is not null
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

-- 9. REALTIME PUBLICATION ------------------------------------------------------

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
