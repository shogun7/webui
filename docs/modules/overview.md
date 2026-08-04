# Module: Overview (dashboard home)

## Purpose

Analytics-style landing page with independent chart slots using **Next.js parallel routes**.

## Route structure

```text
src/app/dashboard/overview/
├── layout.tsx          # composes slots
├── @area_stats/        # area chart
├── @bar_stats/         # bar chart
├── @pie_stats/         # pie chart
└── @sales/             # recent sales list
```

Each slot has `page.tsx`, `loading.tsx`, `error.tsx`, and `default.tsx` for resilient streaming UI.

## Feature components

`src/features/overview/components/*` — Recharts graphs and skeletons.

## Data

Chart series are component-local demo data (not D1). Suitable for layout/performance patterns; wire real metrics by replacing data fetches inside each slot.
