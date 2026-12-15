# Santarossa Studios

Cinematic AI-powered video advertising agency platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Supabase** (Authentication, PostgreSQL with strict Row Level Security, and Private Storage).

---

## 1. Environment & Local Setup

On Vercel, the official **Supabase integration** injects `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) automatically.

For local development, copy `.env.example` to `.env.local` and set your project values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

2. Install dependencies and run locally:

```bash
npm install
npm run dev
```

3. Run typecheck, lint, and production build:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## 2. Database, Storage & Role Setup (Supabase)

1. Open your Supabase Dashboard → **SQL Editor** and run `supabase/migrations/20261215000001_santarossa_schema.sql`.
   - Creates `profiles`, `orders`, `order_assets`, `order_deliverables`, `order_revisions`, `notifications`, and `contact_inquiries`.
   - Creates private storage buckets `client-assets` and `order-deliverables`.
   - Applies least-privilege explicit API grants, strict RLS policies, and triggers enforcing server-side pricing, role protection, and the 1-revision limit per order.
2. Then run the incremental migration `supabase/migrations/20261215000002_producer_earnings_and_analytics.sql` (preserves all existing users, orders, and records):
   - Adds the fourth role `'worker'` while exclusively reserving `'producer'` for verified `aisiteflow@gmail.com`.
   - Adds `country` and `last_active_at` to `profiles`, `order_source` (`client` | `gino_personal`) and `assigned_worker_id` to `orders`, and `'refunded'` support on `orders.payment_status`.
   - Enforces permanent role-based partner access (`is_authorized_partner()`), strict worker isolation via sanitized RPCs (`get_worker_orders`, `get_worker_order`, `worker_update_order_status`, `worker_submit_deliverable`) & storage RLS, authorized-only completion earnings, the 8-video/month Gino personal discount cap, partial payout confirmation (`confirm_producer_payout`), and authenticated activity tracking (`touch_user_activity`).
2. In **Authentication → URL Configuration**, add your site URL and redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://santarossa-studios.vercel.app/auth/callback`
3. In **Authentication → Providers → Google**, confirm your Google Client ID and Client Secret are configured.
4. Have Gino and Waqas sign up once via `/signup` (or Google), then run `supabase/seed_staff_roles.sql` in SQL Editor to promote their `role` to `'admin'` (Gino) and `'producer'` (Waqas).

---

## 3. Application Routes & Portals

- **Public Website:** `/`, `/portfolio`, `/pricing`, `/how-it-works`, `/contact`, `/privacy`, `/terms`
- **Client Auth:** `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback`
- **Client Dashboard:** `/dashboard`, `/dashboard/new-project`, `/dashboard/projects`, `/dashboard/projects/[id]`, `/dashboard/downloads`, `/dashboard/settings`
- **Staff Login Portal (Shortcut `Ctrl+Shift+L`):** `/studio`
- **Admin Dashboard (Gino):** `/admin`, `/admin/orders`, `/admin/clients`, `/admin/revisions`, `/admin/revenue`
- **Producer Dashboard (Waqas):** `/producer` (Overview), `/producer/orders`, `/producer/orders/[id]`, `/producer/completed`, `/producer/earnings`, `/producer/analytics`
- **Production Worker Portal:** `/worker` (Assigned Orders), `/worker/orders/[id]`, `/worker/completed` (Completed Orders)

---

## 4. Remaining Manual Setup / Pending Integrations

- Execute `supabase/migrations/20261215000001_santarossa_schema.sql`, `supabase/migrations/20261215000002_producer_earnings_and_analytics.sql`, and `supabase/seed_staff_roles.sql` in Supabase SQL Editor.
- Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel Project Settings → Environment Variables.
- Add production callback URL (`https://<your-domain>/auth/callback`) and Google OAuth credentials in Supabase Authentication settings.
- Automated payment checkout (Stripe) and automated transactional email delivery (Resend) are not yet connected; orders record in-app and payment statuses are confirmed manually by Admin.
