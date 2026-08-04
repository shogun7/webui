# Architecture overview

WebUI is a **Next.js App Router** dashboard packaged for **Cloudflare Workers** with **OpenNext**, backed by **Cloudflare D1**.

## High-level diagram

```text
┌─────────────────────────────────────────────────────────────┐
│  Browser (webui.va1.io)                                      │
│  React 19 · TanStack Query · Zustand · shadcn/ui             │
└───────────────────────────┬─────────────────────────────────┘
                            │ HTTPS
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  Cloudflare Worker (OpenNext)                                │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────┐ │
│  │ Middleware  │→ │ App Router   │→ │ Route Handlers /api │ │
│  │ session JWT │  │ RSC pages    │  │ auth · users · prod │ │
│  └─────────────┘  └──────────────┘  └──────────┬──────────┘ │
│         │                    │                   │           │
│         │                    │                   ▼           │
│         │                    │         ┌──────────────────┐  │
│         │                    │         │ modules/usermgt  │  │
│         │                    │         │ lib/db (D1)      │  │
│         │                    │         └────────┬─────────┘  │
└─────────┼────────────────────┼──────────────────┼────────────┘
          │                    │                  │
          ▼                    ▼                  ▼
   Cookie: webui_session   R2 / KV cache      D1 database
   (httpOnly JWT)          (OpenNext ISR)     users, products
```

## Layers

| Layer | Responsibility | Primary paths |
|-------|----------------|---------------|
| **Presentation** | Pages, layouts, UI components | `src/app/**`, `src/components/**` |
| **Features** | Domain UI + client data hooks | `src/features/**` |
| **API** | Thin HTTP wrappers | `src/app/api/**` |
| **Portable modules** | Exportable domain (RBAC, SQL, handlers) | `src/modules/usermgt/**` |
| **Domain glue** | Auth session, D1 client, shims | `src/lib/auth/**`, `src/lib/db/**` |
| **Cross-cutting** | Security headers, rate limit, Sentry | `src/lib/security/**`, `src/middleware.ts` |

## Feature-based structure

Business UI lives under `src/features/<name>/` with a consistent shape:

```text
features/<module>/
├── api/           # queries, mutations, service, types (when data-backed)
├── components/    # screens and tables
├── schemas/       # Zod (forms)
└── utils/         # Zustand stores, helpers (client-only modules)
```

Exportable logic (e.g. user management) lives under `src/modules/<name>/` so other Cloudflare apps can copy or package it without the host UI.

Route files under `src/app/dashboard/...` stay thin: they compose feature components and metadata.

## Data access pattern

1. **Server components / prefetch** call feature `service.ts` → on the server, services import `lib/db/*` or module repositories.
2. **Browser** calls the same service → `apiClient` → `/api/*` → module handlers / `lib/db/*`.
3. **TanStack Query** hydrates lists (users, products) via `prefetchQuery` + `HydrationBoundary`.

User management specifically:

```text
features/users → /api/users/* → modules/usermgt handlers
  → UserRepository → UsermgtDb → D1
```

## Runtime modes

| Mode | How D1 is reached |
|------|-------------------|
| **Production Worker** | Binding `env.DB` via `getCloudflareContext()` / OpenNext |
| **Local Next + scripts** | D1 HTTP API (`CLOUDFLARE_*` + `CLOUDFLARE_D1_DATABASE_ID`) |
| **Exported module** | `createD1Adapter(env.DB)` injected into handlers |

## Related docs

- [Tech stack](./tech-stack.md)
- [System flow](./system-flow.md)
- [Database](../database.md)
- [User management module](../mods/usermgt.md)
- [Deployment](../deployment.md)
