# AFT VEHICLE INFO

An independent, free Indian vehicle information lookup platform.

- **Founder:** ANSH AFT
- **GitHub:** https://github.com/anshaftofficial/anshaftofficial
- **Scope:** vehicle registration lookup only — no challans, no payments, no admin dashboard, no CAPTCHA.

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Node.js server routes.

## Getting started

```bash
npm install
cp .env.example .env
# set VEHICLE_API_KEY and SESSION_SECRET
npm run dev
```

Production checks:

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

## Configuration

All secrets are server-side. Set these in `.env` / the deployment environment:

| Variable | Purpose |
| --- | --- |
| `VEHICLE_API_BASE_URL` | Authorised upstream vehicle API endpoint |
| `VEHICLE_API_KEY` | Upstream API key (never sent to the browser) |
| `SESSION_SECRET` | Signs 30-day session cookies and short-lived request tokens |
| `VEHICLE_DAILY_LIMIT` | Per-session daily fair-use limit (default `1000`) |
| `NEXT_PUBLIC_APP_URL` | Canonical public URL for metadata |
| `ALLOWED_ORIGINS` | Optional extra allowed origins, comma separated |

## Security model

- Signed, HttpOnly, SameSite=Lax session cookie with a 30-day lifetime; `Secure` on HTTPS.
- CSRF token + one-time, short-lived request token for every lookup.
- Per-session and per-IP minute limits, daily quotas, concurrency caps and temporary abuse blocks.
- Upstream responses are validated and filtered. Owner, chassis, engine, contact and address fields are withheld.
- Security headers (CSP, nosniff, referrer policy, permissions policy) are set in `next.config.ts`.
- No admin dashboard, CAPTCHA, account system or payment integration exists.

The in-memory limiter is appropriate for a single Node instance. On a multi-instance
serverless deployment, use a shared store (for example Redis/Upstash) to make limits
globally consistent.

## Pages

`/` · `/lookup` · `/about` · `/privacy` · `/terms`
