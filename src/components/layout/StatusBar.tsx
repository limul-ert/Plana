import { Minus, Plus, RotateCcw } from 'lucide-react'
import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'

export default function StatusBar() {
  const cursorCm = useUIStore((s) => s.cursorCm)
  const zoom = useUIStore((s) => s.zoom)
  const zoomCenter = useUIStore((s) => s.zoomCenter)
  const resetView = useUIStore((s) => s.resetView)
  const activeTool = useUIStore((s) => s.activeTool)
  const viewMode = useUIStore((s) => s.viewMode)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)

  return (
    <footer className="h-8 shrink-0 bg-panel border-t border-line flex items-center justify-between px-3 text-[11px] text-muted select-none font-mono">
      <div className="flex items-center gap-4">
        <span>
          VIEW: <strong className="text-ink uppercase">{viewMode}</strong>
        </span>
        {viewMode === '2d' && (
          <>
            <span>
              TOOL: <strong className="text-ink uppercase">{activeTool}</strong>
            </span>
            <span>
              FLOOR: <strong className="text-ink">{activeFloorLevel}</strong>
            </span>
            {activeTool === 'room' && (
              <span className="text-accent font-sans">
                Klik titik sudut • klik ganda untuk menutup
              </span>
            )}
          </>
        )}
        {viewMode === '3d' && (
          <span className="text-accent font-sans">
            Orbit 3D aktif — lantai {activeFloorLevel} disorot
          </span>
        )}
      </div>
      <div className="flex items-center gap-4">
        {viewMode === '2d' && (
          <>
            <span className="hidden md:inline">
              X:{cursorCm.x}cm Y:{cursorCm.y}cm
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => zoomCenter(1 / 1.25)}
                title="Zoom out"
                className="h-6 w-6 inline-flex items-center justify-center rounded border border-line bg-surface hover:border-accent text-muted hover:text-ink transition"
              >
                <Minus size={12} />
              </button>
              <span className="w-11 text-center text-ink">
                {(zoom * 100).toFixed(0)}%
              </span>
              <button
                onClick={() => zoomCenter(1.25)}
                title="Zoom in"
                className="h-6 w-6 inline-flex items-center justify-center rounded border border-line bg-surface hover:border-accent text-muted hover:text-ink transition"
              >
                <Plus size={12} />
              </button>
              <button
                onClick={resetView}
                title="Reset ke skala 1:1 (1 cm = 1 px)"
                className="ml-1 h-6 px-2 inline-flex items-center gap-1 rounded border border-line bg-surface hover:border-accent text-[10px] text-muted hover:text-ink transition"
              >
                <RotateCcw size={11} /> 1:1
              </button>
            </div>
            <span className="hidden lg:inline text-muted">
              Scroll geser • Ctrl+scroll zoom
            </span>
          </>
        )}
        {viewMode === '3d' && <span>SKALA 1u = 1m</span>}
      </div>
    </footer>
  )
}
