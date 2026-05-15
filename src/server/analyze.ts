import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL     = process.env.SUPABASE_URL     ?? process.env.VITE_SUPABASE_URL     ?? ''
const SUPABASE_KEY     = process.env.SUPABASE_SERVICE_KEY ?? process.env.VITE_SUPABASE_ANON_KEY ?? ''
const OPENROUTER_KEY   = process.env.OPENROUTER_API_KEY ?? ''
const PORT             = Number(process.env.PORT ?? 3001)
const OPENROUTER_URL   = 'https://openrouter.ai/api/v1/chat/completions'
const MODEL            = 'nvidia/nemotron-super-49b-v1:free'
const SITE_URL         = process.env.SITE_URL   ?? 'http://localhost:5173'
const SITE_TITLE       = process.env.SITE_TITLE ?? 'Company Tracker'

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing SUPABASE_URL / SUPABASE_SERVICE_KEY (or VITE_ variants)')
  process.exit(1)
}
if (!OPENROUTER_KEY) {
  console.error('Missing OPENROUTER_API_KEY')
  process.exit(1)
}

const db = createClient(SUPABASE_URL, SUPABASE_KEY)

const SYSTEM_PROMPT =
  'You are an elite operations analyst. Review this raw agency business data, focusing on: ' +
  '1) Projects delayed in pipeline, 2) Flat-fee subscription margins getting squeezed by resource usage, ' +
  '3) Hourly clients approaching their budget caps. ' +
  'Deliver exactly 3 bullet-pointed, direct executive warnings with zero preamble.'

// ─── Data fetch ───────────────────────────────────────────────────────────────

async function fetchOperationalContext(): Promise<string> {
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const [projectsRes, clientsRes, timesheetsRes] = await Promise.all([
    db.from('projects').select('id, name, stage, progress_percentage, expected_close_date, client_id'),
    db.from('clients').select('id, name, type, tier, hourly_rate, monthly_budget_hours, status').eq('status', 'active'),
    db.from('timesheets').select('client_id, hours_worked, invoice_status, date').gte('date', startOfMonth.toISOString()),
  ])

  if (projectsRes.error)   throw new Error(`projects: ${projectsRes.error.message}`)
  if (clientsRes.error)    throw new Error(`clients: ${clientsRes.error.message}`)
  if (timesheetsRes.error) throw new Error(`timesheets: ${timesheetsRes.error.message}`)

  // Aggregate hours per client this month
  const hoursMap = new Map<string, number>()
  for (const t of timesheetsRes.data) {
    hoursMap.set(t.client_id, (hoursMap.get(t.client_id) ?? 0) + t.hours_worked)
  }

  const clientSummary = clientsRes.data.map(c => ({
    name:                c.name,
    type:                c.type,
    tier:                c.tier,
    hourly_rate:         c.hourly_rate,
    monthly_budget_hours: c.monthly_budget_hours,
    hours_used_this_month: hoursMap.get(c.id) ?? 0,
    budget_utilisation:  c.monthly_budget_hours
      ? `${(((hoursMap.get(c.id) ?? 0) / c.monthly_budget_hours) * 100).toFixed(1)}%`
      : 'N/A',
  }))

  const projectSummary = projectsRes.data.map(p => ({
    name:                p.name,
    stage:               p.stage,
    progress_percentage: p.progress_percentage,
    expected_close_date: p.expected_close_date ?? 'unset',
  }))

  return JSON.stringify({ clients: clientSummary, projects: projectSummary }, null, 2)
}

// ─── OpenRouter call ──────────────────────────────────────────────────────────

async function runAnalysis(): Promise<string> {
  const context = await fetchOperationalContext()

  const response = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${OPENROUTER_KEY}`,
      'HTTP-Referer':  SITE_URL,
      'X-Title':       SITE_TITLE,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user',   content: `Agency operational data:\n\n${context}` },
      ],
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`OpenRouter ${response.status}: ${body}`)
  }

  const json = await response.json() as {
    choices: Array<{ message: { content: string } }>
    error?: { message: string }
  }

  if (json.error) throw new Error(`OpenRouter model error: ${json.error.message}`)

  return json.choices[0]?.message?.content?.trim() ?? ''
}

// ─── Bun server ───────────────────────────────────────────────────────────────

const CORS_HEADERS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url)

    // Pre-flight
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS })
    }

    if (req.method === 'POST' && url.pathname === '/api/analyze') {
      try {
        const summary = await runAnalysis()
        return Response.json({ summary }, { headers: CORS_HEADERS })
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        console.error('[analyze]', message)
        return Response.json({ error: message }, { status: 500, headers: CORS_HEADERS })
      }
    }

    return new Response('Not found', { status: 404, headers: CORS_HEADERS })
  },
})

console.log(`[analyze] listening on http://localhost:${PORT}`)
