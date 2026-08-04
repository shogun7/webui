# Module: Auth

## Purpose

Authenticate operators against the **D1 `users`** table and issue a signed session for dashboard access.

Access types (column `role`): `user` | `admin` | `superadmin` — see [usermgt](../mods/usermgt.md).

## Routes

| Path | Description |
|------|-------------|
| `/auth/sign-in` | Credentials form |
| `/auth/sign-up` | Closed registration message |
| `/` | Redirects by session → overview or sign-in |

## API

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/login` | Public | Email + password → set cookie |
| POST | `/api/auth/logout` | Public | Clear cookie |
| GET | `/api/auth/me` | Session | Current user or 401 |

## Implementation map

| Concern | File |
|---------|------|
| Sign-in UI | `src/features/auth/components/sign-in-view.tsx`, `user-auth-form.tsx` |
| Session JWT | `src/lib/auth/session.ts` |
| Server session | `src/lib/auth/server.ts` |
| Route guard helper | `src/lib/auth/require-session.ts` |
| Client session | `src/components/layout/auth-provider.tsx` → `useAppAuth` |
| Middleware gate | `src/middleware.ts` |
| Password crypto | `src/modules/usermgt/password.ts` (re-export `lib/db/password`) |
| User lookup | `src/lib/db/users.ts` → usermgt / `getUserByEmail` |

## Rules

- Passwords never returned in API responses.
- Failed logins return a single message: `Invalid email or password` (no user enumeration).
- Inactive users (`status !== 'Active'`) cannot sign in (including Suspended / Invited).
- Cookie flags: `httpOnly`, `sameSite=lax`, `secure` when `AUTH_COOKIE_SECURE=true` or production.
- Login rate limit: **8 attempts / 15 minutes / IP** (`src/lib/security/rate-limit.ts`).
- Successful login updates `last_login_at` and normalizes access type via `normalizeAccessType`.
- JWT claims: `sub` (id), `email`, `first_name`, `last_name`, `role`, `status`.

## Default seed user

See [docs/README.md](../README.md#default-seed-admin). Re-seed remote with:

```bash
bun run db:setup:remote
```

Seed account is provisioned as **`superadmin`**.
