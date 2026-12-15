-- ============================================================================
-- Santarossa Studios — Production Schema, Private Storage, Grants & Strict RLS
-- Run in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Sequence for human-readable order numbers (SR-2026-1001, ...)
-- ----------------------------------------------------------------------------
create sequence if not exists public.order_number_seq start with 1001 increment by 1;

-- ----------------------------------------------------------------------------
-- 2. Tables
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  business_name text not null default '',
  website text not null default '',
  preferred_language text not null default 'English',
  role text not null default 'client' check (role in ('client', 'admin', 'producer')),
  customer_tier text not null default 'registered' check (customer_tier in ('registered', 'paid', 'monthly')),
  marketing_consent boolean not null default false,
  marketing_consent_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  client_id uuid not null references public.profiles(id) on delete cascade,
  assigned_producer_id uuid references public.profiles(id) on delete set null,
  project_name text not null,
  business_name text not null default '',
  category text not null,
  package_id text not null check (package_id in ('30s', '45s', '60s')),
  duration_seconds integer not null check (duration_seconds in (30, 45, 60)),
  price_usd integer not null check (price_usd > 0),
  format text not null default 'Vertical 9:16',
  request_additional_formats boolean not null default false,
  language text not null default 'English',
  idea_description text not null,
  no_script_need_creation boolean not null default true,
  storyline_or_script text not null default '',
  creative_style text not null default 'Cinematic',
  music_option text not null default 'Choose for Me',
  voiceover_option text not null default 'Choose for Me',
  call_to_action text not null default '',
  special_instructions text not null default '',
  reference_link text not null default '',
  status text not null default 'submitted' check (
    status in (
      'submitted',
      'in_production',
      'ready_for_review',
      'revision_requested',
      'completed',
      'cancelled'
    )
  ),
  payment_status text not null default 'unpaid' check (
    payment_status in ('unpaid', 'pending', 'paid', 'monthly_plan')
  ),
  revisions_used integer not null default 0 check (revisions_used between 0 and 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.order_assets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('photos', 'videos', 'logo', 'voice', 'reference')),
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.order_deliverables (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  version_number integer not null default 1 check (version_number > 0),
  delivery_type text not null check (delivery_type in ('upload', 'drive_link')),
  storage_path text,
  external_url text,
  file_name text not null default '',
  notes text not null default '',
  is_final boolean not null default false,
  created_at timestamptz not null default now(),
  constraint delivery_payload_check check (
    (delivery_type = 'upload' and storage_path is not null and length(trim(storage_path)) > 0)
    or
    (delivery_type = 'drive_link' and external_url is not null and external_url ~* '^https://')
  )
);

create table if not exists public.order_revisions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  feedback text not null,
  timestamp_code text not null default '',
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete cascade,
  title text not null,
  body text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  business_name text not null default '',
  topic text not null default 'general',
  message text not null,
  created_at timestamptz not null default now()
);

-- Indexes for common query paths
create index if not exists idx_orders_client_id on public.orders(client_id);
create index if not exists idx_orders_producer_id on public.orders(assigned_producer_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_order_assets_order_id on public.order_assets(order_id);
create index if not exists idx_order_deliverables_order_id on public.order_deliverables(order_id);
create index if not exists idx_notifications_recipient on public.notifications(recipient_id, read, created_at desc);

-- ----------------------------------------------------------------------------
-- 3. Security Helper & Trigger Functions
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Create profile strictly as 'client' + 'registered' on signup (never trust metadata role)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_consent boolean := coalesce((new.raw_user_meta_data ->> 'marketing_consent')::boolean, false);
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    business_name,
    role,
    customer_tier,
    marketing_consent,
    marketing_consent_updated_at
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'business_name', ''),
    'client',
    'registered',
    v_consent,
    case when v_consent then now() else null end
  )
  on conflict (id) do update
    set email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent privilege escalation on public.profiles
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := public.current_user_role();
begin
  -- Allow superuser / SQL Editor migrations when auth.uid() is null
  if auth.uid() is not null and v_role is distinct from 'admin' then
    if new.role is distinct from old.role then
      raise exception 'Only administrators can change user roles.';
    end if;
    if new.customer_tier is distinct from old.customer_tier then
      raise exception 'Only administrators can change customer tiers.';
    end if;
  end if;

  if new.marketing_consent is distinct from old.marketing_consent then
    new.marketing_consent_updated_at := now();
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_protect on public.profiles;
create trigger trg_profiles_protect
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- Enforce order pricing, order_number, and field-level permissions
create or replace function public.enforce_order_integrity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := public.current_user_role();
begin
  if tg_op = 'INSERT' then
    if new.order_number is null or length(trim(new.order_number)) = 0 then
      new.order_number := 'SR-2026-' || nextval('public.order_number_seq')::text;
    end if;

    -- Authoritative server-side package durations & retail USD prices
    if new.package_id = '30s' then
      new.duration_seconds := 30;
      new.price_usd := 90;
    elsif new.package_id = '45s' then
      new.duration_seconds := 45;
      new.price_usd := 109;
    elsif new.package_id = '60s' then
      new.duration_seconds := 60;
      new.price_usd := 139;
    end if;

    -- Non-admins always insert orders as unpaid/submitted with 0 revisions used
    if auth.uid() is not null and v_role is distinct from 'admin' then
      new.client_id := auth.uid();
      new.assigned_producer_id := null;
      new.status := 'submitted';
      new.payment_status := 'unpaid';
      new.revisions_used := 0;
      new.completed_at := null;
    end if;

    return new;
  end if;

  -- UPDATE safeguards (bypassed only inside trusted SECURITY DEFINER RPCs)
  if auth.uid() is not null
     and v_role is distinct from 'admin'
     and current_setting('app.trusted_order_rpc', true) is distinct from 'true' then
    if new.client_id is distinct from old.client_id
      or new.order_number is distinct from old.order_number
      or new.price_usd is distinct from old.price_usd
      or new.duration_seconds is distinct from old.duration_seconds
      or new.package_id is distinct from old.package_id
      or new.payment_status is distinct from old.payment_status
      or new.assigned_producer_id is distinct from old.assigned_producer_id
      or new.revisions_used is distinct from old.revisions_used
    then
      raise exception 'Insufficient permissions to modify protected order fields.';
    end if;

    if v_role = 'client' then
      if new.status is distinct from old.status then
        raise exception 'Clients must use review/approval actions to update order status.';
      end if;
    end if;
  end if;

  if new.status = 'completed' and old.status is distinct from 'completed' and new.completed_at is null then
    new.completed_at := now();
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_orders_integrity on public.orders;
create trigger trg_orders_integrity
  before insert or update on public.orders
  for each row execute function public.enforce_order_integrity();

