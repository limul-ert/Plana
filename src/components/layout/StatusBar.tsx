import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'

export default function StatusBar() {
  const cursorCm = useUIStore((s) => s.cursorCm)
  const zoom = useUIStore((s) => s.zoom)
  const activeTool = useUIStore((s) => s.activeTool)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)

  return (
    <footer className="h-8 shrink-0 bg-slate-950 border-t border-slate-800 flex items-center justify-between px-3 text-xs text-slate-400 select-none">
      <div className="flex items-center gap-4">
        <span>Tool: <strong className="text-slate-200 capitalize">{activeTool}</strong></span>
        <span>Lantai: <strong className="text-slate-200">{activeFloorLevel}</strong></span>
        {activeTool === 'room' && (
          <span className="text-blue-400">Klik titik sudut • klik ganda / titik awal untuk tutup</span>
        )}
      </div>
      <div className="flex items-center gap-4 font-mono">
        <span>X: {cursorCm.x} cm</span>
        <span>Y: {cursorCm.y} cm</span>
        <span>Zoom: {(zoom * 100).toFixed(0)}%</span>
      </div>
    </footer>
  )
}
