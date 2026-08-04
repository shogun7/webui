import { ACCESS_TYPES } from '@/lib/access-types';

export const ROLE_OPTIONS = ACCESS_TYPES.map((value) => ({
  value,
  label: value === 'superadmin' ? 'Superadmin' : value.charAt(0).toUpperCase() + value.slice(1)
}));

export const STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Suspended', label: 'Suspended' },
  { value: 'Invited', label: 'Invited' }
];
