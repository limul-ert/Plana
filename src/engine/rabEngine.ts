import type { Project, QualityTier, RABPerM2Summary } from '../types'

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

export function getFloorAreaM2(floor: Project['floors'][number]): number {
  return Math.round(floor.rooms.reduce((sum, r) => sum + r.area, 0) * 100) / 100
}

export function getProjectTotalAreaM2(project: Project): number {
  const total = project.floors.reduce((sum, f) => sum + getFloorAreaM2(f), 0)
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
