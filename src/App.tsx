import { useState } from 'react'
import { AIPanel } from './components/AIPanel'
import { DashboardMetrics } from './components/DashboardMetrics'
import { OperationsGrid } from './components/OperationsGrid'
import { cn } from '@/lib/utils'

type Section = 'delivery' | 'ledger' | 'goals'

const NAV = [
  { id: 'delivery' as Section, label: 'Project Delivery'     },
  { id: 'ledger'   as Section, label: 'Client Ledger'         },
  { id: 'goals'    as Section, label: 'Venture & Sales Goals' },
]

function App() {
  const [section, setSection] = useState<Section>('delivery')

  return (
    <div className="overflow-x-auto min-h-screen">
      <div className="min-h-screen min-w-[900px] bg-stone-50 flex">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:px-4 focus:py-2 focus:bg-stone-900 focus:text-stone-50 focus:text-sm"
        >
          Skip to main content
        </a>

        <aside className="w-52 shrink-0 border-r border-stone-200 px-6 py-10">
          <p className="text-[11px] font-medium uppercase tracking-widest text-stone-500 mb-1">Operations</p>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900">Company Dashboard</h1>

          <nav className="mt-8 space-y-0.5" aria-label="Dashboard sections">
            {NAV.map(item => (
              <button
                key={item.id}
                type="button"
                aria-current={item.id === section ? 'page' : undefined}
                onClick={() => setSection(item.id)}
                className={cn(
                  'w-full text-left px-0 py-3 text-sm transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900',
                  item.id === section
                    ? 'text-stone-900 font-medium'
                    : 'text-stone-500 hover:text-stone-700',
                )}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <main id="main-content" className="flex-1 min-w-0 flex flex-col p-10 gap-6">
          <AIPanel />
          <DashboardMetrics />
          <OperationsGrid activeSection={section} />
        </main>
      </div>
    </div>
  )
}

export default App
