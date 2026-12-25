# AFT VEHICLE INFO

An independent, free Indian vehicle registration lookup platform.

- **Founder:** ANSH AFT
- **GitHub:** https://github.com/anshaftofficial/anshaftofficial
- **Scope:** vehicle registration lookup only — no challans, no payments, no admin dashboard, no CAPTCHA.

## Features

- Registration-number validation and a clean, formatted vehicle record card.
- Email + password accounts (Better Auth). `/lookup` and both lookup APIs require sign-in.
- Registry fields are returned as provided by the source: results include chassis number, engine
  number, owner name, father name, mobile and other details where available. Some values may
  already be partially masked by the upstream source. No Aadhaar data is requested, stored or displayed.
- Daily fair-use quota, per-IP/per-session rate limits, CSRF checks, one-time request tokens and
  origin checks on the lookup API.
- Responsive marketing pages, accessible loading / empty / error states, robots and sitemap.

## Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 + custom CSS tokens (`src/app/globals.css`) |
| Auth | Better Auth 1.7 (email/password, cookie sessions) |
| Database | PostgreSQL (tested with Neon) via Drizzle ORM + `pg` |
| Icons | `lucide-react` |
| Validation | `zod` |

Server-only code runs in Node.js route handlers (`runtime = "nodejs"`). There is no separate
backend service; all API integration lives under `src/app/api` and `src/lib`.

## Requirements

- Node.js 20 or newer (tested on Node.js 22)
- npm 10 or newer
- PostgreSQL 14+ (a free Neon database works)
- HTTPS in production (required for secure cookies)

## Quick start

```bash
# 1. Install dependencies
npm ci            # or: npm install

# 2. Create your local environment file
cp .env.example .env

# 3. Fill in .env (see the table below). Generate secrets with:
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

# 4. Create the auth tables in your database
npm run db:migrate

# 5. Start the dev server on http://localhost:4000
npm run dev
```

Open <http://localhost:4000>, then create an account at `/auth/sign-up` to open `/lookup`.

> Never commit `.env`. Only `.env.example` (with placeholders) belongs in version control.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (for example a Neon URL with `?sslmode=require`). Used by the app and Drizzle migrations. |
| `BETTER_AUTH_SECRET` | Yes | 32+ character random secret used by Better Auth to sign session cookies and tokens. |
| `BETTER_AUTH_URL` | Production | Public HTTPS base URL of the deployment, e.g. `https://your-domain.example`. Used for auth callbacks and secure cookies. |
| `SESSION_SECRET` | Strongly recommended | 32+ character secret that signs the lookup session cookie and short-lived request tokens. |
| `VEHICLE_API_BASE_URL` | Yes | Authorised upstream vehicle-information API endpoint. |
| `VEHICLE_API_KEY` | Yes | Upstream API key. Server-side only; never sent to the browser. |
| `VEHICLE_DAILY_LIMIT` | No | Per-session daily lookup allowance, clamped to 100–5000 (default `1000`). |
| `NEXT_PUBLIC_APP_URL` | Recommended | Canonical public URL used in metadata, robots and the sitemap. |
| `ALLOWED_ORIGINS` | No | Extra browser origins allowed to call the lookup API, comma separated. Use `*` only for previews. |

`VERCEL_URL` and `VERCEL_PROJECT_PRODUCTION_URL` are read automatically on Vercel as fallbacks
for the canonical site URL.

## Database and migrations

Auth tables (`user`, `session`, `account`, `verification`) are defined with Drizzle in
`src/lib/schema/auth-schema.ts`. Migrations are committed under `drizzle/` with metadata in
`drizzle/meta/`.

```bash
npm run db:migrate   # apply committed migrations
npm run db:generate  # generate a new migration after schema changes
npm run db:studio    # open Drizzle Studio
```

