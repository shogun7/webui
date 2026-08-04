# Tech stack

## Core application

| Area | Technology | Version / notes |
|------|------------|-----------------|
| Framework | [Next.js](https://nextjs.org) App Router | 16.x |
| Language | TypeScript | 5.7 |
| UI runtime | React | 19.x |
| Styling | Tailwind CSS | v4 |
| Components | [shadcn/ui](https://ui.shadcn.com) on Base UI | `@base-ui/react` |
| Icons | Tabler Icons | `@tabler/icons-react` |
| Package manager | Bun (preferred) | lockfile: `bun.lock` |

## Data & state

| Area | Technology | Role |
|------|------------|------|
| Server DB | **Cloudflare D1** (SQLite) | Users, products |
| User domain | **`src/modules/usermgt`** | Portable RBAC + CRUD |
| Client cache | **TanStack React Query** | Lists, mutations, SSR hydrate |
| URL state | **nuqs** | Table page/search/filter/sort |
| Tables | **TanStack Table** | Product & user grids |
| Forms | **TanStack Form** + **Zod** | Validation |
| Local UI state | **Zustand** | Kanban, chat, notifications |

## Platform (production)

| Area | Technology | Role |
|------|------------|------|
| Hosting | Cloudflare Workers | Edge Node-compatible runtime |
| Adapter | `@opennextjs/cloudflare` | Next.js → Worker bundle |
| CLI | Wrangler 4.x | Deploy, D1, secrets |
| Domain | `webui.va1.io` | Custom domain on Worker |
| Incremental cache | R2 (`webui-next-cache`) | OpenNext cache |
| Optional cache | KV (`WEBUI_CACHE`) | Binding reserved |
| Images | Cloudflare Images binding | Optional / unoptimized Next images |

## Auth & security

| Area | Technology | Role |
|------|------------|------|
| Auth model | Custom credentials | Email + password in D1 |
| Password hash | Node `scrypt` | `scrypt$salt$hash` (usermgt) |
| Session | JWT (`jose`) | Cookie `webui_session`, 7 days |
| Edge gate | `src/middleware.ts` | Protect dashboard + APIs |
| Rate limit | In-memory map | Login 8/15m; usermgt mut 40/10m |
| Headers | Custom middleware | HSTS, CSP, nosniff, frame deny, … |
| Access types | usermgt ranks | `user` &lt; `admin` &lt; `superadmin` |

## Observability

| Area | Technology | Role |
|------|------------|------|
| Errors (browser) | `@sentry/browser` | Client exceptions |
| Errors (server) | Minimal Store API helper | Worker-size friendly |
| Sentry org/project | `va1io` / `javascript-nextjs` | Production DSN in Wrangler vars |
| CF observability | Worker logs | `wrangler.jsonc` observability enabled |

> Full `@sentry/nextjs` was avoided on Workers free plan due to **3 MiB script size** limits.

## Tooling

| Area | Technology |
|------|------------|
| Lint | Oxlint |
| Format | Oxfmt |
| Git hooks | Husky + lint-staged |
| D1 migrate | Wrangler + `scripts/usermgt-migrate.sh` |
| Cleanup demo features | `scripts/cleanup.js` |

## Intentional omissions (production)

| Item | Status |
|------|--------|
| Clerk auth | Not used in production (D1 session instead) |
| MongoDB / Postgres | Not used |
| Prisma / Drizzle | Not used (hand-written D1 SQL) |
| better-sqlite3 | Removed from runtime (Workers-incompatible) |

## Version anchors

See `package.json` for exact dependency versions. Platform config lives in:

- `wrangler.jsonc` — Worker, D1, R2, KV, domain, public env
- `open-next.config.ts` — R2 incremental cache
- `next.config.ts` — Next + OpenNext dev init
- `migrations/` — D1 schema (host)
- `src/modules/usermgt/migrations/` — portable usermgt SQL
