import { useState } from 'react'
import { useProjectStore } from '../../store/useProjectStore'
import { usePriceStore } from '../../store/usePriceStore'
import {
  calculateRABDetail,
  calculateRABPerM2,
  formatIDR,
  getEffectiveFloorAreaM2,
  getProjectTotalAreaM2,
  QUALITY_LABELS,
} from '../../engine/rabEngine'
import {
  CITY_PRESETS,
  DEFAULT_MATERIAL_PRICES,
} from '../../data/materialPrices'
import type { QualityTier } from '../../types'

export default function RABPanel() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const setCity = useProjectStore((s) => s.setCity)
  const setQuality = useProjectStore((s) => s.setQuality)
  const setPricePerM2 = useProjectStore((s) => s.setPricePerM2)

  const overrides = usePriceStore((s) => s.overrides)
  const setOverride = usePriceStore((s) => s.setOverride)
  const resetOverrides = usePriceStore((s) => s.resetOverrides)

  const [mode, setMode] = useState<'detail' | 'perM2'>('detail')
  const [showPrices, setShowPrices] = useState(false)

  const getBasePrice = (id: string) => {
    const ov = overrides[id]
    if (typeof ov === 'number' && !Number.isNaN(ov)) return ov
    return DEFAULT_MATERIAL_PRICES.find((p) => p.id === id)?.defaultPrice ?? 0
  }

  const activeFloor =
    project.floors.find((f) => f.level === activeFloorLevel) ?? project.floors[0]

  const totalArea = getProjectTotalAreaM2(project)
  const activeFloorArea = getEffectiveFloorAreaM2(activeFloor)
  const perM2 = calculateRABPerM2(totalArea, project.settings.pricePerM2)
  const detail = calculateRABDetail(project, getBasePrice)

  return (
    <div className="divide-y divide-line text-sm">
      <div className="p-4 space-y-2">
        <div className="grid grid-cols-2 rounded-md border border-line bg-panel p-0.5 text-[11px] font-mono">
          <button
            onClick={() => setMode('detail')}
            className={`py-1.5 rounded transition ${
              mode === 'detail'
                ? 'bg-surface text-ink font-semibold shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            Detail Material
          </button>
          <button
            onClick={() => setMode('perM2')}
            className={`py-1.5 rounded transition ${
              mode === 'perM2'
                ? 'bg-surface text-ink font-semibold shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            Cepat (m²)
          </button>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-muted">
            Luas Bangunan
          </span>
          <span className="font-mono text-[11px] text-muted">
            {project.floors.length} lantai
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-semibold tracking-tight font-mono">
            {detail.areaM2.toFixed(2)}{' '}
            <span className="text-sm font-normal text-muted">m²</span>
          </span>
        </div>
        {project.floors.length > 1 && (
          <div className="text-[11px] text-muted font-mono">
            Lantai aktif (Lt {activeFloor.level}): {activeFloorArea.toFixed(2)} m²
          </div>
        )}
        {detail.autoDetectedRooms && (
          <div className="text-[11px] font-mono text-accent bg-accent-soft border border-accent/30 rounded px-2 py-1">
            Luas dihitung otomatis dari dinding tertutup
          </div>
        )}
      </div>

      <div className="p-4 space-y-3">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted">
          Spesifikasi &amp; Lokasi
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-mono uppercase tracking-wider text-muted">
            Preset Kota
          </label>
          <select
            value={project.settings.city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-md bg-surface border border-line px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:border-accent"
          >
            {CITY_PRESETS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} (×{c.factor.toFixed(2)})
              </option>
            ))}
          </select>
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

        {mode === 'perM2' && (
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
        )}
      </div>

      {mode === 'detail' ? (
        <>
          <div className="p-4 space-y-2 font-mono text-[11px]">
            <div className="flex justify-between text-muted">
              <span>Panjang dinding</span>
              <span className="text-ink">{detail.wallLengthM.toFixed(2)} m</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Luas dinding (1 sisi)</span>
              <span className="text-ink">{detail.wallAreaM2.toFixed(2)} m²</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Indeks gabungan</span>
              <span className="text-ink">
                ×{(detail.cityFactor * detail.qualityFactor).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted">
                Breakdown Material
              </div>
              <button
                onClick={() => setShowPrices((v) => !v)}
                className="text-[11px] font-mono px-2 py-1 rounded border border-line bg-surface hover:border-accent text-ink transition"
              >
                {showPrices ? 'Tutup Harga' : 'Edit Harga'}
              </button>
            </div>

            {showPrices && (
              <div className="rounded-md border border-line bg-surface p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-muted">
                    Harga dasar (localStorage)
                  </span>
                  <button
                    onClick={resetOverrides}
                    className="text-[10px] font-mono text-red-500 hover:underline"
                  >
                    Reset
                  </button>
                </div>
                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                  {DEFAULT_MATERIAL_PRICES.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-ink">{m.name}</div>
                        <div className="text-muted font-mono">/{m.unit}</div>
                      </div>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={getBasePrice(m.id)}
                        onChange={(e) =>
                          setOverride(m.id, Number(e.target.value))
                        }
                        className="w-24 rounded border border-line bg-panel px-1.5 py-1 text-right font-mono text-[11px] text-ink focus:outline-none focus:border-accent"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detail.result.breakdown.map((cat) => (
              <div
                key={cat.category}
                className="rounded-md border border-line bg-surface/70 overflow-hidden"
              >
                <div className="flex items-center justify-between px-3 py-2 bg-panel border-b border-line">
                  <span className="text-xs font-semibold text-ink">
                    {cat.category}
                  </span>
                  <span className="text-[11px] font-mono text-accent font-semibold">
                    {formatIDR(cat.subtotal)}
                  </span>
                </div>
                <div className="divide-y divide-line/60">
                  {cat.items.map((item) => (
                    <div
                      key={`${cat.category}-${item.name}`}
                      className="px-3 py-1.5 flex items-start justify-between gap-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="text-ink truncate">{item.name}</div>
                        <div className="text-muted font-mono">
                          {item.quantity} {item.unit} × {formatIDR(item.unitPrice)}
                        </div>
                      </div>
                      <div className="font-mono text-ink whitespace-nowrap">
                        {formatIDR(item.total)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 space-y-2.5 font-mono text-xs bg-panel/60">
            <div className="flex justify-between text-muted">
              <span>Total Material + Upah</span>
              <span className="text-ink">{formatIDR(detail.result.total)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Kontingensi (7%)</span>
              <span className="text-ink">
                {formatIDR(detail.result.contingency)}
              </span>
            </div>
            <div className="h-px bg-line my-1" />
            <div className="flex justify-between items-baseline pt-1">
              <span className="font-sans text-xs text-muted uppercase">
                Grand Total
              </span>
              <span className="text-base font-semibold text-accent">
                {formatIDR(detail.result.grandTotal)}
              </span>
            </div>
            {detail.areaM2 > 0 && (
              <div className="text-[10px] text-muted text-right font-mono">
                ≈ {formatIDR(Math.round(detail.result.grandTotal / detail.areaM2))} / m²
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="p-4 space-y-2.5 font-mono text-xs">
          <div className="text-[11px] uppercase tracking-wider text-muted mb-2 font-sans">
            Ringkasan Estimasi (Per m²)
          </div>
          <div className="flex justify-between text-muted">
            <span>Luas × Harga/m²</span>
            <span className="text-ink">{formatIDR(perM2.subtotal)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Kontingensi (7%)</span>
            <span className="text-ink">{formatIDR(perM2.contingency)}</span>
          </div>
          <div className="h-px bg-line my-1" />
          <div className="flex justify-between items-baseline pt-1">
            <span className="font-sans text-xs text-muted uppercase">
              Grand Total
            </span>
            <span className="text-base font-semibold text-accent">
              {formatIDR(perM2.grandTotal)}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
