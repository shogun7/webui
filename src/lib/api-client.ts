/**
 * Fetch helper for /api/* routes.
 * Browser: relative URLs work.
 * Server (RSC / prefetch): needs absolute origin.
 */

function getOrigin(): string {
  if (typeof window !== 'undefined') {
    return '';
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '');
  if (appUrl) return appUrl;

  const vercel = process.env.VERCEL_URL?.replace(/\/$/, '');
  if (vercel) return vercel.startsWith('http') ? vercel : `https://${vercel}`;

  const port = process.env.PORT || '3000';
  return `http://localhost:${port}`;
}

const API_PREFIX = '/api';

export async function apiClient<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${getOrigin()}${API_PREFIX}${path}`;

  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    credentials: 'include',
    cache: 'no-store',
    ...options
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = (await res.json()) as { message?: string; success?: boolean };
      if (body?.message) detail = body.message;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new Error(detail || `API error: ${res.status}`);
  }

  return res.json() as Promise<T>;
}
