import { useEffect, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Save,
  LayoutGrid,
  Cuboid,
  Sun,
  Moon,
  FolderOpen,
  Plus,
  Download,
  Image as ImageIcon,
  FileText,
} from 'lucide-react'
import ToolbarLeft from '../components/layout/ToolbarLeft'
import PropertiesPanel from '../components/layout/PropertiesPanel'
import StatusBar from '../components/layout/StatusBar'
import ProjectsModal from '../components/layout/ProjectsModal'
import FloorCanvas2D from '../components/editor/FloorCanvas2D'
import FloorViewer3D from '../components/viewer/FloorViewer3D'
import { useProjectStore } from '../store/useProjectStore'
import { useUIStore } from '../store/useUIStore'
import { usePriceStore } from '../store/usePriceStore'
import { DEFAULT_MATERIAL_PRICES } from '../data/materialPrices'
import { exportFloorPNG, exportRABPDF } from '../engine/exportEngine'

export default function EditorPage() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const isSaving = useProjectStore((s) => s.isSaving)
  const saveCurrentProject = useProjectStore((s) => s.saveCurrentProject)
  const newProject = useProjectStore((s) => s.newProject)

  const viewMode = useUIStore((s) => s.viewMode)
  const setViewMode = useUIStore((s) => s.setViewMode)
  const theme = useUIStore((s) => s.theme)
  const toggleTheme = useUIStore((s) => s.toggleTheme)
  const panelWidth = useUIStore((s) => s.panelWidth)
  const setPanelWidth = useUIStore((s) => s.setPanelWidth)
  const setProjectsModalOpen = useUIStore((s) => s.setProjectsModalOpen)

  const overrides = usePriceStore((s) => s.overrides)

  const [justSaved, setJustSaved] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)

  const projectName = project.name

  const getBasePrice = (id: string) => {
    const ov = overrides[id]
    if (typeof ov === 'number' && !Number.isNaN(ov)) return ov
    return DEFAULT_MATERIAL_PRICES.find((p) => p.id === id)?.defaultPrice ?? 0
  }

  const handleSave = async () => {
    await saveCurrentProject()
    setJustSaved(true)
    window.setTimeout(() => setJustSaved(false), 1600)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void useProjectStore
          .getState()
          .saveCurrentProject()
          .then(() => {
            setJustSaved(true)
            window.setTimeout(() => setJustSaved(false), 1600)
          })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const startResize = (e: ReactMouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = panelWidth
    const onMove = (ev: MouseEvent) => {
      setPanelWidth(startW + (startX - ev.clientX))
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const handleNew = () => {
    if (
      window.confirm(
        'Buat proyek baru? Perubahan yang belum disimpan akan hilang.'
      )
    ) {
      newProject()
    }
  }

  const handleExportPNG = () => {
    const floor =
      project.floors.find((f) => f.level === activeFloorLevel) ??
      project.floors[0]
    const ok = exportFloorPNG(project, floor)
    if (!ok) window.alert('Belum ada dinding/ruangan untuk diexport.')
    setExportOpen(false)
  }

  const handleExportPDF = () => {
    exportRABPDF(project, getBasePrice)
    setExportOpen(false)
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-canvas text-ink overflow-hidden">
      <header className="h-11 shrink-0 bg-surface border-b border-line flex items-center justify-between px-3 gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted hover:text-ink hover:bg-panel transition shrink-0"
          >
            <ArrowLeft size={14} /> Beranda
          </Link>
          <div className="h-4 w-px bg-line shrink-0" />
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="font-mono font-bold tracking-wider uppercase text-accent shrink-0">
              Plana
            </span>
            <span className="text-muted">/</span>
            <span className="text-ink font-medium truncate max-w-[220px]">
              {projectName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center rounded-md border border-line bg-panel p-0.5">
            <button
              onClick={() => setViewMode('2d')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
                viewMode === '2d'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <LayoutGrid size={13} /> 2D
            </button>
            <button
              onClick={() => setViewMode('3d')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
                viewMode === '3d'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Cuboid size={13} /> 3D
            </button>
          </div>

          <button
            onClick={toggleTheme}
            title={
              theme === 'light' ? 'Ganti ke Mode Malam' : 'Ganti ke Mode Siang'
            }
            className="flex items-center gap-1.5 rounded-md border border-line bg-panel hover:bg-surface px-2.5 py-1.5 text-xs text-ink transition"
          >
            {theme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
            <span className="hidden sm:inline">
              {theme === 'light' ? 'Malam' : 'Siang'}
            </span>
          </button>

          <div className="h-4 w-px bg-line mx-0.5" />

          <button
            onClick={() => setProjectsModalOpen(true)}
            className="flex items-center gap-1.5 rounded-md border border-line bg-panel hover:bg-surface px-2.5 py-1.5 text-xs text-ink transition"
            title="Daftar proyek tersimpan"
          >
            <FolderOpen size={13} /> Proyek
          </button>

          <button
            onClick={handleNew}
            className="flex items-center gap-1.5 rounded-md border border-line bg-panel hover:bg-surface px-2.5 py-1.5 text-xs text-ink transition"
            title="Buat proyek baru"
          >
            <Plus size={13} /> Baru
          </button>

          <button
            onClick={() => void handleSave()}
            disabled={isSaving}
            className="flex items-center gap-1.5 rounded-md bg-accent text-accent-fg hover:opacity-90 disabled:opacity-60 px-2.5 py-1.5 text-xs font-medium transition"
            title="Simpan ke IndexedDB (Ctrl+S)"
          >
            <Save size={13} /> {isSaving ? 'Menyimpan…' : 'Simpan'}
          </button>

          {justSaved && (
            <span className="text-[11px] text-accent font-mono">✓</span>
          )}

          <div className="relative">
            <button
              onClick={() => setExportOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-md border border-line bg-panel hover:bg-surface px-2.5 py-1.5 text-xs text-ink transition"
              title="Export denah PNG / RAB PDF"
            >
              <Download size={13} /> Export
            </button>
            {exportOpen && (
              <div className="absolute right-0 mt-1 w-48 rounded-md border border-line bg-surface shadow-lg py-1 z-50">
                <button
                  onClick={handleExportPNG}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-panel text-ink"
                >
                  <ImageIcon size={13} /> Denah PNG (Lt {activeFloorLevel})
                </button>
                <button
                  onClick={handleExportPDF}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-panel text-ink"
                >
                  <FileText size={13} /> RAB PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <ToolbarLeft />
        <main className="flex-1 min-w-0 relative">
          {viewMode === '2d' ? <FloorCanvas2D /> : <FloorViewer3D />}
        </main>
        <div
          onMouseDown={startResize}
          title="Geser untuk mengubah lebar panel"
          className="w-1.5 shrink-0 cursor-col-resize bg-line hover:bg-accent transition-colors"
        />
        <div style={{ width: panelWidth }} className="shrink-0 h-full min-h-0">
          <PropertiesPanel />
        </div>
      </div>

      <StatusBar />
      <ProjectsModal />
    </div>
  )
}
