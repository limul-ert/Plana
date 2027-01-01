import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'
import { polygonPerimeterM } from '../../engine/geometry'
import { getEffectiveFloorAreaM2 } from '../../engine/rabEngine'
import { CATALOG } from '../../data/catalog'
import RABPanel from '../rab/RABPanel'
import type { WallFinish } from '../../types'

const WALL_FINISHES: { id: WallFinish; label: string }[] = [
  { id: 'paint', label: 'Cat' },
  { id: 'brick', label: 'Bata' },
  { id: 'panel', label: 'Panel' },
  { id: 'wood', label: 'Kayu' },
  { id: 'concrete', label: 'Beton' },
]

export default function PropertiesPanel() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const setProjectName = useProjectStore((s) => s.setProjectName)
  const loadTemplate = useProjectStore((s) => s.loadTemplate)
  const setWallFinish = useProjectStore((s) => s.setWallFinish)
  const setWallColor = useProjectStore((s) => s.setWallColor)
  const addFloor = useProjectStore((s) => s.addFloor)
  const setActiveFloor = useProjectStore((s) => s.setActiveFloor)
  const removeRoom = useProjectStore((s) => s.removeRoom)
  const updateRoomName = useProjectStore((s) => s.updateRoomName)
  const removeWall = useProjectStore((s) => s.removeWall)
  const removeElement = useProjectStore((s) => s.removeElement)
  const updateElementVariant = useProjectStore((s) => s.updateElementVariant)
  const detectRoomsFromCurrentWalls = useProjectStore((s) => s.detectRoomsFromCurrentWalls)

  const activeTool = useUIStore((s) => s.activeTool)
  const rightTab = useUIStore((s) => s.rightTab)
  const setRightTab = useUIStore((s) => s.setRightTab)
  const selectedRoomId = useUIStore((s) => s.selectedRoomId)
  const setSelectedRoomId = useUIStore((s) => s.setSelectedRoomId)
  const selectedWallId = useUIStore((s) => s.selectedWallId)
  const setSelectedWallId = useUIStore((s) => s.setSelectedWallId)
  const selectedElementId = useUIStore((s) => s.selectedElementId)
  const setSelectedElementId = useUIStore((s) => s.setSelectedElementId)

  const activeFloor = project.floors.find((f) => f.level === activeFloorLevel) ?? project.floors[0]
  const selectedRoom = activeFloor.rooms.find((r) => r.id === selectedRoomId) ?? null
  const selectedWall = activeFloor.walls.find((w) => w.id === selectedWallId) ?? null
  const selectedElement = activeFloor.elements.find((e) => e.id === selectedElementId) ?? null
  const activeFloorArea = getEffectiveFloorAreaM2(activeFloor)

  const handleDetectRooms = () => {
    const count = detectRoomsFromCurrentWalls()
    if (count === 0) window.alert('Belum ditemukan bidang dinding tertutup. Pastikan dinding saling bersambung.')
  }

  return (
    <aside className="w-full h-full bg-panel border-l border-line flex flex-col overflow-hidden select-none min-h-0">
      <div className="grid grid-cols-2 border-b border-line shrink-0 bg-surface">
        <button onClick={() => setRightTab('properties')} className={`py-2.5 text-xs font-mono uppercase tracking-wider transition border-b-2 ${rightTab === 'properties' ? 'border-accent text-ink font-semibold' : 'border-transparent text-muted hover:text-ink'}`}>Properti</button>
        <button onClick={() => setRightTab('rab')} className={`py-2.5 text-xs font-mono uppercase tracking-wider transition border-b-2 ${rightTab === 'rab' ? 'border-accent text-ink font-semibold' : 'border-transparent text-muted hover:text-ink'}`}>RAB</button>
      </div>

      {rightTab === 'rab' ? (
        <div className="flex-1 overflow-y-auto min-h-0"><RABPanel /></div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-line min-h-0">
          <div className="p-4">
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-2">Proyek</div>
            <input type="text" value={project.name} onChange={(e) => setProjectName(e.target.value)} className="w-full rounded-md bg-surface border border-line px-3 py-1.5 text-sm text-ink focus:outline-none focus:border-accent" />
          </div>

          <div className="p-4 space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted">Template Rumah</div>
            <div className="grid grid-cols-3 gap-1.5">
              {([36, 45, 60] as const).map((t) => (
                <button key={t} onClick={() => { if (window.confirm(`Muat template tipe ${t}? Proyek saat ini akan diganti.`)) loadTemplate(t) }}
                  className="px-2 py-1.5 rounded-md border border-line bg-surface text-muted hover:text-ink hover:border-accent text-[11px] font-mono transition">
                  Tipe {t}
                </button>
              ))}
            </div>
          </div>
          <div className="p-4 space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted">Gaya Tembok 3D</div>
            <div className="grid grid-cols-3 gap-1.5">
              {WALL_FINISHES.map((f) => (
                <button key={f.id} onClick={() => setWallFinish(f.id)}
                  className={`px-2 py-1.5 rounded-md border text-[11px] font-mono transition ${project.settings.wallFinish === f.id ? 'border-accent bg-accent-soft text-accent font-semibold' : 'border-line bg-surface text-muted hover:text-ink'}`}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted">Lantai</div>
              <button onClick={addFloor} className="text-xs rounded-md bg-surface hover:border-accent border border-line px-2 py-1 text-ink transition font-mono">+ Lantai</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {project.floors.map((f) => (
                <button key={f.id} onClick={() => setActiveFloor(f.level)} className={`px-2.5 py-1 rounded-md text-xs border font-mono transition ${f.level === activeFloorLevel ? 'bg-accent-soft border-accent text-accent font-semibold' : 'bg-surface border-line text-muted hover:text-ink'}`}>Lt {f.level}</button>
              ))}
            </div>
          </div>

          <div className="p-4 space-y-2 text-xs">
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-2">Statistik Lantai</div>
            <div className="flex justify-between text-muted"><span>Tinggi lantai</span><span className="text-ink font-mono">{activeFloor.height} cm</span></div>
            <div className="flex justify-between text-muted"><span>Dinding</span><span className="text-ink font-mono">{activeFloor.walls.length}</span></div>
            <div className="flex justify-between text-muted"><span>Ruangan</span><span className="text-ink font-mono">{activeFloor.rooms.length}</span></div>
            <div className="flex justify-between text-muted"><span>Pintu / Jendela</span><span className="text-ink font-mono">{activeFloor.elements.filter((e) => e.type === 'door').length} / {activeFloor.elements.filter((e) => e.type === 'window').length}</span></div>
            <div className="flex justify-between text-muted"><span>Pagar / Tiang</span><span className="text-ink font-mono">{activeFloor.elements.filter((e) => e.type === 'fence').length} / {activeFloor.elements.filter((e) => e.type === 'column').length}</span></div>
            <div className="flex justify-between text-muted"><span>Luas efektif</span><span className="text-accent font-semibold font-mono">{activeFloorArea.toFixed(2)} m²</span></div>
          </div>

          {selectedElement && (
            <div className="p-4 space-y-3 bg-surface/60">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted">Elemen Terpilih</div>
              <div className="text-xs font-medium text-ink">{selectedElement.name}</div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted pt-1">Varian</div>
              <div className="grid grid-cols-2 gap-1.5">
                {CATALOG[selectedElement.type].map((item) => (
                  <button key={item.id} onClick={() => updateElementVariant(selectedElement.id, item.id)}
                    className={`px-2 py-1.5 rounded-md border text-[10px] font-mono transition ${selectedElement.variant === item.id ? 'border-accent bg-accent-soft text-accent font-semibold' : 'border-line bg-surface text-muted hover:text-ink'}`}>
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="flex justify-between text-xs text-muted"><span>Dimensi</span><span className="text-ink font-mono">{selectedElement.width}×{selectedElement.height} cm</span></div>
              <div className="flex justify-between text-xs text-muted"><span>Posisi</span><span className="text-ink font-mono">({selectedElement.position.x}, {selectedElement.position.y})</span></div>
              <div className="flex justify-between text-xs text-muted"><span>Rotasi</span><span className="text-ink font-mono">{selectedElement.rotation.toFixed(0)}°</span></div>
              <button onClick={() => { removeElement(selectedElement.id); setSelectedElementId(null) }} className="w-full rounded-md bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 px-3 py-1.5 text-xs text-red-600 dark:text-red-400 transition">Hapus</button>
            </div>
          )}

          {selectedWall && (
            <div className="p-4 space-y-3 bg-surface/60">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted">Dinding Terpilih</div>
              <div className="flex justify-between text-xs text-muted"><span>Panjang</span><span className="text-ink font-mono">{(Math.hypot(selectedWall.end.x - selectedWall.start.x, selectedWall.end.y - selectedWall.start.y) / 100).toFixed(2)} m</span></div>
              <div className="flex justify-between text-xs text-muted"><span>Ketebalan</span><span className="text-ink font-mono">{selectedWall.thickness} cm</span></div>
              <div className="flex justify-between text-xs text-muted"><span>Tinggi</span><span className="text-ink font-mono">{selectedWall.height} cm</span></div>
              <button onClick={() => { removeWall(selectedWall.id); setSelectedWallId(null) }} className="w-full rounded-md bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 px-3 py-1.5 text-xs text-red-600 dark:text-red-400 transition">Hapus Dinding</button>
            </div>
          )}

          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted">Daftar Ruangan</div>
              <button onClick={handleDetectRooms} className="text-[11px] font-mono px-2 py-1 rounded-md border border-line bg-surface hover:border-accent text-ink transition">Deteksi</button>
            </div>
            {activeFloor.rooms.length === 0 ? (
              <p className="text-xs text-muted leading-relaxed">Belum ada ruangan. Gambar dinding tertutup lalu klik <strong className="text-ink">Deteksi</strong>, atau pakai tool <strong className="text-ink">Ruangan</strong>.</p>
            ) : (
              <div className="space-y-1">
                {activeFloor.rooms.map((r) => (
                  <button key={r.id} onClick={() => setSelectedRoomId(r.id)} className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs border transition ${r.id === selectedRoomId ? 'bg-accent-soft border-accent text-ink font-medium' : 'bg-surface border-line text-muted hover:text-ink'}`}>
                    <span className="truncate">{r.name}</span><span className="font-mono text-[11px]">{r.area} m²</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedRoom && (
            <div className="p-4 space-y-3 bg-surface/60">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted">Ruangan Terpilih</div>
              <input type="text" value={selectedRoom.name} onChange={(e) => updateRoomName(selectedRoom.id, e.target.value)} className="w-full rounded-md bg-surface border border-line px-3 py-1.5 text-sm text-ink focus:outline-none focus:border-accent" />
              <div className="flex justify-between text-xs text-muted"><span>Luas</span><span className="text-accent font-semibold font-mono">{selectedRoom.area} m²</span></div>
              <div className="flex justify-between text-xs text-muted"><span>Keliling</span><span className="text-ink font-mono">{polygonPerimeterM(selectedRoom.polygon)} m</span></div>
              <button onClick={() => { removeRoom(selectedRoom.id); setSelectedRoomId(null) }} className="w-full rounded-md bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 px-3 py-1.5 text-xs text-red-600 dark:text-red-400 transition">Hapus Ruangan</button>
            </div>
          )}

          <div className="p-4 text-[11px] text-muted space-y-1">
            <div className="font-mono uppercase tracking-wider text-ink mb-1">Pintasan</div>
            <p><strong className="text-ink">Poli</strong>: klik sudut dinding, klik ganda selesai.</p>
            <p><strong className="text-ink">Pintu/Jendela/Pagar</strong>: pilih varian di bawah, klik dinding.</p>
            <p><strong className="text-ink">Tiang</strong>: klik bebas di denah.</p>
            <p className="pt-1">Tool aktif: <strong className="text-ink">{activeTool}</strong></p>
          </div>
        </div>
      )}
    </aside>
  )
}


