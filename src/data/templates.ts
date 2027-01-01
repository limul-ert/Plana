import type { Project, Wall, Room, Element, Point2D, ElementType } from '../types'
import { polygonAreaM2 } from '../engine/geometry'
import { DEFAULT_PRICE_PER_M2 } from '../engine/rabEngine'
import { getCatalogItem } from './catalog'

const id = () => Math.random().toString(36).slice(2, 10)
const wall = (a: Point2D, b: Point2D): Wall => ({ id: id(), start: a, end: b, thickness: 15, height: 300 })
const room = (name: string, poly: Point2D[]): Room => ({ id: id(), name, polygon: poly, area: polygonAreaM2(poly) })
const el = (type: ElementType, variant: string, p: Point2D, rot: number): Element => {
  const def = getCatalogItem(type, variant)
  return { id: id(), type, variant: def.id, name: def.label, position: p, rotation: rot, width: def.width, height: def.height, depth: def.depth }
}

export function buildTemplate(tipe: 36 | 45 | 60): Project {
  const W = tipe === 36 ? 600 : tipe === 45 ? 600 : 750
  const H = tipe === 36 ? 600 : tipe === 45 ? 750 : 800
  const mx = W / 2, my = H * 0.55

  const walls: Wall[] = [
    wall({ x: 0, y: 0 }, { x: W, y: 0 }),
    wall({ x: W, y: 0 }, { x: W, y: H }),
    wall({ x: W, y: H }, { x: 0, y: H }),
    wall({ x: 0, y: H }, { x: 0, y: 0 }),
    wall({ x: mx, y: 0 }, { x: mx, y: H }),
    wall({ x: mx, y: my }, { x: W, y: my }),
  ]

  const rooms: Room[] = [
    room('R. Tamu', [{ x: 0, y: 0 }, { x: mx, y: 0 }, { x: mx, y: H }, { x: 0, y: H }]),
    room('K. Tidur', [{ x: mx, y: 0 }, { x: W, y: 0 }, { x: W, y: my }, { x: mx, y: my }]),
    room('Dapur / KM', [{ x: mx, y: my }, { x: W, y: my }, { x: W, y: H }, { x: mx, y: H }]),
  ]

  const elements: Element[] = [
    el('door', 'panel', { x: W * 0.25, y: 0 }, 0),
    el('door', 'panel', { x: mx, y: H * 0.3 }, 90),
    el('window', 'sliding', { x: W * 0.75, y: 0 }, 0),
    el('window', 'casement', { x: W, y: H * 0.3 }, 90),
    el('furniture', 'sofa', { x: W * 0.25, y: H * 0.15 }, 0),
    el('furniture', 'tv', { x: W * 0.25, y: H * 0.82 }, 0),
    el('furniture', 'bed', { x: W * 0.78, y: H * 0.3 }, 0),
    el('furniture', 'wardrobe', { x: W * 0.62, y: H * 0.12 }, 90),
    el('furniture', 'stove', { x: W * 0.62, y: H * 0.92 }, 0),
    el('furniture', 'fridge', { x: W * 0.92, y: H * 0.9 }, 0),
    el('furniture', 'toilet', { x: W * 0.9, y: H * 0.65 }, 0),
  ]

  return {
    id: id(),
    name: `Rumah Tipe ${tipe}`,
    createdAt: new Date(),
    updatedAt: new Date(),
    settings: { city: 'jakarta', quality: 'medium', pricePerM2: DEFAULT_PRICE_PER_M2.medium, wallFinish: 'paint', wallColor: '#f7f4ee' },
    floors: [{ id: id(), level: 0, height: 300, walls, rooms, elements }],
  }
}

