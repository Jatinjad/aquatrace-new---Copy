import { LiveMap } from '../components/LiveMap'
import { useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip as MapTooltip } from 'react-leaflet'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useLiveData, type LivePoint } from '../useLiveData'
import {
  Badge,
  EmptyState,
  PageHeader,
  Panel,
  StatCard,
  btn,
  btnPrimary,
  chartTooltip,
  field,
  type Tone,
} from '../components/ui'
import { NETWORK_CENTER, staff } from '../data/mock'
import type {
  Asset,
  AssetKind,
  AppData,
  Incident,
  IncidentStatus,
  IncidentType,
  NewIncidentInput,
  Pipe,
  Severity,
  Status,
  Zone,
} from '../types'

const STATUS_ORDER: IncidentStatus[] = ['Open', 'Assigned', 'Inspecting', 'Repairing', 'Verified', 'Closed']
const INCIDENT_TYPES: IncidentType[] = ['Pipeline', 'Building', 'Waterlogging', 'Supply', 'Sensor']
const SEVERITIES: Severity[] = ['High', 'Medium', 'Low']
const RANK: Record<Severity, number> = { High: 0, Medium: 1, Low: 2 }
const severityTone: Record<Severity, Tone> = { High: 'bad', Medium: 'warn', Low: 'info' }
const statusTone: Record<Status, Tone> = { Normal: 'ok', Warning: 'warn', Critical: 'bad' }
const statusHex: Record<Status, string> = { Normal: '#10b981', Warning: '#f59e0b', Critical: '#ef4444' }
const severityHex: Record<Severity, string> = { High: '#ef4444', Medium: '#f59e0b', Low: '#38bdf8' }
const RISK_RADIUS: Record<Severity, number> = { High: 14, Medium: 10, Low: 6 }
const kindRadius: Record<AssetKind, number> = { reservoir: 12, pump: 10, sensor: 9, valve: 8, junction: 6 }
const PIE_COLORS = ['#22d3ee', '#38bdf8', '#818cf8', '#f59e0b', '#94a3b8']
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'

const zoneName = (zones: Zone[], id: string) => zones.find((z) => z.id === id)?.name ?? id
const nameOf = (assets: Asset[], id: string) => assets.find((a) => a.id === id)?.name ?? id
const pipeColor = (p: Pipe) => (p.anomaly ? '#f59e0b' : '#38bdf8')

function pipePath(p: Pipe, assets: Asset[]): [number, number][] {
  const a = assets.find((x) => x.id === p.from)
  const b = assets.find((x) => x.id === p.to)
  return a && b ? [[a.lat, a.lng], [b.lat, b.lng]] : []
}

function supplyRisk(reliability: number): Severity {
  return reliability < 90 ? 'High' : reliability < 100 ? 'Medium' : 'Low'
}

function blockReason(i: Incident): string | null {
  if (i.status === 'Closed') return null
  if (i.status === 'Open' && !i.assignee) return 'Assign a team before moving on.'
  const next = STATUS_ORDER[STATUS_ORDER.indexOf(i.status) + 1]
  if (next === 'Closed' && !i.verified) return 'Verify the outcome before closing.'
  return null
}

/* DASHBOARD */

