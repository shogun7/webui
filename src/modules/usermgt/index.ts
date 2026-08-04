/**
 * @module usermgt
 * Exportable user management module for Cloudflare D1 + Next.js + Wrangler.
 *
 * Public surface for other apps / packages:
 *   import {
 *     createUsermgtHandlers,
 *     createD1Adapter,
 *     UserRepository,
 *     ACCESS_TYPES,
 *     USERMGT_MODULE,
 *   } from '@/modules/usermgt'
 *
 * See docs/mods/usermgt.md for full integration guide.
 */

export * from './access';
export * from './types';
export * from './validators';
export * from './password';
export * from './db-adapter';
export * from './repository';
export * from './handlers';

export const USERMGT_MODULE = {
  id: 'usermgt',
  version: '1.1.0',
  title: 'User Management',
  description:
    'Portable staff user directory: D1 storage, rank RBAC, scrypt passwords, secure Next handlers',
  d1Tables: ['users'] as const,
  migrationsDir: 'src/modules/usermgt/migrations',
  apiBase: '/api/users',
  dashboardPath: '/dashboard/users',
  bindings: {
    d1: 'DB'
  },
  wrangler: {
    migrationsApply: 'wrangler d1 migrations apply <db_name> --remote',
    seedHint: 'bun run db:seed',
    deployHint: 'bun run deploy'
  },
  security: {
    auth: 'host session via resolveActor',
    password: 'scrypt N=16384 r=8 p=1',
    mutationRateLimit: '40 / 10min per actor+IP',
    sameOrigin: true,
    fieldStrip: ['password_hash', 'id', 'created_at', 'updated_at', 'last_login_at']
  }
} as const;
