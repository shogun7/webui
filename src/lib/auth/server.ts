import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken, type SessionUser } from './session';

export async function getServerSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
