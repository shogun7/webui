/**
 * @module usermgt/validators
 * Zod contracts for user management API (portable).
 */

import { z } from 'zod';
import { ACCESS_TYPES, USER_STATUSES } from './access';

export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[a-z]/, 'Password needs a lowercase letter')
  .regex(/[A-Z]/, 'Password needs an uppercase letter')
  .regex(/[0-9]/, 'Password needs a number');

export const usernameSchema = z
  .string()
  .trim()
  .min(2)
  .max(40)
  .regex(/^[a-zA-Z0-9._-]+$/, 'Username: letters, numbers, . _ - only')
  .transform((v) => v.toLowerCase());

export const userCreateSchema = z.object({
  username: usernameSchema,
  first_name: z.string().trim().min(1).max(100),
  last_name: z.string().trim().min(1).max(100),
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  phone: z.string().trim().max(40).default(''),
  role: z.enum(ACCESS_TYPES),
  status: z.enum(USER_STATUSES).default('Active'),
  password: strongPasswordSchema
});

export const userUpdateSchema = z.object({
  username: usernameSchema,
  first_name: z.string().trim().min(1).max(100),
  last_name: z.string().trim().min(1).max(100),
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  phone: z.string().trim().max(40).default(''),
  role: z.enum(ACCESS_TYPES),
  status: z.enum([...USER_STATUSES, 'Inactive'] as [string, ...string[]]),
  password: strongPasswordSchema.optional()
});

export const suspendBodySchema = z.object({
  suspended: z.boolean().default(true)
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  roles: z.string().optional(),
  status: z.string().optional(),
  search: z.string().max(200).optional(),
  sort: z.string().max(500).optional()
});

export function parseBody<T>(
  schema: z.ZodType<T>,
  raw: unknown
): { ok: true; data: T } | { ok: false; message: string } {
  const result = schema.safeParse(raw);
  if (!result.success) {
    return { ok: false, message: result.error.issues[0]?.message || 'Invalid request body' };
  }
  return { ok: true, data: result.data };
}
