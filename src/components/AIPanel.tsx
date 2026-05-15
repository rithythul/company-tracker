import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

type Status = 'idle' | 'loading' | 'done' | 'error'

export function AIPanel() {
  const [status,  setStatus]  = useState<Status>('idle')
  const [summary, setSummary] = useState<string>('')
  const [error,   setError]   = useState<string>('')
  const calledRef = useRef(false)

  useEffect(() => {
    // Strict-mode guard — only fire once
    if (calledRef.current) return
    calledRef.current = true

    setStatus('loading')

    fetch('http://localhost:3001/api/analyze', { method: 'POST' })
      .then(async res => {
        const json = await res.json() as { summary?: string; error?: string }
        if (!res.ok || json.error) throw new Error(json.error ?? `HTTP ${res.status}`)
        setSummary(json.summary ?? '')
        setStatus('done')
      })
      .catch(err => {
        setError(err instanceof Error ? err.message : String(err))
        setStatus('error')
      })
  }, [])

  if (status === 'idle') return null

  return (
    <div
      className={cn(
        'w-full rounded-xl border px-5 py-4',
        status === 'error'
          ? 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/40'
          : 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40',
      )}
    >
      <div className="flex items-start gap-3">
        {/* Blinking warning dot */}
        <span className="mt-1 flex h-2.5 w-2.5 shrink-0">
          <span
            className={cn(
              'absolute inline-flex h-2.5 w-2.5 animate-ping rounded-full opacity-75',
              status === 'error' ? 'bg-red-500' : 'bg-amber-500',
            )}
          />
          <span
            className={cn(
              'relative inline-flex h-2.5 w-2.5 rounded-full',
              status === 'error' ? 'bg-red-500' : 'bg-amber-500',
            )}
          />
        </span>

        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-1.5">
            AI Operations Brief
          </p>

          {status === 'loading' && (
            <div className="space-y-2">
              {[80, 64, 72].map(w => (
                <div
                  key={w}
                  className="h-3 animate-pulse rounded bg-amber-200 dark:bg-amber-800"
                  style={{ width: `${w}%` }}
                />
              ))}
            </div>
          )}

          {status === 'error' && (
            <p className="text-sm text-red-700 dark:text-red-400">
              Failed to load analysis: {error}
            </p>
          )}

          {status === 'done' && (
            <ul className="space-y-1.5">
              {summary
                .split('\n')
                .map(line => line.trim())
                .filter(Boolean)
                .map((line, i) => (
                  <li key={i} className="text-sm text-amber-900 dark:text-amber-100 leading-snug">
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
