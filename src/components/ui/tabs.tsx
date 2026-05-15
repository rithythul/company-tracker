import * as React from 'react'
import { cn } from '@/lib/utils'

export interface Tab {
  id: string
  label: string
  count?: number
}

interface TabBarProps {
  tabs: Tab[]
  activeId: string
  onChange: (id: string) => void
  size?: 'md' | 'sm'
  className?: string
}

export function TabBar({ tabs, activeId, onChange, size = 'md', className }: TabBarProps) {
  const listRef = React.useRef<HTMLDivElement>(null)

  function handleKeyDown(e: React.KeyboardEvent, index: number) {
    let next = index
    if      (e.key === 'ArrowRight') next = (index + 1) % tabs.length
    else if (e.key === 'ArrowLeft')  next = (index - 1 + tabs.length) % tabs.length
    else if (e.key === 'Home')       next = 0
    else if (e.key === 'End')        next = tabs.length - 1
    else return
    e.preventDefault()
    onChange(tabs[next].id)
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    buttons?.[next]?.focus()
  }

  return (
    <div ref={listRef} role="tablist" className={cn('flex border-b border-stone-200', className)}>
      {tabs.map((tab, i) => (
        <button
          key={tab.id}
          id={`tab-${tab.id}`}
          role="tab"
          type="button"
          aria-selected={tab.id === activeId}
          aria-controls={`panel-${tab.id}`}
          tabIndex={tab.id === activeId ? 0 : -1}
          onClick={() => onChange(tab.id)}
          onKeyDown={e => handleKeyDown(e, i)}
          className={cn(
            'flex items-center gap-1.5 border-b-2 -mb-px transition-colors duration-150',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900',
            size === 'md'
              ? 'px-5 py-3.5 text-xs font-medium tracking-wide'
              : 'px-4 py-3.5 text-[11px] font-medium tracking-wide',
            tab.id === activeId
              ? 'border-stone-900 text-stone-900'
              : 'border-transparent text-stone-500 hover:text-stone-700',
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="text-stone-500">{tab.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

interface TabPanelProps {
  id: string
  children: React.ReactNode
  className?: string
}

export function TabPanel({ id, children, className }: TabPanelProps) {
  return (
    <div
      id={`panel-${id}`}
      role="tabpanel"
      aria-labelledby={`tab-${id}`}
      className={className}
    >
      {children}
    </div>
  )
}
