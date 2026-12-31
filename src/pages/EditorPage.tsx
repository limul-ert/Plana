import { Link } from 'react-router-dom'
import { ArrowLeft, Download, Save, LayoutGrid, Cuboid, Sun, Moon } from 'lucide-react'
import ToolbarLeft from '../components/layout/ToolbarLeft'
import PropertiesPanel from '../components/layout/PropertiesPanel'
import StatusBar from '../components/layout/StatusBar'
import FloorCanvas2D from '../components/editor/FloorCanvas2D'
import FloorViewer3D from '../components/viewer/FloorViewer3D'
import { useProjectStore } from '../store/useProjectStore'
import { useUIStore } from '../store/useUIStore'

export default function EditorPage() {
  const projectName = useProjectStore((s) => s.project.name)
  const viewMode = useUIStore((s) => s.viewMode)
  const setViewMode = useUIStore((s) => s.setViewMode)
  const theme = useUIStore((s) => s.theme)
  const toggleTheme = useUIStore((s) => s.toggleTheme)

  return (
    <div className="h-screen w-screen flex flex-col bg-canvas text-ink overflow-hidden">
      <header className="h-11 shrink-0 bg-surface border-b border-line flex items-center justify-between px-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted hover:text-ink hover:bg-panel transition"
          >
            <ArrowLeft size={14} /> Beranda
          </Link>
          <div className="h-4 w-px bg-line" />
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono font-bold tracking-wider uppercase text-accent">
              Plana
            </span>
            <span className="text-muted">/</span>
            <span className="text-ink font-medium truncate max-w-[240px]">
              {projectName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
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

          <div className="h-4 w-px bg-line mx-1" />

          <button
            onClick={toggleTheme}
            title={theme === 'light' ? 'Ganti ke Mode Malam' : 'Ganti ke Mode Siang'}
            className="flex items-center gap-1.5 rounded-md border border-line bg-panel hover:bg-surface px-2.5 py-1.5 text-xs text-ink transition"
          >
            {theme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
            <span>{theme === 'light' ? 'Malam' : 'Siang'}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              disabled
              title="Save ke IndexedDB (Hari berikutnya)"
              className="flex items-center gap-1.5 rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs text-muted opacity-60 cursor-not-allowed"
            >
              <Save size={13} /> Simpan
            </button>
            <button
              disabled
              title="Export PDF/PNG (Fase 2)"
              className="flex items-center gap-1.5 rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs text-muted opacity-60 cursor-not-allowed"
            >
              <Download size={13} /> Export
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <ToolbarLeft />
        <main className="flex-1 min-w-0 relative">
          {viewMode === '2d' ? <FloorCanvas2D /> : <FloorViewer3D />}
        </main>
        <PropertiesPanel />
      </div>

      <StatusBar />
    </div>
  )
}
