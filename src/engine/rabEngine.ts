import type {
  Floor,
  Project,
  QualityTier,
  RABCategory,
  RABItem,
  RABPerM2Summary,
  RABResult,
} from '../types'
import { polygonAreaM2 } from './geometry'
import { detectRoomsFromWalls } from './wallAnalysis'
import { getCityFactor, QUALITY_FACTORS } from '../data/materialPrices'

export const DEFAULT_PRICE_PER_M2: Record<QualityTier, number> = {
  basic: 3_500_000,
  medium: 5_500_000,
  premium: 7_500_000,
}

export const QUALITY_LABELS: Record<QualityTier, string> = {
  basic: 'Standar (Rp 3,5 jt/m²)',
  medium: 'Menengah (Rp 5,5 jt/m²)',
  premium: 'Premium (Rp 7,5 jt/m²)',
}

export const CONTINGENCY_RATE = 0.07

export function getFloorAreaM2(floor: Floor): number {
  return (
    Math.round(floor.rooms.reduce((sum, r) => sum + r.area, 0) * 100) / 100
  )
}

export function getEffectiveFloorAreaM2(floor: Floor): number {
  if (floor.rooms.length > 0) return getFloorAreaM2(floor)
  const faces = detectRoomsFromWalls(floor.walls)
  const total = faces.reduce((sum, poly) => sum + polygonAreaM2(poly), 0)
  return Math.round(total * 100) / 100
}

export function getProjectTotalAreaM2(project: Project): number {
  const total = project.floors.reduce(
    (sum, f) => sum + getEffectiveFloorAreaM2(f),
    0
  )
  return Math.round(total * 100) / 100
}

export function calculateRABPerM2(
  areaM2: number,
  pricePerM2: number
): RABPerM2Summary {
  const subtotal = Math.round(areaM2 * pricePerM2)
  const contingency = Math.round(subtotal * CONTINGENCY_RATE)
  const grandTotal = subtotal + contingency
  return {
    areaM2,
    pricePerM2,
    subtotal,
    contingencyRate: CONTINGENCY_RATE,
    contingency,
    grandTotal,
  }
}

