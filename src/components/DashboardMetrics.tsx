import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { AlertTriangle, Landmark, Clock, TrendingUp } from 'lucide-react'

interface Metrics {
  liveCashBalance: number
  mrr: number
  uninvoicedAmount: number
  runwayMonths: number
}

function runwayBadge(months: number) {
  if (months < 3) return { label: '🚨 CRITICAL', className: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' }
  if (months <= 6) return { label: '⚠️ CAUTION', className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400' }
  return { label: '✅ SAFE', className: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' }
}

function fmt(value: number, opts?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0, ...opts }).format(value)
}

export function DashboardMetrics() {
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const [financesRes, clientsRes, timesheetsRes] = await Promise.all([
        supabase.from('finances').select('live_bank_balance, monthly_operating_burn').limit(1).single(),
        supabase.from('clients').select('id, tier, hourly_rate, status'),
        supabase.from('timesheets').select('client_id, hours_worked, invoice_status'),
      ])

      if (financesRes.error) { setError(financesRes.error.message); return }
      if (clientsRes.error)  { setError(clientsRes.error.message);  return }
      if (timesheetsRes.error) { setError(timesheetsRes.error.message); return }

      const { live_bank_balance: balance, monthly_operating_burn: burn } = financesRes.data
      const clients = clientsRes.data
      const timesheets = timesheetsRes.data

      // MRR: active clients × tier flat rate
      const mrr = clients.reduce((sum, c) => {
        if (c.status !== 'active') return sum
        if (c.tier === 'ai_agent_50')   return sum + 50
        if (c.tier === 'ecommerce_250') return sum + 250
        return sum
      }, 0)

      // Uninvoiced: hours × client hourly_rate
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
    return (
      <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
        Failed to load metrics: {error}
      </div>
    )
  }

  const runway = metrics ? runwayBadge(metrics.runwayMonths) : null

  const cards = [
    {
      title: 'Live Cash Balance',
      icon: <Landmark className="h-4 w-4 text-gray-400" />,
      value: metrics ? fmt(metrics.liveCashBalance) : '—',
      sub: null,
    },
    {
      title: 'Monthly Recurring Revenue',
      icon: <TrendingUp className="h-4 w-4 text-gray-400" />,
      value: metrics ? fmt(metrics.mrr) : '—',
      sub: 'MRR',
    },
    {
      title: 'Uninvoiced Hourly Work',
      icon: <Clock className="h-4 w-4 text-gray-400" />,
      value: metrics ? fmt(metrics.uninvoicedAmount) : '—',
      sub: 'Pending invoice',
    },
    {
      title: 'Survival Runway',
      icon: <AlertTriangle className="h-4 w-4 text-gray-400" />,
      value: metrics
        ? metrics.runwayMonths === Infinity
          ? '∞'
          : `${metrics.runwayMonths.toFixed(1)} mo`
        : '—',
      badge: runway,
    },
  ]

  return (
    <div className="p-8 space-y-8">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-stone-900">Overview</h2>
        <p className="text-xs text-stone-400 mt-0.5">Financial snapshot and operational focus</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(card => (
          <Card key={card.title}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{card.title}</CardTitle>
                {card.icon}
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-50">
                {card.value}
              </p>
              {card.sub && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{card.sub}</p>
              )}
              {card.badge && (
                <span
                  className={cn(
                    'mt-3 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium',
                    card.badge.className,
                  )}
                >
                  {card.badge.label}
                </span>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
