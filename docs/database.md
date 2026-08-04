# Database (Cloudflare D1)

## Instance

| Property | Value |
|----------|--------|
| Name | `webui` |
| Binding | `DB` |
| ID | `e3941d3c-f42a-4a2f-b2a6-93e2d700ff70` |
| Config | `wrangler.jsonc` → `d1_databases` |
| Host migrations | `migrations/` |
| Portable usermgt SQL | `src/modules/usermgt/migrations/` |

## Access paths

```text
Worker runtime  →  getCloudflareContext().env.DB  →  D1Database
Scripts / seed  →  D1 HTTP API (account + token + database id)
```

Implementation: `src/lib/db/client.ts`.  
User management SQL: `src/modules/usermgt/repository.ts` via `UsermgtDb` adapter.

## Schema

Applied by:

1. `migrations/0001_init.sql` — base `users` + `products`
2. `migrations/0002_user_management.sql` — username, last login, access-type normalize

### `users` (current)

| Column | Type | Notes |
|--------|------|--------|
| `id` | INTEGER PK | Auto-increment |
| `username` | TEXT UNIQUE | Lowercase; required for new users |
| `first_name` | TEXT | Required |
| `last_name` | TEXT | Required |
| `email` | TEXT UNIQUE | Lowercase; login identifier |
| `phone` | TEXT | Default `''` |
| `status` | TEXT | `Active` \| `Suspended` \| `Invited` |
| `role` | TEXT | **Access type:** `user` \| `admin` \| `superadmin` |
| `password_hash` | TEXT | `scrypt$salt$hash` (never returned by API) |
| `last_login_at` | TEXT | ISO; set on successful login |
| `created_at` | TEXT | ISO |
| `updated_at` | TEXT | ISO |

Indexes: `email`, `role`, `status`, unique `username`.

> **Naming:** column `role` stores **access type** (VA1 terminology). Values are lowercase.

### `products`

| Column | Type | Notes |
|--------|------|--------|
| `id` | INTEGER PK | Auto-increment |
| `name` | TEXT | Required |
| `description` | TEXT | |
| `price` | REAL | |
| `category` | TEXT | |
| `photo_url` | TEXT | |
| `created_at` | TEXT | |
| `updated_at` | TEXT | |

Indexes: `category`, `name`.

## Repositories / modules

| Concern | Path |
|---------|------|
| **User management (exportable)** | `src/modules/usermgt/` |
| Users shim (compat) | `src/lib/db/users.ts` → re-exports usermgt |
| Password | `src/modules/usermgt/password.ts` (`src/lib/db/password.ts` re-exports) |
| Products | `src/lib/db/products.ts` |
| Shared types | `src/lib/db/types.ts` |

## Commands

```bash
# Apply host migrations (remote)
bun run db:migrate:remote
# or modular helper
bun run usermgt:migrate
bun run usermgt:migrate:local

# Seed superadmin + sample products
bun run db:seed

# Migrate + seed remote
bun run db:setup:remote

# Inspect
wrangler d1 execute webui --remote --command \
  "SELECT id, username, email, role, status, last_login_at FROM users;"
```

## Seed behavior

- Upserts admin by email (`ON CONFLICT(email) DO UPDATE`)
- Sets access type **`superadmin`** for the seed account
- Inserts sample products only when product count is 0
- Credentials from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (never commit secrets)

## Related

- [mods/usermgt.md](./mods/usermgt.md) — portable schema + export
- [api-reference.md](./api-reference.md)
