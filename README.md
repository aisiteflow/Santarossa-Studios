# Santarossa Studios — Frontend MVP

Premium AI-powered video advertising agency storefront, client project workspace, owner administration console, and production studio desk built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Lucide React**.

> **Demo Mode Notice:** This frontend MVP runs entirely with local mock data, React state, and browser `localStorage` (`santarossa_demo_state_v1`). No real authentication, payment processing, email delivery, or remote file storage is active.

---

## 1. Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production build & verification:

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

---

## 2. Demo Dashboards & Routes

Public Website:
- `/` — Cinematic Homepage (Showreel hero, Selected Work, How It Works, Industries, Pricing, Final CTA)
- `/portfolio` — Filterable 9:16 video portfolio & lightbox player
- `/pricing` — Retail USD pricing packages (`$90`, `$109`, `$139`)
- `/how-it-works` — Managed production workflow overview
- `/contact` — Demo contact form & FAQ accordion
- `/login` and `/signup` — Split-layout demo authentication with **Explore Demo Dashboard**

Connected Demo Workspaces (switch anytime via the **Demo Role** pill inside any workspace header):
- `/dashboard` — Client Overview, New Project Wizard (`/dashboard/new-project`), Projects (`/dashboard/projects`), Downloads (`/dashboard/downloads`), Billing (`/dashboard/billing`), Settings (`/dashboard/settings`)
- `/studio` — Production Studio Desk, Queue (`/studio/orders`), Order Detail & Video Upload Picker (`/studio/orders/[id]`), Revisions (`/studio/revisions`), Completed (`/studio/completed`)
- `/admin` — Owner Overview, Orders (`/admin/orders`), Clients (`/admin/clients`), Revenue (`/admin/revenue`), Payments (`/admin/payments`), Centralized Pricing & Settings (`/admin/settings`)

---

## 3. Replacing Portfolio Videos

1. Place your web-optimized `.mp4` files inside `public/videos/` and matching `.jpg` posters inside `public/posters/` (raw high-bitrate masters placed in root `public/*.mp4` are git-ignored by default).
2. Update the centralized portfolio list and hero showreel config in `src/config/media.ts`.

---

## 4. Updating Pricing

- Edit default USD retail tiers (`30s`, `45s`, `60s`) in `src/config/pricing.ts`.
- You can also test live pricing updates in demo mode under `/admin/settings`.

---

## 5. Changing Branding & Domain

- Edit agency name, configurable domain (`NEXT_PUBLIC_SITE_URL`), and contact email placeholder in `src/config/brand.ts` (and `.env.example`).
- Update the custom SVG monogram and wordmark in `src/components/brand/BrandLogo.tsx` and `src/app/icon.svg`.

---

## 6. Pending Backend Integrations

Clean integration boundaries are stubbed in `src/services/`:
- `src/services/auth.service.ts` — Real authentication & server-side RBAC (e.g., Supabase Auth / NextAuth)
- `src/services/orders.service.ts` — Persistent database & real-time updates (e.g., Supabase Postgres)
- `src/services/storage.service.ts` — Private cloud object storage for client assets & studio deliverables (e.g., Cloudflare R2 / S3 / Supabase Storage)
- `src/services/payment.service.ts` — Stripe Checkout Sessions & webhook order fulfillment
- `src/services/email.service.ts` — Transactional email alerts (e.g., Resend)
