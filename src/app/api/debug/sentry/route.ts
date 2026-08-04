import { isSentryEnabled, SENTRY_DSN, SENTRY_ORG, SENTRY_PROJECT } from '@/lib/sentry/config';
import { captureServerException, captureServerMessage } from '@/lib/sentry/server';
import { NextResponse } from 'next/server';

/**
 * Sends a test error to Sentry (server-side).
 * Production: set ENABLE_SENTRY_TEST=true (or call only in non-prod).
 *
 * Client-side equivalent (browser console after Sentry init):
 *   myUndefinedFunction();
 */
export async function GET() {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_SENTRY_TEST !== 'true') {
    return NextResponse.json({ ok: false, message: 'Not available' }, { status: 404 });
  }

  await captureServerMessage('Sentry ping from webui (va1.io)', 'info');
  await captureServerException(new Error('Sentry test error from webui (va1.io)'), {
    source: 'debug-route',
    note: 'server equivalent of myUndefinedFunction()'
  });

  return NextResponse.json({
    ok: true,
    message: 'Test events sent to Sentry',
    enabled: isSentryEnabled(),
    org: SENTRY_ORG,
    project: SENTRY_PROJECT,
    dsnHost: SENTRY_DSN.split('@')[1]?.split('/')[0] ?? null,
    clientTest:
      'In browser console after page load: myUndefinedFunction();  (or open /debug/sentry-test)'
  });
}
