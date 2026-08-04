# Deployment (Cloudflare)

## Production targets

| Resource | Name / value |
|----------|----------------|
| GitHub | https://github.com/shogun7/webui |
| Worker | `webui` |
| URL | https://webui.va1.io |
| Account | `8a0e2d7d077a3b76d2d4fd49795671aa` |
| D1 | `webui` / `e3941d3c-f42a-4a2f-b2a6-93e2d700ff70` |
| R2 cache | `webui-next-cache` |
| KV | `WEBUI_CACHE` |

## Deploy command

```bash
# Required for build-time NEXT_PUBLIC_* and D1 tooling
export NEXT_PUBLIC_APP_URL=https://webui.va1.io
export NEXT_PUBLIC_SENTRY_DSN=...
export AUTH_SECRET=...   # also stored as wrangler secret
export AUTH_COOKIE_SECURE=true
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_ACCOUNT_ID=...
export CLOUDFLARE_D1_DATABASE_ID=e3941d3c-f42a-4a2f-b2a6-93e2d700ff70

bun run deploy
# → opennextjs-cloudflare build && opennextjs-cloudflare deploy
```

Load secrets from project env helpers when available:

```bash
. scripts/load-env.sh
```

## First-time platform setup

1. Create D1, KV, R2 (already provisioned for this project)
2. Configure `wrangler.jsonc` bindings + `routes` custom domain
3. Set secret:
   ```bash
   printf '%s' "$AUTH_SECRET" | wrangler secret put AUTH_SECRET
   ```
4. Apply migrations + seed:
   ```bash
   bun run db:setup:remote
   # or
   bun run usermgt:migrate && bun run db:seed
   ```
5. Deploy

## Config files

| File | Role |
|------|------|
| `wrangler.jsonc` | Worker name, domain, bindings, public vars |
| `open-next.config.ts` | R2 incremental cache |
| `public/_headers` | Static asset security/cache headers |
| `migrations/` | Host D1 schema |
| `src/modules/usermgt/migrations/` | Portable usermgt SQL (copy into host as needed) |
| `.open-next/` | Build output (gitignored) |

## Size constraints (free plan)

Cloudflare free Workers scripts max **3 MiB** (compressed).

Mitigations in this project:

- OpenNext + tree-shaking
- No full `@sentry/nextjs` (browser + minimal server reporter)
- No Clerk / sharp in production path
- `images.unoptimized: true`

If deploy fails with size limit, remove large dependencies or upgrade Workers plan.

## Post-deploy checks

```bash
# Health
curl -s https://webui.va1.io/api/health/db

# Login (use your seed credentials)
curl -s -c /tmp/cj.txt -X POST https://webui.va1.io/api/auth/login \
  -H 'content-type: application/json' \
  -H 'origin: https://webui.va1.io' \
  -d '{"email":"'"$SEED_ADMIN_EMAIL"'","password":"'"$SEED_ADMIN_PASSWORD"'"}'

# Users API
curl -s -b /tmp/cj.txt https://webui.va1.io/api/users/stats
curl -s -b /tmp/cj.txt 'https://webui.va1.io/api/users?page=1&limit=5'

# UI
# https://webui.va1.io/dashboard/users  → Add User + table
```

Open https://webui.va1.io/auth/sign-in and sign in with the seed superadmin.

## Rollback

```bash
wrangler rollback
# or
wrangler versions list
wrangler rollback <VERSION_ID>
```

## Related

- [mods/usermgt.md](./mods/usermgt.md) — Wrangler integration for usermgt  
- [security.md](./security.md)  
