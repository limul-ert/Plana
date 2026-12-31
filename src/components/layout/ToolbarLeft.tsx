import { MousePointer2, BrickWall, Pentagon } from 'lucide-react'
import { useUIStore, type ToolType } from '../../store/useUIStore'

const tools: { id: ToolType; label: string; shortcut: string; icon: typeof MousePointer2 }[] = [
  { id: 'select', label: 'Pilih', shortcut: 'V', icon: MousePointer2 },
  { id: 'wall', label: 'Dinding', shortcut: 'W', icon: BrickWall },
  { id: 'room', label: 'Ruangan', shortcut: 'R', icon: Pentagon },
]

export default function ToolbarLeft() {
  const activeTool = useUIStore((s) => s.activeTool)
  const viewMode = useUIStore((s) => s.viewMode)
  const setActiveTool = useUIStore((s) => s.setActiveTool)
  const setViewMode = useUIStore((s) => s.setViewMode)

  return (
    <aside className="w-16 flex flex-col items-center gap-1.5 py-3 bg-panel border-r border-line select-none">
      {tools.map(({ id, label, shortcut, icon: Icon }) => {
        const active = viewMode === '2d' && activeTool === id
        return (
          <button
            key={id}
            onClick={() => {
              setActiveTool(id)
              setViewMode('2d')
            }}
            title={`${label} (${shortcut})`}
            className={`flex flex-col items-center justify-center w-12 h-12 rounded-md transition border ${
              active
                ? 'bg-accent-soft border-accent text-accent'
                : 'border-transparent text-muted hover:bg-surface hover:text-ink'
            }`}
          >
            <Icon size={18} strokeWidth={1.75} />
            <span className="text-[10px] mt-1 leading-none font-medium">{label}</span>
          </button>
        )
      })}
    </aside>
  )
}
