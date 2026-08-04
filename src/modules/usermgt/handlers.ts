/**
 * @module usermgt/handlers
 * Framework-agnostic HTTP handler logic for Next.js route handlers.
 *
 * Export into another app:
 *   const usermgt = createUsermgtHandlers({
 *     resolveActor,
 *     getDb: () => createD1Adapter(env.DB),
 *   });
 */

import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_TYPES, assignableAccessTypes, canManageUsers, normalizeAccessType } from './access';
import { createWebuiDbAdapter, type DbFactory, type UsermgtDb } from './db-adapter';
import { UserRepository } from './repository';
import type { SessionActor } from './types';
import {
  listQuerySchema,
  parseBody,
  suspendBodySchema,
  userCreateSchema,
  userUpdateSchema
} from './validators';

export type ActorResolver = (
  req: NextRequest
) => Promise<{ ok: true; actor: SessionActor } | { ok: false; response: NextResponse }>;

export type UsermgtHandlerOptions = {
  /** Map host session / token → SessionActor */
  resolveActor: ActorResolver;
  /** Optional DB factory (defaults to webui D1 bridge) */
  getDb?: DbFactory;
  /**
   * When true (default), mutating requests require same-origin Origin/Referer
   * or missing Origin (server-to-server / same-site cookie navigations).
   */
  enforceSameOrigin?: boolean;
  /** Max mutating requests per actor+IP per window (default 40 / 10 min) */
  mutationRateLimit?: number;
  mutationRateWindowMs?: number;
};

type RateBucket = { count: number; resetAt: number };
const mutationBuckets = new Map<string, RateBucket>();

function rateLimitLocal(
  key: string,
  limit: number,
  windowMs: number
): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = mutationBuckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    mutationBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  if (bucket.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
    };
  }
  bucket.count += 1;
  return { ok: true, retryAfterSec: 0 };
}

function clientIp(req: Request): string {
  return (
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) {
    // Non-browser clients or same-origin navigations may omit Origin
    const referer = req.headers.get('referer');
    if (!referer) return true;
    try {
      return new URL(referer).origin === req.nextUrl.origin;
    } catch {
      return false;
    }
  }
  try {
    return new URL(origin).origin === req.nextUrl.origin;
  } catch {
    return false;
  }
}

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  const res = NextResponse.json(data, { status });
  res.headers.set('Cache-Control', 'private, no-store');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) res.headers.set(k, v);
  }
  return res;
}

function failStatus(message: string) {
  if (message === 'Forbidden') return 403;
  if (message.includes('not found')) return 404;
  return 400;
}

function stripPrivilegedFields(raw: unknown): unknown {
  if (raw && typeof raw === 'object') {
    const o = { ...(raw as Record<string, unknown>) };
    delete o.password_hash;
    delete o.id;
    delete o.created_at;
    delete o.updated_at;
    delete o.last_login_at;
    return o;
  }
  return raw;
}

