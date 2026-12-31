import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'

export default function StatusBar() {
  const cursorCm = useUIStore((s) => s.cursorCm)
  const zoom = useUIStore((s) => s.zoom)
  const activeTool = useUIStore((s) => s.activeTool)
  const viewMode = useUIStore((s) => s.viewMode)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)

  return (
    <footer className="h-8 shrink-0 bg-slate-950 border-t border-slate-800 flex items-center justify-between px-3 text-xs text-slate-400 select-none">
      <div className="flex items-center gap-4">
        <span>
          View: <strong className="text-slate-200 uppercase">{viewMode}</strong>
        </span>
        {viewMode === '2d' && (
          <>
            <span>
              Tool:{' '}
              <strong className="text-slate-200 capitalize">{activeTool}</strong>
            </span>
            <span>
              Lantai: <strong className="text-slate-200">{activeFloorLevel}</strong>
            </span>
            {activeTool === 'room' && (
              <span className="text-blue-400">
                Klik titik sudut • klik ganda / titik awal untuk tutup
              </span>
            )}
          </>
        )}
        {viewMode === '3d' && (
          <span className="text-blue-400">
            Orbit 3D aktif — lantai {activeFloorLevel} disorot
          </span>
        )}
      </div>
      <div className="flex items-center gap-4 font-mono">
        {viewMode === '2d' && (
          <>
            <span>X: {cursorCm.x} cm</span>
            <span>Y: {cursorCm.y} cm</span>
            <span>Zoom: {(zoom * 100).toFixed(0)}%</span>
          </>
        )}
        {viewMode === '3d' && <span>Skala 1 unit = 1 m</span>}
      </div>
    </footer>
  )
}
