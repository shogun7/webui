# Security

## Authentication & sessions

| Control | Detail |
|---------|--------|
| Password storage | scrypt `N=16384,r=8,p=1` → `scrypt$hexSalt$hexHash` |
| Session | JWT HS256 via `jose`, 7-day expiry, issuer `webui.va1.io`, audience `webui` |
| Cookie | `webui_session`, httpOnly, sameSite=lax, secure when `AUTH_COOKIE_SECURE=true` / production |
| Secret | `AUTH_SECRET` Wrangler secret (≥32 chars; never in `vars`) |
| Login verification | Always runs scrypt (dummy hash if user missing) to reduce timing leaks |

## Authorization

| Surface | Rule |
|---------|------|
| `/dashboard/*` | Middleware requires valid JWT |
| `/api/products/*`, `/api/users/*` | Middleware + handler session / RBAC |
| `/api/auth/*` | Public (login/logout/me) |
| Access hierarchy | `user` (1) &lt; `admin` (2) &lt; `superadmin` (3) |
| Staff APIs | `admin` or `superadmin` (`canManageUsers`) |
| Nav items | Client filter only — **not** a security boundary |

Implementation: `src/modules/usermgt/access.ts` + repository checks.

## API hardening (users)

| Control | Detail |
|---------|--------|
| Auth actor | Re-read from session on every request |
| Same-origin | Mutations reject cross-origin `Origin`/`Referer` |
| Mutation rate limit | 40 / 10 min per actor+IP (in-isolate) |
| Login rate limit | **8 / 15 min / IP** |
| Validation | Zod on create/update/list query |
| Field strip | Client cannot set `password_hash`, `id`, timestamps |
| Public JSON | Never includes password hashes |
| Self-protection | Cannot delete/suspend self; cannot change own access type/status |
| Suspend | Status must be `Active` to sign in |
| Cache | `Cache-Control: private, no-store` on usermgt JSON |

## HTTP headers

Applied in middleware (`src/lib/security/headers.ts`) and static `_headers`:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Resource-Policy: same-origin`
- `Strict-Transport-Security` when secure cookies / production
- Content-Security-Policy (app + Sentry ingest)
- Long-cache for `/_next/static/*`

## Secrets inventory

| Secret / env | Where |
|--------------|--------|
| `AUTH_SECRET` | Wrangler secret + `.dev.vars` local |
| `CLOUDFLARE_API_TOKEN` | Local scripts / CI only |
| `CLOUDFLARE_ACCOUNT_ID` | Local scripts / CI only |
| `NEXT_PUBLIC_SENTRY_DSN` | Public by design (client) |
| `SENTRY_AUTH_TOKEN` | Optional CI source maps |
| `SEED_ADMIN_PASSWORD` | Seed script only; never commit |

## Threat notes

- **Free Worker size limit** constrained full Sentry SDK; lightweight reporter is intentional.
- **In-memory rate limits** reset per isolate; upgrade to KV/Durable Object for global limits if needed.
- **Demo modules** (kanban/chat) are not multi-tenant secure stores.
- **Clerk** is not part of the production trust boundary.
- **Nav RBAC** is UX only; APIs always re-check.

## Checklist before production changes

1. Rotate `AUTH_SECRET` if leaked  
2. Re-seed or rotate admin password offline  
3. Confirm `AUTH_COOKIE_SECURE=true` on HTTPS  
4. Disable `ENABLE_SENTRY_TEST` when finished debugging  
5. Review Wrangler `vars` for accidental secret leakage (public only)  
6. Confirm D1 migrations applied before deploy  

## Related

- [mods/usermgt.md](./mods/usermgt.md) — module security model  
- [api-reference.md](./api-reference.md)  
