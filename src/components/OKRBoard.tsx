import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { ChevronRight, Trash2, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'

// ─── Types ────────────────────────────────────────────────────────────────────

type PlanType = 'sales' | 'fundraising'
type OKRStatus = 'not_started' | 'on_track' | 'at_risk' | 'off_track'

interface Plan {
  id: string
  type: PlanType
  stage: string   // used as KR label in this schema
  quarter: string
  target_amount: number
  current_amount: number
}

// ─── Constants ────────────────────────────────────────────────────────────────

const OBJECTIVE_TYPES: PlanType[] = ['sales', 'fundraising']

const OBJECTIVE_LABEL: Record<PlanType, string> = {
  sales:       'Revenue Growth',
  fundraising: 'Fundraising',
}

const STATUS_PILL: Record<OKRStatus, string> = {
  not_started: 'bg-stone-100 text-stone-500',
  on_track:    'bg-emerald-50 text-emerald-700',
  at_risk:     'bg-amber-50 text-amber-700',
  off_track:   'bg-red-50 text-red-600',
}

const STATUS_LABEL: Record<OKRStatus, string> = {
  not_started: 'Not Started',
  on_track:    'On Track',
  at_risk:     'At Risk',
  off_track:   'Off Track',
}

const STATUS_BAR: Record<OKRStatus, string> = {
  not_started: 'bg-stone-300',
  on_track:    'bg-emerald-500',
  at_risk:     'bg-amber-400',
  off_track:   'bg-red-500',
}

const TH = 'py-2.5 text-left text-[10px] font-medium uppercase tracking-widest text-stone-400'

const INPUT = [
  'w-full bg-transparent',
  'border-b border-stone-200 focus:border-stone-700 focus:outline-none',
  'text-sm text-stone-900 py-0.5 placeholder:text-stone-300',
  'transition-colors duration-150',
].join(' ')

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pct(current: number, target: number): number {
  if (target <= 0) return 0
  return Math.min(100, Math.round((current / target) * 100))
}

function fmtCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

function getKRStatus(current: number, target: number): OKRStatus {
  if (target <= 0 || current === 0) return 'not_started'
  const p = (current / target) * 100
  if (p >= 70) return 'on_track'
  if (p >= 40) return 'at_risk'
  return 'off_track'
}

// ─── Shared hooks (same pattern as OperationsGrid) ───────────────────────────

function useLocalList<T extends { id: string }>(serverList: T[]) {
  const [local, setLocal]         = useState<T[]>(serverList)
  const [pendingDelete, setPending] = useState<T | null>(null)
  const pendingRef                  = useRef<T | null>(null)
  const prevServerRef               = useRef(serverList)

  useEffect(() => { pendingRef.current = pendingDelete }, [pendingDelete])

  useEffect(() => {
    if (serverList === prevServerRef.current) return
    prevServerRef.current = serverList
    const deletingId = pendingRef.current?.id
    setLocal(deletingId ? serverList.filter(i => i.id !== deletingId) : serverList)
  }, [serverList])

  return { local, setLocal, pendingDelete, setPending, pendingRef }
}

function useRowErrors() {
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({})
  function markError(id: string, msg: string) {
    setRowErrors(prev => ({ ...prev, [id]: msg }))
    setTimeout(() => setRowErrors(prev => { const n = { ...prev }; delete n[id]; return n }), 3000)
  }
  return { rowErrors, markError }
}

// ─── KR Edit Row ──────────────────────────────────────────────────────────────

type KRDraft = {
  label?: string
  quarter?: string
  target_amount?: string
  current_amount?: string
}

function KREditRow({
  draft, canSave, onChange, onSave, onCancel,
}: {
  draft: KRDraft
  canSave: boolean
  onChange: (d: KRDraft) => void
  onSave: () => void
  onCancel: () => void
}) {
  const rowRef = useRef<HTMLTableRowElement>(null)

  function handleBlur() {
    setTimeout(() => {
      if (!rowRef.current || rowRef.current.contains(document.activeElement)) return
      if (canSave) onSave()
      else onCancel()
    }, 0)
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && canSave) { e.preventDefault(); onSave() }
    if (e.key === 'Escape') { e.preventDefault(); onCancel() }
  }

  return (
    <tr ref={rowRef} onBlur={handleBlur} className="bg-stone-50/80 border-b border-stone-100">
      <td className="pl-8 pr-3 py-2" colSpan={2}>
        <input
          autoFocus
          aria-label="Key result label"
          placeholder="Key result (e.g. Increase MRR to $50k)"
          value={draft.label ?? ''}
          onChange={e => onChange({ ...draft, label: e.target.value })}
          onKeyDown={onKey}
          className={INPUT}
        />
      </td>
      <td className="px-3 py-2 w-28">
        <input
          aria-label="Quarter"
          placeholder="Q2 2026"
          value={draft.quarter ?? ''}
          onChange={e => onChange({ ...draft, quarter: e.target.value })}
          onKeyDown={onKey}
          className={INPUT}
        />
      </td>
      <td className="px-3 py-2 w-28">
        <input
          type="number"
          aria-label="Current amount"
          placeholder="0"
          value={draft.current_amount ?? ''}
          onChange={e => onChange({ ...draft, current_amount: e.target.value })}
          onKeyDown={onKey}
          className={cn(INPUT, 'tabular-nums')}
        />
      </td>
      <td className="px-3 py-2 w-28">
        <input
          type="number"
          aria-label="Target amount"
          placeholder="Target"
          value={draft.target_amount ?? ''}
          onChange={e => onChange({ ...draft, target_amount: e.target.value })}
          onKeyDown={onKey}
          className={cn(INPUT, 'tabular-nums')}
        />
      </td>
      <td className="pr-4 py-2 w-14">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className="p-1 text-stone-300 hover:text-stone-600 transition-colors"
        >
          <X size={14} />
        </button>
      </td>
    </tr>
  )
}

