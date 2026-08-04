import { SignJWT, jwtVerify } from 'jose';
import type { NextRequest, NextResponse } from 'next/server';

export const SESSION_COOKIE = 'webui_session';
const SESSION_TTL = '7d';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;
const ISSUER = 'webui.va1.io';
const AUDIENCE = 'webui';

export type SessionUser = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  status: string;
};

function secretKey() {
  const secret = process.env.AUTH_SECRET || process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('AUTH_SECRET must be set (≥32 chars) in production');
    }
    // Local-only fallback — never used in production Workers
    return new TextEncoder().encode('webui-local-dev-secret-change-me-min-32');
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    role: user.role,
    status: user.status
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(SESSION_TTL)
    .sign(secretKey());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ['HS256']
    });
    const id = Number(payload.sub);
    if (!Number.isFinite(id) || id <= 0 || !payload.email) return null;
    if (payload.status && String(payload.status) !== 'Active') return null;
    return {
      id,
      email: String(payload.email),
      first_name: String(payload.first_name ?? ''),
      last_name: String(payload.last_name ?? ''),
      role: String(payload.role ?? 'User'),
      status: String(payload.status ?? 'Active')
    };
  } catch {
    return null;
  }
}

export function getTokenFromRequest(req: NextRequest): string | null {
  return req.cookies.get(SESSION_COOKIE)?.value ?? null;
}

export async function getSessionFromRequest(req: NextRequest): Promise<SessionUser | null> {
  const token = getTokenFromRequest(req);
  if (!token) return null;
  return verifySessionToken(token);
}

function cookieSecure(): boolean {
  return process.env.AUTH_COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production';
}

export function applySessionCookie(res: NextResponse, token: string) {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure(),
    path: '/',
    maxAge: SESSION_MAX_AGE
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure(),
    path: '/',
    maxAge: 0
  });
}

export function toAvatarUser(user: SessionUser) {
  return {
    fullName: `${user.first_name} ${user.last_name}`.trim() || user.email,
    emailAddresses: [{ emailAddress: user.email }],
    imageUrl: undefined as string | undefined
  };
}