-- ----------------------------------------------------------------------------
-- 4. Atomic Server RPCs (Enforcing 1-Revision Limit, Approval, Notifications)
-- ----------------------------------------------------------------------------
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
  v_role text := public.current_user_role();
  v_notif public.notifications;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_order from public.orders where id = p_order_id;
  if not found then
    raise exception 'Order not found.';
  end if;

  if v_role <> 'admin' and v_order.assigned_producer_id <> auth.uid() then
    raise exception 'Not authorized to notify client for this order.';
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

-- ----------------------------------------------------------------------------
-- 5. Explicit API Grants (Least-Privilege)
-- ----------------------------------------------------------------------------
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated;

-- Public contact form insert only
grant insert on public.contact_inquiries to anon, authenticated;
grant select on public.contact_inquiries to authenticated;

-- Authenticated table permissions (further constrained by strict RLS + triggers)
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.orders to authenticated;
grant select, insert, delete on public.order_assets to authenticated;
grant select, insert, update on public.order_deliverables to authenticated;
grant select, update on public.order_revisions to authenticated;
grant select, insert, update on public.notifications to authenticated;

grant usage, select on sequence public.order_number_seq to authenticated;

grant execute on function public.current_user_role() to authenticated;
grant execute on function public.request_single_revision(uuid, text, text) to authenticated;
grant execute on function public.approve_order_delivery(uuid) to authenticated;
grant execute on function public.notify_client_order_update(uuid, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 6. Strict Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_assets enable row level security;
alter table public.order_deliverables enable row level security;
alter table public.order_revisions enable row level security;
alter table public.notifications enable row level security;
alter table public.contact_inquiries enable row level security;

-- PROFILES
drop policy if exists "profiles_select_policy" on public.profiles;
create policy "profiles_select_policy"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'producer'
      and exists (
        select 1 from public.orders o
        where o.client_id = profiles.id
          and o.assigned_producer_id = auth.uid()
      )
    )
  );

drop policy if exists "profiles_update_policy" on public.profiles;
create policy "profiles_update_policy"
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.current_user_role() = 'admin')
  with check (id = auth.uid() or public.current_user_role() = 'admin');

-- ORDERS
drop policy if exists "orders_select_policy" on public.orders;
create policy "orders_select_policy"
  on public.orders for select
  to authenticated
  using (
    client_id = auth.uid()
    or assigned_producer_id = auth.uid()
    or public.current_user_role() = 'admin'
  );

drop policy if exists "orders_insert_policy" on public.orders;
create policy "orders_insert_policy"
  on public.orders for insert
  to authenticated
  with check (
    client_id = auth.uid()
    or public.current_user_role() = 'admin'
  );

drop policy if exists "orders_update_policy" on public.orders;
create policy "orders_update_policy"
  on public.orders for update
  to authenticated
  using (
    public.current_user_role() = 'admin'
    or assigned_producer_id = auth.uid()
  )
  with check (
    public.current_user_role() = 'admin'
    or assigned_producer_id = auth.uid()
  );

-- ORDER ASSETS
drop policy if exists "order_assets_select_policy" on public.order_assets;
create policy "order_assets_select_policy"
  on public.order_assets for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_assets.order_id
        and (
          o.client_id = auth.uid()
          or o.assigned_producer_id = auth.uid()
          or public.current_user_role() = 'admin'
        )
    )
  );

