/**
 * Cloudflare D1 client (Workers binding + remote HTTP).
 *
 * 1. OpenNext / Workers: env.DB via getCloudflareContext()
 * 2. Scripts / local next dev: D1 HTTP API (CLOUDFLARE_* env)
 */

/// <reference types="@cloudflare/workers-types" />

export type SqlValue = string | number | null | boolean;

type QueryMeta = { changes: number; last_row_id: number };

function env(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
}

export function localDbPath(): string {
  return env('D1_LOCAL_PATH') || `${process.cwd()}/.data/webui.sqlite`;
}

export function dbMode(): 'd1-binding' | 'remote-d1' {
  return env('CLOUDFLARE_D1_DATABASE_ID') && env('CLOUDFLARE_API_TOKEN')
    ? 'remote-d1'
    : 'd1-binding';
}

async function getD1Binding(): Promise<D1Database | null> {
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const ctx = await getCloudflareContext({ async: true });
    const workerEnv = ctx?.env as { DB?: D1Database } | undefined;
    return workerEnv?.DB ?? null;
  } catch {
    return null;
  }
}

async function d1All<T>(db: D1Database, sql: string, params: SqlValue[]): Promise<T[]> {
  const stmt = db.prepare(sql);
  const bound = params.length ? stmt.bind(...params) : stmt;
  const { results } = await bound.all<T>();
  return results ?? [];
}

async function d1Run(
  db: D1Database,
  sql: string,
  params: SqlValue[]
): Promise<{ changes: number; lastInsertRowid: number }> {
  const stmt = db.prepare(sql);
  const bound = params.length ? stmt.bind(...params) : stmt;
  const result = await bound.run();
  return {
    changes: result.meta.changes ?? 0,
    lastInsertRowid: Number(result.meta.last_row_id ?? 0)
  };
}

async function remoteQuery(sql: string, params: SqlValue[]) {
  const accountId = env('CLOUDFLARE_ACCOUNT_ID');
  const databaseId = env('CLOUDFLARE_D1_DATABASE_ID');
  const token = env('CLOUDFLARE_API_TOKEN');
  if (!accountId || !databaseId || !token) {
    throw new Error(
      'D1 unavailable: no Workers binding and missing CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_D1_DATABASE_ID / CLOUDFLARE_API_TOKEN'
    );
  }

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ sql, params })
    }
  );

  const json = (await res.json()) as {
    success: boolean;
    errors?: { message: string }[];
    result?: { results: Record<string, unknown>[]; meta: QueryMeta }[];
  };

  if (!res.ok || !json.success || !json.result?.[0]) {
    const msg = json.errors?.map((e) => e.message).join('; ') || res.statusText;
    throw new Error(`D1 query failed: ${msg}\nSQL: ${sql}`);
  }

  return json.result[0];
}

export async function dbAll<T = Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = []
): Promise<T[]> {
  const binding = await getD1Binding();
  if (binding) return d1All<T>(binding, sql, params);
  const result = await remoteQuery(sql, params);
  return result.results as T[];
}

export async function dbGet<T = Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = []
): Promise<T | null> {
  const rows = await dbAll<T>(sql, params);
  return rows[0] ?? null;
}

export async function dbRun(
  sql: string,
  params: SqlValue[] = []
): Promise<{ changes: number; lastInsertRowid: number }> {
  const binding = await getD1Binding();
  if (binding) return d1Run(binding, sql, params);
  const result = await remoteQuery(sql, params);
  return {
    changes: result.meta.changes ?? 0,
    lastInsertRowid: result.meta.last_row_id ?? 0
  };
}
