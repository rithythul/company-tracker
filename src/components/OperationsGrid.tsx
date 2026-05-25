import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { Archive, Check, ChevronRight, Copy, Pencil, Tag, Trash2, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
type OuterTab = 'delivery' | 'ledger'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Project {
  id: string
  name: string
  stage: DeliveryStage
  client_id: string
  client_name: string
  progress_percentage: number
  expected_close_date: string | null
}

type ClientTier = 'ai_agent_50' | 'ecommerce_250' | 'custom'

interface Client {
  id: string
  name: string
  type: 'flat_fee' | 'hourly' | 'one_off'
  tier: ClientTier
  hourly_rate: number | null
  monthly_budget_hours: number | null
  hours_this_month: number
}

interface ActiveClient {
  id: string
  name: string
}

type TaskStatus = 'todo' | 'in_progress' | 'done' | 'blocked'

interface Task {
  id: string
  project_id: string
  name: string
  status: TaskStatus
  due_date: string | null
  sort_order: number
}

interface OpsData {
  projects: Project[]
  clients: Client[]
  activeClients: ActiveClient[]
  tasks: Task[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(d: string | null) {
  if (!d) return '—'
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
    new Date(d + 'T00:00:00'),
  )
}

const INPUT = [
  'w-full bg-transparent',
  'border-b border-stone-200 focus:border-stone-700 focus:outline-none',
  'text-sm text-stone-900 py-0.5 placeholder:text-stone-300',
  'transition-colors duration-150',
].join(' ')

const TH = 'py-2 text-left text-[10px] font-medium uppercase tracking-widest text-stone-400'

// Shared hooks

function useLocalList<T extends { id: string }>(serverList: T[]) {
  const [local,         setLocal]   = useState<T[]>(serverList)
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

// ─── Project meta (priority · assignee · tags — localStorage) ─────────────────

type Priority = 'high' | 'medium' | 'low'

interface ProjectMeta {
  priority?: Priority
  assignee?: string
  tags?: string[]
}

const PRIORITY_NEXT: Record<Priority, Priority | undefined> = {
  high: 'medium', medium: 'low', low: undefined,
}
const PRIORITY_SHORT: Record<Priority, string> = { high: 'High', medium: 'Med', low: 'Low' }
const PRIORITY_CLS: Record<Priority, string> = {
  high:   'bg-red-50 text-red-600',
  medium: 'bg-amber-50 text-amber-700',
  low:    'bg-stone-100 text-stone-500',
}

function useProjectMeta() {
  const [meta, setMeta] = useState<Record<string, ProjectMeta>>(() => {
    try { return JSON.parse(localStorage.getItem('project_meta') ?? '{}') }
    catch { return {} }
  })
  function patch(id: string, updates: Partial<ProjectMeta>) {
    setMeta(prev => {
      const next = { ...prev, [id]: { ...prev[id], ...updates } }
      localStorage.setItem('project_meta', JSON.stringify(next))
      return next
    })
  }
  return { meta, patch }
}

// ─── Resizable column widths (localStorage) ───────────────────────────────────

type ColId = 'name' | 'client' | 'stage' | 'priority' | 'assignee' | 'tags' | 'progress' | 'closeDate'

const COL_ORDER: ColId[] = ['name', 'client', 'stage', 'priority', 'assignee', 'tags', 'progress', 'closeDate']

const COL_LABEL: Record<ColId, string> = {
  name: 'Project', client: 'Client', stage: 'Stage',
  priority: 'Priority', assignee: 'Assignee', tags: 'Tags',
  progress: 'Progress', closeDate: 'Close date',
}

const COL_DEFAULTS: Record<ColId, number> = {
  name: 220, client: 140, stage: 110,
  priority: 90, assignee: 110, tags: 160,
  progress: 80, closeDate: 90,
}

// ─── Priority + assignee + tags sub-components ────────────────────────────────

function PriorityPill({ priority, onClick }: { priority?: Priority; onClick: (e: React.MouseEvent) => void }) {
  if (!priority) return (
    <button type="button" onClick={onClick}
      className="text-[10px] text-stone-300 hover:text-stone-500 transition-colors px-1">
      —
    </button>
  )
  return (
    <button type="button" onClick={onClick}
      className={cn('px-1.5 py-0.5 rounded text-[10px] font-medium hover:opacity-70 transition-opacity', PRIORITY_CLS[priority])}>
      {PRIORITY_SHORT[priority]}
    </button>
  )
}

function getInitials(name: string) {
  return name.trim().split(/\s+/).map(w => w[0] ?? '').join('').toUpperCase().slice(0, 2)
}

function AssigneeBadge({ assignee, onClick }: { assignee?: string; onClick: (e: React.MouseEvent) => void }) {
  if (!assignee) return (
    <button type="button" onClick={onClick}
      className="text-[10px] text-stone-300 hover:text-stone-500 transition-colors px-1">
      —
    </button>
  )
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-1.5 group/ab">
      <span className="w-5 h-5 rounded-full bg-stone-200 flex items-center justify-center text-[9px] font-semibold text-stone-600 shrink-0 group-hover/ab:bg-stone-300 transition-colors">
        {getInitials(assignee)}
      </span>
      <span className="text-xs text-stone-500 group-hover/ab:text-stone-700 transition-colors truncate max-w-[56px]">
        {assignee.split(' ')[0]}
      </span>
    </button>
  )
}

// ─── Delivery panel ───────────────────────────────────────────────────────────

type DeliveryStage = 'incoming' | 'proposal' | 'pipeline' | 'completed'

const STAGE_ORDER: readonly DeliveryStage[] = ['incoming', 'proposal', 'pipeline', 'completed']

const STAGE_DOT: Record<DeliveryStage, string> = {
  incoming:  'bg-stone-400',
  proposal:  'bg-blue-400',
  pipeline:  'bg-violet-400',
  completed: 'bg-emerald-400',
}

interface DraftProject {
  name: string
  client_id: string
  stage: DeliveryStage
  progress_percentage: number
  expected_close_date: string
}

function StagePill({ stage, dimmed, onAdvance }: { stage: DeliveryStage; dimmed?: boolean; onAdvance: () => void }) {
  const nextIdx = STAGE_ORDER.indexOf(stage) + 1
  const hasNext = nextIdx < STAGE_ORDER.length
  return (
    <button
      type="button"
      disabled={!hasNext || dimmed}
      onClick={e => { e.stopPropagation(); onAdvance() }}
      title={hasNext ? `Advance to ${STAGE_ORDER[nextIdx]}` : undefined}
      className={cn(
        'px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-widest transition-colors duration-150',
        dimmed && 'opacity-40 cursor-default',
        !dimmed && hasNext && 'bg-stone-100 text-stone-600 hover:bg-stone-200 cursor-pointer',
        !dimmed && !hasNext && 'bg-stone-100 text-stone-400 cursor-default',
      )}
    >{stage}</button>
  )
}

// Defined at module scope — stable type reference, React reconciles in-place
function DeliveryEditRow({
  draft,
  activeClients,
  onChange,
  onSave,
  onCancel,
  saveError,
}: {
  draft: Partial<DraftProject>
  activeClients: ActiveClient[]
  onChange: (d: Partial<DraftProject>) => void
  onSave: () => void
  onCancel: () => void
  saveError?: string | null
}) {
  const canSave = !!draft.name?.trim() && !!draft.client_id
  const rowRef  = useRef<HTMLTableRowElement>(null)

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && canSave) { e.preventDefault(); onSave() }
    if (e.key === 'Escape') { e.preventDefault(); onCancel() }
  }

  return (
    <tr ref={rowRef} className="bg-stone-50/80 border-b border-stone-100">
      <td className="pl-3 py-2" />
      <td className="pr-3 py-2">
        <input
          autoFocus
          aria-label="Project name"
          placeholder="Project name"
          value={draft.name ?? ''}
          onChange={e => onChange({ ...draft, name: e.target.value })}
          onKeyDown={onKey}
          className={INPUT}
        />
        {saveError && <div className="text-[10px] text-red-500 mt-0.5">{saveError}</div>}
      </td>
      <td className="px-3 py-2">
        <select
          aria-label="Client"
          value={draft.client_id ?? ''}
          onChange={e => onChange({ ...draft, client_id: e.target.value })}
          onKeyDown={onKey}
          className={INPUT}
        >
          <option value="">— client —</option>
          {activeClients.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">
        <select
          aria-label="Stage"
          value={draft.stage ?? 'incoming'}
          onChange={e => onChange({ ...draft, stage: e.target.value as DeliveryStage })}
          onKeyDown={onKey}
          className={INPUT}
        >
          {STAGE_ORDER.map(s => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2" />
      <td className="px-3 py-2" />
      <td className="px-3 py-2" />
      <td className="px-3 py-2">
        <input
          type="number" min="0" max="100" placeholder="0"
          aria-label="Progress percentage"
          value={draft.progress_percentage ?? ''}
          onChange={e => onChange({ ...draft, progress_percentage: Math.min(100, Math.max(0, Number(e.target.value))) })}
          onKeyDown={onKey}
          className={cn(INPUT, 'tabular-nums')}
        />
      </td>
      <td className="px-3 py-2">
        <input
          type="date"
          aria-label="Expected close date"
          value={draft.expected_close_date ?? ''}
          onChange={e => onChange({ ...draft, expected_close_date: e.target.value })}
          onKeyDown={onKey}
          className={INPUT}
        />
      </td>
      <td className="pr-3 py-2">
        <div className="flex items-center gap-1 justify-end">
          <button type="button" onClick={onSave} disabled={!canSave}
            aria-label="Save"
            className={cn('p-1.5 rounded transition-colors', canSave ? 'text-stone-700 hover:text-stone-900' : 'text-stone-200 cursor-not-allowed')}>
            <Check size={14} />
          </button>
          <button type="button" onClick={onCancel} aria-label="Cancel"
            className="p-1.5 text-stone-400 hover:text-stone-600 transition-colors">
            <X size={14} />
          </button>
        </div>
      </td>
    </tr>
  )
}

const TASK_STATUS_CYCLE: readonly TaskStatus[] = ['todo', 'in_progress', 'done', 'blocked']

const TASK_STATUS_STYLE: Record<TaskStatus, string> = {
  todo:        'bg-stone-100 text-stone-400',
  in_progress: 'bg-stone-200 text-stone-700',
  done:        'bg-stone-800 text-stone-100',
  blocked:     'bg-red-50 text-red-600',
}

const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo:        'Todo',
  in_progress: 'In progress',
  done:        'Done',
  blocked:     'Blocked',
}

function TaskStatusPill({ status, onClick, dimmed }: { status: TaskStatus; onClick: () => void; dimmed?: boolean }) {
  return (
    <button
      type="button"
      onClick={e => { e.stopPropagation(); onClick() }}
      disabled={dimmed}
      className={cn(
        'px-2 py-0.5 rounded text-[10px] font-medium transition-colors duration-150',
        TASK_STATUS_STYLE[status],
        dimmed ? 'opacity-40 cursor-default' : 'cursor-pointer hover:opacity-80',
      )}
    >
      {TASK_STATUS_LABEL[status]}
    </button>
  )
}

function TaskEditRow({
  draft,
  canSave,
  onChange,
  onSave,
  onCancel,
}: {
  draft: { name: string; status: TaskStatus; due_date: string }
  canSave: boolean
  onChange: (d: { name: string; status: TaskStatus; due_date: string }) => void
  onSave: () => void
  onCancel: () => void
}) {
  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && canSave) { e.preventDefault(); onSave() }
    if (e.key === 'Escape') { e.preventDefault(); onCancel() }
  }

  return (
    <tr className="bg-stone-50/60 border-b border-stone-100">
      <td className="pl-3 py-2" />
      <td className="pl-10 pr-3 py-2">
        <input
          autoFocus
          aria-label="Task name"
          placeholder="Task name"
          value={draft.name}
          onChange={e => onChange({ ...draft, name: e.target.value })}
          onKeyDown={onKey}
          className={INPUT}
        />
      </td>
      <td className="px-3 py-2" />
      <td className="px-3 py-2">
        <select
          aria-label="Task status"
          value={draft.status}
          onChange={e => onChange({ ...draft, status: e.target.value as TaskStatus })}
          onKeyDown={onKey}
          className={INPUT}
        >
          {TASK_STATUS_CYCLE.map(s => (
            <option key={s} value={s}>{TASK_STATUS_LABEL[s]}</option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2" />
      <td className="px-3 py-2" />
      <td className="px-3 py-2" />
      <td className="px-3 py-2" />
      <td className="px-3 py-2">
        <input
          type="date"
          aria-label="Due date"
          value={draft.due_date}
          onChange={e => onChange({ ...draft, due_date: e.target.value })}
          onKeyDown={onKey}
          className={INPUT}
        />
      </td>
      <td className="pr-3 py-2">
        <div className="flex items-center gap-1 justify-end">
          <button type="button" onClick={onSave} disabled={!canSave}
            aria-label="Save"
            className={cn('p-1.5 rounded transition-colors', canSave ? 'text-stone-700 hover:text-stone-900' : 'text-stone-200 cursor-not-allowed')}>
            <Check size={14} />
          </button>
          <button type="button" onClick={onCancel} aria-label="Cancel"
            className="p-1.5 text-stone-400 hover:text-stone-600 transition-colors">
            <X size={14} />
          </button>
        </div>
      </td>
    </tr>
  )
}

function DeliveryPanel({
  projects: serverProjects,
  activeClients,
  tasks: serverTasks,
}: {
  projects: Project[]
  activeClients: ActiveClient[]
  tasks: Task[]
}) {
  const { local: localProjects, setLocal: setLocalProjects, pendingDelete, setPending: setPendingDelete, pendingRef: pendingDeleteRef } = useLocalList(serverProjects)
  const { local: localTasks,    setLocal: setLocalTasks    } = useLocalList(serverTasks)
  const { rowErrors, markError } = useRowErrors()
  const { meta, patch: patchMeta } = useProjectMeta()

  // Resizable column widths
  const [colWidths, setColWidths] = useState<Record<ColId, number>>(() => {
    try { return { ...COL_DEFAULTS, ...JSON.parse(localStorage.getItem('delivery_col_widths') ?? '{}') } }
    catch { return { ...COL_DEFAULTS } }
  })
  const resizeRef = useRef<{ col: ColId; startX: number; startW: number } | null>(null)

  function startResize(col: ColId, e: React.MouseEvent) {
    e.preventDefault()
    resizeRef.current = { col, startX: e.clientX, startW: colWidths[col] }
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    function onMove(ev: MouseEvent) {
      if (!resizeRef.current) return
      const newW = Math.max(60, resizeRef.current.startW + (ev.clientX - resizeRef.current.startX))
      setColWidths(prev => {
        const next = { ...prev, [resizeRef.current!.col]: newW }
        localStorage.setItem('delivery_col_widths', JSON.stringify(next))
        return next
      })
    }
    function onUp() {
      resizeRef.current = null
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  // Inline meta edit state
  const [assigneeEditId, setAssigneeEditId] = useState<string | null>(null)
  const [assigneeInput,  setAssigneeInput]  = useState('')
  const [tagEditId,      setTagEditId]      = useState<string | null>(null)
  const [tagInput,       setTagInput]       = useState('')
  const tagInputRef = useRef<HTMLInputElement>(null)

  // Board state
  const [collapsedStages, setCollapsedStages] = useState<ReadonlySet<DeliveryStage>>(new Set())
  const [newStage,        setNewStage]        = useState<DeliveryStage | null>(null)
  const [editingId, setEditingId] = useState<string | 'new' | null>(null)
  const [draft,     setDraft]     = useState<Partial<DraftProject>>({})
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savingIds, setSavingIds] = useState<ReadonlySet<string>>(new Set())
  const [expandedIds,           setExpandedIds]           = useState<ReadonlySet<string>>(new Set())
  const [taskEditingProjectId,  setTaskEditingProjectId]  = useState<string | null>(null)
  const [taskEditingId,         setTaskEditingId]         = useState<string | 'new' | null>(null)
  const [taskDraft,             setTaskDraft]             = useState<{ name: string; status: TaskStatus; due_date: string }>({ name: '', status: 'todo', due_date: '' })

  useEffect(() => {
    if (!pendingDelete) return
    const timer = setTimeout(async () => {
      await supabase.from('projects').delete().eq('id', pendingDelete.id)
      setPendingDelete(null)
    }, 5000)
    return () => clearTimeout(timer)
  }, [pendingDelete?.id])

  function startEdit(p: Project) {
    if (editingId === p.id) return
    setEditingId(p.id)
    setDraft({
      name: p.name, client_id: p.client_id, stage: p.stage,
      progress_percentage: p.progress_percentage,
      expected_close_date: p.expected_close_date ?? '',
    })
  }

  function startNew(stage: DeliveryStage) {
    setEditingId(null); setDraft({})
    setEditingId('new')
    setNewStage(stage)
    setDraft({ stage, progress_percentage: 0 })
    setCollapsedStages(prev => { const next = new Set(prev); next.delete(stage); return next })
  }
  function cancel() { setEditingId(null); setNewStage(null); setDraft({}); setSaveError(null) }

  async function save() {
    if (!draft.name?.trim() || !draft.client_id) return
    setSaveError(null)
    const payload = {
      name:                draft.name.trim(),
      client_id:           draft.client_id,
      stage:               draft.stage ?? 'incoming',
      progress_percentage: draft.progress_percentage ?? 0,
      expected_close_date: draft.expected_close_date || null,
    }
    const clientName = activeClients.find(c => c.id === draft.client_id)?.name ?? ''

    if (editingId === 'new') {
      const tempId = `__temp_${Date.now()}`
      setLocalProjects(prev => [...prev, { id: tempId, client_name: clientName, ...payload }])
      cancel()

      const { data: inserted, error } = await supabase.from('projects').insert(payload).select('id').single()

      if (error || !inserted) {
        setLocalProjects(prev => prev.filter(p => p.id !== tempId))
        setEditingId('new')
        setNewStage(payload.stage)
        setDraft(payload as Partial<DraftProject>)
        setSaveError(error?.message ?? 'Save failed — check Supabase connection')
      } else {
        setLocalProjects(prev => prev.map(p => p.id === tempId ? { ...p, id: inserted.id } : p))
      }
    } else {
      const original = localProjects.find(p => p.id === editingId)
      setLocalProjects(prev => prev.map(p =>
        p.id === editingId ? { ...p, ...payload, client_name: clientName } : p,
      ))
      cancel()
      const { error } = await supabase.from('projects').update(payload).eq('id', editingId!)
      if (error) {
        if (original) setLocalProjects(prev => prev.map(p => p.id === editingId ? original : p))
        markError(editingId!, error.message)
      }
    }
  }

  async function cycleStage(p: Project) {
    const nextIdx = STAGE_ORDER.indexOf(p.stage) + 1
    if (nextIdx >= STAGE_ORDER.length) return
    const next = STAGE_ORDER[nextIdx]
    setSavingIds(prev => new Set(prev).add(p.id))
    setLocalProjects(prev => prev.map(lp => lp.id === p.id ? { ...lp, stage: next } : lp))
    setCollapsedStages(prev => { const n = new Set(prev); n.delete(next); return n })
    const { error } = await supabase.from('projects').update({ stage: next }).eq('id', p.id)
    setSavingIds(prev => { const n = new Set(prev); n.delete(p.id); return n })
    if (error) {
      setLocalProjects(prev => prev.map(lp => lp.id === p.id ? { ...lp, stage: p.stage } : lp))
      markError(p.id, 'Stage update failed')
    }
  }

  function requestDelete(project: Project) {
    const current = pendingDeleteRef.current
    if (current) supabase.from('projects').delete().eq('id', current.id)
    setLocalProjects(prev => prev.filter(p => p.id !== project.id))
    if (editingId === project.id) cancel()
    setPendingDelete(project)
  }

  function undoDelete() {
    if (!pendingDelete) return
    setLocalProjects(prev => [...prev, pendingDelete])
    setPendingDelete(null)
  }

  async function duplicateProject(p: Project) {
    const payload = {
      name: p.name + ' (copy)',
      client_id: p.client_id,
      stage: p.stage,
      progress_percentage: 0,
      expected_close_date: null as string | null,
    }
    const tempId = `__temp_${Date.now()}`
    setLocalProjects(prev => [...prev, { id: tempId, client_name: p.client_name, ...payload }])
    const { data: inserted, error } = await supabase.from('projects').insert(payload).select('id').single()
    if (error || !inserted) {
      setLocalProjects(prev => prev.filter(pr => pr.id !== tempId))
    } else {
      setLocalProjects(prev => prev.map(pr => pr.id === tempId ? { ...pr, id: inserted.id } : pr))
    }
  }

  async function archiveProject(p: Project) {
    setLocalProjects(prev => prev.map(lp => lp.id === p.id ? { ...lp, stage: 'completed' } : lp))
    setCollapsedStages(prev => { const n = new Set(prev); n.delete('completed'); return n })
    const { error } = await supabase.from('projects').update({ stage: 'completed' }).eq('id', p.id)
    if (error) {
      setLocalProjects(prev => prev.map(lp => lp.id === p.id ? { ...lp, stage: p.stage } : lp))
      markError(p.id, 'Archive failed')
    }
  }

  // Meta handlers
  function cyclePriority(id: string, current?: Priority) {
    patchMeta(id, { priority: current ? PRIORITY_NEXT[current] : 'high' })
  }

  function openAssigneeEdit(id: string, current: string | undefined, e: React.MouseEvent) {
    e.stopPropagation()
    setAssigneeEditId(id)
    setAssigneeInput(current ?? '')
  }

  function saveAssignee(id: string) {
    patchMeta(id, { assignee: assigneeInput.trim() || undefined })
    setAssigneeEditId(null)
    setAssigneeInput('')
  }

  function openTagEdit(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    setTagEditId(id)
    setTagInput('')
    setTimeout(() => tagInputRef.current?.focus(), 0)
  }

  function commitTag(id: string) {
    const val = tagInput.trim()
    if (val) {
      const existing = meta[id]?.tags ?? []
      if (!existing.includes(val)) patchMeta(id, { tags: [...existing, val] })
    }
    setTagEditId(null)
    setTagInput('')
  }

  function removeTag(id: string, tag: string, e: React.MouseEvent) {
    e.stopPropagation()
    patchMeta(id, { tags: (meta[id]?.tags ?? []).filter(t => t !== tag) })
  }

  function toggleExpand(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    setExpandedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function startNewTask(projectId: string) {
    setTaskEditingProjectId(projectId)
    setTaskEditingId('new')
    setTaskDraft({ name: '', status: 'todo', due_date: '' })
    setExpandedIds(prev => {
      const next = new Set(prev)
      next.add(projectId)
      return next
    })
  }

  function startTaskEdit(projectId: string, t: Task) {
    setTaskEditingProjectId(projectId)
    setTaskEditingId(t.id)
    setTaskDraft({ name: t.name, status: t.status, due_date: t.due_date ?? '' })
  }

  function cancelTask() {
    setTaskEditingProjectId(null)
    setTaskEditingId(null)
    setTaskDraft({ name: '', status: 'todo', due_date: '' })
  }

  async function saveTask() {
    if (!taskDraft.name.trim()) return
    const projectId = taskEditingProjectId!
    const payload = {
      project_id: projectId,
      name:       taskDraft.name.trim(),
      status:     taskDraft.status,
      due_date:   taskDraft.due_date || null,
      sort_order: taskEditingId === 'new'
        ? localTasks.filter(t => t.project_id === projectId).length
        : (localTasks.find(t => t.id === taskEditingId)?.sort_order ?? 0),
    }

    if (taskEditingId === 'new') {
      const tempId = `__temp_${Date.now()}`
      setLocalTasks(prev => [...prev, { id: tempId, ...payload }])
      cancelTask()
      const { data: inserted, error } = await supabase.from('tasks').insert(payload).select('id').single()
      if (error || !inserted) {
        setLocalTasks(prev => prev.filter(t => t.id !== tempId))
      } else {
        setLocalTasks(prev => prev.map(t => t.id === tempId ? { ...t, id: inserted.id } : t))
      }
    } else {
      const targetId = taskEditingId!
      const original = localTasks.find(t => t.id === targetId)
      setLocalTasks(prev => prev.map(t => t.id === targetId ? { ...t, ...payload } : t))
      cancelTask()
      const { error } = await supabase.from('tasks').update(payload).eq('id', targetId)
      if (error && original) {
        setLocalTasks(prev => prev.map(t => t.id === targetId ? original : t))
      }
    }
  }

  async function cycleTaskStatus(t: Task) {
    const nextStatus = TASK_STATUS_CYCLE[(TASK_STATUS_CYCLE.indexOf(t.status) + 1) % TASK_STATUS_CYCLE.length]
    setLocalTasks(prev => prev.map(lt => lt.id === t.id ? { ...lt, status: nextStatus } : lt))
    const { error } = await supabase.from('tasks').update({ status: nextStatus }).eq('id', t.id)
    if (error) {
      setLocalTasks(prev => prev.map(lt => lt.id === t.id ? t : lt))
    }
  }

  async function deleteTask(t: Task) {
    setLocalTasks(prev => prev.filter(lt => lt.id !== t.id))
    await supabase.from('tasks').delete().eq('id', t.id)
  }

  const projectTasksMap = new Map<string, Task[]>()
  for (const t of localTasks) {
    const list = projectTasksMap.get(t.project_id) ?? []
    list.push(t)
    projectTasksMap.set(t.project_id, list)
  }

  const COL_COUNT = 10

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full" style={{ tableLayout: 'fixed', minWidth: 860 }}>
          <colgroup>
            <col style={{ width: 36 }} />
            {COL_ORDER.map(col => <col key={col} style={{ width: colWidths[col] }} />)}
            <col style={{ width: 48 }} />
          </colgroup>
          <thead>
            <tr className="border-b border-stone-100 bg-white sticky top-0 z-10">
              <th scope="col" aria-label="Expand" className={cn(TH, 'pl-3')} />
              {COL_ORDER.map(col => (
                <th key={col} scope="col" className={cn(TH, 'px-3 relative select-none')}>
                  {COL_LABEL[col]}
                  <div
                    className="absolute right-0 top-0 bottom-0 w-3 flex items-center justify-center cursor-col-resize group/rh z-10"
                    onMouseDown={e => startResize(col, e)}
                    onClick={e => e.stopPropagation()}
                  >
                    <div className="w-px h-3/4 bg-stone-200 group-hover/rh:bg-stone-400 transition-colors" />
                  </div>
                </th>
              ))}
              <th scope="col" aria-label="Actions" className={cn(TH, 'pr-4')} />
            </tr>
          </thead>
          <tbody>
            {STAGE_ORDER.map(stage => {
              const stageItems = localProjects.filter(p => p.stage === stage)
              const isCollapsed = collapsedStages.has(stage)

              return (
                <Fragment key={stage}>
                  {/* Stage group header */}
                  <tr className="bg-stone-50 border-b border-stone-200">
                    <td colSpan={COL_COUNT} className="pl-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => setCollapsedStages(prev => {
                          const next = new Set(prev)
                          if (next.has(stage)) next.delete(stage)
                          else next.add(stage)
                          return next
                        })}
                        className="flex items-center gap-2 w-full text-left"
                      >
                        <ChevronRight size={12} className={cn('text-stone-400 transition-transform duration-150 shrink-0', !isCollapsed && 'rotate-90')} />
                        <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', STAGE_DOT[stage])} aria-hidden="true" />
                        <span className="text-[10px] font-medium uppercase tracking-widest text-stone-500">
                          {stage.charAt(0).toUpperCase() + stage.slice(1)}
                        </span>
                        <span className="text-[10px] text-stone-300 ml-0.5">{stageItems.length}</span>
                      </button>
                    </td>
                  </tr>

                  {/* Stage rows */}
                  {!isCollapsed && (
                    <>
                      {stageItems.length === 0 && !(editingId === 'new' && newStage === stage) && (
                        <tr>
                          <td colSpan={COL_COUNT} className="pl-10 py-4 text-xs text-stone-400">No {stage} projects</td>
                        </tr>
                      )}

                      {stageItems.map(p => {
                        const isExpanded   = expandedIds.has(p.id)
                        const projectTasks = projectTasksMap.get(p.id) ?? []
                        const pm           = meta[p.id] ?? {}

                        if (editingId === p.id) {
                          return (
                            <DeliveryEditRow key={p.id} draft={draft} activeClients={activeClients}
                              onChange={setDraft} onSave={save} onCancel={cancel} saveError={saveError} />
                          )
                        }

                        return (
                          <Fragment key={p.id}>
                            <tr
                              tabIndex={savingIds.has(p.id) ? undefined : 0}
                              onClick={() => !savingIds.has(p.id) && startEdit(p)}
                              onKeyDown={e => { if (!savingIds.has(p.id) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); startEdit(p) } }}
                              className={cn(
                                'group border-b border-stone-100 transition-colors duration-100',
                                savingIds.has(p.id) ? 'opacity-40 cursor-default' : 'hover:bg-stone-50 cursor-pointer',
                                rowErrors[p.id] ? 'ring-1 ring-inset ring-red-100 bg-red-50/30' : '',
                              )}
                            >
                              {/* Expand */}
                              <td className="pl-3 py-2.5">
                                <button type="button" onClick={e => toggleExpand(p.id, e)}
                                  aria-label={isExpanded ? 'Collapse tasks' : 'Expand tasks'}
                                  className="p-1 flex items-center gap-1 text-stone-400 hover:text-stone-700 transition-colors duration-150">
                                  <ChevronRight size={12} className={cn('transition-transform duration-150 shrink-0', isExpanded && 'rotate-90')} />
                                  {projectTasks.length > 0 && <span className="text-[10px] tabular-nums">{projectTasks.length}</span>}
                                </button>
                              </td>
                              {/* Name */}
                              <td className="pr-3 py-2.5 overflow-hidden">
                                <div className="text-sm text-stone-800 truncate">{p.name}</div>
                                {rowErrors[p.id] && <div className="text-[10px] text-red-500 mt-0.5">{rowErrors[p.id]}</div>}
                              </td>
                              {/* Client */}
                              <td className="px-3 py-2.5 overflow-hidden">
                                <span className="text-xs text-stone-500 truncate block">{p.client_name}</span>
                              </td>
                              {/* Stage */}
                              <td className="px-3 py-2.5">
                                <StagePill stage={p.stage} dimmed={savingIds.has(p.id)} onAdvance={() => cycleStage(p)} />
                              </td>
                              {/* Priority */}
                              <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                                <PriorityPill priority={pm.priority}
                                  onClick={e => { e.stopPropagation(); cyclePriority(p.id, pm.priority) }} />
                              </td>
                              {/* Assignee */}
                              <td className="px-3 py-2.5 overflow-hidden" onClick={e => e.stopPropagation()}>
                                {assigneeEditId === p.id ? (
                                  <input autoFocus value={assigneeInput}
                                    onChange={e => setAssigneeInput(e.target.value)}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter') { e.preventDefault(); saveAssignee(p.id) }
                                      if (e.key === 'Escape') { setAssigneeEditId(null) }
                                    }}
                                    onBlur={() => saveAssignee(p.id)}
                                    placeholder="Name"
                                    className="w-full text-xs bg-transparent border-b border-stone-300 focus:border-stone-700 focus:outline-none py-0.5"
                                  />
                                ) : (
                                  <AssigneeBadge assignee={pm.assignee}
                                    onClick={e => openAssigneeEdit(p.id, pm.assignee, e)} />
                                )}
                              </td>
                              {/* Tags */}
                              <td className="px-3 py-2.5 overflow-hidden" onClick={e => e.stopPropagation()}>
                                <div className="flex flex-wrap gap-1 items-center min-h-[20px]">
                                  {(pm.tags ?? []).map(tag => (
                                    <span key={tag} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-stone-100 text-[10px] text-stone-600">
                                      {tag}
                                      <button type="button" onClick={e => removeTag(p.id, tag, e)}
                                        className="text-stone-400 hover:text-stone-700 transition-colors leading-none ml-0.5">
                                        <X size={9} />
                                      </button>
                                    </span>
                                  ))}
                                  {tagEditId === p.id ? (
                                    <input ref={tagInputRef} value={tagInput}
                                      onChange={e => setTagInput(e.target.value)}
                                      onKeyDown={e => {
                                        if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commitTag(p.id) }
                                        if (e.key === 'Escape') { setTagEditId(null); setTagInput('') }
                                      }}
                                      onBlur={() => commitTag(p.id)}
                                      placeholder="tag"
                                      className="w-14 text-[10px] bg-transparent border-b border-stone-300 focus:border-stone-700 focus:outline-none py-0.5"
                                    />
                                  ) : (
                                    <button type="button" onClick={e => openTagEdit(p.id, e)}
                                      className="text-stone-300 hover:text-stone-500 transition-colors">
                                      <Tag size={10} />
                                    </button>
                                  )}
                                </div>
                              </td>
                              {/* Progress */}
                              <td className="px-3 py-2.5 text-xs text-stone-500 tabular-nums">{p.progress_percentage}%</td>
                              {/* Close date */}
                              <td className="px-3 py-2.5 text-xs text-stone-500">{fmtDate(p.expected_close_date)}</td>
                              {/* Actions */}
                              <td className="pr-2 py-2.5">
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-100 flex items-center gap-0 justify-end">
                                  <button type="button" onClick={e => { e.stopPropagation(); startEdit(p) }}
                                    aria-label="Edit" title="Edit"
                                    className="p-1.5 text-stone-300 hover:text-stone-700 transition-colors">
                                    <Pencil size={11} />
                                  </button>
                                  <button type="button" onClick={e => { e.stopPropagation(); duplicateProject(p) }}
                                    aria-label="Duplicate" title="Duplicate"
                                    className="p-1.5 text-stone-300 hover:text-stone-700 transition-colors">
                                    <Copy size={11} />
                                  </button>
                                  <button type="button" onClick={e => { e.stopPropagation(); archiveProject(p) }}
                                    aria-label="Archive" title="Move to Completed"
                                    className="p-1.5 text-stone-300 hover:text-stone-700 transition-colors">
                                    <Archive size={11} />
                                  </button>
                                  <button type="button" onClick={e => { e.stopPropagation(); requestDelete(p) }}
                                    aria-label="Delete" title="Delete"
                                    className="p-1.5 text-stone-300 hover:text-red-500 transition-colors">
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Expanded tasks */}
                            {isExpanded && (
                              <>
                                {projectTasks.map(t =>
                                  (taskEditingProjectId === p.id && taskEditingId === t.id) ? (
                                    <TaskEditRow key={t.id} draft={taskDraft} canSave={!!taskDraft.name.trim()}
                                      onChange={setTaskDraft} onSave={saveTask} onCancel={cancelTask} />
                                  ) : (
                                    <tr key={t.id} tabIndex={0}
                                      onClick={() => startTaskEdit(p.id, t)}
                                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startTaskEdit(p.id, t) } }}
                                      className="group border-b border-stone-100 hover:bg-stone-50/60 cursor-pointer"
                                    >
                                      <td className="pl-3 py-2" />
                                      <td className="pl-10 pr-3 py-2 overflow-hidden">
                                        <span className="text-xs text-stone-700 truncate block">{t.name}</span>
                                      </td>
                                      <td className="px-3 py-2" />
                                      <td className="px-3 py-2">
                                        <TaskStatusPill status={t.status} onClick={() => cycleTaskStatus(t)} />
                                      </td>
                                      <td className="px-3 py-2" />
                                      <td className="px-3 py-2" />
                                      <td className="px-3 py-2" />
                                      <td className="px-3 py-2" />
                                      <td className="px-3 py-2 text-xs text-stone-400">{fmtDate(t.due_date)}</td>
                                      <td className="pr-2 py-2">
                                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0 justify-end">
                                          <button type="button" onClick={e => { e.stopPropagation(); startTaskEdit(p.id, t) }}
                                            aria-label="Edit task" title="Edit"
                                            className="p-1.5 text-stone-300 hover:text-stone-700 transition-colors">
                                            <Pencil size={11} />
                                          </button>
                                          <button type="button" onClick={e => { e.stopPropagation(); deleteTask(t) }}
                                            aria-label="Delete task" title="Delete"
                                            className="p-1.5 text-stone-300 hover:text-red-500 transition-colors">
                                            <Trash2 size={11} />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  )
                                )}
                                {taskEditingProjectId === p.id && taskEditingId === 'new' ? (
                                  <TaskEditRow draft={taskDraft} canSave={!!taskDraft.name.trim()}
                                    onChange={setTaskDraft} onSave={saveTask} onCancel={cancelTask} />
                                ) : (
                                  <tr className="border-b border-stone-100">
                                    <td className="pl-3" />
                                    <td className="pl-10 py-2" colSpan={COL_COUNT - 2}>
                                      <button type="button" onClick={() => startNewTask(p.id)}
                                        className="flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-700 transition-colors">
                                        <span className="text-sm leading-none">+</span>
                                        Add task
                                      </button>
                                    </td>
                                    <td />
                                  </tr>
                                )}
                              </>
                            )}
                          </Fragment>
                        )
                      })}

                      {/* New project edit row */}
                      {editingId === 'new' && newStage === stage && (
                        <DeliveryEditRow draft={draft} activeClients={activeClients}
                          onChange={setDraft} onSave={save} onCancel={cancel} />
                      )}

                      {/* Add project button */}
                      {!(editingId === 'new' && newStage === stage) && (
                        <tr className="border-b border-stone-100">
                          <td colSpan={COL_COUNT} className="pl-10 py-2.5">
                            <button type="button" onClick={() => startNew(stage)}
                              className="flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-700 transition-colors">
                              <span className="text-sm leading-none">+</span>
                              Add project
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

      {/* Footer — undo delete */}
      <div className="flex items-center justify-between border-t border-stone-100 min-h-[44px]">
        <div />
        {pendingDelete && (
          <div className="flex items-center gap-3 pr-5 py-2">
            <span className="text-xs text-stone-400">&ldquo;{pendingDelete.name}&rdquo; deleted</span>
            <button type="button" onClick={undoDelete}
              className="text-xs font-medium text-stone-700 hover:text-stone-900 underline underline-offset-2 transition-colors">
              Undo
            </button>
          </div>
        )}
      </div>
    </>
  )
}

// ─── Ledger panel ─────────────────────────────────────────────────────────────

const TIER_LABELS: Record<ClientTier, string> = {
  ai_agent_50:   'AI Agent · $50',
  ecommerce_250: 'eCommerce · $250',
  custom:        'Custom',
}

type LedgerType = 'flat_fee' | 'hourly'

type LedgerDraft = {
  type?: LedgerType
  name?: string
  tier?: ClientTier
  hourly_rate?: string
  monthly_budget_hours?: string
}

function LedgerEditRow({
  draft,
  canSave,
  onChange,
  onSave,
  onCancel,
}: {
  draft: LedgerDraft
  canSave: boolean
  onChange: (d: LedgerDraft) => void
  onSave: () => void
  onCancel: () => void
}) {
  const rowRef = useRef<HTMLTableRowElement>(null)
  const isHourly = draft.type === 'hourly'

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

  if (isHourly) {
    return (
      <tr ref={rowRef} onBlur={handleBlur} className="bg-stone-50/80 border-b border-stone-100">
        <td className="pl-6 pr-3 py-2">
          <input
            autoFocus
            aria-label="Client name"
            placeholder="Client name"
            value={draft.name ?? ''}
            onChange={e => onChange({ ...draft, name: e.target.value })}
            onKeyDown={onKey}
            className={INPUT}
          />
        </td>
        <td className="px-3 py-2">
          <input type="number" placeholder="$/hr"
            aria-label="Hourly rate"
            value={draft.hourly_rate ?? ''}
            onChange={e => onChange({ ...draft, hourly_rate: e.target.value })}
            onKeyDown={onKey}
            className={cn(INPUT, 'tabular-nums')}
          />
        </td>
        <td className="px-3 py-2">
          <input type="number" placeholder="hrs/mo"
            aria-label="Monthly budget hours"
            value={draft.monthly_budget_hours ?? ''}
            onChange={e => onChange({ ...draft, monthly_budget_hours: e.target.value })}
            onKeyDown={onKey}
            className={cn(INPUT, 'tabular-nums')}
          />
        </td>
        <td className="px-3 py-2 text-xs text-stone-400 tabular-nums">—</td>
        <td className="pr-4 py-2">
          <button type="button" onClick={onCancel} aria-label="Cancel"
            className="p-1 text-stone-300 hover:text-stone-600 transition-colors">
            <X size={14} />
          </button>
        </td>
      </tr>
    )
  }

  return (
    <tr ref={rowRef} onBlur={handleBlur} className="bg-stone-50/80 border-b border-stone-100">
      <td className="pl-6 pr-3 py-2">
        <input
          autoFocus
          aria-label="Client name"
          placeholder="Client name"
          value={draft.name ?? ''}
          onChange={e => onChange({ ...draft, name: e.target.value })}
          onKeyDown={onKey}
          className={INPUT}
        />
      </td>
      <td className="px-3 py-2">
        <select
          aria-label="Client tier"
          value={draft.tier ?? 'ai_agent_50'}
          onChange={e => onChange({ ...draft, tier: e.target.value as ClientTier })}
          onKeyDown={onKey}
          className={INPUT}
        >
          <option value="ai_agent_50">AI Agent · $50</option>
          <option value="ecommerce_250">eCommerce · $250</option>
          <option value="custom">Custom</option>
        </select>
      </td>
      <td className="pr-4 py-2">
        <button type="button" onClick={onCancel} aria-label="Cancel"
          className="p-1 text-stone-300 hover:text-stone-600 transition-colors">
          <X size={14} />
        </button>
      </td>
    </tr>
  )
}

function LedgerPanel({
  clients: serverClients,
  onRefetch,
}: {
  clients: Client[]
  onRefetch: () => void
}) {
  const { local: localClients, setLocal: setLocalClients, pendingDelete, setPending: setPendingDelete, pendingRef: pendingDeleteRef } = useLocalList(serverClients)
  const { rowErrors, markError } = useRowErrors()

  const [editingId, setEditingId] = useState<string | 'new' | null>(null)
  const [draft,     setDraft]     = useState<LedgerDraft>({})

  useEffect(() => {
    if (!pendingDelete) return
    const timer = setTimeout(async () => {
      await supabase.from('clients').delete().eq('id', pendingDelete.id)
      setPendingDelete(null)
      onRefetch()
    }, 5000)
    return () => clearTimeout(timer)
  }, [pendingDelete?.id])

  function cancel() { setEditingId(null); setDraft({}) }

  function startNew(type: LedgerType) {
    setEditingId('new')
    setDraft(type === 'flat_fee' ? { type, tier: 'ai_agent_50' } : { type })
  }

  function startEdit(c: Client) {
    if (editingId === c.id) return
    setEditingId(c.id)
    setDraft({
      type:                 c.type === 'one_off' ? 'flat_fee' : c.type,
      name:                 c.name,
      tier:                 c.tier,
      hourly_rate:          c.hourly_rate?.toString() ?? '',
      monthly_budget_hours: c.monthly_budget_hours?.toString() ?? '',
    })
  }

  async function save() {
    if (!draft.name?.trim()) return
    const type = draft.type ?? 'flat_fee'
    const isHourly = type === 'hourly'
    const payload = {
      name:                 draft.name.trim(),
      type:                 type,
      tier:                 (isHourly ? 'custom' : (draft.tier ?? 'ai_agent_50')) as ClientTier,
      hourly_rate:          isHourly && draft.hourly_rate ? Number(draft.hourly_rate) : null,
      monthly_budget_hours: isHourly && draft.monthly_budget_hours ? Number(draft.monthly_budget_hours) : null,
      status:               'active' as const,
    }

    if (editingId === 'new') {
      const tempId = `__temp_${Date.now()}`
      const optimistic: Client = { id: tempId, hours_this_month: 0, ...payload }
      setLocalClients(prev => [...prev, optimistic])
      cancel()

      const { data: inserted, error } = await supabase.from('clients').insert(payload).select('id').single()

      if (error || !inserted) {
        setLocalClients(prev => prev.filter(c => c.id !== tempId))
        setEditingId('new')
        setDraft({ ...draft })
        markError(tempId, error?.message ?? 'Save failed')
      } else {
        setLocalClients(prev => prev.map(c => c.id === tempId ? { ...c, id: inserted.id } : c))
        onRefetch()
      }
    } else {
      const original = localClients.find(c => c.id === editingId)
      setLocalClients(prev => prev.map(c => c.id === editingId ? { ...c, ...payload } : c))
      cancel()

      const { error } = await supabase.from('clients').update(payload).eq('id', editingId!)

      if (error) {
        if (original) setLocalClients(prev => prev.map(c => c.id === editingId ? original : c))
        markError(editingId!, error.message)
      } else {
        onRefetch()
      }
    }
  }

  function requestDelete(client: Client) {
    const current = pendingDeleteRef.current
    if (current) supabase.from('clients').delete().eq('id', current.id)
    setLocalClients(prev => prev.filter(c => c.id !== client.id))
    if (editingId === client.id) cancel()
    setPendingDelete(client)
  }

  function undoDelete() {
    if (!pendingDelete) return
    setLocalClients(prev => [...prev, pendingDelete])
    setPendingDelete(null)
  }

  const canSave = !!draft.name?.trim()

  const flatFee = localClients.filter(c => c.type === 'flat_fee')
  const hourly  = localClients.filter(c => c.type === 'hourly')

  const editingType = editingId === 'new' ? draft.type : null
  const ROW = 'group border-b border-stone-100 hover:bg-stone-50 cursor-pointer transition-colors duration-100'

  return (
    <>
      {/* Flat fee group */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200">
              <td colSpan={3} className="pl-6 py-2">
                <span className="text-[10px] font-medium uppercase tracking-widest text-stone-400">
                  Flat fee · {flatFee.length}
                </span>
              </td>
            </tr>
            <tr className="border-b border-stone-100">
              <th scope="col" className={cn(TH, 'pl-6 pr-3')}>Client</th>
              <th scope="col" className={cn(TH, 'px-3')}>Tier</th>
              <th scope="col" aria-label="Actions" className={cn(TH, 'pr-4 w-16')} />
            </tr>
          </thead>
          <tbody>
            {flatFee.length === 0 && editingType !== 'flat_fee' && (
              <tr>
                <td colSpan={3} className="pl-6 py-4 text-xs text-stone-400">No flat-fee clients</td>
              </tr>
            )}
            {flatFee.map(c =>
              editingId === c.id ? (
                <LedgerEditRow key={c.id} draft={draft} canSave={canSave}
                  onChange={setDraft} onSave={save} onCancel={cancel} />
              ) : (
                <tr key={c.id}
                  onClick={() => startEdit(c)}
                  tabIndex={0}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startEdit(c) } }}
                  className={cn(
                    ROW,
                    rowErrors[c.id] ? 'ring-1 ring-inset ring-red-100 bg-red-50/30' : '',
                  )}>
                  <td className="pl-6 pr-3 py-2.5">
                    <div className="text-sm text-stone-800">{c.name}</div>
                    {rowErrors[c.id] && <div className="text-[10px] text-red-500 mt-0.5">{rowErrors[c.id]}</div>}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-stone-500">{TIER_LABELS[c.tier]}</td>
                  <td className="pr-4 py-2.5">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                      <button type="button" onClick={e => { e.stopPropagation(); requestDelete(c) }} aria-label="Delete client"
                        className="p-1.5 text-stone-300 hover:text-red-500 transition-colors">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            )}
            {editingType === 'flat_fee' && (
              <LedgerEditRow draft={draft} canSave={canSave}
                onChange={setDraft} onSave={save} onCancel={cancel} />
            )}
            <tr>
              <td colSpan={3} className="pl-6">
                {editingType !== 'flat_fee' && (
                  <button type="button" onClick={() => startNew('flat_fee')}
                    className="flex items-center gap-2 py-2.5 text-xs text-stone-400 hover:text-stone-700 transition-colors">
                    <span className="text-sm leading-none">+</span>
                    Add flat-fee client
                  </button>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Hourly group */}
      <div className="overflow-x-auto border-t border-stone-100">
        <table className="w-full">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200">
              <td colSpan={5} className="pl-6 py-2">
                <span className="text-[10px] font-medium uppercase tracking-widest text-stone-400">
                  Hourly · {hourly.length}
                </span>
              </td>
            </tr>
            <tr className="border-b border-stone-100">
              <th scope="col" className={cn(TH, 'pl-6 pr-3')}>Client</th>
              <th scope="col" className={cn(TH, 'px-3 w-24')}>Rate</th>
              <th scope="col" className={cn(TH, 'px-3 w-24')}>Budget hrs</th>
              <th scope="col" className={cn(TH, 'px-3')}>Used</th>
              <th scope="col" aria-label="Actions" className={cn(TH, 'pr-4 w-16')} />
            </tr>
          </thead>
          <tbody>
            {hourly.length === 0 && editingType !== 'hourly' && (
              <tr>
                <td colSpan={5} className="pl-6 py-4 text-xs text-stone-400">No hourly clients</td>
              </tr>
            )}
            {hourly.map(c => {
              if (editingId === c.id) {
                return (
                  <LedgerEditRow key={c.id} draft={draft} canSave={canSave}
                    onChange={setDraft} onSave={save} onCancel={cancel} />
                )
              }

              const budget   = c.monthly_budget_hours ?? 0
              const used     = c.hours_this_month
              const exceeded = budget > 0 && used >= budget * 0.9
              const progress = budget > 0 ? Math.min(100, (used / budget) * 100) : 0

              return (
                <tr key={c.id}
                  onClick={() => startEdit(c)}
                  tabIndex={0}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startEdit(c) } }}
                  className={cn(
                    ROW,
                    rowErrors[c.id] ? 'ring-1 ring-inset ring-red-100 bg-red-50/30' : '',
                  )}>
                  <td className="pl-6 pr-3 py-2.5">
                    <div className="text-sm text-stone-800">{c.name}</div>
                    {rowErrors[c.id] && <div className="text-[10px] text-red-500 mt-0.5">{rowErrors[c.id]}</div>}
                    {exceeded && (
                      <div role="alert" className="text-[11px] font-semibold text-red-600 mt-0.5">
                        Budget at capacity — pause new work
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-stone-500 tabular-nums">
                    {c.hourly_rate != null ? `$${c.hourly_rate}` : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-stone-500 tabular-nums">{budget || '—'}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-stone-500 tabular-nums shrink-0">{used.toFixed(1)} / {budget} h</span>
                      <div className="h-1 w-20 rounded-full bg-stone-100 overflow-hidden">
                        <div className={cn('h-full transition-[width] duration-500', exceeded ? 'bg-red-500' : 'bg-stone-400')}
                          style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="pr-4 py-2.5">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                      <button type="button" onClick={e => { e.stopPropagation(); requestDelete(c) }} aria-label="Delete client"
                        className="p-1.5 text-stone-300 hover:text-red-500 transition-colors">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {editingType === 'hourly' && (
              <LedgerEditRow draft={draft} canSave={canSave}
                onChange={setDraft} onSave={save} onCancel={cancel} />
            )}
            <tr>
              <td colSpan={5} className="pl-6">
                {editingType !== 'hourly' && (
                  <button type="button" onClick={() => startNew('hourly')}
                    className="flex items-center gap-2 py-2.5 text-xs text-stone-400 hover:text-stone-700 transition-colors">
                    <span className="text-sm leading-none">+</span>
                    Add hourly client
                  </button>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end border-t border-stone-100 min-h-[44px]">
        {pendingDelete && (
          <div className="flex items-center gap-3 pr-5 py-2">
            <span className="text-xs text-stone-400">&ldquo;{pendingDelete.name}&rdquo; deleted</span>
            <button type="button" onClick={undoDelete}
              className="text-xs font-medium text-stone-700 hover:text-stone-900 underline underline-offset-2 transition-colors">
              Undo
            </button>
          </div>
        )}
      </div>
    </>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export function OperationsGrid({ activeSection }: { activeSection: OuterTab }) {
  const [data,    setData]    = useState<OpsData | null>(null)
  const [error,   setError]   = useState<string | null>(null)
  const [loadKey, setLoadKey] = useState(0)

  const onRefetch = useCallback(() => setLoadKey(k => k + 1), [])

  useEffect(() => {
    async function load() {
      const startOfMonth = new Date()
      startOfMonth.setDate(1)
      startOfMonth.setHours(0, 0, 0, 0)

      const [projectsRes, clientsRes, activeClientsRes, timesheetsRes, tasksRes] = await Promise.all([
        supabase
          .from('projects')
          .select('id, name, stage, client_id, progress_percentage, expected_close_date, clients(name)')
          .order('created_at'),
        supabase
          .from('clients')
          .select('id, name, type, tier, hourly_rate, monthly_budget_hours')
          .eq('status', 'active')
          .in('type', ['flat_fee', 'hourly']),
        supabase
          .from('clients')
          .select('id, name')
          .eq('status', 'active')
          .order('name'),
        supabase
          .from('timesheets')
          .select('client_id, hours_worked')
          .eq('invoice_status', 'uninvoiced')
          .gte('date', startOfMonth.toISOString()),
        supabase
          .from('tasks')
          .select('id, project_id, name, status, due_date, sort_order')
          .order('sort_order'),
      ])

      if (projectsRes.error)      { setError(projectsRes.error.message);      return }
      if (clientsRes.error)       { setError(clientsRes.error.message);        return }
      if (activeClientsRes.error) { setError(activeClientsRes.error.message);  return }
      if (timesheetsRes.error)    { setError(timesheetsRes.error.message);     return }
      if (tasksRes.error && !tasksRes.error.message.includes('schema cache')) { setError(tasksRes.error.message); return }

      const hoursMap = new Map<string, number>()
      for (const t of timesheetsRes.data) {
        hoursMap.set(t.client_id, (hoursMap.get(t.client_id) ?? 0) + t.hours_worked)
      }

      const projects: Project[] = (projectsRes.data ?? []).map((p: any) => ({
        id:                  p.id,
        name:                p.name,
        stage:               p.stage,
        client_id:           p.client_id,
        client_name:         p.clients?.name ?? '—',
        progress_percentage: p.progress_percentage,
        expected_close_date: p.expected_close_date,
      }))

      const clients: Client[] = (clientsRes.data ?? []).map((c: any) => ({
        id:                   c.id,
        name:                 c.name,
        type:                 c.type,
        tier:                 c.tier,
        hourly_rate:          c.hourly_rate,
        monthly_budget_hours: c.monthly_budget_hours,
        hours_this_month:     hoursMap.get(c.id) ?? 0,
      }))

      const tasks: Task[] = (tasksRes.data ?? []).map((t: any) => ({
        id:         t.id,
        project_id: t.project_id,
        name:       t.name,
        status:     t.status,
        due_date:   t.due_date,
        sort_order: t.sort_order,
      }))

      setData({
        projects,
        clients,
        activeClients: activeClientsRes.data ?? [],
        tasks,
      })
    }

    load().catch(e => setError(String(e)))
  }, [loadKey])

  if (error) {
    return <p className="text-sm text-red-600">Failed to load operations: {error}</p>
  }

  if (!data) {
    return <div className="h-72 animate-pulse rounded-2xl bg-stone-100" />
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-stone-900">
          {activeSection === 'delivery' ? 'Projects' : 'Clients'}
        </h2>
        <p className="text-xs text-stone-400 mt-0.5">
          {activeSection === 'delivery' ? 'Track project stages and tasks' : 'Manage client accounts'}
        </p>
      </div>
      <Card className="overflow-hidden">
        <CardContent className="p-0 pt-4">
          {activeSection === 'delivery' && (
            <DeliveryPanel projects={data.projects} activeClients={data.activeClients} tasks={data.tasks} />
          )}
          {activeSection === 'ledger' && (
            <LedgerPanel clients={data.clients} onRefetch={onRefetch} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
