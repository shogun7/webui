import { ACCESS_TYPES } from '@/lib/access-types';
import * as z from 'zod';

export const userSchema = z.object({
  username: z
    .string()
    .min(2, 'Username must be at least 2 characters')
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Letters, numbers, . _ - only'),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email('Please enter a valid email'),
  phone: z.string(),
  role: z.enum(ACCESS_TYPES),
  status: z.enum(['Active', 'Suspended', 'Invited']),
  password: z.string().optional()
});

export type UserFormValues = z.infer<typeof userSchema>;
