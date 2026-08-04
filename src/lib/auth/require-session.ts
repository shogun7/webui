import { getSessionFromRequest, type SessionUser } from '@/lib/auth/session';
import { NextRequest, NextResponse } from 'next/server';

export async function requireSession(
  req: NextRequest
): Promise<{ user: SessionUser } | NextResponse> {
  const user = await getSessionFromRequest(req);
  if (!user) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }
  if (user.status !== 'Active') {
    return NextResponse.json({ success: false, message: 'Account is not active' }, { status: 403 });
  }
  return { user };
}

export function isSessionResult(
  value: { user: SessionUser } | NextResponse
): value is { user: SessionUser } {
  return !(value instanceof NextResponse) && 'user' in value;
}
