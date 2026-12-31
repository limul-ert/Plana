import { useEffect, useState } from 'react'
import { X, FolderOpen, Trash2, Plus } from 'lucide-react'
import { getAllProjectsFromDB, deleteProjectFromDB } from '../../engine/db'
import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'
import { getProjectTotalAreaM2 } from '../../engine/rabEngine'
import type { Project } from '../../types'

export default function ProjectsModal() {
  const open = useUIStore((s) => s.projectsModalOpen)
  const setOpen = useUIStore((s) => s.setProjectsModalOpen)
  const loadProject = useProjectStore((s) => s.loadProject)
  const newProject = useProjectStore((s) => s.newProject)
  const currentId = useProjectStore((s) => s.project.id)

  const [list, setList] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)

  const refresh = async () => {
    setLoading(true)
    try {
      const all = await getAllProjectsFromDB()
      setList(all)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) void refresh()
  }, [open])

  if (!open) return null

  const handleOpen = (p: Project) => {
    loadProject(p)
    setOpen(false)
  }

  const handleDelete = async (id: string) => {
    await deleteProjectFromDB(id)
    await refresh()
  }

  const handleNew = () => {
    newProject()
    setOpen(false)
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg max-h-[80vh] bg-surface border border-line rounded-lg shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-line">
          <div>
            <div className="text-sm font-semibold">Proyek Tersimpan</div>
            <div className="text-[11px] text-muted font-mono">
              IndexedDB lokal — tanpa server
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-panel text-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-line">
          {loading ? (
            <div className="p-6 text-center text-xs text-muted font-mono">
              Memuat…
            </div>
          ) : list.length === 0 ? (
            <div className="p-8 text-center space-y-1">
              <div className="text-sm text-ink font-medium">
                Belum ada proyek tersimpan
              </div>
              <div className="text-xs text-muted">
                Klik Simpan di editor untuk menyimpan proyek ke browser.
              </div>
            </div>
          ) : (
            list.map((p) => {
              const area = getProjectTotalAreaM2(p)
              const isCurrent = p.id === currentId
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">
                        {p.name || 'Tanpa Nama'}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-accent-soft text-accent">
                          Aktif
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-muted font-mono mt-0.5">
                      {p.floors.length} lantai • {area.toFixed(2)} m² •{' '}
                      {new Date(p.updatedAt).toLocaleString('id-ID')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleOpen(p)}
                      className="flex items-center gap-1 rounded-md border border-line bg-panel hover:border-accent px-2.5 py-1.5 text-xs text-ink transition"
                    >
                      <FolderOpen size={13} /> Buka
                    </button>
                    <button
                      onClick={() => void handleDelete(p.id)}
                      title="Hapus proyek"
                      className="p-1.5 rounded-md border border-line bg-panel hover:border-red-500/50 text-muted hover:text-red-500 transition"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div className="px-4 py-3 border-t border-line flex items-center justify-between">
          <button
            onClick={handleNew}
            className="inline-flex items-center gap-1.5 rounded-md bg-ink text-canvas hover:opacity-90 px-3 py-1.5 text-xs font-semibold transition"
          >
            <Plus size={14} /> Proyek Baru
          </button>
          <span className="text-[11px] text-muted font-mono">
            Ctrl+S untuk simpan cepat
          </span>
        </div>
      </div>
    </div>
  )
}
