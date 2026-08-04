# API reference

Base URL: `https://webui.va1.io` (production) or `http://localhost:3000` (local).

Unless noted, endpoints require cookie session `webui_session` and an **Active** account.

User management handlers live in **`src/modules/usermgt`** (exportable). Full module guide: [mods/usermgt.md](./mods/usermgt.md).

---

## Auth

### `POST /api/auth/login`

**Auth:** none  
**Rate limit:** 8 attempts / 15 minutes / IP (`cf-connecting-ip`)

```json
{ "email": "user@example.com", "password": "secret" }
```

**200**

```json
{
  "success": true,
  "message": "Signed in",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "first_name": "Vher",
    "last_name": "Agbay",
    "role": "superadmin",
    "status": "Active"
  }
}
```

Sets `Set-Cookie: webui_session=…` (httpOnly, sameSite=lax, secure in prod).  
Also updates `users.last_login_at`.

| Status | Meaning |
|--------|---------|
| `401` | Invalid email or password |
| `403` | Account not Active |
| `429` | Rate limited (`Retry-After`) |

### `POST /api/auth/logout`

Clears session cookie. Public.

### `GET /api/auth/me`

**200** `{ "success": true, "user": { … } }`  
**401** `{ "success": false, "user": null }`

---

## Users (`usermgt`)

All user routes require session. Staff routes require access type **admin** or **superadmin**.  
Mutations (POST/PUT/PATCH/DELETE) also enforce:

- Same-origin `Origin` / `Referer` (403 if cross-origin)
- Mutation rate limit: **40 / 10 min / actor+IP** (429)
- Field strip: `password_hash`, `id`, timestamps cannot be set by client
- Responses: `Cache-Control: private, no-store`

### `GET /api/users`

**Who:** staff  

Query params:

| Param | Type | Description |
|-------|------|-------------|
| `page` | int ≥1 | Default 1 |
| `limit` | 1–100 | Default 10 |
| `roles` | string | Comma-separated access types (`user,admin`) |
| `status` | string | Comma-separated (`Active,Suspended`) |
| `search` | string | Username, names, email |
| `sort` | JSON string | e.g. `[{"id":"email","desc":false}]` |

**200**

```json
{
  "success": true,
  "time": "…",
  "message": "Users fetched",
  "total_users": 2,
  "offset": 0,
  "limit": 10,
  "users": [
    {
      "id": 1,
      "username": "vheragbay",
      "first_name": "Vher",
      "last_name": "Agbay",
      "email": "vheragbay@gmail.com",
      "phone": "",
      "status": "Active",
      "role": "superadmin",
      "last_login_at": "…",
      "created_at": "…",
      "updated_at": "…"
    }
  ]
}
```

Never includes `password_hash`.

### `POST /api/users`

**Who:** staff · **201** on success  

```json
{
  "username": "jdoe",
  "first_name": "Jane",
  "last_name": "Doe",
  "email": "jane@example.com",
  "phone": "",
  "role": "user",
  "status": "Active",
  "password": "Str0ngPass"
}
```

- **Password required** (min 8, upper + lower + number)
- Actor cannot assign access type above their rank (`superadmin` only by superadmin)

### `GET /api/users/:id`

**Who:** staff or self  

**200** `{ "success": true, "user": { … } }` · **404** not found

### `PUT /api/users/:id`

**Who:** staff (manage target) or self  

Same fields as create; `password` optional (omit to keep current).  
Self cannot change own `role` or `status`.

### `DELETE /api/users/:id`

**Who:** staff (manage target)  
Cannot delete self. Superadmin targets only by superadmin.

### `PATCH /api/users/:id/suspend`

**Who:** staff  

```json
{ "suspended": true }
```

Sets status to `Suspended` or `Active`.

### `GET /api/users/stats`

**Who:** staff  

```json
{
  "success": true,
  "total": 12,
  "active": 10,
  "suspended": 1,
  "invited": 1,
  "admins": 2,
  "users": 10
}
```

SQL aggregates (not limited to current page).

### `GET /api/users/meta/access-types`

**Who:** staff  

```json
{
  "success": true,
  "all": ["user", "admin", "superadmin"],
  "assignable": ["user", "admin", "superadmin"],
  "actor": "superadmin"
}
```

### Error shape (users)

```json
{ "success": false, "message": "Forbidden" }
```

| Status | Meaning |
|--------|---------|
| `400` | Validation / bad input |
| `401` | Unauthenticated |
| `403` | Forbidden / inactive / bad origin |
| `404` | Not found |
| `429` | Mutation rate limit |

---

## Products

### `GET /api/products`

Query: `page`, `limit`, `categories`, `search`, `sort`.

### `POST /api/products`

Body: `name`, `description`, `price`, `category`, optional `photo_url`.

### `GET /api/products/:id`

### `PUT /api/products/:id`

### `DELETE /api/products/:id`

---

## Health & debug

### `GET /api/health/db`

Public. Returns `{ ok, service, counts: { users, products } }`.

### `GET /api/debug/sentry`

Sends test events to Sentry when `ENABLE_SENTRY_TEST=true` (or non-production). Blocked in production by default.

---

## Client helper

`src/lib/api-client.ts` — `apiClient<T>(endpoint, init?)` prefixes `/api`, uses absolute origin on server, `credentials: 'include'`, `cache: 'no-store'`.
