# Local development

## Prerequisites

- Node.js 22+ (or Bun 1.3+)
- Bun recommended (`bun.lock`)
- Cloudflare account token for remote D1 (see project `.env`)
- Wrangler authenticated (`CLOUDFLARE_API_TOKEN` or `wrangler login`)

## Setup

```bash
git clone https://github.com/shogun7/webui.git
cd webui
bun install

# Env: copy examples and fill secrets
cp env.example.txt .env.local
cp .dev.vars.example .dev.vars
# Ensure CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, CLOUDFLARE_D1_DATABASE_ID, AUTH_SECRET

# D1 schema + admin seed (remote when IDs present)
bun run db:setup:remote
# or local-oriented: bun run db:setup

# Dev server
bun run dev
# → http://localhost:3000
```

## Useful scripts

| Script | Purpose |
|--------|---------|
| `bun run dev` | Next.js dev server |
| `bun run build` | Production Next build |
| `bun run preview` | OpenNext build + local Workers preview |
| `bun run deploy` | Build + deploy to Cloudflare |
| `bun run db:migrate:remote` | Apply D1 migrations remote |
| `bun run usermgt:migrate` | Apply migrations (module helper) |
| `bun run usermgt:migrate:local` | Local D1 migrations |
| `bun run db:seed` | Seed superadmin + products |
| `bun run db:setup:remote` | Migrate + seed remote |
| `bun run cf-typegen` | Generate Cloudflare binding types |
| `bun run lint` / `format` | Oxlint / Oxfmt |
| `sh scripts/verify-access.sh` | Cloudflare / GitHub / Google access check |

## Environment files

| File | Purpose | Commit? |
|------|---------|---------|
| `.env` | Cloudflare / GitHub / tooling secrets | No |
| `.env.local` | Next runtime (auth, Sentry, D1 id) | No |
| `.dev.vars` | Wrangler / OpenNext local secrets (`AUTH_SECRET`) | No |
| `env.example.txt` | Documented template | Yes |
| `.dev.vars.example` | Wrangler template | Yes |

## Project layout (src)

```text
src/
├── app/           # Routes + thin API wrappers
├── components/    # Shared UI + layout
├── config/        # Nav, table, infobar
├── features/      # Domain UI (users, products, …)
├── modules/       # Exportable domain (usermgt)
├── hooks/
├── lib/           # db client, auth, security, sentry
├── middleware.ts  # Edge session gate
└── styles/        # Tailwind + themes
```

## Auth for local testing

1. Ensure remote/local D1 has superadmin (`bun run db:seed`)
2. Open `/auth/sign-in`
3. Use seed credentials from env / [README](./README.md#default-seed-admin)
4. Open **Admin Modules → User Management** or `/dashboard/users`
5. Use **Add User** to exercise CRUD

## Workers-aware local

`next.config.ts` calls `initOpenNextCloudflareForDev()` so bindings can resolve during `next dev` when Wrangler context is available. Prefer remote D1 HTTP for data consistency with production.

## Related

- [mods/usermgt.md](./mods/usermgt.md)
- [deployment.md](./deployment.md)
