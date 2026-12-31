import { useProjectStore } from './store/useProjectStore'

function App() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const addWall = useProjectStore((s) => s.addWall)
  const addFloor = useProjectStore((s) => s.addFloor)
  const setProjectName = useProjectStore((s) => s.setProjectName)

  const activeFloor =
    project.floors.find((f) => f.level === activeFloorLevel) ?? project.floors[0]

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-100 p-8">
      <div className="max-w-lg w-full space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-block rounded-xl bg-blue-600/20 border border-blue-500/40 px-3 py-1 text-xs font-semibold tracking-wider text-blue-300 uppercase">
            Fase 1 — Hari 1
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Plana</h1>
          <p className="text-slate-400 text-sm">
            Editor denah rumah &amp; kalkulator RAB — 100% gratis.
          </p>
          <p className="text-slate-500 text-xs">
            Tes Zustand Store — state global berjalan ✅
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
          <label className="block text-xs uppercase tracking-wider text-slate-500">
            Nama Proyek
          </label>
          <input
            type="text"
            value={project.name}
            onChange={(e) => setProjectName(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
              <div className="text-xs text-slate-500">Lantai Aktif</div>
              <div className="font-semibold">Level {activeFloorLevel}</div>
            </div>
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
              <div className="text-xs text-slate-500">Jumlah Dinding</div>
              <div className="font-semibold">{activeFloor?.walls.length ?? 0}</div>
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() =>
                addWall(
                  { x: Math.random() * 500, y: Math.random() * 500 },
                  { x: Math.random() * 500, y: Math.random() * 500 }
                )
              }
              className="rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-sm font-medium transition"
            >
              + Tambah Dinding Acak
            </button>
            <button
              onClick={addFloor}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-2 text-sm font-medium transition"
            >
              + Tambah Lantai
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-600">
          Kalau tombol dinding diklik dan angkanya nambah, Zustand siap dipakai.
        </p>
      </div>
    </div>
  )
}

export default App