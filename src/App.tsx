import { useEffect, useState } from 'react'
import { LayoutDashboard, Target, FolderKanban, Users } from 'lucide-react'
import { DashboardMetrics } from './components/DashboardMetrics'
import { OKRBoard } from './components/OKRBoard'
import { OperationsGrid } from './components/OperationsGrid'
import { cn } from '@/lib/utils'

type Section = 'overview' | 'okrs' | 'projects' | 'clients'

const NAV = [
  { id: 'overview' as Section, label: 'Overview', Icon: LayoutDashboard },
  { id: 'okrs'     as Section, label: 'OKRs',     Icon: Target },
  { id: 'projects' as Section, label: 'Projects', Icon: FolderKanban },
  { id: 'clients'  as Section, label: 'Clients',  Icon: Users },
]

const VALID_SECTIONS = NAV.map(n => n.id)

function getHashSection(): Section {
  const hash = window.location.hash.slice(1)
  return VALID_SECTIONS.includes(hash as Section) ? (hash as Section) : 'overview'
}

function App() {
  const [section, setSection] = useState<Section>(getHashSection)

  useEffect(() => {
    const onHashChange = () => setSection(getHashSection())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  function navigate(s: Section) {
    window.location.hash = s
    setSection(s)
  }

  return (
    <div className="flex min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:px-4 focus:py-2 focus:bg-stone-900 focus:text-stone-50 focus:text-sm"
      >
        Skip to main content
      </a>

      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-white border-r border-stone-200 flex flex-col">
        {/* Workspace header */}
        <div className="px-4 py-4 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-stone-900 flex items-center justify-center shrink-0">
              <span className="text-[11px] font-bold text-white leading-none">C</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-stone-900 leading-none">Company</p>
              <p className="text-[10px] text-stone-400 mt-0.5 uppercase tracking-widest">Operations</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2 space-y-0.5" aria-label="Dashboard sections">
          {NAV.map(({ id, label, Icon }) => {
            const active = id === section
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate(id)}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900',
                  active
                    ? 'bg-stone-100 text-stone-900 font-medium'
                    : 'text-stone-500 hover:bg-stone-50 hover:text-stone-700',
                )}
              >
                <Icon size={15} strokeWidth={active ? 2 : 1.5} className="shrink-0" />
                {label}
              </button>
            )
          })}
        </nav>
      </aside>

      {/* Main content */}
      <main
        id="main-content"
        className="flex-1 min-w-0 bg-stone-50 overflow-auto"
      >
        {section === 'overview'  && <DashboardMetrics />}
        {section === 'okrs'      && <OKRBoard />}
        {section === 'projects'  && <OperationsGrid activeSection="delivery" />}
        {section === 'clients'   && <OperationsGrid activeSection="ledger" />}
      </main>
    </div>
  )
}

export default App
