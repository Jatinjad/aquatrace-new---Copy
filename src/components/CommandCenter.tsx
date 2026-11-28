import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts'
import { useLiveData } from '../useLiveData'
import { Badge, EmptyState, Panel, chartTooltip, type Tone } from './ui'
import type { AppData, Asset, Severity, Status } from '../types'

const W = 560
const H = 360
const PAD = 44

const statusFill: Record<Status, string> = {
  Normal: '#34d399',
  Warning: '#ffb020',
  Critical: '#ff5470',
}

const severityRank: Record<Severity, number> = { High: 0, Medium: 1, Low: 2 }
const severityBorder: Record<Severity, string> = {
  High: 'border-rose-400',
  Medium: 'border-amber-400',
  Low: 'border-sky-400',
}
const severityTone: Record<Severity, Tone> = { High: 'bad', Medium: 'warn', Low: 'info' }

// Maps real coordinates onto the drawing area.
function makeProjection(assets: Asset[]) {
  const lats = assets.map((a) => a.lat)
  const lngs = assets.map((a) => a.lng)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const spanLat = maxLat - minLat || 1
  const spanLng = maxLng - minLng || 1

  return (lat: number, lng: number) => ({
    x: PAD + ((lng - minLng) / spanLng) * (W - PAD * 2),
    y: PAD + ((maxLat - lat) / spanLat) * (H - PAD * 2),
  })
}

