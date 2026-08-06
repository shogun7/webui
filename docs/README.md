# WebUI documentation

Admin dashboard for **va1.io**, deployed at [https://webui.va1.io](https://webui.va1.io).

| | |
|--|--|
| **Repository** | [github.com/shogun7/webui](https://github.com/shogun7/webui) |
| **Root README** | [../README.md](../README.md) |
| **Production** | https://webui.va1.io |

This guide describes architecture, modules, data flow, features, and the tech stack as implemented in this repository.

## Quick links

| Topic | Document |
|-------|----------|
| Architecture overview | [architecture/overview.md](./architecture/overview.md) |
| Tech stack | [architecture/tech-stack.md](./architecture/tech-stack.md) |
| System flows | [architecture/system-flow.md](./architecture/system-flow.md) |
| Features map | [features.md](./features.md) |
| Modules | [modules/README.md](./modules/README.md) |
| Database (D1) | [database.md](./database.md) |
| API reference | [api-reference.md](./api-reference.md) |
| Security | [security.md](./security.md) |
| Local development | [development.md](./development.md) |
| Deploy (Cloudflare) | [deployment.md](./deployment.md) |
| Observability (Sentry) | [observability.md](./observability.md) |
| Navigation RBAC | [nav-rbac.md](./nav-rbac.md) |
| **User management module** | [mods/usermgt.md](./mods/usermgt.md) |
| **Local LLM module** | [mods/localllm.md](./mods/localllm.md) |

### Exportable modules

| Module | Document |
|--------|----------|
| User management (`usermgt` v1.1) | [mods/usermgt.md](./mods/usermgt.md) |
| Local LLM (`localllm` v1.0) | [mods/localllm.md](./mods/localllm.md) |

### Starter / UI guides (template heritage)

| Topic | Document |
|-------|----------|
| Themes | [themes.md](./themes.md) |
| Forms patterns | [forms.md](./forms.md) |
| Clerk setup | [clerk_setup.md](./clerk_setup.md) — **not used in production** |

## Product snapshot

| Field | Value |
|-------|--------|
| App name | `webui` |
| GitHub | https://github.com/shogun7/webui |
| Production URL | https://webui.va1.io |
| Runtime | Cloudflare Workers via OpenNext |
| Database | Cloudflare D1 (`webui`, binding `DB`) |
| Auth | Email + password (D1) + JWT cookie `webui_session` |
| Access hierarchy | `user` &lt; `admin` &lt; `superadmin` |
| UI | Next.js 16 App Router, shadcn/ui, Tailwind CSS v4 |
| CLI | Bun, Wrangler 4.x |

## Default seed admin

Seed credentials are **environment-driven** (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`). Do not commit production passwords.

| Field | Typical local default |
|-------|------------------------|
| Email | `SEED_ADMIN_EMAIL` (example local seed may use a project admin email) |
| Access type | `superadmin` |
| Password | `SEED_ADMIN_PASSWORD` (set offline) |

Passwords are stored as **scrypt** hashes (`scrypt$salt$hash`). Apply schema and seed with:

```bash
bun run db:setup:remote
# or
bun run usermgt:migrate && bun run db:seed
```

## Docs map

```text
docs/
├── README.md                 ← you are here
├── features.md
├── database.md
├── api-reference.md
├── security.md
├── development.md
├── deployment.md
├── observability.md
├── nav-rbac.md
├── architecture/
│   ├── overview.md
│   ├── tech-stack.md
│   └── system-flow.md
├── mods/
│   ├── usermgt.md            ← portable user management
│   └── localllm.md           ← Pocket LLM–style local models
└── modules/
    ├── README.md
    ├── auth.md
    ├── users.md              ← host UI surface
    ├── products.md
    ├── overview.md
    ├── kanban.md
    ├── chat.md
    ├── notifications.md
    └── forms-ui.md
```

## User management (summary)

| Item | Detail |
|------|--------|
| Module code | `src/modules/usermgt/` |
| Host UI | `src/features/users/` |
| Dashboard | `/dashboard/users` |
| Nav | **Admin Modules → User Management** |
| Add User | Single button in table toolbar |
| API | `/api/users/**` (list, create, get, update, delete, suspend, stats, access-types) |
| Full guide | [mods/usermgt.md](./mods/usermgt.md) |

## Verified production smoke (usermgt)

| Check | Expected |
|-------|----------|
| `POST /api/auth/login` | Session cookie + staff access type |
| `GET /api/users` | Staff list |
| `POST /api/users` | Create (password required) |
| `PUT /api/users/:id` | Update + access type |
| `PATCH /api/users/:id/suspend` | Suspend / unsuspend |
| `DELETE /api/users/:id` | Hard delete (not self) |
| `/dashboard/users` | Table + **Add User** (toolbar only) |

## Contributing / git

```bash
git clone https://github.com/shogun7/webui.git
cd webui
# … edit …
git add -A && git commit -m "your message"
git push origin main
```

Keep secrets out of git (`.env*`, `.dev.vars`). Templates: `env.example.txt`, `.dev.vars.example`.
