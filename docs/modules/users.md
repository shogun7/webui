# Module: Users (host UI)

## Purpose

Dashboard UI for system users stored in Cloudflare D1. Powers **`/dashboard/users`**.

> **Core logic lives in the exportable module** — see **[docs/mods/usermgt.md](../mods/usermgt.md)**  
> (`src/modules/usermgt/`). This page documents the WebUI host surface only.

## Navigation

| Location | Path |
|----------|------|
| Sidebar | **Admin Modules → User Management** |
| URL | `/dashboard/users` |
| Kbar shortcut | `u` `u` |

## UI

| Piece | Path | Role |
|-------|------|------|
| Page | `src/app/dashboard/users/page.tsx` | Title + description |
| Listing + hydrate | `src/features/users/components/user-listing.tsx` | Stats + table prefetch |
| Stats cards | `src/features/users/components/user-stats.tsx` | Total / active / suspended / staff |
| Table | `src/features/users/components/users-table/*` | DataTable + toolbar **Add User** |
| Columns | `…/users-table/columns.tsx` | User, **Access type**, Status, Last login, Actions |
| Row actions | `…/users-table/cell-action.tsx` | Edit / Suspend / Delete |
| Create/edit sheet | `src/features/users/components/user-form-sheet.tsx` | Full CRUD form |
| Form schema | `src/features/users/schemas/user.ts` | Zod (client) |

### Add User

Single control in the **table toolbar** (`UserFormSheetTrigger`).

Opens a sheet with: username, first/last name, email, phone, password, **access type**, status.  
Hidden only for pure `user` role after auth loads; staff (admin/superadmin) always see it.

### Table columns

| Column | Content |
|--------|---------|
| User | Username, full name, email |
| Access type | Badge: User / Admin / Superadmin (`role`) |
| Status | Active / Suspended / Invited |
| Last login | Formatted date or Never |
| Actions | Dropdown: Edit, Suspend/Unsuspend, Delete |

### CRUD

| Op | UI | API |
|----|-----|-----|
| Create | Add User sheet | `POST /api/users` |
| Read list | Table + filters | `GET /api/users` |
| Read one | Edit sheet | `GET /api/users/:id` (optional) |
| Update | Edit sheet | `PUT /api/users/:id` |
| Suspend | Row action | `PATCH /api/users/:id/suspend` |
| Delete | Row action + confirm | `DELETE /api/users/:id` |

After mutations, React Query invalidates `userKeys.all` (list + stats).

## API

Thin wrappers → `usermgt` handlers:

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/users` | List (`page`, `limit`, `roles`, `status`, `search`, `sort`) |
| POST | `/api/users` | Create (**password required**) |
| GET | `/api/users/:id` | Get one (staff or self) |
| PUT | `/api/users/:id` | Update (optional password) |
| DELETE | `/api/users/:id` | Delete (cannot delete self) |
| PATCH | `/api/users/:id/suspend` | Suspend / unsuspend |
| GET | `/api/users/stats` | Dashboard aggregates |
| GET | `/api/users/meta/access-types` | Assignable access types for actor |

All routes require a valid **Active** session. Mutations enforce same-origin + rate limits.  
Full contract: [api-reference.md](../api-reference.md).

## Fields (public)

`id`, `username`, `first_name`, `last_name`, `email`, `phone`, `status`, `role`, `last_login_at`, `created_at`, `updated_at`

Secret: `password_hash` (never exposed).

## Service layer

`src/features/users/api/service.ts`:

- Server: dynamic import `lib/db/users` (shim → usermgt)
- Client: `apiClient('/users...')`

## Query keys

```ts
userKeys.all          // ['users']
userKeys.list(filters)
userKeys.detail(id)
// stats: ['users', 'stats']
// access-types: ['users', 'access-types']
```

## Export

Do **not** export `features/users` alone unless the target uses the same shadcn stack.  
Export **`src/modules/usermgt`** and re-skin the UI. Full guide: [mods/usermgt.md](../mods/usermgt.md).
