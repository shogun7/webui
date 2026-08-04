/**
 * @module usermgt/types
 * Portable user entity types for D1-backed user management.
 */

import type { AccessType, UserStatus } from './access';

export type ManagedUser = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  status: UserStatus | string;
  /** Access type stored in D1 `role` column */
  role: AccessType | string;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ManagedUserRow = ManagedUser & {
  password_hash: string | null;
};

export type UserCreateInput = {
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  role: AccessType | string;
  status?: UserStatus | string;
  password: string;
};

export type UserUpdateInput = {
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  role: AccessType | string;
  status: UserStatus | string;
  password?: string;
};

export type UserListFilters = {
  page?: number;
  limit?: number;
  roles?: string | string[];
  status?: string | string[];
  search?: string;
  sort?: string;
};

export type UserListResult = {
  success: true;
  time: string;
  message: string;
  total_users: number;
  offset: number;
  limit: number;
  users: ManagedUser[];
};

export type UserMutationResult =
  | { success: true; message: string; user: ManagedUser | null }
  | { success: false; message: string };

export type AccessTypesMeta = {
  success: true;
  all: AccessType[];
  assignable: AccessType[];
  actor: AccessType;
};

export type UserStatsResult = {
  success: true;
  total: number;
  active: number;
  suspended: number;
  invited: number;
  admins: number;
  users: number;
};

/** Minimal actor shape for RBAC (from session JWT). */
export type SessionActor = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  status: string;
};
