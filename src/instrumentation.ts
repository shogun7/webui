/**
 * Server/edge instrumentation — lightweight Sentry (no @sentry/nextjs).
 */
export async function register() {
  // Server errors are reported via captureServerException at boundaries/routes.
}

export async function onRequestError(
  error: { digest: string } & Error,
  request: {
    path: string;
    method: string;
    headers: { get(name: string): string | null };
  },
  context: { routerKind: string; routePath: string; routeType: string }
) {
  const { captureServerException } = await import('@/lib/sentry/server');
  await captureServerException(error, {
    path: request.path,
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
    digest: error.digest
  });
}
