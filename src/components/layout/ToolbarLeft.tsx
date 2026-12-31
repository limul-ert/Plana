import { MousePointer2, BrickWall, Pentagon } from 'lucide-react'
import { useUIStore, type ToolType } from '../../store/useUIStore'

const tools: { id: ToolType; label: string; icon: typeof MousePointer2 }[] = [
  { id: 'select', label: 'Pilih', icon: MousePointer2 },
  { id: 'wall', label: 'Dinding', icon: BrickWall },
  { id: 'room', label: 'Ruangan', icon: Pentagon },
]

export default function ToolbarLeft() {
  const activeTool = useUIStore((s) => s.activeTool)
  const setActiveTool = useUIStore((s) => s.setActiveTool)
  const setViewMode = useUIStore((s) => s.setViewMode)

  return (
    <aside className="w-16 flex flex-col items-center gap-2 py-3 bg-slate-950 border-r border-slate-800 select-none">
      {tools.map(({ id, label, icon: Icon }) => {
        const active = activeTool === id
        return (
          <button
            key={id}
            onClick={() => {
              setActiveTool(id)
              setViewMode('2d')
            }}
            title={label}
            className={`group relative flex flex-col items-center justify-center w-12 h-12 rounded-lg transition border ${
              active
                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                : 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Icon size={20} />
            <span className="text-[10px] mt-1 leading-none">{label}</span>
          </button>
        )
      })}
    </aside>
  )
}
