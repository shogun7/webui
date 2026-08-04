/// <reference types="@cloudflare/workers-types" />

interface CloudflareEnv {
  DB: D1Database;
  WEBUI_CACHE: KVNamespace;
  NEXT_INC_CACHE_R2_BUCKET: R2Bucket;
  ASSETS: Fetcher;
  WORKER_SELF_REFERENCE: Service;
  IMAGES?: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): { output(): Promise<Response> };
    };
  };
  NEXT_PUBLIC_APP_URL?: string;
  NEXT_PUBLIC_SENTRY_DISABLED?: string;
  AUTH_SECRET?: string;
  AUTH_COOKIE_SECURE?: string;
  CLERK_SECRET_KEY?: string;
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?: string;
}

declare global {
  // eslint-disable-next-line no-var
  var Cloudflare: { env?: CloudflareEnv } | undefined;
}

export type { CloudflareEnv };
