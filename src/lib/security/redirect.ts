/** Only allow same-origin relative paths (blocks open redirects). */
export function safeRedirectPath(raw: string | null | undefined, fallback = '/dashboard/overview') {
  if (!raw) return fallback;
  const path = raw.trim();
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return fallback;
  if (path.includes('://')) return fallback;
  // Block protocol-relative and encoded tricks
  try {
    const decoded = decodeURIComponent(path);
    if (decoded.includes('://') || decoded.startsWith('//')) return fallback;
  } catch {
    return fallback;
  }
  return path;
}
