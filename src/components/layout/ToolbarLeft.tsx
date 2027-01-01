import { MousePointer2, BrickWall, Pentagon, DoorOpen, Columns2, Fence, Square, PenLine, Armchair } from 'lucide-react'
import { useUIStore, type ToolType } from '../../store/useUIStore'

const tools: { id: ToolType; label: string; icon: typeof MousePointer2 }[] = [
  { id: 'select', label: 'Pilih', icon: MousePointer2 },
  { id: 'wall', label: 'Dinding', icon: BrickWall },
  { id: 'polyline', label: 'Poli', icon: PenLine },
  { id: 'room', label: 'Ruangan', icon: Pentagon },
  { id: 'door', label: 'Pintu', icon: DoorOpen },
  { id: 'window', label: 'Jendela', icon: Columns2 },
  { id: 'fence', label: 'Pagar', icon: Fence },
  { id: 'column', label: 'Tiang', icon: Square },
  { id: 'furniture', label: 'Furnitur', icon: Armchair },
]

export default function ToolbarLeft() {
  const activeTool = useUIStore((s) => s.activeTool)
  const viewMode = useUIStore((s) => s.viewMode)
  const setActiveTool = useUIStore((s) => s.setActiveTool)
  const setViewMode = useUIStore((s) => s.setViewMode)
  return (
    <aside className="w-16 flex flex-col items-center gap-1.5 py-3 bg-panel border-r border-line select-none overflow-y-auto">
      {tools.map(({ id, label, icon: Icon }) => {
        const active = viewMode === '2d' && activeTool === id
        return (
          <button key={id} onClick={() => { setActiveTool(id); setViewMode('2d') }} title={label}
            className={`shrink-0 flex flex-col items-center justify-center w-12 h-12 rounded-md transition border ${active ? 'bg-accent-soft border-accent text-accent' : 'border-transparent text-muted hover:bg-surface hover:text-ink'}`}>
            <Icon size={18} strokeWidth={1.75} />
            <span className="text-[10px] mt-1 leading-none font-medium">{label}</span>
          </button>
        )
      })}
    </aside>
  )
}

