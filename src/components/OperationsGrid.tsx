import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Card, CardContent } from '@/components/ui/card'
import { TabBar, TabPanel } from '@/components/ui/tabs'

type OuterTab = 'delivery' | 'ledger' | 'goals'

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

function pct(current: number, target: number) {
  if (target <= 0) return 0
  return Math.min(100, (current / target) * 100)
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0,
  }).format(n)
}

// ─── Delivery panel ───────────────────────────────────────────────────────────

type DeliveryStage = 'incoming' | 'proposal' | 'pipeline'

const DELIVERY_TABS = [
  { id: 'incoming',  label: 'Incoming'  },
  { id: 'proposal',  label: 'Proposal'  },
  { id: 'pipeline',  label: 'Pipeline'  },
] as const

function DeliveryPanel({ projects }: { projects: Project[] }) {
  const [tab, setTab] = useState<DeliveryStage>('incoming')

  const tabs = DELIVERY_TABS.map(t => ({
    ...t,
    count: projects.filter(p => p.stage === t.id).length,
  }))

  const items = projects.filter(p => p.stage === tab)

  return (
    <>
      <TabBar tabs={tabs} activeId={tab} onChange={id => setTab(id as DeliveryStage)} size="sm" className="px-6" />
      {tabs.map(t => (
        <TabPanel key={t.id} id={t.id}>
          {tab === t.id && (
            <ul>
              {items.length === 0 ? (
                <li className="py-3 px-6 text-xs text-stone-500">No projects</li>
              ) : (
                items.map(p => (
                  <li key={p.id} className="flex items-center justify-between px-6 py-2.5 border-b border-stone-100 last:border-0">
                    <span className="text-sm text-stone-800">{p.name}</span>
                    <span className="text-xs text-stone-500 ml-3 shrink-0">{p.client_name}</span>
                  </li>
                ))
              )}
            </ul>
          )}
        </TabPanel>
      ))}
    </>
  )
}

// ─── Ledger panel ─────────────────────────────────────────────────────────────

type LedgerTab = 'flat_fee' | 'hourly'

function LedgerPanel({ clients }: { clients: Client[] }) {
  const [tab, setTab] = useState<LedgerTab>('flat_fee')

  const tabs = [
    { id: 'flat_fee', label: 'Flat fee', count: clients.filter(c => c.type === 'flat_fee').length },
    { id: 'hourly',   label: 'Hourly',   count: clients.filter(c => c.type === 'hourly').length   },
  ]

  const flatFee = clients.filter(c => c.type === 'flat_fee')
  const hourly  = clients.filter(c => c.type === 'hourly')

  return (
    <>
      <TabBar tabs={tabs} activeId={tab} onChange={id => setTab(id as LedgerTab)} size="sm" className="px-6" />

      <TabPanel id="flat_fee">
        {tab === 'flat_fee' && (
          <ul>
            {flatFee.length === 0 ? (
              <li className="py-3 px-6 text-xs text-stone-500">No flat-fee clients</li>
            ) : (
              flatFee.map(c => (
                <li key={c.id} className="flex items-center justify-between px-6 py-2.5 border-b border-stone-100 last:border-0">
                  <span className="text-sm text-stone-800">{c.name}</span>
                  <span className="text-xs text-stone-500">Flat</span>
                </li>
              ))
            )}
          </ul>
        )}
      </TabPanel>

      <TabPanel id="hourly">
        {tab === 'hourly' && (
          <ul>
            {hourly.length === 0 ? (
              <li className="py-3 px-6 text-xs text-stone-500">No hourly clients</li>
            ) : (
              hourly.map(c => {
                const budget   = c.monthly_budget_hours ?? 0
                const used     = c.hours_this_month
                const exceeded = budget > 0 && used >= budget * 0.9
                const progress = budget > 0 ? Math.min(100, (used / budget) * 100) : 0

                return (
                  <li key={c.id} className="px-6 py-2.5 border-b border-stone-100 last:border-0">
                    <div className="flex items-baseline justify-between mb-1.5">
                      <span className="text-sm text-stone-800">{c.name}</span>
                      <span className="text-xs text-stone-500 tabular-nums">{used.toFixed(1)} / {budget} h</span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className={exceeded ? 'h-full bg-red-500 transition-[width] duration-500' : 'h-full bg-stone-400 transition-[width] duration-500'}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    {exceeded && (
                      <p role="alert" className="mt-1 text-[11px] font-semibold text-red-600">
                        Budget at capacity — pause new work
                      </p>
                    )}
                  </li>
                )
              })
            )}
          </ul>
        )}
      </TabPanel>
    </>
  )
}

