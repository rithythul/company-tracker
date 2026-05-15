import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Project {
  id: string
  name: string
  stage: 'incoming' | 'proposal' | 'pipeline' | 'completed'
  client_name: string
}

interface Client {
  id: string
  name: string
  type: 'flat_fee' | 'hourly' | 'one_off'
  hourly_rate: number | null
  monthly_budget_hours: number | null
  hours_this_month: number
}

interface Plan {
  id: string
  type: 'sales' | 'fundraising'
  target_amount: number
  current_amount: number
  quarter: string
  stage: string
}

interface OpsData {
  projects: Project[]
  clients: Client[]
  plans: Plan[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const KANBAN_STAGES = ['incoming', 'proposal', 'pipeline'] as const
type KanbanStage = (typeof KANBAN_STAGES)[number]

const STAGE_LABELS: Record<KanbanStage, string> = {
  incoming: 'Incoming',
  proposal: 'Proposal',
  pipeline: 'Pipeline',
}

const STAGE_COLORS: Record<KanbanStage, string> = {
  incoming: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  proposal: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  pipeline: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
}

function pct(current: number, target: number) {
  if (target <= 0) return 0
  return Math.min(100, (current / target) * 100)
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function KanbanPane({ projects }: { projects: Project[] }) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>Project Delivery</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 gap-3 overflow-x-auto">
        {KANBAN_STAGES.map(stage => {
          const cols = projects.filter(p => p.stage === stage)
          return (
            <div key={stage} className="flex min-w-[160px] flex-1 flex-col gap-2">
              <div className={cn('rounded-md px-2 py-1 text-center text-xs font-semibold', STAGE_COLORS[stage])}>
                {STAGE_LABELS[stage]}
                <span className="ml-1.5 opacity-60">({cols.length})</span>
              </div>
              <div className="flex flex-col gap-2">
                {cols.length === 0 && (
                  <p className="text-center text-xs text-gray-400 dark:text-gray-600 py-4">Empty</p>
                )}
                {cols.map(project => (
                  <div
                    key={project.id}
                    className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900"
                  >
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-50 leading-snug">
                      {project.name}
                    </p>
                    <span className="mt-1.5 inline-block rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                      {project.client_name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

function LedgerPane({ clients }: { clients: Client[] }) {
  const flatFee = clients.filter(c => c.type === 'flat_fee')
  const hourly  = clients.filter(c => c.type === 'hourly')

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>Client Ledger &amp; Budget</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 gap-4 overflow-x-auto">
        {/* Flat-fee side */}
        <div className="flex-1">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Flat Fee</p>
          {flatFee.length === 0 && <p className="text-xs text-gray-400">None</p>}
          <table className="w-full text-sm">
            <tbody>
              {flatFee.map(c => (
                <tr key={c.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                  <td className="py-2 font-medium text-gray-900 dark:text-gray-50">{c.name}</td>
                  <td className="py-2 text-right text-xs text-gray-500">Flat</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="w-px bg-gray-200 dark:bg-gray-800" />

        {/* Hourly side */}
        <div className="flex-1">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Hourly</p>
          {hourly.length === 0 && <p className="text-xs text-gray-400">None</p>}
          <table className="w-full text-sm">
            <tbody>
              {hourly.map(c => {
                const budget = c.monthly_budget_hours ?? 0
                const used   = c.hours_this_month
                const exceeded = budget > 0 && used >= budget * 0.9
                return (
                  <tr key={c.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                    <td className="py-2">
                      <p className="font-medium text-gray-900 dark:text-gray-50">{c.name}</p>
                      {exceeded && (
                        <p className="text-xs font-bold text-red-600 dark:text-red-400 animate-pulse">
                          🚨 BUDGET EXCEEDED - CEASE WORK
                        </p>
                      )}
                    </td>
                    <td className="py-2 text-right text-xs text-gray-500 whitespace-nowrap">
                      {used.toFixed(1)} / {budget} hrs
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

function ProgressBar({ label, current, target, quarter }: {
  label: string
  current: number
  target: number
  quarter: string
}) {
  const progress = pct(current, target)
  const barColor = progress >= 100
    ? 'bg-green-500'
    : progress >= 60
    ? 'bg-violet-500'
    : 'bg-blue-500'

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-gray-900 dark:text-gray-50">{label}</span>
        <span className="text-xs text-gray-500">{quarter}</span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div
          className={cn('h-full rounded-full transition-all duration-500', barColor)}
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-gray-500">
        <span>{fmtCurrency(current)}</span>
        <span className="font-medium">{progress.toFixed(0)}% of {fmtCurrency(target)}</span>
      </div>
    </div>
  )
}

function GoalsPane({ plans }: { plans: Plan[] }) {
  const salesPlans       = plans.filter(p => p.type === 'sales')
  const fundraisingPlans = plans.filter(p => p.type === 'fundraising')

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>Venture &amp; Sales Goals</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-center gap-6">
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Sales Targets</p>
          {salesPlans.length === 0
            ? <p className="text-xs text-gray-400">No active sales plans</p>
            : salesPlans.map(p => (
                <ProgressBar
                  key={p.id}
                  label={p.stage}
                  current={p.current_amount}
                  target={p.target_amount}
                  quarter={p.quarter}
                />
              ))
          }
        </div>
        <div className="h-px bg-gray-200 dark:bg-gray-800" />
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Fundraising Raise</p>
          {fundraisingPlans.length === 0
            ? <p className="text-xs text-gray-400">No active fundraising plans</p>
            : fundraisingPlans.map(p => (
                <ProgressBar
                  key={p.id}
                  label={p.stage}
                  current={p.current_amount}
                  target={p.target_amount}
                  quarter={p.quarter}
                />
              ))
          }
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Root component ───────────────────────────────────────────────────────────

export function OperationsGrid() {
  const [data, setData]   = useState<OpsData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const startOfMonth = new Date()
      startOfMonth.setDate(1)
      startOfMonth.setHours(0, 0, 0, 0)
      const monthStr = startOfMonth.toISOString()

      const [projectsRes, clientsRes, timesheetsRes, plansRes] = await Promise.all([
        supabase
          .from('projects')
          .select('id, name, stage, clients(name)')
          .in('stage', ['incoming', 'proposal', 'pipeline']),
        supabase
          .from('clients')
          .select('id, name, type, hourly_rate, monthly_budget_hours')
          .eq('status', 'active')
          .in('type', ['flat_fee', 'hourly']),
        supabase
          .from('timesheets')
          .select('client_id, hours_worked')
          .eq('invoice_status', 'uninvoiced')
          .gte('date', monthStr),
        supabase
          .from('plans')
          .select('id, type, target_amount, current_amount, quarter, stage'),
      ])

      if (projectsRes.error)   { setError(projectsRes.error.message);   return }
      if (clientsRes.error)    { setError(clientsRes.error.message);     return }
      if (timesheetsRes.error) { setError(timesheetsRes.error.message);  return }
      if (plansRes.error)      { setError(plansRes.error.message);       return }

      // Aggregate hours per client this month
      const hoursMap = new Map<string, number>()
      for (const t of timesheetsRes.data) {
        hoursMap.set(t.client_id, (hoursMap.get(t.client_id) ?? 0) + t.hours_worked)
      }

      const projects: Project[] = (projectsRes.data ?? []).map((p: any) => ({
        id:          p.id,
        name:        p.name,
        stage:       p.stage,
        client_name: p.clients?.name ?? '—',
      }))

      const clients: Client[] = (clientsRes.data ?? []).map((c: any) => ({
        id:                  c.id,
        name:                c.name,
        type:                c.type,
        hourly_rate:         c.hourly_rate,
        monthly_budget_hours: c.monthly_budget_hours,
        hours_this_month:    hoursMap.get(c.id) ?? 0,
      }))

      setData({ projects, clients, plans: plansRes.data ?? [] })
    }

    load().catch(e => setError(String(e)))
  }, [])

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
        Failed to load operations: {error}
      </div>
    )
  }

  if (!data) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[0, 1, 2].map(i => (
          <div key={i} className="h-64 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <KanbanPane  projects={data.projects} />
      <LedgerPane  clients={data.clients} />
      <GoalsPane   plans={data.plans} />
    </div>
  )
}
