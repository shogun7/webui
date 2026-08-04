# System flows

## 1. Request lifecycle (production)

```text
Client request
    │
    ▼
Cloudflare edge → Worker (OpenNext)
    │
    ▼
middleware.ts
    ├─ public assets / /api/auth/*  → continue + security headers
    ├─ /dashboard/* without session → redirect /auth/sign-in
    ├─ /api/products|users no session → 401 JSON
    └─ session valid → continue
    │
    ▼
Next App Router
    ├─ RSC page (optional DB via service → D1)
    ├─ Route Handler (/api/*)
    └─ Static assets (ASSETS binding)
```

## 2. Authentication flow

```text
┌──────────────┐     POST /api/auth/login      ┌─────────────┐
│ Sign-in form │ ────────────────────────────► │ login route │
│ email+pass   │                               └──────┬──────┘
└──────────────┘                                      │
                                                      ▼
                                            rate limit (8/15m/IP)
                                                      │
                                                      ▼
                                            D1: getUserByEmail
                                            scrypt verifyPassword
                                            status === Active?
                                                      │
                         ┌────────────────────────────┼────────────────┐
                         │ fail                       │ ok             │
                         ▼                            ▼                │
                   401 Invalid               JWT (jose HS256)           │
                   email/password            cookie webui_session       │
                                                      │                │
                                                      ▼                │
                                             touch last_login_at        │
                                             redirect dashboard         │
                                                      │                │
┌──────────────┐     GET /api/auth/me                  │                │
│ AuthProvider │ ◄────────────────────────────────────┘                │
│ useAppAuth   │     cookie verified                                   │
│ sidebar/nav  │                                                       │
└──────────────┘                                                       │
                                                                       │
POST /api/auth/logout → clear cookie ──────────────────────────────────┘
```

**Session payload (JWT claims):** `sub` (user id), `email`, `first_name`, `last_name`, `role` (access type), `status`.

**Signing secret:** `AUTH_SECRET` (Wrangler secret in production).

## 3. User management data flow

```text
/dashboard/users (RSC)
    │
    ├─ searchParamsCache (nuqs server)
    ├─ prefetchQuery(usersQueryOptions)
    │       │
    │       ▼
    │   service.getUsers ──► lib/db/users ──► usermgt repository ──► D1
    │
    └─ HydrationBoundary
            │
            ▼
        UsersTable + UserStats + Add User
            │  mutate (create/update/suspend/delete)
            ▼
        apiClient /api/users/**
            │
            ▼
        modules/usermgt handlers
            ├─ resolveWebuiActor (session)
            ├─ staff / rank RBAC
            ├─ same-origin + mutation rate limit
            ├─ Zod validation
            └─ UserRepository ──► D1
```

## 4. Products data flow

Same pattern as users (list prefetch + client mutations) via `lib/db/products` and `/api/products`.

## 5. Client-only modules (no D1)

| Module | Storage | Persistence |
|--------|---------|-------------|
| Kanban | Zustand | Memory |
| Chat | Zustand + demo data | Memory |
| Notifications | Zustand | Memory |

These demonstrate UI patterns; they are not synchronized to D1.

## 6. Deploy flow

```text
bun run deploy
    │
    ├─ next build
    ├─ opennextjs-cloudflare build  → .open-next/
    └─ opennextjs-cloudflare deploy → Wrangler
            │
            ├─ Worker script + assets
            ├─ Bindings: DB, R2, KV, ASSETS, IMAGES
            ├─ Route: webui.va1.io
            └─ Secrets: AUTH_SECRET (and others as set)
```

## 7. Error reporting flow

```text
Browser exception
    → @sentry/browser (instrumentation-client)
    → Sentry ingest (va1io / javascript-nextjs)

Server / route error
    → onRequestError / captureServerException
    → Sentry Store API (minimal HTTP, no full Next SDK)
```

## 8. Seed / migrate flow

```text
bun run db:migrate:remote   # wrangler d1 migrations apply webui --remote
bun run usermgt:migrate     # same helper for module docs
bun run db:seed             # uses CLOUDFLARE_D1_* → remote HTTP
# or
bun run db:setup:remote
```

Seeds **superadmin** user and sample products if the products table is empty.
