import { create } from 'zustand'
import { DEFAULT_MATERIAL_PRICES } from '../data/materialPrices'

const STORAGE_KEY = 'plana-material-prices-v1'

const loadOverrides = (): Record<string, number> => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, number>
    if (typeof parsed !== 'object' || parsed === null) return {}
    return parsed
  } catch {
    return {}
  }
}

const persistOverrides = (overrides: Record<string, number>) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides))
  } catch {
    // ignore storage quota errors
  }
}

interface PriceState {
  overrides: Record<string, number>
  setOverride: (id: string, value: number) => void
  resetOverrides: () => void
  getBasePrice: (id: string) => number
}

export const usePriceStore = create<PriceState>((set, get) => ({
  overrides: loadOverrides(),

  setOverride: (id, value) =>
    set((state) => {
      const next = { ...state.overrides, [id]: Math.max(0, Math.round(value)) }
      persistOverrides(next)
      return { overrides: next }
    }),

  resetOverrides: () =>
    set(() => {
      persistOverrides({})
      return { overrides: {} }
    }),

  getBasePrice: (id) => {
    const override = get().overrides[id]
    if (typeof override === 'number' && !Number.isNaN(override)) return override
    return DEFAULT_MATERIAL_PRICES.find((p) => p.id === id)?.defaultPrice ?? 0
  },
}))
