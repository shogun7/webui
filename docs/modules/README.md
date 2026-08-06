# Modules

Each module maps to a feature folder and optional API surface.

| Module | Feature path | Data store | Docs |
|--------|--------------|------------|------|
| Auth | `features/auth` | D1 users + JWT cookie | [auth.md](./auth.md) |
| Users (host UI) | `features/users` | D1 via **usermgt** | [users.md](./users.md) |
| **usermgt (exportable)** | `modules/usermgt` | D1 `users` | [../mods/usermgt.md](../mods/usermgt.md) |
| **localllm (exportable)** | `modules/localllm` + `features/localllm` | Browser + Ollama | [../mods/localllm.md](../mods/localllm.md) |
| Products | `features/products` | D1 `products` | [products.md](./products.md) |
| Overview | `features/overview` | Charts (static/demo series) | [overview.md](./overview.md) |
| Kanban | `features/kanban` | Zustand | [kanban.md](./kanban.md) |
| Chat | `features/chat` | Zustand | [chat.md](./chat.md) |
| Notifications | `features/notifications` | Zustand | [notifications.md](./notifications.md) |
| Forms UI | `features/forms` | Demo only | [forms-ui.md](./forms-ui.md) |
| Profile | `features/profile` | Session user | (see auth) |
| React Query demo | `features/react-query-demo` | External API | — |

## Module conventions

1. **Routes stay thin** — `app/dashboard/<x>/page.tsx` imports feature components.
2. **Services abstract transport** — browser uses `/api`, server uses D1.
3. **Portable domain logic** prefers `src/modules/<name>/` (see usermgt) over host-only `lib/db`.
4. **Zod schemas** validate forms; API handlers still enforce session + RBAC.
5. **Info sidebars** use `info-content.ts` + `PageContainer` where demos explain patterns.

## Adding a new D1-backed module

1. Prefer a portable package under `src/modules/<name>/` (handlers, repository, migrations).
2. Add SQL to host `migrations/` or module `migrations/` + Wrangler apply.
3. Wire thin `src/app/api/<entity>/route.ts` → module handlers.
4. Add `features/<entity>/api/{types,service,queries,mutations}.ts`.
5. Build table/form UI under `features/<entity>/components`.
6. Register nav in `src/config/nav-config.ts`.
7. Document under `docs/modules/` and, if exportable, `docs/mods/`.

## Related

- [features.md](../features.md)  
- [architecture/overview.md](../architecture/overview.md)  
