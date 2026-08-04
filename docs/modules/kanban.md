# Module: Kanban

## Purpose

Drag-and-drop task board for UX demos.

## Stack

- `@dnd-kit/*` for drag/drop
- Zustand store: `src/features/kanban/utils/store.ts`
- UI: `src/features/kanban/components/*`

## Route

`/dashboard/kanban`

## Persistence

In-memory only. Reloading the page resets state unless persistence is re-enabled in the store.
