# WebUI

Production admin dashboard for **[va1.io](https://va1.io)** — live at **[webui.va1.io](https://webui.va1.io)**.

[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020)](https://workers.cloudflare.com)
[![D1](https://img.shields.io/badge/Cloudflare-D1-F38020)](https://developers.cloudflare.com/d1/)

| | |
|--|--|
| **Repo** | [github.com/shogun7/webui](https://github.com/shogun7/webui) |
| **Production** | https://webui.va1.io |
| **Docs** | [docs/README.md](./docs/README.md) |
| **User management module** | [docs/mods/usermgt.md](./docs/mods/usermgt.md) |
| **Local LLM (Pocket LLM port)** | [docs/mods/localllm.md](./docs/mods/localllm.md) |

---

## What this is

A Next.js 16 App Router dashboard deployed to **Cloudflare Workers** via **OpenNext**, with:

- **D1** for users and products
- **Custom JWT session** auth (`webui_session` cookie) — not Clerk
- **Modular usermgt** — rank RBAC (`user` &lt; `admin` &lt; `superadmin`), full CRUD, suspend, stats
- **shadcn/ui** + Tailwind CSS v4 + TanStack Query / Table / Form
- **Sentry** (browser + lightweight server) for va1io / `javascript-nextjs`

Based on [next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter); production auth, data, and deploy path are Cloudflare-first.

---

## Quick start

```bash
git clone https://github.com/shogun7/webui.git
cd webui
bun install

# Env (never commit secrets)
cp env.example.txt .env.local
cp .dev.vars.example .dev.vars
# Set CLOUDFLARE_*, AUTH_SECRET (≥32 chars), SEED_ADMIN_* as needed

# Schema + seed superadmin (remote D1 when IDs are set)
bun run db:setup:remote

# Local app
bun run dev
# → http://localhost:3000
```

Sign in with the seed superadmin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, then open **Admin Modules → User Management**.

---

## Scripts

| Command | Purpose |
|---------|---------|
| `bun run dev` | Next.js dev server |
| `bun run build` | Production Next build |
| `bun run preview` | OpenNext build + local Workers preview |
| `bun run deploy` | Build + deploy to Cloudflare |
| `bun run db:migrate:remote` | Apply D1 migrations (remote) |
| `bun run usermgt:migrate` | Module-oriented migrate helper |
| `bun run db:seed` | Seed superadmin + sample products |
| `bun run db:setup:remote` | Migrate + seed remote |
| `bun run cf-typegen` | Generate Cloudflare binding types |
| `bun run lint` / `format` | Oxlint / Oxfmt |

---

## Stack

| Area | Choice |
|------|--------|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Hosting | Cloudflare Workers + OpenNext |
| Database | Cloudflare D1 (SQLite) |
| Auth | Email/password + JWT (`jose`), scrypt passwords |
| UI | shadcn/ui, Tailwind v4, TanStack Query/Table/Form |
| CLI | Bun, Wrangler 4 |
| Observability | Sentry (va1io) |

Full detail: [docs/architecture/tech-stack.md](./docs/architecture/tech-stack.md).

---

## Project layout

```text
src/
├── app/                 # Routes + thin /api wrappers
├── features/            # Domain UI (users, products, auth, …)
├── modules/usermgt/     # Exportable user management (RBAC, SQL, handlers)
├── modules/localllm/    # Local LLM catalog + backends (Pocket LLM port)
├── lib/                 # D1 client, auth, security, sentry
├── config/              # Nav, table, infobar
├── components/          # Shared UI + layout
└── middleware.ts        # Session gate + security headers

migrations/              # Host D1 schema
docs/                    # Architecture, API, modules, usermgt
wrangler.jsonc           # Worker, D1, R2, KV, domain
```

---

## Features

### Production

| Feature | Notes |
|---------|--------|
| Auth | D1 login, httpOnly session, rate-limited |
| User management | CRUD, access types, suspend, stats — [usermgt](./docs/mods/usermgt.md) |
| Local LLM | Pocket LLM model catalog, downloads, chat, Ollama/WebLLM — [localllm](./docs/mods/localllm.md) |
| Products | D1-backed catalog table + forms |
| Dashboard | Overview charts, profile, kbar, themes |
| Security | Middleware, CSP/HSTS, same-origin mutations |

Nav: **Admin Modules → User Management** → `/dashboard/users` (toolbar **Add User**).

### Demo / stub

Kanban, chat, notifications, forms showcase (client-only). Workspaces / team / billing routes remain as stubs (Clerk-era; not production auth).

See [docs/features.md](./docs/features.md).

---

## Documentation

| Topic | Link |
|-------|------|
| Docs home | [docs/README.md](./docs/README.md) |
| Architecture | [docs/architecture/overview.md](./docs/architecture/overview.md) |
| API reference | [docs/api-reference.md](./docs/api-reference.md) |
| Database (D1) | [docs/database.md](./docs/database.md) |
| Security | [docs/security.md](./docs/security.md) |
| Local development | [docs/development.md](./docs/development.md) |
| Cloudflare deploy | [docs/deployment.md](./docs/deployment.md) |
| **User management (exportable)** | [docs/mods/usermgt.md](./docs/mods/usermgt.md) |
| Host users UI | [docs/modules/users.md](./docs/modules/users.md) |
| Auth module | [docs/modules/auth.md](./docs/modules/auth.md) |
| Navigation RBAC | [docs/nav-rbac.md](./docs/nav-rbac.md) |

---

## Deploy (Cloudflare)

```bash
export NEXT_PUBLIC_APP_URL=https://webui.va1.io
export AUTH_SECRET=...          # also: wrangler secret put AUTH_SECRET
export AUTH_COOKIE_SECURE=true
export CLOUDFLARE_ACCOUNT_ID=...
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_D1_DATABASE_ID=e3941d3c-f42a-4a2f-b2a6-93e2d700ff70

bun run db:setup:remote   # first time
bun run deploy
```

Post-deploy checks and bindings: [docs/deployment.md](./docs/deployment.md).

---

## Environment

| File | Purpose | Commit? |
|------|---------|---------|
| `env.example.txt` | Template for `.env` / `.env.local` | Yes |
| `.dev.vars.example` | Template for Wrangler secrets | Yes |
| `.env` / `.env.local` / `.dev.vars` | Real secrets | **No** |

Required for production: `AUTH_SECRET` (Wrangler secret). D1 scripts need Cloudflare account API credentials.

---

## License & heritage

- Project: [github.com/shogun7/webui](https://github.com/shogun7/webui)
- UI starter heritage: [Kiranism/next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter) (MIT)
- Production path: Cloudflare Workers + D1 + custom session auth