export function CommandCenter({ data, openCount }: { data: AppData; openCount: number }) {
  const live = useLiveData(4000)
  const latest = live[live.length - 1]

  const project = makeProjection(data.assets)
  const sensors = data.assets.filter((a) => a.kind === 'sensor')
  const critical = sensors.filter((s) => s.status === 'Critical')
  const flagged = data.pipes.filter((p) => p.anomaly)
  const reservoir = data.assets.find((a) => a.kind === 'reservoir')
  const center = reservoir ? project(reservoir.lat, reservoir.lng) : { x: W / 2, y: H / 2 }

  const zoneName = (id: string) => data.zones.find((z) => z.id === id)?.name ?? id
  const point = (id: string) => {
    const a = data.assets.find((x) => x.id === id)
    return a ? project(a.lat, a.lng) : null
  }

  const feed = data.incidents
    .filter((i) => i.status !== 'Closed')
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity])
    .slice(0, 4)

  const ticker = [
    ...critical.map((s) => `${s.name.toUpperCase()} CRITICAL`),
    ...flagged.map((p) => `${String(p.anomaly).toUpperCase()} · ${p.name.toUpperCase()}`),
    `${openCount} OPEN INCIDENTS`,
    `${sensors.length} SENSORS IN NETWORK`,
  ]

  return (
    <div className="space-y-5 p-6">
      {/* Ticker */}
      <div className="overflow-hidden rounded-lg border border-rose-400/25 bg-rose-500/10 py-1.5">
        <div className="ticker-run inline-flex whitespace-nowrap text-[11px] tracking-[0.15em] text-rose-200">
          {[0, 1].map((half) => (
            <span key={half} className="px-6">
              {ticker.map((t) => (
                <span key={t} className="mr-10">
                  {t}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* Map and KPIs */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_240px]">
        <div className="panel-enter relative overflow-hidden rounded-2xl border border-cyan-400/15 bg-[#02070d]">
          <div className="absolute left-4 top-3 z-10 text-[11px] uppercase tracking-[0.2em] text-cyan-300/70">
            Network map
          </div>
          <div className="absolute right-4 top-3 z-10 text-[10px] uppercase tracking-widest text-slate-500">
            Schematic · not to scale
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="block h-[360px] w-full">
            <defs>
              <pattern id="cc-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M28 0H0V28" fill="none" stroke="rgba(34,211,238,0.08)" />
              </pattern>
              <radialGradient id="cc-sweep" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.4" />
              </radialGradient>
            </defs>

            <rect width={W} height={H} fill="url(#cc-grid)" />

            {[60, 120, 180].map((r) => (
              <circle
                key={r}
                cx={center.x}
                cy={center.y}
                r={r}
                fill="none"
                stroke="rgba(34,211,238,0.12)"
                strokeWidth="0.6"
              />
            ))}

            {/* Radar sweep, rotating around the reservoir */}
            <g
              className="sweep-spin"
              style={{ transformOrigin: `${center.x}px ${center.y}px`, transformBox: 'view-box' }}
            >
              <path
                d={`M${center.x} ${center.y} L${center.x} ${center.y - 200} A200 200 0 0 1 ${center.x + 200} ${center.y} Z`}
                fill="url(#cc-sweep)"
              />
            </g>

            {data.pipes.map((p) => {
              const a = point(p.from)
              const b = point(p.to)
              if (!a || !b) return null
              const color = p.anomaly ? '#ffb020' : '#22d3ee'
              return (
                <g key={p.id}>
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={color}
                    strokeOpacity="0.15"
                    strokeWidth={p.anomaly ? 14 : 10}
                    strokeLinecap="round"
                  />
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={color}
                    strokeWidth={p.anomaly ? 3.5 : 2.5}
                    strokeLinecap="round"
                    className={p.anomaly ? 'flow-pipe-alert' : 'flow-pipe'}
                  >
                    <title>{p.name}</title>
                  </line>
                </g>
              )
            })}

            {data.assets.map((a) => {
              const p = project(a.lat, a.lng)
              const isReservoir = a.kind === 'reservoir'
              const r = isReservoir ? 12 : a.kind === 'sensor' ? 8 : 6
              const fill = a.kind === 'sensor' ? statusFill[a.status] : '#22d3ee'
              const showLabel = a.kind === 'reservoir' || a.kind === 'sensor' || a.kind === 'pump'

              return (
                <g key={a.id}>
                  {a.status === 'Critical' && (
                    <circle cx={p.x} cy={p.y} r={r} fill="none" stroke={fill} strokeWidth="2" className="ping-ring" />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r}
                    fill={isReservoir ? '#02070d' : fill}
                    stroke={isReservoir ? '#22d3ee' : '#ffffff'}
                    strokeWidth={isReservoir ? 2.5 : 1.5}
                  >
                    <title>{a.name}</title>
                  </circle>
                  {showLabel && (
                    <text
                      x={p.x}
                      y={p.y - r - 8}
                      textAnchor="middle"
                      fontSize="11"
                      letterSpacing="1"
                      fill={a.status === 'Critical' ? '#ffb3c0' : '#d7f9ff'}
                      stroke="#02070d"
                      strokeWidth="3"
                      paintOrder="stroke"
                    >
                      {a.name.toUpperCase()}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-1">
          <Kpi label="Flow now" value={latest.flow.toLocaleString()} unit="m³/h" />
          <Kpi label="Pressure" value={latest.pressure.toFixed(1)} unit="bar" />
          <Kpi label="Critical sensors" value={String(critical.length)} tone="bad" />
          <Kpi label="Flagged pipes" value={String(flagged.length)} tone="warn" />
        </div>
      </div>

      {/* Flow chart and critical feed */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel title="Flow · live" subtitle="Simulated, updates every 4 seconds">
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={live}>
                <defs>
                  <linearGradient id="cc-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <YAxis hide domain={['auto', 'auto']} />
                <Tooltip contentStyle={chartTooltip} />
                <Area
                  type="monotone"
                  dataKey="flow"
                  stroke="#22d3ee"
                  strokeWidth={2}
                  fill="url(#cc-area)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Critical feed" subtitle="Open incidents, highest severity first">
          {feed.length === 0 ? (
            <EmptyState message="No open incidents." />
          ) : (
            <ul className="space-y-4">
              {feed.map((i) => (
                <li key={i.id} className={`border-l-2 pl-3 ${severityBorder[i.severity]}`}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-slate-100">{i.title}</p>
                    <Badge tone={severityTone[i.severity]}>{i.severity}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-cyan-300/80">
                    {i.reportedAt} · {zoneName(i.zoneId)} · {i.assignee ?? 'Unassigned'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}

function Kpi({
  label,
  value,
  unit,
  tone = 'info',
}: {
  label: string
  value: string
  unit?: string
  tone?: 'info' | 'bad' | 'warn'
}) {
  const border =
    tone === 'bad' ? 'border-rose-400/30' : tone === 'warn' ? 'border-amber-400/30' : 'border-cyan-400/20'
  const text = tone === 'bad' ? 'text-rose-300' : tone === 'warn' ? 'text-amber-300' : 'text-white'

  return (
    <div className={`panel-enter lift rounded-2xl border bg-[#06101c] p-4 ${border}`}>
      <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-300/70">{label}</p>
      <p className={`mt-2 text-3xl font-semibold tabular-nums ${text}`}>
        {value}
        {unit && <span className="ml-1.5 text-sm font-medium text-cyan-200/70">{unit}</span>}
      </p>
    </div>
  )
}