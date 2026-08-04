/** Shared Sentry project config (va1io / javascript-nextjs). */

export const SENTRY_DSN =
  process.env.NEXT_PUBLIC_SENTRY_DSN ||
  'https://1a086276c4ce984730fd4592c489aaf1@o4511844258217984.ingest.us.sentry.io/4511844261429248';

export const SENTRY_ORG = process.env.NEXT_PUBLIC_SENTRY_ORG || process.env.SENTRY_ORG || 'va1io';

export const SENTRY_PROJECT =
  process.env.NEXT_PUBLIC_SENTRY_PROJECT || process.env.SENTRY_PROJECT || 'javascript-nextjs';

export function isSentryEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_SENTRY_DISABLED === 'true') return false;
  return Boolean(SENTRY_DSN);
}

export function sentryEnvironment(): string {
  return (
    process.env.SENTRY_ENVIRONMENT ||
    process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ||
    process.env.NODE_ENV ||
    'development'
  );
}

/** Parse public DSN into ingest pieces for the store API. */
export function parseDsn(dsn = SENTRY_DSN) {
  const match = dsn.match(/^https:\/\/([^@]+)@([^/]+)\/(\d+)$/);
  if (!match) return null;
  const [, publicKey, host, projectId] = match;
  return { publicKey, host, projectId };
}
