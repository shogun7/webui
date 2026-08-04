/**
 * Browser Sentry — deferred so first paint is not blocked by the SDK.
 */
import { isSentryEnabled, SENTRY_DSN, sentryEnvironment } from '@/lib/sentry/config';

if (typeof window !== 'undefined' && isSentryEnabled()) {
  const idle =
    typeof requestIdleCallback === 'function'
      ? requestIdleCallback
      : (cb: () => void) => setTimeout(cb, 1500);

  idle(() => {
    void import('@sentry/browser').then((Sentry) => {
      Sentry.init({
        dsn: SENTRY_DSN,
        environment: sentryEnvironment(),
        tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 0.5,
        sendDefaultPii: false,
        debug: false
      });
    });
  });
}

export function onRouterTransitionStart() {
  // no-op
}