export function createUsermgtHandlers(options: UsermgtHandlerOptions | ActorResolver) {
  // Back-compat: createUsermgtHandlers(resolveActor)
  const opts: UsermgtHandlerOptions =
    typeof options === 'function' ? { resolveActor: options } : options;

  const {
    resolveActor,
    getDb = createWebuiDbAdapter,
    enforceSameOrigin = true,
    mutationRateLimit = 40,
    mutationRateWindowMs = 10 * 60 * 1000
  } = opts;

  async function getRepo(): Promise<UserRepository> {
    const db: UsermgtDb = await getDb();
    return new UserRepository(db);
  }

  async function guardMutation(req: NextRequest, actorId: number) {
    if (enforceSameOrigin && !isSameOrigin(req)) {
      return json({ success: false, message: 'Invalid request origin' }, 403);
    }
    const ip = clientIp(req);
    const limited = rateLimitLocal(
      `usermgt:mut:${actorId}:${ip}`,
      mutationRateLimit,
      mutationRateWindowMs
    );
    if (!limited.ok) {
      return json({ success: false, message: 'Too many requests. Try again later.' }, 429, {
        'Retry-After': String(limited.retryAfterSec)
      });
    }
    return null;
  }

  return {
    async list(req: NextRequest) {
      const auth = await resolveActor(req);
      if (!auth.ok) return auth.response;
      if (!canManageUsers(auth.actor.role)) {
        return json({ success: false, message: 'Forbidden' }, 403);
      }

      const q = Object.fromEntries(req.nextUrl.searchParams.entries());
      const parsed = listQuerySchema.safeParse(q);
      if (!parsed.success) {
        return json({ success: false, message: 'Invalid query' }, 400);
      }

      const repo = await getRepo();
      const data = await repo.list(parsed.data);
      return json(data);
    },

    async get(req: NextRequest, idRaw: string) {
      const auth = await resolveActor(req);
      if (!auth.ok) return auth.response;

      const id = Number(idRaw);
      if (!Number.isFinite(id) || id <= 0) {
        return json({ success: false, message: 'Invalid id' }, 400);
      }

      const isSelf = auth.actor.id === id;
      if (!isSelf && !canManageUsers(auth.actor.role)) {
        return json({ success: false, message: 'Forbidden' }, 403);
      }

      const repo = await getRepo();
      const user = await repo.getById(id);
      if (!user) return json({ success: false, message: `User with ID ${id} not found` }, 404);
      return json({ success: true, user });
    },

    async create(req: NextRequest) {
      const auth = await resolveActor(req);
      if (!auth.ok) return auth.response;
      if (!canManageUsers(auth.actor.role)) {
        return json({ success: false, message: 'Forbidden' }, 403);
      }

      const blocked = await guardMutation(req, auth.actor.id);
      if (blocked) return blocked;

      let raw: unknown;
      try {
        raw = await req.json();
      } catch {
        return json({ success: false, message: 'Invalid JSON body' }, 400);
      }
      raw = stripPrivilegedFields(raw);

      const parsed = parseBody(userCreateSchema, raw);
      if (!parsed.ok) return json({ success: false, message: parsed.message }, 400);

      const repo = await getRepo();
      const data = await repo.create(parsed.data, auth.actor);
      if (!data.success) return json(data, failStatus(data.message));
      return json(data, 201);
    },

    async update(req: NextRequest, idRaw: string) {
      const auth = await resolveActor(req);
      if (!auth.ok) return auth.response;

      const id = Number(idRaw);
      if (!Number.isFinite(id) || id <= 0) {
        return json({ success: false, message: 'Invalid id' }, 400);
      }

      if (auth.actor.id !== id && !canManageUsers(auth.actor.role)) {
        return json({ success: false, message: 'Forbidden' }, 403);
      }

      const blocked = await guardMutation(req, auth.actor.id);
      if (blocked) return blocked;

      let raw: unknown;
      try {
        raw = await req.json();
      } catch {
        return json({ success: false, message: 'Invalid JSON body' }, 400);
      }
      raw = stripPrivilegedFields(raw);

      const parsed = parseBody(userUpdateSchema, raw);
      if (!parsed.ok) return json({ success: false, message: parsed.message }, 400);

      const repo = await getRepo();
      const data = await repo.update(id, parsed.data, auth.actor);
      if (!data.success) return json(data, failStatus(data.message));
      return json(data);
    },

    async remove(req: NextRequest, idRaw: string) {
      const auth = await resolveActor(req);
      if (!auth.ok) return auth.response;
      if (!canManageUsers(auth.actor.role)) {
        return json({ success: false, message: 'Forbidden' }, 403);
      }

      const id = Number(idRaw);
      if (!Number.isFinite(id) || id <= 0) {
        return json({ success: false, message: 'Invalid id' }, 400);
      }

      const blocked = await guardMutation(req, auth.actor.id);
      if (blocked) return blocked;

      const repo = await getRepo();
      const data = await repo.remove(id, auth.actor);
      if (!data.success) return json(data, failStatus(data.message));
      return json(data);
    },

    async suspend(req: NextRequest, idRaw: string) {
      const auth = await resolveActor(req);
      if (!auth.ok) return auth.response;
      if (!canManageUsers(auth.actor.role)) {
        return json({ success: false, message: 'Forbidden' }, 403);
      }

      const id = Number(idRaw);
      if (!Number.isFinite(id) || id <= 0) {
        return json({ success: false, message: 'Invalid id' }, 400);
      }

      const blocked = await guardMutation(req, auth.actor.id);
      if (blocked) return blocked;

      let raw: unknown = { suspended: true };
      try {
        raw = await req.json();
      } catch {
        // default suspend
      }
      const parsed = parseBody(suspendBodySchema, raw ?? {});
      if (!parsed.ok) return json({ success: false, message: parsed.message }, 400);

      const repo = await getRepo();
      const data = await repo.setSuspended(id, parsed.data.suspended, auth.actor);
      if (!data.success) return json(data, failStatus(data.message));
      return json(data);
    },

    async accessTypes(req: NextRequest) {
      const auth = await resolveActor(req);
      if (!auth.ok) return auth.response;
      if (!canManageUsers(auth.actor.role)) {
        return json({ success: false, message: 'Forbidden' }, 403);
      }
      const actor = normalizeAccessType(auth.actor.role);
      return json({
        success: true,
        all: [...ACCESS_TYPES],
        assignable: assignableAccessTypes(actor),
        actor
      });
    },

    async stats(req: NextRequest) {
      const auth = await resolveActor(req);
      if (!auth.ok) return auth.response;
      if (!canManageUsers(auth.actor.role)) {
        return json({ success: false, message: 'Forbidden' }, 403);
      }
      const repo = await getRepo();
      return json(await repo.stats());
    }
  };
}

/** Default webui wiring: session cookie actor. */
export async function resolveWebuiActor(
  req: NextRequest
): Promise<{ ok: true; actor: SessionActor } | { ok: false; response: NextResponse }> {
  const { requireSession, isSessionResult } = await import('@/lib/auth/require-session');
  const auth = await requireSession(req);
  if (!isSessionResult(auth)) {
    return { ok: false, response: auth };
  }
  return {
    ok: true,
    actor: {
      id: auth.user.id,
      email: auth.user.email,
      first_name: auth.user.first_name,
      last_name: auth.user.last_name,
      role: auth.user.role,
      status: auth.user.status
    }
  };
}

export const usermgt = createUsermgtHandlers({
  resolveActor: resolveWebuiActor,
  getDb: createWebuiDbAdapter,
  enforceSameOrigin: true
});
