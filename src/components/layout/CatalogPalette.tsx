import { useUIStore } from '../../store/useUIStore'
import { CATALOG } from '../../data/catalog'
import type { ElementType } from '../../types'

export default function CatalogPalette() {
  const activeTool = useUIStore((s) => s.activeTool)
  const selectedVariant = useUIStore((s) => s.selectedVariant)
  const setSelectedVariant = useUIStore((s) => s.setSelectedVariant)
  const isEl = activeTool === 'door' || activeTool === 'window' || activeTool === 'fence' || activeTool === 'column' || activeTool === 'furniture'
  if (!isEl) return null
  const type: ElementType = activeTool
  return (
    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[92%] rounded-lg border border-line bg-surface/95 backdrop-blur px-3 py-2 shadow-lg">
      <div className="text-[10px] font-mono uppercase tracking-wider text-muted mb-1.5">
        Varian {type} — klik lalu taruh di denah
      </div>
      <div className="flex flex-wrap gap-1.5">
        {CATALOG[type].map((item) => (
          <button key={item.id} onClick={() => setSelectedVariant(item.id)}
            className={`px-2.5 py-1 rounded-md border text-[11px] font-mono transition ${selectedVariant === item.id ? 'border-accent bg-accent-soft text-accent font-semibold' : 'border-line bg-panel text-muted hover:text-ink'}`}>
            {item.label} <span className="opacity-60">{item.width}×{item.height}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