drop policy if exists "order_assets_insert_policy" on public.order_assets;
create policy "order_assets_insert_policy"
  on public.order_assets for insert
  to authenticated
  with check (
    uploader_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = order_assets.order_id
        and (o.client_id = auth.uid() or public.current_user_role() = 'admin')
    )
  );

drop policy if exists "order_assets_delete_policy" on public.order_assets;
create policy "order_assets_delete_policy"
  on public.order_assets for delete
  to authenticated
  using (
    uploader_id = auth.uid() or public.current_user_role() = 'admin'
  );

-- ORDER DELIVERABLES
drop policy if exists "order_deliverables_select_policy" on public.order_deliverables;
create policy "order_deliverables_select_policy"
  on public.order_deliverables for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_deliverables.order_id
        and (
          o.client_id = auth.uid()
          or o.assigned_producer_id = auth.uid()
          or public.current_user_role() = 'admin'
        )
    )
  );

drop policy if exists "order_deliverables_insert_policy" on public.order_deliverables;
create policy "order_deliverables_insert_policy"
  on public.order_deliverables for insert
  to authenticated
  with check (
    uploaded_by = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = order_deliverables.order_id
        and (o.assigned_producer_id = auth.uid() or public.current_user_role() = 'admin')
    )
  );

drop policy if exists "order_deliverables_update_policy" on public.order_deliverables;
create policy "order_deliverables_update_policy"
  on public.order_deliverables for update
  to authenticated
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.orders o
      where o.id = order_deliverables.order_id
        and o.assigned_producer_id = auth.uid()
    )
  );

-- ORDER REVISIONS
drop policy if exists "order_revisions_select_policy" on public.order_revisions;
create policy "order_revisions_select_policy"
  on public.order_revisions for select
  to authenticated
  using (
    client_id = auth.uid()
    or public.current_user_role() = 'admin'
    or exists (
      select 1 from public.orders o
      where o.id = order_revisions.order_id
        and o.assigned_producer_id = auth.uid()
    )
  );

drop policy if exists "order_revisions_update_policy" on public.order_revisions;
create policy "order_revisions_update_policy"
  on public.order_revisions for update
  to authenticated
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.orders o
      where o.id = order_revisions.order_id
        and o.assigned_producer_id = auth.uid()
    )
  );

-- NOTIFICATIONS
drop policy if exists "notifications_select_policy" on public.notifications;
create policy "notifications_select_policy"
  on public.notifications for select
  to authenticated
  using (recipient_id = auth.uid());

drop policy if exists "notifications_update_policy" on public.notifications;
create policy "notifications_update_policy"
  on public.notifications for update
  to authenticated
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

drop policy if exists "notifications_insert_policy" on public.notifications;
create policy "notifications_insert_policy"
  on public.notifications for insert
  to authenticated
  with check (public.current_user_role() = 'admin');

-- CONTACT INQUIRIES
drop policy if exists "contact_inquiries_insert_policy" on public.contact_inquiries;
create policy "contact_inquiries_insert_policy"
  on public.contact_inquiries for insert
  to anon, authenticated
  with check (true);

drop policy if exists "contact_inquiries_select_policy" on public.contact_inquiries;
create policy "contact_inquiries_select_policy"
  on public.contact_inquiries for select
  to authenticated
  using (public.current_user_role() = 'admin');

-- ----------------------------------------------------------------------------
-- 7. Private Storage Buckets & Storage Object RLS
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'client-assets',
  'client-assets',
  false,
  104857600,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/quicktime',
    'audio/mpeg',
    'audio/wav',
    'audio/x-wav'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'order-deliverables',
  'order-deliverables',
  false,
  262144000,
  array['video/mp4', 'video/quicktime', 'video/webm']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Path format: <client_id>/<order_id>/<filename>
-- Folder [1] = client_id, Folder [2] = order_id

drop policy if exists "client_assets_insert" on storage.objects;
create policy "client_assets_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'client-assets'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.current_user_role() = 'admin'
    )
  );

drop policy if exists "client_assets_select" on storage.objects;
create policy "client_assets_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'client-assets'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.current_user_role() = 'admin'
      or exists (
        select 1 from public.orders o
        where o.id::text = (storage.foldername(name))[2]
          and o.assigned_producer_id = auth.uid()
      )
    )
  );

drop policy if exists "client_assets_delete" on storage.objects;
create policy "client_assets_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'client-assets'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.current_user_role() = 'admin'
    )
  );

drop policy if exists "order_deliverables_insert" on storage.objects;
create policy "order_deliverables_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'order-deliverables'
    and (
      public.current_user_role() = 'admin'
      or exists (
        select 1 from public.orders o
        where o.id::text = (storage.foldername(name))[2]
          and o.assigned_producer_id = auth.uid()
      )
    )
  );

drop policy if exists "order_deliverables_select" on storage.objects;
create policy "order_deliverables_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'order-deliverables'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.current_user_role() = 'admin'
      or exists (
        select 1 from public.orders o
        where o.id::text = (storage.foldername(name))[2]
          and o.assigned_producer_id = auth.uid()
      )
    )
  );
