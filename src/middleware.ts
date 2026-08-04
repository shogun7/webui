import { getSessionFromRequest } from '@/lib/auth/session';
import { applySecurityHeaders } from '@/lib/security/headers';
import { safeRedirectPath } from '@/lib/security/redirect';
import { NextRequest, NextResponse } from 'next/server';

const PROTECTED_PAGE = /^\/dashboard(\/|$)/;
const PROTECTED_API = /^\/api\/(products|users)(\/|$)/; // includes /api/users/**
const PUBLIC_AUTH_API = /^\/api\/auth\/(login|logout|me)$/;
const BLOCKED_IN_PROD = /^\/(debug|api\/debug)(\/|$)/;

function isPublicAsset(pathname: string) {
  return (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|woff2?)$/i.test(pathname)
  );
}

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (isPublicAsset(pathname)) {
    const res = NextResponse.next();
    // Static assets: allow long cache (public _headers also set for /_next/static)
    res.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    return applySecurityHeaders(res);
  }

  // Hide debug surfaces in production unless explicitly enabled
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.ENABLE_SENTRY_TEST !== 'true' &&
    BLOCKED_IN_PROD.test(pathname)
  ) {
    return applySecurityHeaders(new NextResponse(null, { status: 404 }));
  }

  if (PUBLIC_AUTH_API.test(pathname)) {
    return applySecurityHeaders(NextResponse.next());
  }

  const needsAuth = PROTECTED_PAGE.test(pathname) || PROTECTED_API.test(pathname);

  if (needsAuth) {
    const session = await getSessionFromRequest(req);
    if (!session) {
      if (PROTECTED_API.test(pathname)) {
        return applySecurityHeaders(
          NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
        );
      }
      const signIn = new URL('/auth/sign-in', req.url);
      signIn.searchParams.set('redirect_url', safeRedirectPath(pathname));
      return applySecurityHeaders(NextResponse.redirect(signIn));
    }
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$).*)'
  ]
};
