# Module: User Management (`usermgt`)

Portable **user administration** for Cloudflare-first apps: D1 storage, rank-based RBAC, suspend/delete rules, scrypt passwords, and Next.js route handlers designed for clean export into other systems.

| | |
|--|--|
| **Module id** | `usermgt` |
| **Version** | `1.1.0` |
| **Code root** | `src/modules/usermgt/` |
| **UI (webui host)** | `src/features/users/` (shadcn data-table + sheet) |
| **API mount** | `/api/users/**` |
| **Dashboard** | `/dashboard/users` |
| **D1 table** | `users` |
| **Cloudflare** | D1 binding `DB`, Wrangler migrations, Workers / OpenNext |
| **CLI** | Wrangler + `scripts/usermgt-migrate.sh` |

---

## 1. Purpose

Provide a **self-contained staff user directory** that:

1. Stores accounts in **Cloudflare D1**
2. Enforces **access hierarchy** (`user` < `admin` < `superadmin`)
3. Exposes a **secure HTTP API** for list/get/create/update/suspend/delete/stats
4. Renders with the host app’s design system (here: shadcn / WebUI)
5. Can be **copied or packaged** into another Next.js + Wrangler project with minimal glue

This module is the production evolution of basic CRUD, aligned with **va1-engine** admin user management (without its custom CSS or monolithic Hono app).

---

