import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface Metrics {
  liveCashBalance: number
  mrr: number
  uninvoicedAmount: number
  runwayMonths: number
}

function runwayStatus(months: number): { label: string; className: string } {
  if (months < 3)  return { label: 'Critical',  className: 'text-red-600' }
  if (months <= 6) return { label: 'Caution',   className: 'text-amber-600' }
  return              { label: 'Healthy',   className: 'text-emerald-600' }
}

function fmt(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
}

export function DashboardMetrics() {
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [error,   setError]   = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const [financesRes, clientsRes, timesheetsRes] = await Promise.all([
        supabase.from('finances').select('live_bank_balance, monthly_operating_burn').limit(1).maybeSingle(),
        supabase.from('clients').select('id, tier, hourly_rate, status'),
        supabase.from('timesheets').select('client_id, hours_worked, invoice_status'),
      ])

      if (financesRes.error)   { setError(financesRes.error.message);   return }
      if (clientsRes.error)    { setError(clientsRes.error.message);     return }
      if (timesheetsRes.error) { setError(timesheetsRes.error.message);  return }
      if (!financesRes.data)   { setError('No financial data — run the seed script.'); return }

      const { live_bank_balance: balance, monthly_operating_burn: burn } = financesRes.data
      const clients    = clientsRes.data
      const timesheets = timesheetsRes.data

      const mrr = clients.reduce((sum, c) => {
        if (c.status !== 'active') return sum
        if (c.tier === 'ai_agent_50')   return sum + 50
        if (c.tier === 'ecommerce_250') return sum + 250
        return sum
      }, 0)

      const rateMap = new Map(clients.map(c => [c.id, c.hourly_rate ?? 0]))
      const uninvoicedAmount = timesheets
        .filter(t => t.invoice_status === 'uninvoiced')
        .reduce((sum, t) => sum + t.hours_worked * (rateMap.get(t.client_id) ?? 0), 0)

      const runwayMonths = burn > 0 ? balance / burn : Infinity

      setMetrics({ liveCashBalance: balance, mrr, uninvoicedAmount, runwayMonths })
    }

    load().catch(e => setError(String(e)))
  }, [])

  if (error) {
    return <p className="text-sm text-red-600">Failed to load metrics: {error}</p>
  }

  if (!metrics) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="h-32 animate-pulse rounded-2xl bg-stone-100" />
        ))}
      </div>
    )
  }

  const runway = runwayStatus(metrics.runwayMonths)

  const stats = [
    {
      title: 'Cash Balance',
      value: fmt(metrics.liveCashBalance),
      meta:  null,
      metaClass: undefined,
    },
    {
      title: 'MRR',
      value: fmt(metrics.mrr),
      meta:  'Monthly recurring',
      metaClass: undefined,
    },
    {
      title: 'Uninvoiced Work',
      value: fmt(metrics.uninvoicedAmount),
      meta:  'Pending invoice',
      metaClass: undefined,
    },
    {
      title: 'Runway',
      value: metrics.runwayMonths === Infinity ? '∞' : `${metrics.runwayMonths.toFixed(1)} mo`,
      meta:  runway.label,
      metaClass: runway.className,
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map(stat => (
        <Card key={stat.title}>
          <dl className="px-6 py-6">
            <dt className="text-[11px] font-medium uppercase tracking-widest text-stone-500 mb-4">
              {stat.title}
            </dt>
            <dd className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 tabular-nums">
              {stat.value}
            </dd>
            {stat.meta && (
              <dd className={cn('mt-1.5 text-xs font-medium', stat.metaClass ?? 'text-stone-500')}>
                {stat.meta}
              </dd>
            )}
          </dl>
        </Card>
      ))}
    </div>
  )
}
