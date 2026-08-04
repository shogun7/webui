# Module: Products

## Purpose

CRUD product catalog in D1. Powers `/dashboard/product` and product detail routes.

## UI

| Piece | Path |
|-------|------|
| List page | `src/app/dashboard/product/page.tsx` |
| Detail / edit | `src/app/dashboard/product/[productId]/page.tsx` |
| Listing | `src/features/products/components/product-listing.tsx` |
| Form | `src/features/products/components/product-form.tsx` |
| Table | `src/features/products/components/product-tables/*` |
| Schema | `src/features/products/schemas/product.ts` |

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/products` | List (`page`, `limit`, `categories`, `search`, `sort`) |
| POST | `/api/products` | Create |
| GET | `/api/products/:id` | Read one |
| PUT | `/api/products/:id` | Update |
| DELETE | `/api/products/:id` | Delete |

Session required.

## Fields

`id`, `name`, `description`, `price`, `category`, `photo_url`, `created_at`, `updated_at`

Default photo URL uses Sling Academy sample images when not provided.

## Service layer

`src/features/products/api/service.ts` — same server/client split as users.