## 2. Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│  Host app UI (WebUI shadcn)                                  │
│  features/users  →  table, sheet form, stats, React Query    │
└────────────────────────────┬────────────────────────────────┘
                             │ fetch /api/users/*  (same-origin)
                             ▼
┌─────────────────────────────────────────────────────────────┐
│  Thin Next route handlers                                    │
│  app/api/users/**  →  usermgt.list|create|update|…           │
└────────────────────────────┬────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│  modules/usermgt (exportable)                                │
│  handlers → repository → UsermgtDb → D1                      │
│  access · validators · password · types                      │
└────────────────────────────┬────────────────────────────────┘
                             │
                             ▼
                    Cloudflare D1 (users)
                    binding name: DB
```

### Layer responsibilities

| Layer | Path | Responsibility |
|-------|------|----------------|
| **UI** | `src/features/users/` | Presentation only; host design system |
| **HTTP surface** | `src/app/api/users/` | 3–10 line wrappers → `usermgt` handlers |
| **Module core** | `src/modules/usermgt/` | RBAC, validation, SQL, portable contracts |
| **Auth glue** | `resolveActor` | Maps host session JWT → `SessionActor` |
| **DB glue** | `getDb` / `createD1Adapter` | Inject D1 binding or remote client |
| **Infra** | `wrangler.jsonc` + `migrations/` | D1 binding, schema apply |

---

## 3. Directory map (export set)

```text
src/modules/usermgt/
├── index.ts              # Public exports + USERMGT_MODULE metadata
├── access.ts             # Ranks, assignable types, canManage*
├── types.ts              # ManagedUser, filters, stats, results
├── validators.ts         # Zod API schemas
├── password.ts           # scrypt hash/verify (timing-safe)
├── db-adapter.ts         # UsermgtDb + createD1Adapter + webui bridge
├── repository.ts         # SQL CRUD + RBAC checks + stats()
├── handlers.ts           # createUsermgtHandlers (injectable deps)
└── migrations/
    ├── 0001_users.sql           # Portable base table
    ├── 0001_users_base.sql      # Alias / alternate base
    └── 0002_user_management.sql # Username + normalize roles

# Host wiring (do not copy unless same stack)
src/app/api/users/
src/features/users/
scripts/usermgt-migrate.sh
migrations/                      # Host Wrangler migrations_dir
```

**Minimum copy for a new app:** entire `src/modules/usermgt/` folder.  
Apply portable SQL via Wrangler (`migrations_dir`) or merge into the host’s migration chain.

---

## 4. Data model (D1 / SQLite)

### Table `users`

| Column | Type | Notes |
|--------|------|--------|
| `id` | INTEGER PK AUTOINCREMENT | Stable internal id |
| `username` | TEXT UNIQUE | Lowercase; required for new users |
| `first_name` | TEXT | Required |
| `last_name` | TEXT | Required |
| `email` | TEXT UNIQUE | Lowercase; login identifier |
| `phone` | TEXT | Optional contact |
| `status` | TEXT | `Active` \| `Suspended` \| `Invited` |
| `role` | TEXT | **Access type**: `user` \| `admin` \| `superadmin` |
| `password_hash` | TEXT | `scrypt$salt$hash` (**never** returned by API) |
| `last_login_at` | TEXT | ISO; set on successful login |
| `created_at` | TEXT | ISO |
| `updated_at` | TEXT | ISO |

Indexes: `email`, `role`, `status`, unique `username`.

> **Naming note:** Column `role` stores **access_type** (VA1 terminology). Job titles are not used.

### Password format

```text
scrypt$<salt_hex>$<hash_hex>
params: N=16384, r=8, p=1, keyLen=64
```

Verify always runs scrypt (dummy hash if user missing) to reduce timing / user-enumeration signals.

---

## 5. Access control (RBAC)

```text
ACCESS_RANK:  user=1  <  admin=2  <  superadmin=3
```

| Capability | Rule |
|------------|------|
| List / create / stats / access-types | Actor is `admin` or `superadmin` |
| GET one user | Staff **or** self |
| Assign `user` / `admin` | admin, superadmin |
| Assign `superadmin` | superadmin only |
| Edit target | Self (limited) **or** manage target (rank rules) |
| Change own access type / status | **Denied** (server-enforced) |
| Suspend target | Manage target; not self |
| Delete target | Manage target; not self; superadmin targets only by superadmin |

Implementation: `access.ts` + checks inside `repository.ts`. **Never trust the UI alone.**

---

## 6. HTTP API

Base: `/api/users`  
Auth (webui): session cookie `webui_session` via `resolveWebuiActor`.  
When exporting: replace with your own `resolveActor`.

| Method | Path | Who | Description |
|--------|------|-----|-------------|
| GET | `/api/users` | staff | Paginated list |
| POST | `/api/users` | staff | Create (+ password required) |
| GET | `/api/users/:id` | staff or self | Single public user |
| PUT | `/api/users/:id` | staff or self | Update |
| DELETE | `/api/users/:id` | staff | Hard delete |
| PATCH | `/api/users/:id/suspend` | staff | `{ "suspended": true\|false }` |
| GET | `/api/users/meta/access-types` | staff | `{ all, assignable, actor }` |
| GET | `/api/users/stats` | staff | SQL aggregates for dashboard cards |

### List query params

| Param | Type | Description |
|-------|------|-------------|
| `page` | int ≥1 | Default 1 |
| `limit` | 1–100 | Default 10 |
| `roles` | string | Comma-separated access types |
| `status` | string | Comma-separated statuses |
| `search` | string | username, names, email |
| `sort` | JSON string | `[{ "id": "email", "desc": false }]` |

### Create body (example)

```json
{
  "username": "jdoe",
  "first_name": "Jane",
  "last_name": "Doe",
  "email": "jane@example.com",
  "phone": "",
  "role": "user",
  "status": "Active",
  "password": "Str0ngPass"
}
```

### Public user JSON (never includes secrets)

```json
{
  "id": 1,
  "username": "vheragbay",
  "first_name": "Vher",
  "last_name": "Agbay",
  "email": "vheragbay@gmail.com",
  "phone": "",
  "status": "Active",
  "role": "superadmin",
  "last_login_at": "2026-08-04T02:33:03.093Z",
  "created_at": "...",
  "updated_at": "..."
}
```

### Stats response

```json
{
  "success": true,
  "total": 12,
  "active": 10,
  "suspended": 1,
  "invited": 1,
  "admins": 2,
  "users": 10
}
```

### Error shape

```json
{ "success": false, "message": "Forbidden" }
```

| Status | Meaning |
|--------|---------|
| `400` | Validation / bad input |
| `401` | Unauthenticated |
| `403` | Forbidden / inactive / bad origin |
| `404` | Not found |
| `429` | Mutation rate limit |

All usermgt JSON responses set `Cache-Control: private, no-store`.

---

## 7. Security model

| Control | Detail |
|---------|--------|
| Authentication | Host session JWT; actor re-read on **every** request |
| Authorization | Server-side rank checks on every mutation and list |
| Validation | Zod on all write bodies + list query |
| Field strip | Client cannot set `password_hash`, `id`, timestamps |
| Same-origin | Mutating requests checked against `Origin` / `Referer` |
| Rate limit | 40 mutations / 10 min per actor+IP (in-isolate map) |
| Suspend blocks login | Status must be `Active` at sign-in |
| Secrets | Password hashes never in list/detail responses |
| Cookies | httpOnly session; `Secure` on HTTPS (`AUTH_COOKIE_SECURE`) |
| Headers | Host middleware: CSP, HSTS, nosniff, frame deny |
| Transport | HTTPS on Cloudflare edge |

### Integration security checklist

1. Do **not** expose usermgt routes without `resolveActor`.  
2. Keep `AUTH_SECRET` as a Wrangler **secret** (≥32 random chars).  
3. Apply D1 migrations before first deploy.  
4. Seed one superadmin offline; **never** commit seed passwords.  
5. Prefer `PATCH suspend` over delete for soft lockout.  
6. Keep `enforceSameOrigin: true` for browser-facing mounts.  
7. Re-verify actor role on every request (no cached “is admin” flag alone).

---

## 8. Cloudflare / Wrangler integration

### Bindings (`wrangler.jsonc`)

```jsonc
{
  "name": "webui",
  "compatibility_date": "2026-06-01",
  "compatibility_flags": ["nodejs_compat"],
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "webui",
      "database_id": "<YOUR_D1_UUID>",
      "migrations_dir": "migrations"
    }
  ],
  "routes": [
    { "pattern": "webui.va1.io", "custom_domain": true }
  ]
}
```

The module expects SQL against binding name **`DB`** via:

- **Workers runtime:** `createD1Adapter(env.DB)`
- **webui host:** `createWebuiDbAdapter()` (binding or remote HTTP for scripts)

### Secrets (Wrangler)

```bash
# Session signing — required for host auth, not stored in usermgt
wrangler secret put AUTH_SECRET

# Optional for remote seed scripts (account token is local/env only)
export CLOUDFLARE_ACCOUNT_ID=...
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_D1_DATABASE_ID=<YOUR_D1_UUID>
```

Do **not** put `AUTH_SECRET` or API tokens in `wrangler.jsonc` `vars` (public).

### CLI commands

```bash
# Create DB (once per account)
wrangler d1 create webui

# Apply host migrations (includes usermgt schema deltas)
wrangler d1 migrations apply webui --remote
# or modular helper
bun run usermgt:migrate
bun run usermgt:migrate:local

# Seed superadmin (uses CLOUDFLARE_* + SEED_ADMIN_* env)
bun run db:seed

# Inspect
wrangler d1 execute webui --remote --command \
  "SELECT id, username, email, role, status, last_login_at FROM users;"

# Typegen for bindings
bun run cf-typegen

# Deploy (OpenNext → Workers)
bun run deploy

# Preview Worker locally against remote/local bindings
bun run preview
```

### Env vars

| Variable | Where | Role |
|----------|-------|------|
| `CLOUDFLARE_ACCOUNT_ID` | scripts | Remote D1 HTTP |
| `CLOUDFLARE_API_TOKEN` | scripts | Remote D1 HTTP |
| `CLOUDFLARE_D1_DATABASE_ID` | scripts | Target DB UUID |
| `AUTH_SECRET` | Worker secret | Session JWT |
| `AUTH_COOKIE_SECURE` | vars | `true` on HTTPS |
| `SEED_ADMIN_EMAIL` | seed script | Bootstrap email |
| `SEED_ADMIN_PASSWORD` | seed script | Bootstrap password (local only) |

Workers runtime uses the **D1 binding** (no API token in the Worker).

### Free-tier notes

- Keep Worker bundle under free limits (this host strips heavy optional deps).  
- Prefer SQL aggregates (`stats()`) over loading full user lists for cards.  
- D1: apply migrations with Wrangler; avoid ad-hoc DDL in production handlers.

---

## 9. UI integration (WebUI host)

| Piece | Path / role |
|-------|-------------|
| Nav | **Admin Modules → User Management** → `/dashboard/users` |
| Page | `src/app/dashboard/users/page.tsx` — title + description |
| `UserStats` | Cards: total / active / suspended / staff |
| `UsersTable` | DataTable + toolbar **Add User** + nuqs filters |
| Columns | User (wide) · Access type · Status · Last login · Actions (narrow) |
| `UserFormSheet` | Create/edit sheet (access types from API) |
| `CellAction` | Edit / Suspend / Unsuspend / Delete |
| `UserFormSheetTrigger` | Single **Add User** control in table toolbar |

### CRUD from the UI

| Action | Control |
|--------|---------|
| Create | **Add User** (table toolbar only) |
| Read | Table list + stats |
| Update | Row menu → Edit |
| Suspend | Row menu → Suspend / Unsuspend |
| Delete | Row menu → Delete permanently |

UI **never** implements RBAC alone; row actions hide when forbidden, server still enforces.

Self-edit: profile + password allowed; access type and status selects are disabled.

**Add User** stays visible while auth loads and for staff (`admin`/`superadmin`). Pure `user` roles do not see it after session resolves.

### Host design system constraints

When exporting, **do not copy** `features/users` unless the target uses the same shadcn stack. Prefer:

1. Copy `modules/usermgt`  
2. Re-implement table/form with target UI  
3. Keep API paths or re-mount handlers under a prefix  

---

## 10. Export / integrate into a new system

### Minimal steps (Next.js App Router + Cloudflare)

#### 1. Copy module

```bash
cp -R src/modules/usermgt /path/to/new-app/src/modules/usermgt
```

#### 2. Apply SQL

Copy `src/modules/usermgt/migrations/0001_users.sql` into the target Wrangler `migrations_dir`, or:

```bash
wrangler d1 execute <db_name> --remote --file=src/modules/usermgt/migrations/0001_users.sql
```

#### 3. Bind D1 in `wrangler.jsonc`

```jsonc
"d1_databases": [{
  "binding": "DB",
  "database_name": "myapp",
  "database_id": "<uuid>",
  "migrations_dir": "migrations"
}]
```

#### 4. Implement `resolveActor`

```ts
import { NextRequest, NextResponse } from 'next/server';
import type { ActorResolver } from '@/modules/usermgt';

export const resolveActor: ActorResolver = async (req) => {
  const user = await myAuth.getUser(req); // JWT / Clerk / Access / service token
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
    };
  }
  return {
    ok: true,
    actor: {
      id: user.id,
      email: user.email,
      first_name: user.firstName ?? '',
      last_name: user.lastName ?? '',
      role: user.accessType, // must be user|admin|superadmin
      status: user.isActive ? 'Active' : 'Suspended'
    }
  };
};
```

#### 5. Create handlers with pure D1 adapter

```ts
import {
  createUsermgtHandlers,
  createD1Adapter
} from '@/modules/usermgt';
import { getCloudflareContext } from '@opennextjs/cloudflare'; // or your env access
import { resolveActor } from './resolve-actor';

export const usermgt = createUsermgtHandlers({
  resolveActor,
  getDb: async () => {
    const { env } = await getCloudflareContext({ async: true });
    return createD1Adapter(env.DB);
  },
  enforceSameOrigin: true,
  mutationRateLimit: 40,
  mutationRateWindowMs: 10 * 60 * 1000
});
```

#### 6. Wire thin routes

```ts
// app/api/users/route.ts
import { usermgt } from '@/lib/usermgt'; // your wiring module
import { NextRequest } from 'next/server';

export const GET = (req: NextRequest) => usermgt.list(req);
export const POST = (req: NextRequest) => usermgt.create(req);
```

```ts
// app/api/users/[id]/route.ts
export const GET = async (req, { params }) => usermgt.get(req, (await params).id);
export const PUT = async (req, { params }) => usermgt.update(req, (await params).id);
export const DELETE = async (req, { params }) => usermgt.remove(req, (await params).id);
```

```ts
// app/api/users/[id]/suspend/route.ts
export const PATCH = async (req, { params }) => usermgt.suspend(req, (await params).id);
```

```ts
// app/api/users/stats/route.ts
export const GET = (req) => usermgt.stats(req);
```

```ts
// app/api/users/meta/access-types/route.ts
export const GET = (req) => usermgt.accessTypes(req);
```

#### 7. Deploy

```bash
wrangler d1 migrations apply myapp --remote
wrangler secret put AUTH_SECRET
# seed your first superadmin offline
bun run deploy   # or wrangler deploy
```

### Package export (monorepo)

```json
// packages/usermgt/package.json
{
  "name": "@va1/usermgt",
  "version": "1.1.0",
  "main": "src/index.ts",
  "types": "src/index.ts",
  "exports": {
    ".": "./src/index.ts"
  },
  "peerDependencies": {
    "next": ">=15",
    "zod": ">=3"
  }
}
```

Depend from apps: `"@va1/usermgt": "workspace:*"`.

### Non-Next hosts (Hono on Workers)

Use `UserRepository` + `createD1Adapter` directly; map your router to repository methods with the same RBAC rules. You can skip `handlers.ts` if you do not use Next `NextRequest` / `NextResponse`.

```ts
const repo = new UserRepository(createD1Adapter(env.DB));
const list = await repo.list({ page: 1, limit: 20 });
```

---

## 11. Programmatic API (TypeScript)

```ts
import {
  USERMGT_MODULE,
  createUsermgtHandlers,
  createD1Adapter,
  createWebuiDbAdapter,
  UserRepository,
  ACCESS_TYPES,
  ACCESS_RANK,
  canManageUsers,
  canManageTargetUser,
  assignableAccessTypes,
  hashPassword,
  verifyPassword,
  userCreateSchema,
  userUpdateSchema
} from '@/modules/usermgt';
```

| Export | Use |
|--------|-----|
| `createUsermgtHandlers` | Build HTTP handlers with injected auth + DB |
| `usermgt` | Pre-wired webui singleton |
| `createD1Adapter` | Pure Workers D1 binding |
| `createWebuiDbAdapter` | webui global DB client |
| `UserRepository` | Direct SQL/RBAC without HTTP |
| `ACCESS_*` / `can*` | Share RBAC with UI (display only) |
| `hashPassword` / `verifyPassword` | Login + seed scripts |
| `USERMGT_MODULE` | Discovery metadata for module registries |

### `createUsermgtHandlers` options

| Option | Default | Description |
|--------|---------|-------------|
| `resolveActor` | required | Auth → `SessionActor` |
| `getDb` | `createWebuiDbAdapter` | Async/sync factory → `UsermgtDb` |
| `enforceSameOrigin` | `true` | Block cross-origin mutations |
| `mutationRateLimit` | `40` | Max mutations per window |
| `mutationRateWindowMs` | `600000` | Window length (10 min) |

Back-compat: `createUsermgtHandlers(resolveActor)` still works.

---

## 12. Host app lifecycle (webui)

| Action | Command |
|--------|---------|
| Migrate remote D1 | `bun run db:migrate:remote` or `bun run usermgt:migrate` |
| Seed superadmin | `bun run db:seed` (env-driven) |
| Local dev | `bun run dev` |
| Preview Worker | `bun run preview` |
| Deploy | `bun run deploy` |
| Types from Wrangler | `bun run cf-typegen` |

Seed credentials are **environment-only** (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`). Never commit production passwords.

---

## 13. Future extensions (not in v1.1)

| Feature | Suggested approach |
|---------|-------------------|
| MFA TOTP | New module `mfa` + columns `mfa_*` |
| Activity audit | `user_activity_logs` + middleware logger |
| Soft delete | `deleted_at` + list filter |
| Avatar R2 | `profile_image_url` + R2 binding |
| Google OAuth | Link `google_id` / `auth_provider` |
| Password reset | Token table + Email Worker |
| Durable rate limit | KV / DO instead of in-isolate map |
| Cloudflare Access | Optional staff SSO in front of `/dashboard` |

Keep extensions **outside** core `usermgt` unless needed by all hosts.

---

## 14. Testing checklist

- [ ] Staff can list users; pure `user` role gets `403` on list  
- [ ] Create user with weak password rejected  
- [ ] Admin cannot assign `superadmin`  
- [ ] Superadmin can suspend admin; cannot be suspended by admin  
- [ ] Suspended user cannot login  
- [ ] Delete self rejected  
- [ ] Self cannot change own role/status  
- [ ] Cross-origin mutation rejected when `enforceSameOrigin`  
- [ ] Mutation flood returns `429`  
- [ ] `last_login_at` updates on login  
- [ ] Wrangler migration clean on empty D1  
- [ ] `GET /api/users/stats` matches SQL counts  
- [ ] Deployed Worker serves `/dashboard/users` with session  

### Smoke (production)

```bash
# After login cookie is set in the browser, or with curl -b:
curl -sS -b 'webui_session=...' https://webui.va1.io/api/users/stats
curl -sS -b 'webui_session=...' 'https://webui.va1.io/api/users?page=1&limit=5'
```

---

## 15. Metadata (`USERMGT_MODULE`)

```ts
{
  id: 'usermgt',
  version: '1.1.0',
  title: 'User Management',
  d1Tables: ['users'],
  migrationsDir: 'src/modules/usermgt/migrations',
  apiBase: '/api/users',
  dashboardPath: '/dashboard/users',
  bindings: { d1: 'DB' },
  security: {
    auth: 'host session via resolveActor',
    password: 'scrypt N=16384 r=8 p=1',
    mutationRateLimit: '40 / 10min per actor+IP',
    sameOrigin: true
  }
}
```

Import: `import { USERMGT_MODULE, usermgt, UserRepository } from '@/modules/usermgt'`.

---

## 16. Related docs

- [Database](../database.md)  
- [Security](../security.md)  
- [API reference](../api-reference.md)  
- [Deployment](../deployment.md)  
- [Architecture overview](../architecture/overview.md)  
- [Modules: users](../modules/users.md)  

---

*Maintained for webui @ Cloudflare Workers (OpenNext) + D1 + Wrangler. Designed for clean extraction into other VA1 / Cloudflare systems.*
