import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'
import { polygonPerimeterM } from '../../engine/geometry'
import { getFloorAreaM2 } from '../../engine/rabEngine'
import RABPanel from '../rab/RABPanel'

export default function PropertiesPanel() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const setProjectName = useProjectStore((s) => s.setProjectName)
  const addFloor = useProjectStore((s) => s.addFloor)
  const setActiveFloor = useProjectStore((s) => s.setActiveFloor)
  const removeRoom = useProjectStore((s) => s.removeRoom)
  const updateRoomName = useProjectStore((s) => s.updateRoomName)

  const activeTool = useUIStore((s) => s.activeTool)
  const rightTab = useUIStore((s) => s.rightTab)
  const setRightTab = useUIStore((s) => s.setRightTab)
  const selectedRoomId = useUIStore((s) => s.selectedRoomId)
  const setSelectedRoomId = useUIStore((s) => s.setSelectedRoomId)

  const activeFloor =
    project.floors.find((f) => f.level === activeFloorLevel) ?? project.floors[0]

  const selectedRoom =
    activeFloor.rooms.find((r) => r.id === selectedRoomId) ?? null

  const activeFloorArea = getFloorAreaM2(activeFloor)

  return (
    <aside className="w-full h-full bg-panel border-l border-line flex flex-col overflow-hidden select-none min-h-0">
      <div className="grid grid-cols-2 border-b border-line shrink-0 bg-surface">
        <button
          onClick={() => setRightTab('properties')}
          className={`py-2.5 text-xs font-mono uppercase tracking-wider transition border-b-2 ${
            rightTab === 'properties'
              ? 'border-accent text-ink font-semibold'
              : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          Properti
        </button>
        <button
          onClick={() => setRightTab('rab')}
          className={`py-2.5 text-xs font-mono uppercase tracking-wider transition border-b-2 ${
            rightTab === 'rab'
              ? 'border-accent text-ink font-semibold'
              : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          RAB
        </button>
      </div>

      {rightTab === 'rab' ? (
        <div className="flex-1 overflow-y-auto min-h-0">
          <RABPanel />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-line min-h-0">
          <div className="p-4">
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-2">
              Proyek
            </div>
            <input
              type="text"
              value={project.name}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full rounded-md bg-surface border border-line px-3 py-1.5 text-sm text-ink focus:outline-none focus:border-accent"
            />
          </div>

          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted">
                Lantai
              </div>
              <button
                onClick={addFloor}
                className="text-xs rounded-md bg-surface hover:border-accent border border-line px-2 py-1 text-ink transition font-mono"
              >
                + Lantai
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {project.floors.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setActiveFloor(f.level)}
                  className={`px-2.5 py-1 rounded-md text-xs border font-mono transition ${
                    f.level === activeFloorLevel
                      ? 'bg-accent-soft border-accent text-accent font-semibold'
                      : 'bg-surface border-line text-muted hover:text-ink'
                  }`}
                >
                  Lt {f.level}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 space-y-2 text-xs">
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-2">
              Statistik Lantai
            </div>
            <div className="flex justify-between text-muted">
              <span>Tinggi lantai</span>
              <span className="text-ink font-mono">{activeFloor.height} cm</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Jumlah dinding</span>
              <span className="text-ink font-mono">{activeFloor.walls.length}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Jumlah ruangan</span>
              <span className="text-ink font-mono">{activeFloor.rooms.length}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Luas lantai ini</span>
              <span className="text-accent font-semibold font-mono">
                {activeFloorArea.toFixed(2)} m²
              </span>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted">
              Daftar Ruangan
            </div>
            {activeFloor.rooms.length === 0 ? (
              <p className="text-xs text-muted leading-relaxed">
                Belum ada ruangan. Pilih tool{' '}
                <strong className="text-ink">Ruangan</strong>, klik titik sudut,
                lalu klik ganda atau klik titik awal untuk menutup.
              </p>
            ) : (
              <div className="space-y-1">
                {activeFloor.rooms.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedRoomId(r.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs border transition ${
                      r.id === selectedRoomId
                        ? 'bg-accent-soft border-accent text-ink font-medium'
                        : 'bg-surface border-line text-muted hover:text-ink'
                    }`}
                  >
                    <span className="truncate">{r.name}</span>
                    <span className="font-mono text-[11px]">{r.area} m²</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedRoom && (
            <div className="p-4 space-y-3 bg-surface/60">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted">
                Ruangan Terpilih
              </div>
              <input
                type="text"
                value={selectedRoom.name}
                onChange={(e) => updateRoomName(selectedRoom.id, e.target.value)}
                className="w-full rounded-md bg-surface border border-line px-3 py-1.5 text-sm text-ink focus:outline-none focus:border-accent"
              />
              <div className="flex justify-between text-xs text-muted">
                <span>Luas</span>
                <span className="text-accent font-semibold font-mono">
                  {selectedRoom.area} m²
                </span>
              </div>
              <div className="flex justify-between text-xs text-muted">
                <span>Keliling</span>
                <span className="text-ink font-mono">
                  {polygonPerimeterM(selectedRoom.polygon)} m
                </span>
              </div>
              <button
                onClick={() => {
                  removeRoom(selectedRoom.id)
                  setSelectedRoomId(null)
                }}
                className="w-full rounded-md bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 px-3 py-1.5 text-xs text-red-600 dark:text-red-400 transition"
              >
                Hapus Ruangan
              </button>
            </div>
          )}

          <div className="p-4 text-[11px] text-muted space-y-1">
            <div className="font-mono uppercase tracking-wider text-ink mb-1">
              Pintasan
            </div>
            <p>
              <strong className="text-ink">Dinding</strong>: klik-drag lalu lepas.
            </p>
            <p>
              <strong className="text-ink">Ruangan</strong>: klik sudut, klik ganda
              untuk tutup.
            </p>
            <p>
              <strong className="text-ink">Pilih</strong>: klik area ruangan.
            </p>
          </div>
        </div>
      )}
    </aside>
  )
}
