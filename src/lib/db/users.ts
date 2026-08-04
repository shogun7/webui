/**
 * Compatibility shim — prefer `@/modules/usermgt` for new code.
 * Bridges existing login + feature imports to the modular repository.
 */

import {
  createWebuiDbAdapter,
  UserRepository,
  type ManagedUser,
  type SessionActor,
  type UserCreateInput,
  type UserListFilters,
  type UserUpdateInput
} from '@/modules/usermgt';

export type { ManagedUser as User } from '@/modules/usermgt';
export type UserMutationPayload = UserCreateInput & UserUpdateInput & { password?: string };
export type UserRow = ManagedUser & { password_hash: string | null };

async function repo() {
  return new UserRepository(await createWebuiDbAdapter());
}

export async function listUsers(opts: UserListFilters) {
  return (await repo()).list(opts);
}

export async function getUserById(id: number) {
  return (await repo()).getById(id);
}

export async function createUser(data: UserCreateInput, actor?: SessionActor) {
  if (!actor) {
    return { success: false as const, message: 'Actor required' };
  }
  return (await repo()).create(data, actor);
}

export async function updateUser(id: number, data: UserUpdateInput, actor?: SessionActor) {
  if (!actor) {
    return { success: false as const, message: 'Actor required' };
  }
  return (await repo()).update(id, data, actor);
}

export async function setUserSuspended(id: number, suspended: boolean, actor: SessionActor) {
  return (await repo()).setSuspended(id, suspended, actor);
}

export async function deleteUser(id: number, actor?: SessionActor) {
  if (!actor) {
    return { success: false as const, message: 'Actor required' };
  }
  return (await repo()).remove(id, actor);
}

export async function getUserByEmail(email: string) {
  return (await repo()).getByEmailWithSecret(email);
}

export async function touchLastLogin(id: number) {
  return (await repo()).touchLastLogin(id);
}
