# Navigation RBAC

Client-side visibility for sidebar and Cmd+K. **UX only — not a security boundary.**  
APIs and middleware always enforce session + usermgt ranks.

## Architecture

### Core files

| File | Role |
|------|------|
| `src/config/nav-config.ts` | Nav groups and items |
| `src/hooks/use-nav.ts` | Filter by session access type |
| `src/types/index.ts` | `NavItem`, `NavGroup`, `access` |
| `src/components/layout/app-sidebar.tsx` | Renders filtered groups |
| `src/components/kbar/index.tsx` | Same filtered groups for command palette |

### Session source

`useAppAuth()` → `GET /api/auth/me` → D1 JWT claims (`role` = access type).

Access types (from `usermgt`):

```text
user (1)  <  admin (2)  <  superadmin (3)
```

## Access rules (current host)

| `access` field | Behavior |
|----------------|----------|
| *(none)* | Always visible when logged into dashboard |
| `requireOrg: true` | **Always hidden** (Clerk Organizations not enabled) |
| `role: 'admin'` | Visible if actor rank ≥ admin (`admin` or `superadmin`) |
| `role: 'superadmin'` | Superadmin only |
| `role: 'user'` | Any signed-in access type |

Staff check uses `ACCESS_RANK` + `canManageUsers` from `@/lib/access-types` (re-export of `modules/usermgt/access`).

While auth is **loading**, staff-gated items may stay visible briefly so admins do not flash-hide; pure `user` roles lose them after `/api/auth/me` resolves.

## Current groups (`nav-config.ts`)

### Overview

- Dashboard → `/dashboard/overview`
- Workspaces → `/dashboard/workspaces`
- Teams → `/dashboard/workspaces/team` (`requireOrg` → hidden)
- Product, Kanban, Chat

### Admin Modules

- **User Management** → `/dashboard/users`  
  - Icon: `userPen`  
  - Shortcut: `u` `u`  
  - No `access` gate on the link itself (always listed for dashboard sessions); page/API enforce staff

### Elements

- Forms (nested), React Query, Icons

### Account

- Profile, Notifications  
- Billing (`requireOrg` → hidden)  
- Login

## Usage

```ts
import { navGroups } from '@/config/nav-config';
import { useFilteredNavGroups } from '@/hooks/use-nav';

const groups = useFilteredNavGroups(navGroups);
```

```ts
// Staff-only item example
{
  title: 'User Management',
  url: '/dashboard/users',
  icon: 'userPen',
  access: { role: 'admin' } // optional; rank ≥ admin
}
```

## Best practices

1. **Never rely on nav hide for security** — protect APIs with `requireSession` + usermgt RBAC.  
2. Use `requireOrg` only for legacy Clerk stubs you want permanently hidden.  
3. Prefer `access: { role: 'admin' }` for staff tools when you want pure users not to see links.  
4. Keep shortcuts unique for kbar.

## Related

- [mods/usermgt.md](./mods/usermgt.md)  
- [security.md](./security.md)  
- [features.md](./features.md)  
