import type { Point2D } from '../types'

export function polygonAreaM2(points: Point2D[]): number {
  if (points.length < 3) return 0
  let sum = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    sum += a.x * b.y - b.x * a.y
  }
  const areaCm2 = Math.abs(sum) / 2
  return Math.round((areaCm2 / 10000) * 100) / 100
}

export function polygonPerimeterM(points: Point2D[]): number {
  if (points.length < 2) return 0
  let totalCm = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    totalCm += Math.hypot(b.x - a.x, b.y - a.y)
  }
  return Math.round((totalCm / 100) * 100) / 100
}

export function isPointInPolygon(p: Point2D, poly: Point2D[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x
    const yi = poly[i].y
    const xj = poly[j].x
    const yj = poly[j].y
    const intersect =
      yi > p.y !== yj > p.y &&
      p.x < ((xj - xi) * (p.y - yi)) / (yj - yi + Number.EPSILON) + xi
    if (intersect) inside = !inside
  }
  return inside
}