Run migrations against the production database **before** the first production deploy. Review
generated SQL before committing it, and never edit an already-applied migration. If you point
this app at a database that already contains these auth tables from another project, use a fresh
database/schema or baseline the migration deliberately instead of applying conflicting DDL.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Next.js dev server on port 4000 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build on port 4000 |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run db:generate` | Generate a Drizzle migration |
| `npm run db:migrate` | Apply Drizzle migrations |
| `npm run db:studio` | Open Drizzle Studio |

## Routes

| Route | Description |
| --- | --- |
| `/` | Landing page with registration search |
| `/lookup` | Vehicle lookup — requires sign-in |
| `/auth/sign-in`, `/auth/sign-up` | Email/password authentication |
| `/about`, `/privacy`, `/terms` | Informational pages |
| `/robots.txt`, `/sitemap.xml` | Generated SEO files |

| API route | Auth | Description |
| --- | --- | --- |
| `/api/auth/[...all]` | Public | Better Auth handler (sign-up, sign-in, session, sign-out) |
| `/api/session` | Public | Issues the signed lookup session, CSRF and request tokens |
| `/api/token` | Signed in | Issues a one-time lookup request token and quota info |
| `/api/vehicle` | Signed in | Validates and performs the upstream vehicle lookup |

## Project structure

```
.
├── drizzle/                      # SQL migrations + metadata
├── drizzle.config.ts             # Drizzle Kit config
├── next.config.ts                # Security headers + Next config
├── public/                       # Static assets (favicon)
├── src/
│   ├── app/
│   │   ├── (protected)/          # Sign-in-gated layout + /lookup
│   │   ├── api/                  # auth, session, token, vehicle handlers
│   │   ├── auth/[path]/          # sign-in / sign-up pages
│   │   ├── about|privacy|terms/  # Static pages
│   │   ├── globals.css           # Design tokens + component styles
│   │   ├── layout.tsx            # Root layout and metadata
│   │   └── page.tsx              # Home page
│   ├── components/               # Header, footer, hero, result, auth form
│   └── lib/                      # auth, db, schema, vehicle API, sessions, rate limits
├── .env.example                  # Placeholder configuration
├── package.json
├── package-lock.json
└── README.md
```

## Security model

- Passwords are handled and hashed by Better Auth; sessions are HttpOnly cookies. The protected
  layout and both lookup APIs verify the session on the server.
- Server-only secrets (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `SESSION_SECRET`, `VEHICLE_API_KEY`)
  are never exposed through `NEXT_PUBLIC_*` variables or client bundles.
- Upstream responses are validated and mapped. All fields the source returns (chassis number,
  engine number, owner and contact details) are passed through to the browser as provided.
- CSRF token + one-time, short-lived request token for every lookup, plus origin checks.
- Per-session and per-IP minute limits, daily quotas, concurrency caps and temporary abuse blocks.
- Security headers (CSP, HSTS, nosniff, referrer policy, permissions policy) are set in
  `next.config.ts`. `frame-ancestors *` is intentional so preview hosts can embed the app in an
  iframe.
- When `BETTER_AUTH_URL` is not set (preview/dev), cookies use `SameSite=None; Secure;
  Partitioned` so the app can work inside a cross-origin preview iframe. In production set
  `BETTER_AUTH_URL` to the public HTTPS URL.
- The rate limiter is in-memory, which suits a single Node instance. For multiple instances or
  serverless deployments, back it with a shared store such as Redis/Upstash.
- Rotate `BETTER_AUTH_SECRET`, `SESSION_SECRET` and `VEHICLE_API_KEY` if they are ever exposed.

## Build and deployment

Local production check:

```bash
npm run typecheck
npm run lint
npm run build
npm run start      # http://localhost:4000
```

### Vercel

1. Import the repository as a Next.js project.
2. Add all required environment variables (`DATABASE_URL`, `BETTER_AUTH_SECRET`,
   `BETTER_AUTH_URL`, `SESSION_SECRET`, `VEHICLE_API_BASE_URL`, `VEHICLE_API_KEY`,
   `NEXT_PUBLIC_APP_URL`).
3. Run `npm run db:migrate` once against the production database (locally or in CI) before the
   first deploy, and after any schema change.
4. Deploy. Keep the functions in a region close to the database.

### Node.js host / VPS

1. Install with `npm ci`, configure `.env`, and run `npm run db:migrate`.
2. Build with `npm run build`.
3. Run `npm run start` under a process manager, behind an HTTPS reverse proxy.
4. Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the public HTTPS URL.

## Troubleshooting

- **500 errors right after switching between `dev` and `build`:** stop servers, run
  `rm -rf .next`, then start one of them again.
- **Sign-in succeeds but the session is lost in a preview iframe:** previews must be served over
  HTTPS. Leave `BETTER_AUTH_URL` unset on previews so dynamic hosts and cross-site cookies are
  used. For production, set `BETTER_AUTH_URL` and serve the app directly rather than inside a
  third-party iframe.
- **`pg` SSL-mode warning:** harmless; use `sslmode=verify-full` in `DATABASE_URL` for stricter
  verification.
- **Migration fails because auth tables already exist:** point at a fresh database/schema or
  baseline the migration instead of re-running conflicting DDL.
- **Upstream lookup fails:** check `VEHICLE_API_BASE_URL`, `VEHICLE_API_KEY` and the upstream
  service status. Errors are returned without leaking upstream details.

## License

Private project. All rights reserved by the founder. Contact the repository owner before reuse
or redistribution.
