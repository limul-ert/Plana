import type { QualityTier } from '../types'

export interface MaterialPriceDef {
  id: string
  name: string
  unit: string
  category: string
  defaultPrice: number
}

export interface CityPreset {
  id: string
  name: string
  factor: number
}

export const QUALITY_FACTORS: Record<QualityTier, number> = {
  basic: 0.85,
  medium: 1.0,
  premium: 1.35,
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'jakarta', name: 'Jabodetabek', factor: 1.08 },
  { id: 'surabaya', name: 'Surabaya', factor: 1.02 },
  { id: 'bandung', name: 'Bandung', factor: 0.98 },
  { id: 'yogyakarta', name: 'Yogyakarta', factor: 0.92 },
  { id: 'medan', name: 'Medan', factor: 0.95 },
  { id: 'makassar', name: 'Makassar', factor: 1.0 },
  { id: 'denpasar', name: 'Denpasar / Bali', factor: 1.05 },
  { id: 'nasional', name: 'Rata-rata Nasional', factor: 1.0 },
]

export const DEFAULT_MATERIAL_PRICES: MaterialPriceDef[] = [
  { id: 'batu_kali', name: 'Batu kali / belah', unit: 'm³', category: 'Pondasi', defaultPrice: 350000 },
  { id: 'semen', name: 'Semen (PC 50kg)', unit: 'sak', category: 'Material Dasar', defaultPrice: 72000 },
  { id: 'pasir', name: 'Pasir pasang', unit: 'm³', category: 'Material Dasar', defaultPrice: 280000 },
  { id: 'besi_beton', name: 'Besi beton + begel', unit: 'm³ beton', category: 'Pondasi & Struktur', defaultPrice: 2850000 },
  { id: 'upah_pondasi', name: 'Upah galian & pondasi', unit: 'm³', category: 'Upah', defaultPrice: 250000 },
  { id: 'bata_merah', name: 'Bata merah', unit: 'pcs', category: 'Dinding', defaultPrice: 1100 },
  { id: 'upah_dinding', name: 'Upah pasang bata & plester', unit: 'm²', category: 'Upah', defaultPrice: 45000 },
  { id: 'rangka_atap', name: 'Rangka atap baja ringan', unit: 'm²', category: 'Atap', defaultPrice: 185000 },
  { id: 'penutup_atap', name: 'Genteng / penutup atap', unit: 'm²', category: 'Atap', defaultPrice: 95000 },
  { id: 'upah_atap', name: 'Upah pasang atap', unit: 'm²', category: 'Upah', defaultPrice: 65000 },
  { id: 'keramik', name: 'Keramik 60x60', unit: 'm²', category: 'Lantai', defaultPrice: 95000 },
  { id: 'upah_lantai', name: 'Upah pasang lantai', unit: 'm²', category: 'Upah', defaultPrice: 55000 },
  { id: 'cat', name: 'Cat tembok', unit: 'kg', category: 'Cat', defaultPrice: 65000 },
  { id: 'upah_cat', name: 'Upah cat (2 lapis)', unit: 'm²', category: 'Upah', defaultPrice: 22000 },
  { id: 'pintu', name: 'Kusen + Pintu panel', unit: 'unit', category: 'Kusen', defaultPrice: 1250000 },
  { id: 'jendela', name: 'Kusen + Jendela', unit: 'unit', category: 'Kusen', defaultPrice: 850000 },
  { id: 'listrik', name: 'Instalasi listrik & titik', unit: 'm²', category: 'Instalasi', defaultPrice: 115000 },
  { id: 'air', name: 'Instalasi air & sanitasi', unit: 'm²', category: 'Instalasi', defaultPrice: 85000 },
]

export const getCityFactor = (cityId: string): number =>
  CITY_PRESETS.find((c) => c.id === cityId)?.factor ?? 1
