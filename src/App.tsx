import { useEffect, useState, type ReactNode } from 'react'
import {
  Activity,
  Building2,
  ChartNoAxesCombined,
  ClipboardList,
  CloudRain,
  Droplets,
  Gauge,
  LayoutDashboard,
  Network,
  type LucideIcon,
} from 'lucide-react'
import {
  AnalyticsPage,
  BuildingsPage,
  DashboardPage,
  IncidentsPage,
  NetworkPage,
  PipelinesPage,
  SupplyPage,
  WaterloggingPage,
} from './pages'
import { api, usingMockData } from './services/api'
import { btnPrimary } from './components/ui'
import type { AppData, Incident, NewIncidentInput } from './types'

type PageId =
  | 'dashboard'
  | 'network'
  | 'pipelines'
  | 'buildings'
  | 'supply'
  | 'waterlogging'
  | 'incidents'
  | 'analytics'

const NAV_GROUPS: { label: string; items: { id: PageId; label: string; icon: LucideIcon }[] }[] = [
  {
    label: 'Monitoring',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'network', label: 'City Network', icon: Network },
      { id: 'pipelines', label: 'Pipelines', icon: Activity },
      { id: 'buildings', label: 'Buildings', icon: Building2 },
      { id: 'supply', label: 'Supply Reliability', icon: Gauge },
      { id: 'waterlogging', label: 'Waterlogging', icon: CloudRain },
    ],
  },
  {
    label: 'Operations',
    items: [
      { id: 'incidents', label: 'Incidents & Maintenance', icon: ClipboardList },
      { id: 'analytics', label: 'Analytics', icon: ChartNoAxesCombined },
    ],
  },
]

function App() {
  const [page, setPage] = useState<PageId>('dashboard')
  const [data, setData] = useState<AppData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([api.network(), api.buildings(), api.hotspots(), api.supply(), api.incidents()])
      .then(([network, buildings, hotspots, supply, incidents]) => {
        if (cancelled) return
        setError(null)
        setData({
          zones: network.zones,
          assets: network.assets,
          pipes: network.pipes,
          buildings,
          hotspots,
          supply,
          incidents,
        })
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Unknown error')
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const updateIncident = (id: string, patch: Partial<Incident>) =>
    setData((prev) =>
      prev && { ...prev, incidents: prev.incidents.map((i) => (i.id === id ? { ...i, ...patch } : i)) },
    )

  const createIncident = (input: NewIncidentInput) =>
    setData((prev) => {
      if (!prev) return prev
      const incident: Incident = {
        id: `I-${Date.now().toString().slice(-6)}`,
        status: 'Open',
        assignee: null,
        inspectionNote: '',
        verified: false,
        reportedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        ...input,
      }
      return { ...prev, incidents: [incident, ...prev.incidents] }
    })

  if (error) {
    return (
      <FullMessage
        title="Could not load data"
        message={error}
        action={
          <button onClick={() => setReloadKey((k) => k + 1)} className={btnPrimary}>
            Try again
          </button>
        }
      />
    )
  }

  if (!data) {
    return <FullMessage title="Loading AquaTrace" message="Preparing network data…" />
  }

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100 flex">
      <aside className="w-60 shrink-0 bg-[#0a1322] border-r border-slate-800 flex flex-col">
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-slate-800">
          <Droplets className="text-cyan-400" size={22} />
          <span className="font-semibold tracking-wide">AquaTrace</span>
        </div>

        <nav className="flex-1 p-3 space-y-5 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-2 text-[11px] uppercase tracking-widest text-slate-500">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const active = page === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => setPage(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition ${
                        active
                          ? 'bg-cyan-500/10 text-cyan-300'
                          : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                      }`}
                    >
                      <Icon size={18} />
                      {item.label}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-500">
          {usingMockData ? 'Mock data mode' : 'Connected to API'}
        </div>
      </aside>

      <main key={page} className="flex-1 min-w-0 page-enter">
        {page === 'dashboard' && <DashboardPage data={data} />}
        {page === 'network' && <NetworkPage data={data} />}
        {page === 'pipelines' && <PipelinesPage data={data} />}
        {page === 'buildings' && <BuildingsPage data={data} />}
        {page === 'supply' && <SupplyPage data={data} />}
        {page === 'waterlogging' && <WaterloggingPage data={data} />}
        {page === 'incidents' && (
          <IncidentsPage data={data} onUpdate={updateIncident} onCreate={createIncident} />
        )}
        {page === 'analytics' && <AnalyticsPage data={data} />}
      </main>
    </div>
  )
}

function FullMessage({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md text-center space-y-3">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-slate-400">{message}</p>
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  )
}

export default App