export function DashboardPage({ data }: { data: AppData }) {
  const live = useLiveData(4000)
  const latest = live[live.length - 1]
  const openIncidents = data.incidents.filter((i) => i.status !== 'Closed')
  const topOpen = [...openIncidents].sort((a, b) => RANK[a.severity] - RANK[b.severity]).slice(0, 5)
  const flagged = data.pipes.filter((p) => p.anomaly).length
  const wastage = data.buildings.filter((b) => b.dailyLitres / b.baselineLitres >= 1.5).length
  const atRisk = data.supply.filter((s) => supplyRisk((s.supplyMld / s.demandMld) * 100) !== 'Low').length

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Dashboard" description="City water network status and open operational items." />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Open incidents"
          value={String(openIncidents.length)}
          hint={`${openIncidents.filter((i) => i.severity === 'High').length} high severity`}
        />
        <StatCard label="Flagged pipelines" value={String(flagged)} hint={`of ${data.pipes.length} segments`} />
        <StatCard label="Possible building wastage" value={String(wastage)} hint={`of ${data.buildings.length} buildings`} />
        <StatCard label="Zones at supply risk" value={String(atRisk)} hint="Demand compared with supply" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Panel title="Network map" subtitle="Pipelines and sensor status" className="xl:col-span-2">
          <MiniMap data={data} />
        </Panel>
        <Panel
          title="Live flow"
          subtitle={`Latest: ${latest.flow} m³/h · ${latest.pressure.toFixed(1)} bar (simulated)`}
        >
          <FlowChart points={live} />
        </Panel>
      </div>

      <Panel title="Open incidents" subtitle="Highest severity first">
        {topOpen.length === 0 ? (
          <EmptyState message="No open incidents." />
        ) : (
          <ul className="divide-y divide-slate-800">
            {topOpen.map((i) => (
              <li key={i.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{i.title}</p>
                  <p className="text-xs text-slate-500">
                    {i.id} · {zoneName(data.zones, i.zoneId)} · {i.type}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={severityTone[i.severity]}>{i.severity}</Badge>
                  <Badge tone="info">{i.status}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}

function MiniMap({ data }: { data: AppData }) {
  return <LiveMap data={data} height={288} />
}
function FlowChart({ points }: { points: LivePoint[] }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points}>
          <CartesianGrid stroke="#1e293b" vertical={false} />
          <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
          <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={chartTooltip} />
          <Area
            type="monotone"
            dataKey="flow"
            stroke="#22d3ee"
            strokeWidth={2}
            fill="#22d3ee"
            fillOpacity={0.1}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/* CITY NETWORK */

type Layer = 'pipes' | AssetKind
type Selection = { kind: 'asset' | 'pipe'; id: string } | null

const LAYERS: { key: Layer; label: string }[] = [
  { key: 'pipes', label: 'Pipelines' },
  { key: 'sensor', label: 'Sensors' },
  { key: 'pump', label: 'Pumps' },
  { key: 'reservoir', label: 'Reservoirs' },
  { key: 'valve', label: 'Valves' },
  { key: 'junction', label: 'Junctions' },
]

export function NetworkPage({ data }: { data: AppData }) {
  const [zoneId, setZoneId] = useState('all')
  const [visible, setVisible] = useState<Record<Layer, boolean>>({
    pipes: true,
    sensor: true,
    pump: true,
    reservoir: true,
    valve: true,
    junction: true,
  })
  const [selected, setSelected] = useState<Selection>(null)

  const inZone = (id: string) => zoneId === 'all' || id === zoneId
  const shownAssets = data.assets.filter((a) => inZone(a.zoneId) && visible[a.kind])
  const shownPipes = data.pipes.filter((p) => inZone(p.zoneId) && visible.pipes)
  const asset = selected?.kind === 'asset' ? data.assets.find((a) => a.id === selected.id) : undefined
  const pipe = selected?.kind === 'pipe' ? data.pipes.find((p) => p.id === selected.id) : undefined

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="City Water Network" description="Pipelines, pumps, reservoirs, valves and sensors across the prototype city." />

      <div className="flex flex-wrap gap-3 items-center">
        <select value={zoneId} onChange={(e) => setZoneId(e.target.value)} className={field}>
          <option value="all">All zones</option>
          {data.zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-2">
          {LAYERS.map((l) => (
            <button
              key={l.key}
              onClick={() => setVisible((v) => ({ ...v, [l.key]: !v[l.key] }))}
              className={`${btn} ${visible[l.key] ? 'border-cyan-500/50 text-cyan-300' : 'text-slate-500'}`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <div className="h-[560px] rounded-lg overflow-hidden border border-slate-800">
            <MapContainer center={NETWORK_CENTER} zoom={14} className="h-full w-full">
              <TileLayer attribution="&copy; OpenStreetMap" url={TILE_URL} />
              {shownPipes.map((p) => (
                <Polyline
                  key={p.id}
                  positions={pipePath(p, data.assets)}
                  pathOptions={{
                    color: pipeColor(p),
                    weight: selected?.id === p.id ? 7 : 4,
                    opacity: 0.85,
                  }}
                  eventHandlers={{ click: () => setSelected({ kind: 'pipe', id: p.id }) }}
                />
              ))}
              {shownAssets.map((a) => (
                <CircleMarker
                  key={a.id}
                  center={[a.lat, a.lng]}
                  radius={kindRadius[a.kind]}
                  pathOptions={{
                    color: selected?.id === a.id ? '#22d3ee' : '#fff',
                    weight: selected?.id === a.id ? 4 : 2,
                    fillColor: statusHex[a.status],
                    fillOpacity: 1,
                  }}
                  eventHandlers={{ click: () => setSelected({ kind: 'asset', id: a.id }) }}
                >
                  <MapTooltip>{a.name}</MapTooltip>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-slate-400 mt-3">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />Normal</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" />Warning</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500" />Critical</span>
            <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-sky-400" />Pipeline</span>
            <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-amber-500" />Anomaly</span>
          </div>
        </div>

        <Panel title="Details" subtitle="Select a pipeline or asset on the map">
          {asset ? (
            <AssetDetails asset={asset} data={data} />
          ) : pipe ? (
            <PipeDetails pipe={pipe} data={data} />
          ) : (
            <EmptyState message="Nothing selected." />
          )}
        </Panel>
      </div>
    </div>
  )
}

function AssetDetails({ asset, data }: { asset: Asset; data: AppData }) {
  const openHere = data.incidents.filter((i) => i.zoneId === asset.zoneId && i.status !== 'Closed').length
  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className="font-semibold">{asset.name}</p>
        <p className="text-xs text-slate-500 capitalize">
          {asset.kind} · {zoneName(data.zones, asset.zoneId)} zone
        </p>
      </div>
      <Badge tone={statusTone[asset.status]}>{asset.status}</Badge>
      <dl className="grid grid-cols-2 gap-3">
        <Detail label="Flow" value={asset.flow !== undefined ? `${asset.flow} m³/h` : 'Not monitored'} />
        <Detail label="Pressure" value={asset.pressure !== undefined ? `${asset.pressure} bar` : 'Not monitored'} />
        <Detail label="Latitude" value={asset.lat.toFixed(4)} />
        <Detail label="Longitude" value={asset.lng.toFixed(4)} />
      </dl>
      <p className="text-slate-400">
        {openHere} open incident{openHere === 1 ? '' : 's'} in this zone.
      </p>
    </div>
  )
}

function PipeDetails({ pipe, data }: { pipe: Pipe; data: AppData }) {
  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className="font-semibold">{pipe.name}</p>
        <p className="text-xs text-slate-500">
          {nameOf(data.assets, pipe.from)} → {nameOf(data.assets, pipe.to)}
        </p>
      </div>
      {pipe.anomaly ? <Badge tone="warn">{pipe.anomaly}</Badge> : <Badge tone="ok">No anomaly</Badge>}
      <dl className="grid grid-cols-2 gap-3">
        <Detail label="Diameter" value={`${pipe.diameterMm} mm`} />
        <Detail label="Flow" value={`${pipe.flow} m³/h`} />
        <Detail label="Pressure drop" value={`${pipe.pressureDropBar.toFixed(1)} bar`} />
        <Detail label="Zone" value={zoneName(data.zones, pipe.zoneId)} />
      </dl>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  )
}

/* PIPELINE INTELLIGENCE */

export function PipelinesPage({ data }: { data: AppData }) {
  const live = useLiveData(4000)
  const [flaggedOnly, setFlaggedOnly] = useState(false)
  const rows = data.pipes.filter((p) => !flaggedOnly || p.anomaly !== null)

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Pipeline Intelligence" description="Flow and pressure anomalies by pipeline segment." />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Panel
          title="Pipeline segments"
          subtitle="Anomalies are flagged by simple threshold rules"
          className="xl:col-span-2"
          action={
            <label className="flex items-center gap-2 text-xs text-slate-400">
              <input type="checkbox" checked={flaggedOnly} onChange={(e) => setFlaggedOnly(e.target.checked)} />
              Flagged only
            </label>
          }
        >
          {rows.length === 0 ? (
            <EmptyState message="No flagged segments." />
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider text-slate-500">
                <tr className="text-left">
                  <th className="pb-3">Segment</th>
                  <th className="pb-3">Zone</th>
                  <th className="pb-3">Diameter</th>
                  <th className="pb-3">Flow</th>
                  <th className="pb-3">Pressure drop</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3">
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        {nameOf(data.assets, p.from)} → {nameOf(data.assets, p.to)}
                      </p>
                    </td>
                    <td>{zoneName(data.zones, p.zoneId)}</td>
                    <td>{p.diameterMm} mm</td>
                    <td>{p.flow} m³/h</td>
                    <td>{p.pressureDropBar.toFixed(1)} bar</td>
                    <td>{p.anomaly ? <Badge tone="warn">{p.anomaly}</Badge> : <Badge tone="ok">Normal</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel title="Network flow (simulated)" subtitle="Live total flow for comparison">
          <FlowChart points={live} />
        </Panel>
      </div>
    </div>
  )
}

/* BUILDING WASTAGE */

export function BuildingsPage({ data }: { data: AppData }) {
  const rows = data.buildings.map((b) => {
    const ratio = b.dailyLitres / b.baselineLitres
    const tone: Tone = ratio >= 1.5 ? 'bad' : ratio > 1.1 ? 'warn' : 'ok'
    const label = ratio >= 1.5 ? 'Possible continuous flow' : ratio > 1.1 ? 'Above baseline' : 'Normal'
    return { ...b, ratio, tone, label }
  })

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Building Water Wastage" description="Daily consumption compared with each building's baseline." />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Panel title="Building consumption" subtitle="Flagged at 110% and 150% of baseline" className="xl:col-span-2">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-slate-500">
              <tr className="text-left">
                <th className="pb-3">Building</th>
                <th className="pb-3">Zone</th>
                <th className="pb-3">Daily use</th>
                <th className="pb-3">Baseline</th>
                <th className="pb-3">Of baseline</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-3">
                    <p className="font-medium">{r.name}</p>
                    <p className="text-xs text-slate-500">{r.id}</p>
                  </td>
                  <td>{zoneName(data.zones, r.zoneId)}</td>
                  <td>{r.dailyLitres.toLocaleString()} L</td>
                  <td>{r.baselineLitres.toLocaleString()} L</td>
                  <td>{Math.round(r.ratio * 100)}%</td>
                  <td>
                    <Badge tone={r.tone}>{r.label}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel title="Actual vs baseline" subtitle="Litres per day">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows.map((r) => ({ name: r.id, Actual: r.dailyLitres, Baseline: r.baselineLitres }))}>
                <CartesianGrid stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={chartTooltip} cursor={{ fill: '#0f1a2b' }} />
                <Legend />
                <Bar dataKey="Actual" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Baseline" fill="#475569" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  )
}

/* SUPPLY RELIABILITY */

export function SupplyPage({ data }: { data: AppData }) {
  const [growth, setGrowth] = useState(0)
  const rows = data.supply.map((s) => {
    const demand = s.demandMld * (1 + growth / 100)
    const reliability = Math.min(100, (s.supplyMld / demand) * 100)
    return {
      zone: zoneName(data.zones, s.zoneId),
      supply: s.supplyMld,
      demand: Number(demand.toFixed(1)),
      reliability,
      risk: supplyRisk(reliability),
    }
  })

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Supply Reliability" description="Supply against demand by zone, with a demand growth scenario." />

      <Panel title="Demand scenario" subtitle={`Demand increase: ${growth}%`}>
        <input
          type="range"
          min={0}
          max={30}
          value={growth}
          onChange={(e) => setGrowth(Number(e.target.value))}
          className="w-full accent-cyan-500"
        />
      </Panel>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Panel title="Zone reliability" subtitle="Reliability is supply divided by demand" className="xl:col-span-2">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-slate-500">
              <tr className="text-left">
                <th className="pb-3">Zone</th>
                <th className="pb-3">Supply</th>
                <th className="pb-3">Demand</th>
                <th className="pb-3">Reliability</th>
                <th className="pb-3">Shortage risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {rows.map((r) => (
                <tr key={r.zone}>
                  <td className="py-3 font-medium">{r.zone}</td>
                  <td>{r.supply} MLD</td>
                  <td>{r.demand} MLD</td>
                  <td>{Math.round(r.reliability)}%</td>
                  <td>
                    <Badge tone={severityTone[r.risk]}>{r.risk}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel title="Supply vs demand" subtitle="Million litres per day">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows}>
                <CartesianGrid stroke="#1e293b" vertical={false} />
                <XAxis dataKey="zone" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={chartTooltip} cursor={{ fill: '#0f1a2b' }} />
                <Legend />
                <Bar dataKey="supply" name="Supply" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                <Bar dataKey="demand" name="Demand" fill="#475569" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  )
}

/* WATERLOGGING */

export function WaterloggingPage({ data }: { data: AppData }) {
  const [rainfall, setRainfall] = useState(40)
  const rows = data.hotspots.map((h) => {
    const ratio = rainfall / h.drainageCapacity
    const risk: Severity = ratio >= 1 ? 'High' : ratio >= 0.6 ? 'Medium' : 'Low'
    return { ...h, ratio, risk }
  })

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Waterlogging Hotspots" description="Drainage risk at each hotspot for a chosen rainfall intensity." />

      <Panel title="Rainfall intensity" subtitle={`${rainfall} mm/hr`}>
        <input
          type="range"
          min={0}
          max={120}
          value={rainfall}
          onChange={(e) => setRainfall(Number(e.target.value))}
          className="w-full accent-cyan-500"
        />
      </Panel>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 h-[420px] rounded-lg overflow-hidden border border-slate-800">
          <MapContainer center={NETWORK_CENTER} zoom={14} className="h-full w-full">
            <TileLayer attribution="&copy; OpenStreetMap" url={TILE_URL} />
            {rows.map((r) => (
              <CircleMarker
                key={r.id}
                center={[r.lat, r.lng]}
                radius={RISK_RADIUS[r.risk]}
                pathOptions={{ color: '#fff', weight: 1.5, fillColor: severityHex[r.risk], fillOpacity: 0.85 }}
              >
                <MapTooltip>{r.name}</MapTooltip>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>

        <Panel title="Hotspots" subtitle="Risk = rainfall ÷ drainage capacity">
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-slate-500">
                    {zoneName(data.zones, r.zoneId)} · {Math.round(r.ratio * 100)}% of capacity
                  </p>
                </div>
                <Badge tone={severityTone[r.risk]}>{r.risk}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

/* INCIDENTS & MAINTENANCE */

export function IncidentsPage({
  data,
  onUpdate,
  onCreate,
}: {
  data: AppData
  onUpdate: (id: string, patch: Partial<Incident>) => void
  onCreate: (input: NewIncidentInput) => void
}) {
  const [filter, setFilter] = useState<'All' | IncidentStatus>('All')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [type, setType] = useState<IncidentType>('Pipeline')
  const [zoneId, setZoneId] = useState(data.zones[0]?.id ?? '')
  const [severity, setSeverity] = useState<Severity>('Medium')

  const rows = data.incidents.filter((i) => filter === 'All' || i.status === filter)
  const selected = data.incidents.find((i) => i.id === selectedId)

  function create() {
    if (!title.trim()) return
    onCreate({ title: title.trim(), type, zoneId, severity })
    setTitle('')
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Incidents & Maintenance" description="Track each incident from report to verified repair." />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Panel
          title="Incident register"
          subtitle={`${rows.length} shown`}
          className="xl:col-span-2"
          action={
            <select value={filter} onChange={(e) => setFilter(e.target.value as 'All' | IncidentStatus)} className={field}>
              <option value="All">All statuses</option>
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          }
        >
          {rows.length === 0 ? (
            <EmptyState message="No incidents match this filter." />
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider text-slate-500">
                <tr className="text-left">
                  <th className="pb-3">Incident</th>
                  <th className="pb-3">Zone</th>
                  <th className="pb-3">Severity</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((i) => (
                  <tr
                    key={i.id}
                    onClick={() => setSelectedId(i.id)}
                    className={`cursor-pointer hover:bg-white/[0.03] ${selectedId === i.id ? 'bg-cyan-500/5' : ''}`}
                  >
                    <td className="py-3">
                      <p className="font-medium">{i.title}</p>
                      <p className="text-xs text-slate-500">
                        {i.id} · {i.type} · {i.assignee ?? 'Unassigned'}
                      </p>
                    </td>
                    <td>{zoneName(data.zones, i.zoneId)}</td>
                    <td>
                      <Badge tone={severityTone[i.severity]}>{i.severity}</Badge>
                    </td>
                    <td>
                      <Badge tone="info">{i.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Incident detail" subtitle={selected ? selected.id : 'Select an incident'}>
            {selected ? (
              <IncidentDetail incident={selected} onUpdate={onUpdate} />
            ) : (
              <EmptyState message="No incident selected." />
            )}
          </Panel>

          <Panel title="Report incident" subtitle="Creates a new open incident">
            <div className="space-y-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Short description"
                className={`${field} w-full`}
              />
              <div className="grid grid-cols-3 gap-2">
                <select value={type} onChange={(e) => setType(e.target.value as IncidentType)} className={field}>
                  {INCIDENT_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <select value={zoneId} onChange={(e) => setZoneId(e.target.value)} className={field}>
                  {data.zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
                <select value={severity} onChange={(e) => setSeverity(e.target.value as Severity)} className={field}>
                  {SEVERITIES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <button onClick={create} disabled={!title.trim()} className={btnPrimary}>
                Create incident
              </button>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

function IncidentDetail({
  incident: inc,
  onUpdate,
}: {
  incident: Incident
  onUpdate: (id: string, patch: Partial<Incident>) => void
}) {
  const next = inc.status === 'Closed' ? undefined : STATUS_ORDER[STATUS_ORDER.indexOf(inc.status) + 1]
  const reason = blockReason(inc)
  const canVerify = ['Repairing', 'Verified', 'Closed'].includes(inc.status)

  return (
    <div className="space-y-5 text-sm">
      <div>
        <p className="font-semibold">{inc.title}</p>
        <p className="text-xs text-slate-500 mt-1">Reported {inc.reportedAt}</p>
      </div>

      <div className="flex gap-2">
        <Badge tone={severityTone[inc.severity]}>{inc.severity}</Badge>
        <Badge tone="info">{inc.status}</Badge>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs text-slate-500">Assigned team</span>
        <select
          value={inc.assignee ?? ''}
          onChange={(e) => onUpdate(inc.id, { assignee: e.target.value || null })}
          className={`${field} w-full`}
        >
          <option value="">Unassigned</option>
          {staff.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>

      <label className="block space-y-1.5">
        <span className="text-xs text-slate-500">Inspection notes</span>
        <textarea
          rows={3}
          value={inc.inspectionNote}
          onChange={(e) => onUpdate(inc.id, { inspectionNote: e.target.value })}
          className={`${field} w-full`}
        />
      </label>

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={inc.verified}
          disabled={!canVerify}
          onChange={(e) => onUpdate(inc.id, { verified: e.target.checked })}
        />
        Outcome verified on site
      </label>

      <div className="space-y-2">
        <button
          disabled={!next || reason !== null}
          onClick={() => {
            if (next) onUpdate(inc.id, { status: next })
          }}
          className={`${btnPrimary} w-full`}
        >
          {next ? `Advance to ${next}` : 'Completed'}
        </button>
        {reason && <p className="text-xs text-amber-300">{reason}</p>}
      </div>
    </div>
  )
}

/* ANALYTICS */

export function AnalyticsPage({ data }: { data: AppData }) {
  const total = data.incidents.length
  const unresolved = data.incidents.filter((i) => i.status !== 'Closed').length
  const verified = data.incidents.filter((i) => i.verified).length
  const avgReliability =
    data.supply.reduce((sum, s) => sum + Math.min(100, (s.supplyMld / s.demandMld) * 100), 0) /
    Math.max(1, data.supply.length)

  const byZone = data.zones.map((z) => {
    const items = data.incidents.filter((i) => i.zoneId === z.id)
    return {
      zone: z.name,
      Unresolved: items.filter((i) => i.status !== 'Closed').length,
      Resolved: items.filter((i) => i.status === 'Closed').length,
    }
  })
  const byType = INCIDENT_TYPES.map((t) => ({
    name: t,
    value: data.incidents.filter((i) => i.type === t).length,
  })).filter((x) => x.value > 0)
  const funnel = STATUS_ORDER.map((s) => ({ status: s, count: data.incidents.filter((i) => i.status === s).length }))
  const maxFunnel = Math.max(1, ...funnel.map((f) => f.count))

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Analytics" description="Incident load, maintenance progress and supply reliability." />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total incidents" value={String(total)} hint="All recorded" />
        <StatCard
          label="Unresolved"
          value={String(unresolved)}
          hint={`${total ? Math.round((unresolved / total) * 100) : 0}% of total`}
        />
        <StatCard
          label="Outcomes verified"
          value={String(verified)}
          hint={`${total ? Math.round((verified / total) * 100) : 0}% verified`}
        />
        <StatCard label="Avg supply reliability" value={`${avgReliability.toFixed(0)}%`} hint="Across all zones" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Panel title="Incidents by zone" subtitle="Unresolved versus resolved" className="xl:col-span-2">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byZone}>
                <CartesianGrid stroke="#1e293b" vertical={false} />
                <XAxis dataKey="zone" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={chartTooltip} cursor={{ fill: '#0f1a2b' }} />
                <Legend />
                <Bar dataKey="Unresolved" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="By type" subtitle="Incident categories">
          {byType.length === 0 ? (
            <EmptyState message="No incidents yet." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip contentStyle={chartTooltip} />
                  <Pie data={byType} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
                    {byType.map((t, i) => (
                      <Cell key={t.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Maintenance pipeline" subtitle="Incidents at each stage">
        <div className="space-y-3">
          {funnel.map((f) => (
            <div key={f.status} className="flex items-center gap-4 text-sm">
              <span className="w-28 text-slate-400">{f.status}</span>
              <div className="flex-1 h-2 rounded bg-slate-800 overflow-hidden">
                <div className="h-full bg-cyan-500" style={{ width: `${(f.count / maxFunnel) * 100}%` }} />
              </div>
              <span className="w-8 text-right font-medium">{f.count}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}