import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'

export default function StatusBar() {
  const cursorCm = useUIStore((s) => s.cursorCm)
  const zoom = useUIStore((s) => s.zoom)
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
            <span>X:{cursorCm.x}cm</span>
            <span>Y:{cursorCm.y}cm</span>
            <span>ZOOM:{(zoom * 100).toFixed(0)}%</span>
          </>
        )}
        {viewMode === '3d' && <span>SKALA 1u = 1m</span>}
      </div>
    </footer>
  )
}
