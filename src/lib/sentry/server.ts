/**
 * Minimal server-side Sentry reporter (no heavy SDK).
 * Uses Sentry Store API so Cloudflare Worker size stays under free limits.
 */

import { isSentryEnabled, parseDsn, sentryEnvironment } from './config';

export async function captureServerException(
  error: unknown,
  context?: Record<string, unknown>
): Promise<void> {
  if (!isSentryEnabled()) return;

  const dsn = parseDsn();
  if (!dsn) return;

  const err =
    error instanceof Error ? error : new Error(typeof error === 'string' ? error : 'Unknown error');

  const event = {
    event_id: crypto.randomUUID().replace(/-/g, ''),
    timestamp: Date.now() / 1000,
    platform: 'node',
    level: 'error',
    environment: sentryEnvironment(),
    server_name: 'webui',
    release: process.env.CF_VERSION_METADATA || process.env.npm_package_version,
    exception: {
      values: [
        {
          type: err.name || 'Error',
          value: err.message,
          stacktrace: err.stack
            ? {
                frames: err.stack
                  .split('\n')
                  .slice(1)
                  .map((line) => ({ filename: line.trim(), function: '?' }))
                  .reverse()
              }
            : undefined
        }
      ]
    },
    tags: {
      runtime: process.env.NEXT_RUNTIME || 'server',
      ...(context?.tags as object)
    },
    extra: context
  };

  const url = `https://${dsn.host}/api/${dsn.projectId}/store/`;
  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sentry-Auth': [
          'Sentry sentry_version=7',
          `sentry_key=${dsn.publicKey}`,
          `sentry_client=webui-minimal/1.0`
        ].join(', ')
      },
      body: JSON.stringify(event)
    });
  } catch {
    // never throw from error reporter
  }
}

export async function captureServerMessage(
  message: string,
  level: 'info' | 'warning' | 'error' = 'info'
): Promise<void> {
  if (!isSentryEnabled()) return;
  const dsn = parseDsn();
  if (!dsn) return;

  const event = {
    event_id: crypto.randomUUID().replace(/-/g, ''),
    timestamp: Date.now() / 1000,
    platform: 'node',
    level,
    environment: sentryEnvironment(),
    message,
    server_name: 'webui'
  };

  const url = `https://${dsn.host}/api/${dsn.projectId}/store/`;
  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sentry-Auth': [
          'Sentry sentry_version=7',
          `sentry_key=${dsn.publicKey}`,
          `sentry_client=webui-minimal/1.0`
        ].join(', ')
      },
      body: JSON.stringify(event)
    });
  } catch {
    // ignore
  }
}
