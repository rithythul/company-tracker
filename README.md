# Company Tracker

Internal operations dashboard for managing clients, projects, finances, and venture goals.

## Stack

- **Runtime:** Bun
- **Frontend:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS v4
- **Database:** Supabase (PostgreSQL)
- **AI:** OpenRouter → Nvidia Nemotron 3 Super

## Features

- **Dashboard Metrics** — live cash balance, MRR, uninvoiced work, survival runway with status badge
- **Project Kanban** — delivery board across incoming → proposal → pipeline stages
- **Client Ledger** — split view of flat-fee and hourly clients with real-time budget alerts
- **Venture Goals** — progress bars for active sales targets and fundraising raise
- **AI Brief** — on-load executive summary from Nemotron flagging pipeline delays, margin squeeze, and budget overruns

## Setup

**1. Install dependencies**
```bash
bun install
```

**2. Configure environment**

Copy `.env.local` and fill in your values:
```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
OPENROUTER_API_KEY=your-openrouter-key
SITE_URL=http://localhost:5173
SITE_TITLE=Company Tracker
```

**3. Run database migrations**
```bash
# Paste supabase/migrations/0001_initial_schema.sql into the Supabase SQL editor
# or use the Supabase CLI:
supabase db push
```

**4. Start**
```bash
# Frontend (port 5173)
bun run dev

# AI analysis server (port 3001) — required for the AI Brief panel
bun run server
```

## Project Structure

```
src/
  components/
    AIPanel.tsx          # AI executive brief banner
    DashboardMetrics.tsx # Four KPI cards
    OperationsGrid.tsx   # Kanban + ledger + goals grid
    ui/card.tsx          # Base card primitive
  lib/
    supabase.ts          # Supabase client
    utils.ts             # cn() helper
  server/
    analyze.ts           # Bun.serve() AI analysis endpoint
supabase/
  migrations/
    0001_initial_schema.sql
```
