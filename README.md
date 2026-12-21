# ANSH AFT API PANNEL

Premium API gateway SaaS: public marketing site, customer dashboard, API gateway, and admin control panel.

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Drizzle ORM · PostgreSQL (Neon) · Better Auth

## Getting started

```bash
npm install
cp .env.example .env
npm run db:migrate  # apply Drizzle migrations
npm run db:seed     # optional: seed catalog, providers, plans, coupons
npm run dev       # http://localhost:4000
```

Useful scripts:

```bash
npm run build      # production build
npm run lint       # ESLint
npm run test       # Vitest unit tests
npx tsc --noEmit   # type check
npm run start      # serve the production build
```

## Roles

Better Auth access-control roles: `customer`, `viewer`, `support`, `admin`, `super_admin`.
Create the first admin with `npx tsx scripts/create-admin.ts`.

## API gateway

All catalog APIs are served through `/api/v1/[slug]`. Requests require an API key
(`x-api-key`, `Authorization: Bearer …`, or `?api_key=`). Keys are stored as
HMAC-SHA-256 hashes; the raw key is shown only once at creation.

Entitlement is enforced server-side:

- key-scoped access (`api_key_api_access`) → customer grant → active subscription plan access
- no subscription and no grant → `403 subscription_required`
- no entitlement for the requested API → `403 api_not_allowed`

Pricing, coupons, quotas, rate limits, credits, and audit logs are computed and
validated on the server. Provider credentials are encrypted with AES-256-GCM and
never exposed publicly. Upstream hosts are restricted to the provider's
registered base URL (SSRF protection).

## Configuration required before production

See `.env.example`. Optional integrations (payments, email, Firebase Storage,
Turnstile) are wired but stay disabled until their keys are supplied. Upstream
API scripts additionally need their `SCRIPT_*_BASE_URL` values and provider
credentials entered in **Admin → Provider Secrets**.
