import { Link } from 'react-router-dom'
import { ArrowLeft, Download, Save } from 'lucide-react'
import ToolbarLeft from '../components/layout/ToolbarLeft'
import PropertiesPanel from '../components/layout/PropertiesPanel'
import StatusBar from '../components/layout/StatusBar'
import FloorCanvas2D from '../components/editor/FloorCanvas2D'
import { useProjectStore } from '../store/useProjectStore'

export default function EditorPage() {
  const projectName = useProjectStore((s) => s.project.name)

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      <header className="h-12 shrink-0 bg-slate-950 border-b border-slate-800 flex items-center justify-between px-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
          >
            <ArrowLeft size={14} /> Landing
          </Link>
          <div className="h-5 w-px bg-slate-800" />
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight text-blue-400">Plana</span>
            <span className="text-slate-600">/</span>
            <span className="text-sm text-slate-300 truncate max-w-[240px]">{projectName}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled
            title="Save ke IndexedDB (Hari berikutnya)"
            className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-500 cursor-not-allowed"
          >
            <Save size={14} /> Simpan
          </button>
          <button
            disabled
            title="Export PDF/PNG (Fase 2)"
            className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-500 cursor-not-allowed"
          >
            <Download size={14} /> Export
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <ToolbarLeft />
        <main className="flex-1 min-w-0 relative">
          <FloorCanvas2D />
        </main>
        <PropertiesPanel />
      </div>

      <StatusBar />
    </div>
  )
}
