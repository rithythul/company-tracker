import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

type Status = 'idle' | 'loading' | 'done' | 'error'

export function AIPanel() {
  const [status,  setStatus]  = useState<Status>('idle')
  const [summary, setSummary] = useState<string>('')
  const [error,   setError]   = useState<string>('')
  const calledRef = useRef(false)

  useEffect(() => {
    if (calledRef.current) return
    calledRef.current = true
    setStatus('loading')

    async function attempt(retriesLeft: number): Promise<void> {
      try {
        const res  = await fetch('http://localhost:3001/api/analyze', { method: 'POST' })
        const json = await res.json() as { summary?: string; error?: string }
        if (!res.ok || json.error) throw new Error(json.error ?? `HTTP ${res.status}`)
        setSummary(json.summary ?? '')
        setStatus('done')
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        if (msg === 'Failed to fetch' && retriesLeft > 0) {
          await new Promise(r => setTimeout(r, 1500))
          return attempt(retriesLeft - 1)
        }
        setError(msg === 'Failed to fetch' ? 'Analysis server not running — start it with: bun run server' : msg)
        setStatus('error')
      }
    }

    attempt(4)
  }, [])

  if (status === 'idle') return null

  const isError = status === 'error'

  return (
    <div
      className={cn(
        'rounded-2xl border px-6 py-5',
        isError
          ? 'border-red-200 bg-red-50'
          : 'border-stone-900 bg-stone-900',
      )}
      aria-live="polite"
      aria-atomic="true"
      aria-label="AI Operations Brief"
    >
      <div className="flex items-start gap-4">
        {/* Live indicator — only pulses while loading */}
        <span className="relative mt-1 flex h-2 w-2 shrink-0" aria-hidden="true">
          <span className={cn(
            'absolute inline-flex h-full w-full rounded-full opacity-60',
            status === 'loading' && 'animate-ping',
            isError ? 'bg-red-400' : 'bg-emerald-400',
          )} />
          <span className={cn(
            'relative inline-flex h-2 w-2 rounded-full',
            isError ? 'bg-red-500' : 'bg-emerald-400',
          )} />
        </span>

        <div className="flex-1 min-w-0">
          <p className={cn(
            'text-[11px] font-medium uppercase tracking-widest mb-3',
            isError ? 'text-red-400' : 'text-stone-400',
          )}>
            AI Operations Brief
          </p>

          {status === 'loading' && (
            <div className="space-y-2.5" role="status" aria-label="Loading AI brief">
              {[72, 88, 60].map(w => (
                <div
                  key={w}
                  className="h-2.5 animate-pulse rounded-full bg-stone-700"
                  style={{ width: `${w}%` }}
                />
              ))}
            </div>
          )}

          {isError && (
            <p className="text-sm text-red-700">{error}</p>
          )}

          {status === 'done' && (
            <ul className="space-y-2">
              {summary
                .split('\n')
                .map(l => l.trim())
                .filter(Boolean)
                .map((line, i) => (
                  <li key={i} className="text-sm leading-relaxed text-stone-200">
                    {line}
                  </li>
                ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
