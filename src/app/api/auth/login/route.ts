import { applySessionCookie, createSessionToken, type SessionUser } from '@/lib/auth/session';
import { getUserByEmail } from '@/lib/db/users';
import { verifyPassword } from '@/lib/db/password';
import { clientIp, rateLimit } from '@/lib/security/rate-limit';
import { loginSchema, parseJsonBody } from '@/lib/security/validate';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  const limited = rateLimit(`login:${ip}`, 8, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json(
      { success: false, message: 'Too many login attempts. Try again later.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limited.retryAfterSec) }
      }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = parseJsonBody(loginSchema, raw);
  if (!parsed.ok) {
    return NextResponse.json({ success: false, message: parsed.message }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const password = parsed.data.password;

  const fail = () =>
    NextResponse.json({ success: false, message: 'Invalid email or password' }, { status: 401 });

  const row = await getUserByEmail(email);
  // Always run verifyPassword (dummy hash path if user missing) to reduce timing leaks
  const ok = verifyPassword(password, row?.password_hash ?? null);
  if (!row || !ok) {
    return fail();
  }

  // Suspended / Invited / Inactive cannot sign in
  if (row.status !== 'Active') {
    return NextResponse.json({ success: false, message: 'Account is not active' }, { status: 403 });
  }

  try {
    const { touchLastLogin } = await import('@/lib/db/users');
    await touchLastLogin(row.id);
  } catch {
    // non-fatal if column missing pre-migration
  }

  const { normalizeAccessType } = await import('@/lib/access-types');
  const sessionUser: SessionUser = {
    id: row.id,
    email: row.email,
    first_name: row.first_name,
    last_name: row.last_name,
    role: normalizeAccessType(row.role),
    status: row.status
  };

  const token = await createSessionToken(sessionUser);
  const res = NextResponse.json({
    success: true,
    message: 'Signed in',
    user: sessionUser
  });
  applySessionCookie(res, token);
  return res;
}
