/**
 * App-level validators — user CRUD schemas live in @/modules/usermgt.
 */
import { z } from 'zod';
export {
  parseBody as parseJsonBody,
  userCreateSchema,
  userUpdateSchema as userMutationSchema,
  strongPasswordSchema,
  listQuerySchema
} from '@/modules/usermgt/validators';

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
});

export const productMutationSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).default(''),
  price: z.coerce.number().finite().min(0).max(1_000_000_000),
  category: z.string().trim().min(1).max(100),
  photo_url: z
    .string()
    .max(2000)
    .optional()
    .refine((v) => !v || v === '' || /^https?:\/\//i.test(v), 'photo_url must be http(s)')
});
