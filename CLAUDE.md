# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun run dev        # Vite frontend on :5173
bun run build      # tsc type-check + Vite production build
bun run lint       # ESLint

# Seed the database (run after applying migrations)
bun run src/server/seed.ts
```

## Architecture

**Frontend** (`src/`) — React 19 SPA built by Vite. Talks directly to Supabase via the anon key. Path alias `@/` maps to `src/`.

Single runtime. No backend server required.

## TypeScript config

- `tsconfig.app.json` — browser build, excludes `src/server`, types: `vite/client`

## Supabase

All tables have RLS **disabled** (internal tool). The frontend uses `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`.

Schema is in `supabase/migrations/0001_initial_schema.sql`. No Supabase CLI is set up — apply migrations manually via the Supabase SQL editor.

## Data flow

- `DashboardMetrics` and `OperationsGrid` fetch directly from Supabase in `useEffect` hooks using `Promise.all` for parallel queries.
- Client-side calculations (MRR, uninvoiced totals, budget utilisation) are done in the component after fetching — there are no database views or RPCs.

## Design system

Follows impeccable.style principles: hierarchy through typography not color, single accent, generous whitespace, no nested cards. Color palette is stone-based (`stone-50` bg, `stone-900` text, `stone-200` borders). The only semantic color is `red-600` for alerts. Progress bars are `h-1`. Do not introduce new accent colors.