// ─── Goals panel ──────────────────────────────────────────────────────────────

type GoalsTab = 'sales' | 'fundraising'

function GoalsPanel({ plans }: { plans: Plan[] }) {
  const [tab, setTab] = useState<GoalsTab>('sales')

  const tabs = [
    { id: 'sales',       label: 'Sales',       count: plans.filter(p => p.type === 'sales').length       },
    { id: 'fundraising', label: 'Fundraising', count: plans.filter(p => p.type === 'fundraising').length },
  ]

  const salesPlans       = plans.filter(p => p.type === 'sales')
  const fundraisingPlans = plans.filter(p => p.type === 'fundraising')

  function GoalRow({ plan }: { plan: Plan }) {
    const progress = pct(plan.current_amount, plan.target_amount)
    return (
      <li className="px-6 py-2.5 border-b border-stone-100 last:border-0">
        <div className="flex items-baseline justify-between mb-1.5">
          <span className="text-sm text-stone-800">{plan.stage}</span>
          <span className="text-xs text-stone-500">{plan.quarter}</span>
        </div>
        <div className="h-1 w-full rounded-full bg-stone-100 overflow-hidden">
          <div
            className="h-full bg-stone-400 transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-xs text-stone-500 tabular-nums">{fmtCurrency(plan.current_amount)}</span>
          <span className="text-xs text-stone-500 tabular-nums">{progress.toFixed(0)}% of {fmtCurrency(plan.target_amount)}</span>
        </div>
      </li>
    )
  }

  return (
    <>
      <TabBar tabs={tabs} activeId={tab} onChange={id => setTab(id as GoalsTab)} size="sm" className="px-6" />

      <TabPanel id="sales">
        {tab === 'sales' && (
          <ul>
            {salesPlans.length === 0
              ? <li className="py-3 px-6 text-xs text-stone-500">No active sales plans</li>
              : salesPlans.map(p => <GoalRow key={p.id} plan={p} />)
            }
          </ul>
        )}
      </TabPanel>

      <TabPanel id="fundraising">
        {tab === 'fundraising' && (
          <ul>
            {fundraisingPlans.length === 0
              ? <li className="py-3 px-6 text-xs text-stone-500">No active fundraising plans</li>
              : fundraisingPlans.map(p => <GoalRow key={p.id} plan={p} />)
            }
          </ul>
        )}
      </TabPanel>
    </>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export function OperationsGrid({ activeSection }: { activeSection: OuterTab }) {
  const [data,  setData]  = useState<OpsData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const startOfMonth = new Date()
      startOfMonth.setDate(1)
      startOfMonth.setHours(0, 0, 0, 0)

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
          .gte('date', startOfMonth.toISOString()),
        supabase
          .from('plans')
          .select('id, type, target_amount, current_amount, quarter, stage'),
      ])

      if (projectsRes.error)   { setError(projectsRes.error.message);  return }
      if (clientsRes.error)    { setError(clientsRes.error.message);    return }
      if (timesheetsRes.error) { setError(timesheetsRes.error.message); return }
      if (plansRes.error)      { setError(plansRes.error.message);      return }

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
        id:                   c.id,
        name:                 c.name,
        type:                 c.type,
        hourly_rate:          c.hourly_rate,
        monthly_budget_hours: c.monthly_budget_hours,
        hours_this_month:     hoursMap.get(c.id) ?? 0,
      }))

      setData({ projects, clients, plans: plansRes.data ?? [] })
    }

    load().catch(e => setError(String(e)))
  }, [])

  if (error) {
    return <p className="text-sm text-red-600">Failed to load operations: {error}</p>
  }

  if (!data) {
    return <div className="h-72 animate-pulse rounded-2xl bg-stone-100" />
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0 pt-4">
        {activeSection === 'delivery' && <DeliveryPanel projects={data.projects} />}
        {activeSection === 'ledger'   && <LedgerPanel   clients={data.clients}   />}
        {activeSection === 'goals'    && <GoalsPanel     plans={data.plans}       />}
      </CardContent>
    </Card>
  )
}
