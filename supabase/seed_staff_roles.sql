-- ============================================================================
-- Staff Role Assignment (Run in Supabase SQL Editor AFTER Gino & Waqas sign up)
-- Clients NEVER have a UI to select or elevate roles.
-- ============================================================================

-- 1. Assign Admin role to Gino (replace with Gino's actual signup email)
update public.profiles
set role = 'admin'
where lower(email) = lower('gino@santarossastudios.com');

-- 2. Assign Producer role to Waqas (replace with Waqas's actual signup email)
update public.profiles
set role = 'producer'
where lower(email) = lower('waqas@santarossastudios.com');

-- Verify assigned staff accounts:
select id, email, full_name, role, customer_tier, created_at
from public.profiles
where role in ('admin', 'producer');
