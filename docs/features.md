# Features

Feature inventory for WebUI as deployed on **webui.va1.io**.

## Status legend

| Status | Meaning |
|--------|---------|
| **Production** | Backed by D1 / real session; used in production |
| **Demo UI** | Works in browser; client-only state or mock patterns |
| **Stub** | Route exists; placeholder (former Clerk org features) |

---

## Production features

### Authentication

- Email + password sign-in against D1 `users`
- Secure httpOnly session cookie (`webui_session`)
- Logout clears cookie
- Registration closed (admin-provisioned accounts)
- Login rate limiting (8 / 15 min / IP)
- `last_login_at` updated on success

→ [modules/auth.md](./modules/auth.md)

### User management (`usermgt`)

Full **CRUD** on Cloudflare D1 with rank-based access types:

| Capability | Detail |
|------------|--------|
| List | Paginated table — search, access type, status filters (URL via nuqs) |
| Create | **Add User** button (table toolbar) → sheet form |
| Read | Row detail via edit sheet / `GET /api/users/:id` |
| Update | Edit sheet; optional password rotation |
| Suspend | Soft lockout (blocks login) without delete |
| Delete | Hard delete (not self; rank-gated) |
| Stats | Total / active / suspended / staff cards |
| Access types | `user` \| `admin` \| `superadmin` |

Nav: **Admin Modules → User Management** → `/dashboard/users`

→ [modules/users.md](./modules/users.md) · [mods/usermgt.md](./mods/usermgt.md)

### Products catalog

- Paginated product table (search, category, sort)
- Product detail / create / update / delete
- Photo URL + categories
- React Query SSR prefetch

→ [modules/products.md](./modules/products.md)

### Dashboard overview

- KPI-style layout with parallel routes
- Area / bar / pie charts (Recharts)
- Recent sales panel
- Independent loading / error boundaries per slot

→ [modules/overview.md](./modules/overview.md)

### Profile

- Shows signed-in D1 user (name, email, access type, status)

### Local LLM (Pocket LLM port)

- Model catalog with Hugging Face download links (Gemma / Qwen / DeepSeek)
- Multi-session chat, streaming, thinking toggle, instruction presets
- Voice input, image attach, copy reply
- Backends: Ollama (OpenAI-compatible), optional WebLLM, demo mode
- Routes: `/dashboard/localllm`, `/dashboard/localllm/models`

→ [mods/localllm.md](./mods/localllm.md)

### Command palette (kbar)

- Cmd/Ctrl+K navigation shortcuts from `nav-config`
- Includes User Management (`u` `u`) and Local LLM (`a` `i`)

### Theming

- Multiple CSS themes + light/dark system mode
- Theme selector in chrome

→ [themes.md](./themes.md)

### Security baseline

- Middleware protection for dashboard + data APIs
- Security headers (CSP, HSTS, …)
- Usermgt: same-origin mutations, rate limits, field strip

→ [security.md](./security.md)

### Observability

- Sentry client + server reporting (va1io project)
- Debug helpers: `/debug/sentry-test`, `/api/debug/sentry`

→ [observability.md](./observability.md)

---

## Demo UI features

| Feature | Route | Notes |
|---------|-------|-------|
| Kanban | `/dashboard/kanban` | dnd-kit + Zustand |
| Chat | `/dashboard/chat` | Messenger UI, local store |
| Notifications | `/dashboard/notifications` | Badge + list, local store |
| Forms showcase | `/dashboard/forms/*` | TanStack Form patterns |
| React Query demo | `/dashboard/react-query` | External Pokémon API |
| Icons gallery | `/dashboard/elements/icons` | Icon browser |

---

## Stub features (Clerk-era)

These routes remain for navigation compatibility but do **not** run Clerk Organizations/Billing in production:

| Feature | Route | Nav visibility |
|---------|-------|----------------|
| Workspaces | `/dashboard/workspaces` | Visible |
| Team | `/dashboard/workspaces/team` | Hidden (`requireOrg`) |
| Billing | `/dashboard/billing` | Hidden (`requireOrg`) |
| Exclusive (plan gate) | `/dashboard/exclusive` | Visible under Pro |

---

## Navigation groups

Configured in `src/config/nav-config.ts`:

1. **Overview** — Dashboard, Workspaces, Product, Kanban, Chat  
2. **Admin Modules** — User Management (`/dashboard/users`)  
3. **Local LLM** — Chat + Models (Pocket LLM catalog)  
4. **Elements** — Forms, React Query, Icons  
5. **Account** — Profile, Notifications, Login (Billing/Teams org-gated)

Filtering: `useFilteredNavGroups` / `use-nav.ts` (D1 session roles).  
→ [nav-rbac.md](./nav-rbac.md)
