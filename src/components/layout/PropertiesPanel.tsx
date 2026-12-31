import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'

export default function PropertiesPanel() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const setProjectName = useProjectStore((s) => s.setProjectName)
  const addFloor = useProjectStore((s) => s.addFloor)
  const setActiveFloor = useProjectStore((s) => s.setActiveFloor)

  const activeFloor =
    project.floors.find((f) => f.level === activeFloorLevel) ?? project.floors[0]

  const activeTool = useUIStore((s) => s.activeTool)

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
          <span>Tool aktif</span>
          <span className="text-slate-200 font-medium capitalize">{activeTool}</span>
        </div>
      </div>

      <div className="p-4 text-xs text-slate-500 space-y-1">
        <div className="text-slate-400 font-medium mb-1">Tips cepat:</div>
        <p>Pilih tool <strong>Dinding</strong> di kiri, lalu klik-drag di canvas untuk menggambar dinding.</p>
        <p>Koordinat otomatis snap ke kelipatan 10 cm.</p>
      </div>
    </aside>
  )
}