// ─── OKR Board ────────────────────────────────────────────────────────────────

export function OKRBoard() {
  const [serverPlans, setServerPlans] = useState<Plan[]>([])
  const [error, setError]             = useState<string | null>(null)
  const [loadKey, setLoadKey]         = useState(0)
  const onRefetch = useCallback(() => setLoadKey(k => k + 1), [])

  useEffect(() => {
    supabase
      .from('plans')
      .select('id, type, stage, quarter, target_amount, current_amount')
      .then(({ data, error: err }) => {
        if (err) { setError(err.message); return }
        setServerPlans((data as Plan[]) ?? [])
      })
  }, [loadKey])

  const { local: localPlans, setLocal: setLocalPlans, pendingDelete, setPending: setPendingDelete, pendingRef: pendingDeleteRef } = useLocalList(serverPlans)
  const { rowErrors, markError } = useRowErrors()

  const [collapsedGroups, setCollapsedGroups] = useState<ReadonlySet<PlanType>>(new Set())
  const [editingId,   setEditingId]   = useState<string | 'new' | null>(null)
  const [editingType, setEditingType] = useState<PlanType | null>(null)
  const [draft, setDraft]             = useState<KRDraft>({})

  // 5-second undo delete
  useEffect(() => {
    if (!pendingDelete) return
    const timer = setTimeout(async () => {
      await supabase.from('plans').delete().eq('id', pendingDelete.id)
      setPendingDelete(null)
      onRefetch()
    }, 5000)
    return () => clearTimeout(timer)
  }, [pendingDelete?.id])

  function toggleGroup(type: PlanType) {
    setCollapsedGroups(prev => {
      const next = new Set(prev)
      if (next.has(type)) next.delete(type)
      else next.add(type)
      return next
    })
  }

  function cancel() { setEditingId(null); setEditingType(null); setDraft({}) }

  function startNew(type: PlanType) {
    cancel()
    setEditingId('new')
    setEditingType(type)
    setDraft({ current_amount: '0' })
    // Ensure group is expanded
    setCollapsedGroups(prev => { const next = new Set(prev); next.delete(type); return next })
  }

  function startEdit(p: Plan) {
    if (editingId === p.id) return
    cancel()
    setEditingId(p.id)
    setEditingType(p.type)
    setDraft({
      label:          p.stage,
      quarter:        p.quarter,
      target_amount:  p.target_amount.toString(),
      current_amount: p.current_amount.toString(),
    })
  }

  async function save() {
    if (!draft.label?.trim() || !draft.quarter?.trim() || !draft.target_amount) return
    const payload = {
      type:           editingType ?? 'sales',
      stage:          draft.label.trim(),
      quarter:        draft.quarter.trim(),
      target_amount:  Number(draft.target_amount),
      current_amount: Number(draft.current_amount ?? 0),
    }

    if (editingId === 'new') {
      const tempId = `__temp_${Date.now()}`
      const optimistic: Plan = { id: tempId, ...payload }
      setLocalPlans(prev => [...prev, optimistic])
      cancel()

      const { data: inserted, error: err } = await supabase.from('plans').insert(payload).select('id').single()
      if (err || !inserted) {
        setLocalPlans(prev => prev.filter(p => p.id !== tempId))
        setEditingId('new')
        setEditingType(payload.type)
        setDraft({ label: payload.stage, quarter: payload.quarter, target_amount: String(payload.target_amount), current_amount: String(payload.current_amount) })
        markError(tempId, err?.message ?? 'Save failed')
      } else {
        setLocalPlans(prev => prev.map(p => p.id === tempId ? { ...p, id: inserted.id } : p))
        onRefetch()
      }
    } else {
      const original = localPlans.find(p => p.id === editingId)
      setLocalPlans(prev => prev.map(p => p.id === editingId ? { ...p, ...payload } : p))
      cancel()
      const { error: err } = await supabase.from('plans').update(payload).eq('id', editingId!)
      if (err) {
        if (original) setLocalPlans(prev => prev.map(p => p.id === editingId ? original : p))
        markError(editingId!, err.message)
      } else {
        onRefetch()
      }
    }
  }

  function requestDelete(plan: Plan) {
    const current = pendingDeleteRef.current
    if (current) supabase.from('plans').delete().eq('id', current.id)
    setLocalPlans(prev => prev.filter(p => p.id !== plan.id))
    if (editingId === plan.id) cancel()
    setPendingDelete(plan)
  }

  function undoDelete() {
    if (!pendingDelete) return
    setLocalPlans(prev => [...prev, pendingDelete])
    setPendingDelete(null)
  }

  const canSave = !!draft.label?.trim() && !!draft.quarter?.trim() && !!draft.target_amount

  if (error) return <p className="p-10 text-sm text-red-600">Failed to load OKRs: {error}</p>

  return (
    <div className="p-8 space-y-6">
      {/* Page header */}
      <div>
        <h2 className="text-base font-semibold tracking-tight text-stone-900">OKRs</h2>
        <p className="text-xs text-stone-400 mt-0.5">Objectives and Key Results</p>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="border-b border-stone-200 bg-white sticky top-0 z-10">
                  <th scope="col" aria-label="Group" className={cn(TH, 'pl-3 w-8')} />
                  <th scope="col" className={cn(TH, 'pr-3')}>Key Result</th>
                  <th scope="col" className={cn(TH, 'px-3 w-28')}>Quarter</th>
                  <th scope="col" className={cn(TH, 'px-3 w-28')}>Status</th>
                  <th scope="col" className={cn(TH, 'px-3')}>Progress</th>
                  <th scope="col" className={cn(TH, 'px-3 w-28')}>Current</th>
                  <th scope="col" className={cn(TH, 'px-3 w-28')}>Target</th>
                  <th scope="col" aria-label="Actions" className={cn(TH, 'pr-4 w-14')} />
                </tr>
              </thead>
              <tbody>
                {OBJECTIVE_TYPES.map(type => {
                  const krs = localPlans.filter(p => p.type === type)
                  const isCollapsed = collapsedGroups.has(type)
                  const avgProgress = krs.length > 0
                    ? Math.round(krs.reduce((s, p) => s + pct(p.current_amount, p.target_amount), 0) / krs.length)
                    : 0

                  return (
                    <Fragment key={type}>
                      {/* Objective group header */}
                      <tr className="bg-stone-50 border-b border-stone-200">
                        <td colSpan={8} className="pl-3 py-2.5">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => toggleGroup(type)}
                              className="flex items-center gap-2 flex-1 min-w-0 text-left"
                            >
                              <ChevronRight
                                size={12}
                                className={cn('text-stone-400 transition-transform duration-150 shrink-0', !isCollapsed && 'rotate-90')}
                              />
                              <span className="text-[10px] font-medium uppercase tracking-widest text-stone-500">
                                {OBJECTIVE_LABEL[type]}
                              </span>
                              <span className="text-[10px] text-stone-300 ml-0.5">
                                {krs.length} KR{krs.length !== 1 ? 's' : ''}
                              </span>
                            </button>
                            {krs.length > 0 && (
                              <div className="flex items-center gap-2 pr-4">
                                <span className="text-[10px] text-stone-400 tabular-nums">{avgProgress}%</span>
                                <div className="w-20 h-1 rounded-full bg-stone-200 overflow-hidden">
                                  <div
                                    className={cn(
                                      'h-full rounded-full transition-[width] duration-500',
                                      avgProgress >= 70 ? 'bg-emerald-400' : avgProgress >= 40 ? 'bg-amber-400' : 'bg-red-400',
                                    )}
                                    style={{ width: `${avgProgress}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* KR rows */}
                      {!isCollapsed && (
                        <>
                          {krs.length === 0 && !(editingId === 'new' && editingType === type) && (
                            <tr>
                              <td colSpan={8} className="pl-10 py-4 text-xs text-stone-400">No key results — add one below</td>
                            </tr>
                          )}

                          {krs.map(kr => {
                            if (editingId === kr.id) {
                              return (
                                <KREditRow
                                  key={kr.id}
                                  draft={draft}
                                  canSave={canSave}
                                  onChange={setDraft}
                                  onSave={save}
                                  onCancel={cancel}
                                />
                              )
                            }

                            const progress = pct(kr.current_amount, kr.target_amount)
                            const status   = getKRStatus(kr.current_amount, kr.target_amount)

                            return (
                              <tr
                                key={kr.id}
                                tabIndex={0}
                                onClick={() => startEdit(kr)}
                                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startEdit(kr) } }}
                                className={cn(
                                  'group border-b border-stone-100 hover:bg-stone-50 cursor-pointer transition-colors duration-100',
                                  rowErrors[kr.id] ? 'ring-1 ring-inset ring-red-100 bg-red-50/30' : '',
                                )}
                              >
                                <td className="pl-3 py-2.5 w-8" />
                                <td className="pr-3 py-2.5">
                                  <div className="text-sm text-stone-800">{kr.stage}</div>
                                  {rowErrors[kr.id] && (
                                    <div className="text-[10px] text-red-500 mt-0.5">{rowErrors[kr.id]}</div>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 text-xs text-stone-500 w-28">{kr.quarter}</td>
                                <td className="px-3 py-2.5 w-28">
                                  <span className={cn(
                                    'inline-block px-2 py-0.5 rounded text-[10px] font-medium',
                                    STATUS_PILL[status],
                                  )}>
                                    {STATUS_LABEL[status]}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5">
                                  <div className="flex items-center gap-2">
                                    <div
                                      className="w-24 h-1 rounded-full bg-stone-100 overflow-hidden"
                                      role="progressbar"
                                      aria-valuenow={progress}
                                      aria-valuemin={0}
                                      aria-valuemax={100}
                                      aria-label={`${kr.stage} progress`}
                                    >
                                      <div
                                        className={cn('h-full rounded-full transition-[width] duration-500', STATUS_BAR[status])}
                                        style={{ width: `${progress}%` }}
                                      />
                                    </div>
                                    <span className="text-xs text-stone-500 tabular-nums w-8 shrink-0">{progress}%</span>
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-xs text-stone-500 tabular-nums w-28">
                                  {fmtCurrency(kr.current_amount)}
                                </td>
                                <td className="px-3 py-2.5 text-xs text-stone-500 tabular-nums w-28">
                                  {fmtCurrency(kr.target_amount)}
                                </td>
                                <td className="pr-4 py-2.5 w-14">
                                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                                    <button
                                      type="button"
                                      onClick={e => { e.stopPropagation(); requestDelete(kr) }}
                                      aria-label="Delete key result"
                                      className="p-1.5 text-stone-300 hover:text-red-500 transition-colors"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )
                          })}

                          {/* New KR edit row */}
                          {editingId === 'new' && editingType === type && (
                            <KREditRow
                              draft={draft}
                              canSave={canSave}
                              onChange={setDraft}
                              onSave={save}
                              onCancel={cancel}
                            />
                          )}

                          {/* Add KR button */}
                          {!(editingId === 'new' && editingType === type) && (
                            <tr className="border-b border-stone-100">
                              <td colSpan={8} className="pl-8 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => startNew(type)}
                                  className="flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-700 transition-colors"
                                >
                                  <span className="text-sm leading-none">+</span>
                                  Add key result
                                </button>
                              </td>
                            </tr>
                          )}
                        </>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Undo delete footer */}
          <div className="flex items-center justify-end border-t border-stone-100 min-h-[44px]">
            {pendingDelete && (
              <div className="flex items-center gap-3 pr-5 py-2">
                <span className="text-xs text-stone-400">&ldquo;{pendingDelete.stage}&rdquo; deleted</span>
                <button
                  type="button"
                  onClick={undoDelete}
                  className="text-xs font-medium text-stone-700 hover:text-stone-900 underline underline-offset-2 transition-colors"
                >
                  Undo
                </button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
