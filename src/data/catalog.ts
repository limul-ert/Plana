import type { ElementType } from '../types'
export interface CatalogItem { id: string; type: ElementType; label: string; width: number; height: number; depth: number }
export const CATALOG: Record<ElementType, CatalogItem[]> = {
  door: [
    { id: 'panel', type: 'door', label: 'Pintu Panel', width: 90, height: 210, depth: 8 },
    { id: 'sliding', type: 'door', label: 'Pintu Geser', width: 160, height: 210, depth: 8 },
    { id: 'double', type: 'door', label: 'Pintu Dobel', width: 150, height: 210, depth: 8 },
    { id: 'garage', type: 'door', label: 'Pintu Garasi', width: 240, height: 210, depth: 10 },
  ],
  window: [
    { id: 'casement', type: 'window', label: 'Jendela Casement', width: 100, height: 120, depth: 8 },
    { id: 'sliding', type: 'window', label: 'Jendela Geser', width: 160, height: 120, depth: 8 },
    { id: 'fixed_large', type: 'window', label: 'Jendela Besar', width: 200, height: 150, depth: 8 },
    { id: 'small', type: 'window', label: 'Jendela Kecil', width: 60, height: 60, depth: 8 },
  ],
  fence: [
    { id: 'brick', type: 'fence', label: 'Pagar Bata', width: 200, height: 150, depth: 15 },
    { id: 'iron', type: 'fence', label: 'Pagar Besi', width: 200, height: 120, depth: 6 },
    { id: 'concrete', type: 'fence', label: 'Pagar Beton', width: 200, height: 150, depth: 12 },
  ],
  column: [
    { id: 'concrete', type: 'column', label: 'Tiang Beton', width: 30, height: 300, depth: 30 },
    { id: 'slim', type: 'column', label: 'Tiang Ramping', width: 20, height: 300, depth: 20 },
    { id: 'round', type: 'column', label: 'Tiang Bulat', width: 30, height: 300, depth: 30 },
  ],
  furniture: [
    { id: 'sofa', type: 'furniture', label: 'Sofa', width: 200, height: 80, depth: 85 },
    { id: 'bed', type: 'furniture', label: 'Kasur', width: 160, height: 50, depth: 200 },
    { id: 'table', type: 'furniture', label: 'Meja', width: 120, height: 75, depth: 60 },
    { id: 'dining', type: 'furniture', label: 'Meja Makan', width: 150, height: 75, depth: 90 },
    { id: 'wardrobe', type: 'furniture', label: 'Lemari', width: 120, height: 200, depth: 60 },
    { id: 'fridge', type: 'furniture', label: 'Kulkas', width: 70, height: 170, depth: 70 },
    { id: 'stove', type: 'furniture', label: 'Kompor', width: 60, height: 85, depth: 60 },
    { id: 'tv', type: 'furniture', label: 'TV', width: 120, height: 70, depth: 30 },
    { id: 'toilet', type: 'furniture', label: 'Toilet', width: 40, height: 40, depth: 70 },
  ],
}
export const getDefaultVariant = (type: ElementType) => CATALOG[type][0].id
export const getCatalogItem = (type: ElementType, variant?: string) =>
  CATALOG[type].find((i) => i.id === variant) ?? CATALOG[type][0]
