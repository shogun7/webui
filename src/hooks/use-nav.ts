'use client';

/**
 * Client-side nav filtering for D1 session auth (usermgt access types).
 * Staff (admin / superadmin) see Admin Modules. Visibility is UX only.
 */

import { useMemo } from 'react';
import { useAppAuth } from '@/hooks/use-app-auth';
import {
  ACCESS_RANK,
  canManageUsers,
  normalizeAccessType,
  type AccessType
} from '@/lib/access-types';
import type { NavItem, NavGroup } from '@/types';

function roleMeetsRequirement(actorRole: string | undefined, required: string): boolean {
  if (!actorRole) return false;
  const actor = normalizeAccessType(actorRole);
  const need = normalizeAccessType(required);
  return ACCESS_RANK[actor] >= ACCESS_RANK[need];
}

function canAccess(item: NavItem, role?: string | null, loading?: boolean): boolean {
  if (!item.access) return true;

  // Org-gated (Clerk) items are not available in this host
  if (item.access.requireOrg) return false;

  if (item.access.role) {
    // While session is loading, keep staff-gated items visible so admins
    // don't lose the link during /api/auth/me. Pure users lose them after load.
    if (loading && !role) {
      return (
        normalizeAccessType(item.access.role) === 'admin' ||
        normalizeAccessType(item.access.role) === 'superadmin' ||
        canManageUsers(item.access.role)
      );
    }
    if (!role) return false;

    // Staff modules: any admin-level requirement is satisfied by admin|superadmin
    const required = normalizeAccessType(item.access.role);
    if (required === 'admin' || required === 'superadmin') {
      return canManageUsers(role) && roleMeetsRequirement(role, required);
    }
    return roleMeetsRequirement(role, item.access.role);
  }

  return true;
}

function filterItems(items: NavItem[], role?: string | null, loading?: boolean): NavItem[] {
  return items
    .filter((item) => canAccess(item, role, loading))
    .map((item) => {
      if (!item.items?.length) return item;
      return { ...item, items: filterItems(item.items, role, loading) };
    })
    .filter((item) => {
      // Drop empty collapsible parents after filtering children
      if (item.items && item.items.length === 0 && item.url === '#') return false;
      return true;
    });
}

export function useFilteredNavItems(items: NavItem[]) {
  const { user, loading } = useAppAuth();
  return useMemo(() => filterItems(items, user?.role, loading), [items, user?.role, loading]);
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  const { user, loading } = useAppAuth();
  return useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          items: filterItems(group.items, user?.role, loading)
        }))
        .filter((group) => group.items.length > 0),
    [groups, user?.role, loading]
  );
}

/** Helper for pages that only staff should reach (UX gate; APIs still enforce). */
export function isStaffRole(role?: string | null): boolean {
  if (!role) return false;
  return canManageUsers(role);
}

export type { AccessType };
