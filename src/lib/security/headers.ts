import type { NextResponse } from 'next/server';

/** Baseline security headers for all responses. */
export function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
  );
  res.headers.set('X-DNS-Prefetch-Control', 'on');
  res.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  res.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  // Avoid caching authenticated HTML/API by default at shared caches
  if (!res.headers.has('Cache-Control')) {
    res.headers.set('Cache-Control', 'private, no-store');
  }

  if (process.env.AUTH_COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production') {
    res.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  // CSP: allow app + Sentry ingest; no inline scripts except Next's nonce-less bootstrap needs 'unsafe-inline' for styles
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://api.slingacademy.com",
    "font-src 'self' data:",
    "connect-src 'self' https://*.ingest.sentry.io https://*.ingest.us.sentry.io",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'"
  ].join('; ');
  res.headers.set('Content-Security-Policy', csp);

  return res;
}
