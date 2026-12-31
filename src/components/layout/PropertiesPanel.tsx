import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'
import { polygonPerimeterM } from '../../engine/geometry'

export default function PropertiesPanel() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const setProjectName = useProjectStore((s) => s.setProjectName)
  const addFloor = useProjectStore((s) => s.addFloor)
  const setActiveFloor = useProjectStore((s) => s.setActiveFloor)
  const removeRoom = useProjectStore((s) => s.removeRoom)
  const updateRoomName = useProjectStore((s) => s.updateRoomName)

  const activeTool = useUIStore((s) => s.activeTool)
  const selectedRoomId = useUIStore((s) => s.selectedRoomId)
  const setSelectedRoomId = useUIStore((s) => s.setSelectedRoomId)

  const activeFloor =
    project.floors.find((f) => f.level === activeFloorLevel) ?? project.floors[0]

  const selectedRoom =
    activeFloor.rooms.find((r) => r.id === selectedRoomId) ?? null

  const totalArea =
    Math.round(
      activeFloor.rooms.reduce((sum, r) => sum + r.area, 0) * 100
    ) / 100

  return (
    <aside className="w-72 bg-slate-950 border-l border-slate-800 flex flex-col overflow-y-auto">
      <div className="p-4 border-b border-slate-800">
        <div className="text-xs uppercase tracking-wider text-slate-500 mb-2">Proyek</div>
        <input
          type="text"
          value={project.name}
          onChange={(e) => setProjectName(e.target.value)}
          className="w-full rounded-md bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="p-4 border-b border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs uppercase tracking-wider text-slate-500">Lantai</div>
          <button
            onClick={addFloor}
            className="text-xs rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-1 text-slate-300"
          >
            + Lantai
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {project.floors.map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveFloor(f.level)}
              className={`px-2.5 py-1 rounded text-xs border transition ${
                f.level === activeFloorLevel
                  ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              Lt {f.level}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 border-b border-slate-800 space-y-2 text-sm">
        <div className="text-xs uppercase tracking-wider text-slate-500 mb-2">Statistik Lantai</div>
        <div className="flex justify-between text-slate-400">
          <span>Tinggi lantai</span>
          <span className="text-slate-200 font-medium">{activeFloor.height} cm</span>
        </div>
        <div className="flex justify-between text-slate-400">
          <span>Jumlah dinding</span>
          <span className="text-slate-200 font-medium">{activeFloor.walls.length}</span>
        </div>
        <div className="flex justify-between text-slate-400">
          <span>Jumlah ruangan</span>
          <span className="text-slate-200 font-medium">{activeFloor.rooms.length}</span>
        </div>
        <div className="flex justify-between text-slate-400">
          <span>Total luas ruangan</span>
          <span className="text-blue-300 font-semibold">{totalArea} m²</span>
        </div>
        <div className="flex justify-between text-slate-400">
          <span>Tool aktif</span>
          <span className="text-slate-200 font-medium capitalize">{activeTool}</span>
        </div>
      </div>

      <div className="p-4 border-b border-slate-800 space-y-3">
        <div className="text-xs uppercase tracking-wider text-slate-500">Ruangan</div>
        {activeFloor.rooms.length === 0 ? (
          <p className="text-xs text-slate-500">
            Belum ada ruangan. Pilih tool <strong>Ruangan</strong>, klik titik sudut, lalu klik ganda atau klik titik awal untuk menutup.
          </p>
        ) : (
          <div className="space-y-1.5">
            {activeFloor.rooms.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelectedRoomId(r.id)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs border transition ${
                  r.id === selectedRoomId
                    ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="truncate">{r.name}</span>
                <span className="text-slate-400 ml-2">{r.area} m²</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedRoom && (
        <div className="p-4 border-b border-slate-800 space-y-3">
          <div className="text-xs uppercase tracking-wider text-slate-500">Ruangan Terpilih</div>
          <input
            type="text"
            value={selectedRoom.name}
            onChange={(e) => updateRoomName(selectedRoom.id, e.target.value)}
            className="w-full rounded-md bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
          />
          <div className="flex justify-between text-xs text-slate-400">
            <span>Luas</span>
            <span className="text-blue-300 font-semibold">{selectedRoom.area} m²</span>
          </div>
          <div className="flex justify-between text-xs text-slate-400">
            <span>Keliling</span>
            <span className="text-slate-200">{polygonPerimeterM(selectedRoom.polygon)} m</span>
          </div>
          <button
            onClick={() => {
              removeRoom(selectedRoom.id)
              setSelectedRoomId(null)
            }}
            className="w-full rounded-md bg-red-600/15 hover:bg-red-600/25 border border-red-500/40 px-3 py-1.5 text-xs text-red-300 transition"
          >
            Hapus Ruangan
          </button>
        </div>
      )}

      <div className="p-4 text-xs text-slate-500 space-y-1">
        <div className="text-slate-400 font-medium mb-1">Tips cepat:</div>
        <p><strong>Dinding</strong>: klik-drag sekali, lepas.</p>
        <p><strong>Ruangan</strong>: klik titik sudut satu per satu, tutup dengan klik ganda atau klik titik awal.</p>
        <p><strong>Pilih</strong>: klik di dalam ruangan untuk melihat luas &amp; keliling.</p>
      </div>
    </aside>
  )
}
