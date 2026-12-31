import { useProjectStore } from '../../store/useProjectStore'
import {
  calculateRABPerM2,
  formatIDR,
  getFloorAreaM2,
  getProjectTotalAreaM2,
  QUALITY_LABELS,
} from '../../engine/rabEngine'
import type { QualityTier } from '../../types'

export default function RABPanel() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const setQuality = useProjectStore((s) => s.setQuality)
  const setPricePerM2 = useProjectStore((s) => s.setPricePerM2)

  const activeFloor =
    project.floors.find((f) => f.level === activeFloorLevel) ?? project.floors[0]

  const totalArea = getProjectTotalAreaM2(project)
  const activeFloorArea = getFloorAreaM2(activeFloor)
  const summary = calculateRABPerM2(totalArea, project.settings.pricePerM2)

  return (
    <div className="divide-y divide-line text-sm">
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider text-muted">
            Luas Bangunan
          </span>
          <span className="font-mono text-xs text-muted">
            {project.floors.length} lantai
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-semibold tracking-tight font-mono">
            {totalArea.toFixed(2)} <span className="text-sm font-normal text-muted">m²</span>
          </span>
        </div>
        {project.floors.length > 1 && (
          <div className="text-[11px] text-muted font-mono">
            Lantai aktif (Lt {activeFloor.level}): {activeFloorArea.toFixed(2)} m²
          </div>
        )}
      </div>

      <div className="p-4 space-y-3">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted">
          Spesifikasi Kualitas
        </div>
        <div className="space-y-1.5">
          {(['basic', 'medium', 'premium'] as QualityTier[]).map((q) => (
            <button
              key={q}
              onClick={() => setQuality(q)}
              className={`w-full text-left px-3 py-2 rounded-md border text-xs transition ${
                project.settings.quality === q
                  ? 'border-accent bg-accent-soft text-ink font-medium'
                  : 'border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              {QUALITY_LABELS[q]}
            </button>
          ))}
        </div>

        <div className="pt-1 space-y-1.5">
          <label className="block text-[11px] font-mono uppercase tracking-wider text-muted">
            Harga per m² (Rp)
          </label>
          <input
            type="number"
            min={0}
            step={100000}
            value={project.settings.pricePerM2}
            onChange={(e) => setPricePerM2(Number(e.target.value))}
            className="w-full rounded-md bg-surface border border-line px-3 py-1.5 text-sm font-mono focus:outline-none focus:border-accent"
          />
        </div>
      </div>

      <div className="p-4 space-y-2.5 font-mono text-xs">
        <div className="text-[11px] uppercase tracking-wider text-muted mb-2 font-sans">
          Ringkasan Estimasi (Per m²)
        </div>
        <div className="flex justify-between text-muted">
          <span>Luas × Harga/m²</span>
          <span className="text-ink">{formatIDR(summary.subtotal)}</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Kontingensi ({(summary.contingencyRate * 100).toFixed(0)}%)</span>
          <span className="text-ink">{formatIDR(summary.contingency)}</span>
        </div>
        <div className="h-px bg-line my-1" />
        <div className="flex justify-between items-baseline pt-1">
          <span className="font-sans text-xs text-muted uppercase">Grand Total</span>
          <span className="text-base font-semibold text-accent">
            {formatIDR(summary.grandTotal)}
          </span>
        </div>
      </div>

      <div className="p-4 text-[11px] text-muted leading-relaxed space-y-1">
        <div className="font-medium text-ink">Catatan Fase 1:</div>
        <p>
          Ini estimasi kasar berbasis luas ruangan × harga per m². Breakdown material
          (semen, bata, pasir, besi, upah) masuk di Fase 2.
        </p>
      </div>
    </div>
  )
}
