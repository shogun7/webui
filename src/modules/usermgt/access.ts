/**
 * @module usermgt/access
 * Portable access hierarchy (va1-engine compatible).
 * Export this file as-is into other Cloudflare / Next projects.
 */

export const ACCESS_TYPES = ['user', 'admin', 'superadmin'] as const;
export type AccessType = (typeof ACCESS_TYPES)[number];

export const USER_STATUSES = ['Active', 'Suspended', 'Invited'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const ACCESS_RANK: Record<AccessType, number> = {
  user: 1,
  admin: 2,
  superadmin: 3
};

export function normalizeAccessType(value: string | null | undefined): AccessType {
  const v = (value || 'user').toLowerCase().trim();
  if (v === 'superadmin' || v === 'super admin') return 'superadmin';
  if (v === 'admin') return 'admin';
  return 'user';
}

export function normalizeStatus(value: string | null | undefined): UserStatus {
  const v = (value || 'Active').trim();
  if (v === 'Inactive' || v === 'Suspended') return 'Suspended';
  if (v === 'Invited') return 'Invited';
  return 'Active';
}

export function isStaff(accessType: string): boolean {
  const a = normalizeAccessType(accessType);
  return a === 'admin' || a === 'superadmin';
}

export function isSuperadmin(accessType: string): boolean {
  return normalizeAccessType(accessType) === 'superadmin';
}

export function canManageUsers(accessType: string): boolean {
  return isStaff(accessType);
}

export function canAssignAccessType(actor: string, target: string): boolean {
  return ACCESS_RANK[normalizeAccessType(actor)] >= ACCESS_RANK[normalizeAccessType(target)];
}

export function assignableAccessTypes(actor: string): AccessType[] {
  const a = normalizeAccessType(actor);
  if (a === 'superadmin') return [...ACCESS_TYPES];
  if (a === 'admin') return ['user', 'admin'];
  return [];
}

export type ActorRef = { id: number; role: string };
export type TargetRef = { id: number; role: string };

export function canManageTargetUser(actor: ActorRef, target: TargetRef): boolean {
  if (actor.id === target.id) return false;
  if (!canManageUsers(actor.role)) return false;
  if (normalizeAccessType(target.role) === 'superadmin') {
    return normalizeAccessType(actor.role) === 'superadmin';
  }
  return (
    ACCESS_RANK[normalizeAccessType(actor.role)] >= ACCESS_RANK[normalizeAccessType(target.role)]
  );
}

export function canDeleteUser(actor: ActorRef, target: TargetRef): boolean {
  if (actor.id === target.id) return false;
  return canManageTargetUser(actor, target);
}

export function canSuspendUser(actor: ActorRef, target: TargetRef): boolean {
  return canManageTargetUser(actor, target);
}
