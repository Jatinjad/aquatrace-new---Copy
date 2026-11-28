import type { LucideIcon } from 'lucide-react'

export type DockItem<T extends string> = {
  id: T
  label: string
  icon: LucideIcon
  badge?: number
}

export function FloatingDock<T extends string>({
  items,
  active,
  onSelect,
}: {
  items: DockItem<T>[]
  active: T
  onSelect: (id: T) => void
}) {
  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-5 left-1/2 z-30 max-w-[calc(100vw-2rem)] -translate-x-1/2"
    >
      <div className="flex items-end gap-1 overflow-x-auto rounded-2xl border border-cyan-400/20 bg-[#050d18]/90 p-2 shadow-2xl shadow-black/60 backdrop-blur-md">
        {items.map((item) => {
          const Icon = item.icon
          const isActive = item.id === active

          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-w-[72px] shrink-0 flex-col items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] transition-all duration-200 ${
                isActive
                  ? '-translate-y-1 bg-cyan-400/15 text-cyan-100 shadow-[0_0_20px_rgba(34,211,238,0.25)]'
                  : 'text-slate-400 hover:-translate-y-0.5 hover:bg-white/5 hover:text-slate-100'
              }`}
            >
              <span
                className={`grid h-9 w-9 place-items-center rounded-lg transition-colors ${
                  isActive ? 'bg-cyan-400 text-slate-950' : 'bg-white/[0.04] text-cyan-300/80'
                }`}
              >
                <Icon size={18} />
              </span>
              {item.label}
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute right-1.5 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}