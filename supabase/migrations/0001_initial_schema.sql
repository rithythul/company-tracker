-- Enums
create type client_type as enum ('flat_fee', 'hourly', 'one_off');
create type client_tier as enum ('ai_agent_50', 'ecommerce_250', 'custom');
create type client_status as enum ('active', 'churned');
create type project_stage as enum ('incoming', 'proposal', 'pipeline', 'completed');
create type invoice_status as enum ('uninvoiced', 'invoiced', 'paid');
create type plan_type as enum ('sales', 'fundraising');

-- clients
create table clients (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null,
  type                 client_type not null,
  tier                 client_tier not null,
  hourly_rate          numeric(10, 2),
  monthly_budget_hours numeric(6, 2),
  status               client_status not null default 'active',
  created_at           timestamptz not null default now()
);

-- projects
create table projects (
  id                  uuid primary key default gen_random_uuid(),
  client_id           uuid not null references clients(id) on delete cascade,
  name                text not null,
  stage               project_stage not null default 'incoming',
  progress_percentage smallint not null default 0 check (progress_percentage between 0 and 100),
  expected_close_date date,
  created_at          timestamptz not null default now()
);

-- timesheets
create table timesheets (
  id             uuid primary key default gen_random_uuid(),
  client_id      uuid not null references clients(id) on delete cascade,
  date           date not null,
  hours_worked   numeric(5, 2) not null check (hours_worked > 0),
  description    text,
  invoice_status invoice_status not null default 'uninvoiced',
  created_at     timestamptz not null default now()
);

-- finances (single-row settings table)
create table finances (
  id                    uuid primary key default gen_random_uuid(),
  live_bank_balance     numeric(14, 2) not null default 0,
  monthly_operating_burn numeric(14, 2) not null default 0,
  updated_at            timestamptz not null default now()
);

-- plans
create table plans (
  id             uuid primary key default gen_random_uuid(),
  type           plan_type not null,
  target_amount  numeric(14, 2) not null,
  current_amount numeric(14, 2) not null default 0,
  quarter        text not null,        -- e.g. 'Q3 2025'
  stage          text not null,
  created_at     timestamptz not null default now()
);

-- Indexes for common lookups
create index on projects (client_id);
create index on timesheets (client_id);
create index on timesheets (invoice_status);
