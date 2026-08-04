/**
 * @module usermgt/db-adapter
 * Thin SQL adapter interface so usermgt can run on:
 * - Cloudflare D1 binding (Workers / OpenNext)
 * - Remote D1 HTTP (host scripts)
 * - Any backend that implements UsermgtDb
 */

export type SqlValue = string | number | null | boolean;

export type UsermgtDb = {
  all<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T | null>;
  run(sql: string, params?: SqlValue[]): Promise<{ changes: number; lastInsertRowid: number }>;
};

export type DbFactory = () => Promise<UsermgtDb> | UsermgtDb;

/**
 * Pure D1 binding adapter — preferred when exporting to another Worker.
 *
 * @example
 * ```ts
 * const db = createD1Adapter(env.DB);
 * const repo = new UserRepository(db);
 * ```
 */
export function createD1Adapter(d1: D1Database): UsermgtDb {
  return {
    async all(sql, params = []) {
      const stmt = d1.prepare(sql);
      const result = await (params.length ? stmt.bind(...params) : stmt).all();
      return (result.results ?? []) as never[];
    },
    async get(sql, params = []) {
      const stmt = d1.prepare(sql);
      const row = await (params.length ? stmt.bind(...params) : stmt).first();
      return (row as never) ?? null;
    },
    async run(sql, params = []) {
      const stmt = d1.prepare(sql);
      const result = await (params.length ? stmt.bind(...params) : stmt).run();
      return {
        changes: result.meta.changes ?? 0,
        lastInsertRowid: Number(result.meta.last_row_id ?? 0)
      };
    }
  };
}

/** Bridge to webui's global D1 client (binding or remote HTTP). */
export async function createWebuiDbAdapter(): Promise<UsermgtDb> {
  const { dbAll, dbGet, dbRun } = await import('@/lib/db/client');
  return {
    all: (sql, params = []) => dbAll(sql, params),
    get: (sql, params = []) => dbGet(sql, params),
    run: (sql, params = []) => dbRun(sql, params)
  };
}