export function formatIDR(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

export interface RABDetailOutput {
  result: RABResult
  areaM2: number
  autoDetectedRooms: boolean
  wallLengthM: number
  wallAreaM2: number
  cityFactor: number
  qualityFactor: number
}

export function calculateRABDetail(
  project: Project,
  getBasePrice: (id: string) => number
): RABDetailOutput {
  const cityFactor = getCityFactor(project.settings.city)
  const qualityFactor = QUALITY_FACTORS[project.settings.quality] ?? 1
  const combinedFactor = cityFactor * qualityFactor

  let areaM2 = 0
  let wallLengthM = 0
  let wallAreaM2 = 0
  let perimeterFallbackM = 0
  let doors = 0
  let windows = 0
  let autoDetectedRooms = false

  for (const floor of project.floors) {
    if (floor.rooms.length === 0 && detectRoomsFromWalls(floor.walls).length > 0) {
      autoDetectedRooms = true
    }
    areaM2 += getEffectiveFloorAreaM2(floor)

    const floorHeightM = floor.height / 100

    for (const w of floor.walls) {
      const lenM = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) / 100
      wallLengthM += lenM
      wallAreaM2 += lenM * (w.height / 100)
    }

    for (const r of floor.rooms) {
      let perim = 0
      for (let i = 0; i < r.polygon.length; i++) {
        const a = r.polygon[i]
        const b = r.polygon[(i + 1) % r.polygon.length]
        perim += Math.hypot(b.x - a.x, b.y - a.y) / 100
      }
      perimeterFallbackM += perim
    }

    if (floor.walls.length === 0 && perimeterFallbackM > 0) {
      wallAreaM2 += perimeterFallbackM * floorHeightM
    }

    for (const el of floor.elements) {
      if (el.type === 'door') doors += 1
      if (el.type === 'window') windows += 1
    }
  }

  areaM2 = Math.round(areaM2 * 100) / 100
  wallLengthM = Math.round(wallLengthM * 100) / 100
  wallAreaM2 = Math.round(wallAreaM2 * 100) / 100

  const effectiveWallLenM =
    wallLengthM > 0 ? wallLengthM : Math.round(perimeterFallbackM * 100) / 100

  const topFloor = project.floors[project.floors.length - 1]
  const topArea = topFloor ? getEffectiveFloorAreaM2(topFloor) : areaM2
  const roofBaseArea = topArea > 0 ? topArea : areaM2
  const roofAreaM2 = Math.round(roofBaseArea * 1.15 * 100) / 100

  const foundationVolM3 = Math.round(effectiveWallLenM * 0.18 * 100) / 100
  const catAreaM2 = Math.round(wallAreaM2 * 1.8 * 100) / 100

  const makePrice = (id: string) =>
    Math.round(getBasePrice(id) * combinedFactor)

  const makeItem = (
    name: string,
    unit: string,
    quantity: number,
    priceId: string
  ): RABItem => {
    const qty = Math.round(quantity * 100) / 100
    const unitPrice = makePrice(priceId)
    return {
      name,
      unit,
      quantity: qty,
      unitPrice,
      total: Math.round(qty * unitPrice),
    }
  }

  const pondasiItems: RABItem[] = [
    makeItem('Batu kali / belah', 'm³', foundationVolM3 * 1.1, 'batu_kali'),
    makeItem('Semen (PC 50kg)', 'sak', foundationVolM3 * 2, 'semen'),
    makeItem('Pasir pasang', 'm³', foundationVolM3 * 0.55, 'pasir'),
    makeItem('Besi beton + begel', 'm³', foundationVolM3 * 0.25, 'besi_beton'),
    makeItem('Upah galian & pondasi', 'm³', foundationVolM3, 'upah_pondasi'),
  ]

  const dindingItems: RABItem[] = [
    makeItem('Bata merah', 'pcs', wallAreaM2 * 70, 'bata_merah'),
    makeItem('Semen (PC 50kg)', 'sak', wallAreaM2 * 0.11, 'semen'),
    makeItem('Pasir pasang', 'm³', wallAreaM2 * 0.025, 'pasir'),
    makeItem('Upah pasang bata & plester', 'm²', wallAreaM2, 'upah_dinding'),
  ]

  const atapItems: RABItem[] = [
    makeItem('Rangka atap baja ringan', 'm²', roofAreaM2, 'rangka_atap'),
    makeItem('Genteng / penutup atap', 'm²', roofAreaM2, 'penutup_atap'),
    makeItem('Upah pasang atap', 'm²', roofAreaM2, 'upah_atap'),
  ]

  const lantaiItems: RABItem[] = [
    makeItem('Keramik 60x60', 'm²', areaM2, 'keramik'),
    makeItem('Semen (PC 50kg)', 'sak', areaM2 * 0.15, 'semen'),
    makeItem('Pasir pasang', 'm³', areaM2 * 0.02, 'pasir'),
    makeItem('Upah pasang lantai', 'm²', areaM2, 'upah_lantai'),
  ]

  const catItems: RABItem[] = [
    makeItem('Cat tembok', 'kg', catAreaM2 * 0.35, 'cat'),
    makeItem('Upah cat (2 lapis)', 'm²', catAreaM2, 'upah_cat'),
  ]

  const kusenItems: RABItem[] = [
    makeItem('Kusen + Pintu panel', 'unit', doors, 'pintu'),
    makeItem('Kusen + Jendela', 'unit', windows, 'jendela'),
  ]

  const instalasiItems: RABItem[] = [
    makeItem('Instalasi listrik & titik', 'm²', areaM2, 'listrik'),
    makeItem('Instalasi air & sanitasi', 'm²', areaM2, 'air'),
  ]

  const toCategory = (category: string, items: RABItem[]): RABCategory => ({
    category,
    items,
    subtotal: items.reduce((sum, item) => sum + item.total, 0),
  })

  const breakdown: RABCategory[] = [
    toCategory('Pondasi', pondasiItems),
    toCategory('Dinding', dindingItems),
    toCategory('Atap', atapItems),
    toCategory('Lantai', lantaiItems),
    toCategory('Cat', catItems),
    toCategory('Kusen, Pintu & Jendela', kusenItems),
    toCategory('Instalasi Listrik & Air', instalasiItems),
  ]

  const total = breakdown.reduce((sum, cat) => sum + cat.subtotal, 0)
  const contingency = Math.round(total * CONTINGENCY_RATE)
  const grandTotal = total + contingency

  return {
    result: {
      total,
      breakdown,
      contingency,
      grandTotal,
    },
    areaM2,
    autoDetectedRooms,
    wallLengthM: effectiveWallLenM,
    wallAreaM2,
    cityFactor,
    qualityFactor,
  }
}
