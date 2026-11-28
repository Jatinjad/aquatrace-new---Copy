import { useEffect, useState, type ReactNode } from 'react'

export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'muted'

const toneClasses: Record<Tone, string> = {
  ok: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
  warn: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
  bad: 'text-red-300 bg-red-500/10 border-red-500/25',
  info: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
  muted: 'text-slate-300 bg-slate-500/10 border-slate-500/25',
}

export const btn =
  'px-3 py-1.5 rounded-md text-sm border border-slate-700 bg-slate-800/50 text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition'
export const btnPrimary =
  'px-3 py-1.5 rounded-md text-sm font-medium bg-cyan-600 text-white hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed transition'
export const field =
  'bg-[#0b1424] border border-slate-700 rounded-md px-3 py-1.5 text-sm text-slate-100 outline-none focus:border-cyan-500 transition'

export const chartTooltip = {
  backgroundColor: '#0f1a2b',
  border: '1px solid #1e293b',
  borderRadius: '8px',
  fontSize: '12px',
}

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md border transition-colors ${toneClasses[tone]}`}
    >
      {tone === 'bad' && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-400" />
        </span>
      )}
      {children}
    </span>
  )
}

export function Panel({
  title,
  subtitle,
  action,
  className = '',
  children,
}: {
  title?: string
  subtitle?: string
  action?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={`panel-enter bg-[#0f1a2b] border border-slate-800 rounded-lg flex flex-col min-w-0 ${className}`}
    >
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 border-b border-slate-800">
          <div>
            {title && <h3 className="font-semibold text-sm">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-5 flex-1 min-w-0 overflow-x-auto">{children}</div>
    </section>
  )
}

export function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-slate-400 mt-1">{description}</p>
      </div>
      <Badge tone="muted">Mock data</Badge>
    </div>
  )
}

/* Counts up from 0 when the value is a whole number; other values show as-is. */
function CountUp({ value }: { value: string }) {
  const trimmed = value.trim()
  const isNumber = /^\d+$/.test(trimmed)
  const target = isNumber ? Number(trimmed) : 0
  const [shown, setShown] = useState(0)

  useEffect(() => {
    if (!isNumber) return
    let frame = 0
    const start = performance.now()
    const duration = 700
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      setShown(Math.round(target * (1 - Math.pow(1 - t, 3))))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, isNumber])

  return <>{isNumber ? shown : value}</>
}

export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="panel-enter lift bg-[#0f1a2b] border border-slate-800 rounded-lg p-4">
      <p className="text-xs uppercase tracking-wider text-slate-500">{label}</p>
      <p className="text-2xl font-semibold mt-2 tabular-nums">
        <CountUp value={value} />
      </p>
      {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />
}

export function EmptyState({ message }: { message: string }) {
  return <p className="text-sm text-slate-500 py-6 text-center">{message}</p>
}