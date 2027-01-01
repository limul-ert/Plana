import type { Point2D, Wall } from '../types'
export interface WallSnap { wall: Wall; point: Point2D; angleDeg: number }
export function findNearestWall(p: Point2D, walls: Wall[], maxDistCm = 120): WallSnap | null {
  let best: WallSnap | null = null; let bestDist = Infinity
  for (const w of walls) {
    const dx = w.end.x - w.start.x, dy = w.end.y - w.start.y
    const len2 = dx * dx + dy * dy; if (len2 === 0) continue
    let t = ((p.x - w.start.x) * dx + (p.y - w.start.y) * dy) / len2
    t = Math.max(0, Math.min(1, t))
    const px = w.start.x + t * dx, py = w.start.y + t * dy
    const d = Math.hypot(p.x - px, p.y - py)
    if (d < bestDist) { bestDist = d; best = { wall: w, point: { x: Math.round(px), y: Math.round(py) }, angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI } }
  }
  return best && bestDist <= maxDistCm ? best : null
}
