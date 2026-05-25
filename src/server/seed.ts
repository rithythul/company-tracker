import { createClient } from '@supabase/supabase-js'

const db = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!,
)

// ── Clients ──────────────────────────────────────────────────────────────────

const { data: clients, error: clientErr } = await db.from('clients').insert([
  { name: 'Nexora AI',      type: 'flat_fee', tier: 'ai_agent_50',    status: 'active' },
  { name: 'Stackbloom',     type: 'flat_fee', tier: 'ai_agent_50',    status: 'active' },
  { name: 'Draftly',        type: 'flat_fee', tier: 'ecommerce_250',  status: 'active' },
  { name: 'Marble & Co.',   type: 'hourly',   tier: 'custom',         hourly_rate: 120, monthly_budget_hours: 40,  status: 'active' },
  { name: 'Vercel Clone',   type: 'hourly',   tier: 'custom',         hourly_rate: 95,  monthly_budget_hours: 20,  status: 'active' },
  { name: 'OldClient Inc.', type: 'one_off',  tier: 'custom',         status: 'churned' },
]).select()

if (clientErr) { console.error('clients:', clientErr.message); process.exit(1) }
console.log(`✓ ${clients.length} clients`)

const byName = Object.fromEntries(clients.map(c => [c.name, c.id]))

// ── Projects ─────────────────────────────────────────────────────────────────

const { data: projects, error: projErr } = await db.from('projects').insert([
  { client_id: byName['Nexora AI'],    name: 'AI Agent v2 Buildout',     stage: 'pipeline',  progress_percentage: 65, expected_close_date: '2026-06-15' },
  { client_id: byName['Nexora AI'],    name: 'Onboarding Flow Redesign',  stage: 'proposal',  progress_percentage: 20, expected_close_date: '2026-07-01' },
  { client_id: byName['Stackbloom'],   name: 'Dashboard MVP',             stage: 'incoming',  progress_percentage: 0,  expected_close_date: null },
  { client_id: byName['Draftly'],      name: 'SEO Content Pipeline',      stage: 'pipeline',  progress_percentage: 80, expected_close_date: '2026-05-30' },
  { client_id: byName['Marble & Co.'], name: 'Brand Identity System',     stage: 'proposal',  progress_percentage: 35, expected_close_date: '2026-06-20' },
  { client_id: byName['Vercel Clone'], name: 'Infra Migration',           stage: 'incoming',  progress_percentage: 0,  expected_close_date: null },
]).select()

if (projErr) { console.error('projects:', projErr.message); process.exit(1) }
console.log(`✓ ${projects.length} projects`)

// ── Timesheets ────────────────────────────────────────────────────────────────
// Marble & Co. is near budget cap (38 of 40 hrs used this month)
// Vercel Clone is over 90% (19 of 20 hrs)

const may = (d: number) => `2026-05-${String(d).padStart(2, '0')}`

const { data: sheets, error: sheetErr } = await db.from('timesheets').insert([
  // Marble & Co. — 38 hrs uninvoiced (95% of 40 hr budget → BUDGET EXCEEDED)
  { client_id: byName['Marble & Co.'], date: may(2),  hours_worked: 8,   description: 'Brand strategy workshop',        invoice_status: 'uninvoiced' },
  { client_id: byName['Marble & Co.'], date: may(6),  hours_worked: 10,  description: 'Logo concepts round 1',          invoice_status: 'uninvoiced' },
  { client_id: byName['Marble & Co.'], date: may(9),  hours_worked: 8,   description: 'Typography & colour systems',    invoice_status: 'uninvoiced' },
  { client_id: byName['Marble & Co.'], date: may(13), hours_worked: 8,   description: 'Client review + revisions',      invoice_status: 'uninvoiced' },
  { client_id: byName['Marble & Co.'], date: may(14), hours_worked: 4,   description: 'Style guide draft',              invoice_status: 'uninvoiced' },
  // Vercel Clone — 19 hrs (95% of 20 hr budget → BUDGET EXCEEDED)
  { client_id: byName['Vercel Clone'], date: may(5),  hours_worked: 6,   description: 'Infra audit & planning',         invoice_status: 'uninvoiced' },
  { client_id: byName['Vercel Clone'], date: may(8),  hours_worked: 7,   description: 'Docker + CI setup',              invoice_status: 'uninvoiced' },
  { client_id: byName['Vercel Clone'], date: may(12), hours_worked: 6,   description: 'DNS & env config',               invoice_status: 'uninvoiced' },
  // Nexora AI — some invoiced history
  { client_id: byName['Nexora AI'],    date: may(3),  hours_worked: 5,   description: 'Kickoff & scoping',              invoice_status: 'invoiced' },
  { client_id: byName['Nexora AI'],    date: may(10), hours_worked: 3,   description: 'Agent prompt engineering',       invoice_status: 'uninvoiced' },
]).select()

if (sheetErr) { console.error('timesheets:', sheetErr.message); process.exit(1) }
console.log(`✓ ${sheets.length} timesheet entries`)

// ── Finances ──────────────────────────────────────────────────────────────────

const { error: finErr } = await db.from('finances').insert([
  { live_bank_balance: 34800, monthly_operating_burn: 9200 },
])

if (finErr) { console.error('finances:', finErr.message); process.exit(1) }
console.log('✓ finances row (runway: ~3.8 months → CAUTION)')

// ── Plans ─────────────────────────────────────────────────────────────────────

const { error: planErr } = await db.from('plans').insert([
  { type: 'sales',       target_amount: 25000, current_amount: 16500, quarter: 'Q2 2026', stage: 'Retainer Expansion' },
  { type: 'fundraising', target_amount: 150000, current_amount: 42000, quarter: 'Q3 2026', stage: 'Pre-Seed Round'    },
])

if (planErr) { console.error('plans:', planErr.message); process.exit(1) }
console.log('✓ 2 plans (1 sales, 1 fundraising)')

console.log('\nSeed complete.')
