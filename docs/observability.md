# Observability

## Sentry (va1io)

| Setting | Value |
|---------|--------|
| Organization | `va1io` |
| Project | `javascript-nextjs` |
| Dashboard | https://va1io.sentry.io |
| Environment (prod) | `production` |

DSN is configured via `NEXT_PUBLIC_SENTRY_DSN` (Wrangler `vars` + `.env.local`).

## How reporting works

| Layer | Implementation | Package / method |
|-------|----------------|------------------|
| Browser | `src/instrumentation-client.ts` | `@sentry/browser` |
| Global error UI | `src/app/global-error.tsx` | `captureException` |
| Server request errors | `src/instrumentation.ts` `onRequestError` | Minimal Store API |
| Manual server | `src/lib/sentry/server.ts` | `captureServerException` |

Why not `@sentry/nextjs`? Worker free-plan **script size** exceeded 3 MiB with the full SDK.

## Test tools

| Tool | URL / command |
|------|----------------|
| Client test page | https://webui.va1.io/debug/sentry-test |
| Server test API | `GET /api/debug/sentry` (when `ENABLE_SENTRY_TEST=true`) |
| Browser console | `myUndefinedFunction()` after page load (unhandled ReferenceError) |

Classic Sentry docs snippet:

```js
myUndefinedFunction();
```

Prefer the test page buttons for guaranteed capture + flush.

## Cloudflare

- Worker logs: `wrangler tail webui`
- Observability flag enabled in `wrangler.jsonc`
- Health: `GET /api/health/db`

## Recommended production settings

1. Keep `NEXT_PUBLIC_SENTRY_DISABLED=false` in prod vars  
2. Set `ENABLE_SENTRY_TEST=false` (or remove) after verification  
3. Optionally add `SENTRY_AUTH_TOKEN` in CI for source maps if you reintroduce a full Next SDK on a larger Workers plan  
