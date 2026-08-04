import { clearSessionCookie } from '@/lib/auth/session';
import { NextResponse } from 'next/server';

export async function POST() {
  const res = NextResponse.json({ success: true, message: 'Signed out' });
  clearSessionCookie(res);
  return res;
}
