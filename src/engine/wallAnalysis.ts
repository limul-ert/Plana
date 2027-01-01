import type { Point2D, Wall } from '../types'

interface Seg {
  a: Point2D
  b: Point2D
}

const EPS = 2

const dist = (p: Point2D, q: Point2D) => Math.hypot(p.x - q.x, p.y - q.y)

function pointOnSegment(p: Point2D, s: Seg): boolean {
  const minX = Math.min(s.a.x, s.b.x) - EPS
  const maxX = Math.max(s.a.x, s.b.x) + EPS
  const minY = Math.min(s.a.y, s.b.y) - EPS
  const maxY = Math.max(s.a.y, s.b.y) + EPS
  if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) return false
  const dx = s.b.x - s.a.x
  const dy = s.b.y - s.a.y
  const len = Math.hypot(dx, dy)
  if (len < EPS) return dist(p, s.a) <= EPS
  const cross = Math.abs((p.x - s.a.x) * dy - (p.y - s.a.y) * dx) / len
  return cross <= EPS
}

function segmentIntersection(s1: Seg, s2: Seg): Point2D | null {
  const x1 = s1.a.x
  const y1 = s1.a.y
  const x2 = s1.b.x
  const y2 = s1.b.y
  const x3 = s2.a.x
  const y3 = s2.a.y
  const x4 = s2.b.x
  const y4 = s2.b.y
  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
  if (Math.abs(denom) > 1e-6) {
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom
    if (t >= -1e-4 && t <= 1 + 1e-4 && u >= -1e-4 && u <= 1 + 1e-4) {
      return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) }
    }
  }
  if (pointOnSegment(s1.a, s2)) return s1.a
  if (pointOnSegment(s1.b, s2)) return s1.b
  if (pointOnSegment(s2.a, s1)) return s2.a
  if (pointOnSegment(s2.b, s1)) return s2.b
  return null
}

const nodeKey = (p: Point2D) => `${Math.round(p.x)},${Math.round(p.y)}`

export function detectRoomsFromWalls(walls: Wall[]): Point2D[][] {
  if (walls.length < 3) return []

  const segments: Seg[] = walls
    .map((w) => ({ a: w.start, b: w.end }))
    .filter((s) => dist(s.a, s.b) > EPS)

  if (segments.length < 3) return []

  const splitMap: Point2D[][] = segments.map((s) => [s.a, s.b])

  for (let i = 0; i < segments.length; i++) {
    for (let j = i + 1; j < segments.length; j++) {
      const ip = segmentIntersection(segments[i], segments[j])
      if (ip) {
        splitMap[i].push(ip)
        splitMap[j].push(ip)
      }
    }
  }

  const coords = new Map<string, Point2D>()
  const adj = new Map<string, Set<string>>()

  const addEdge = (p: Point2D, q: Point2D) => {
    if (dist(p, q) <= EPS) return
    const kp = nodeKey(p)
    const kq = nodeKey(q)
    if (kp === kq) return
    if (!coords.has(kp)) coords.set(kp, p)
    if (!coords.has(kq)) coords.set(kq, q)
    if (!adj.has(kp)) adj.set(kp, new Set())
    if (!adj.has(kq)) adj.set(kq, new Set())
    adj.get(kp)!.add(kq)
    adj.get(kq)!.add(kp)
  }

  segments.forEach((s, idx) => {
    const pts = splitMap[idx]
    const dx = s.b.x - s.a.x
    const dy = s.b.y - s.a.y
    const len2 = dx * dx + dy * dy || 1
    const uniq: Point2D[] = []
    const sorted = [...pts].sort((p, q) => {
      const tp = ((p.x - s.a.x) * dx + (p.y - s.a.y) * dy) / len2
      const tq = ((q.x - s.a.x) * dx + (q.y - s.a.y) * dy) / len2
      return tp - tq
    })
    for (const p of sorted) {
      const prev = uniq[uniq.length - 1]
      if (!prev || dist(prev, p) > EPS) uniq.push(p)
    }
    for (let k = 0; k < uniq.length - 1; k++) {
      addEdge(uniq[k], uniq[k + 1])
    }
  })

  // Prune dangling degree-1 nodes iteratively
  let changed = true
  while (changed) {
    changed = false
    for (const [key, neighbors] of adj.entries()) {
      if (neighbors.size <= 1) {
        for (const nb of neighbors) {
          adj.get(nb)?.delete(key)
        }
        adj.delete(key)
        coords.delete(key)
        changed = true
      }
    }
  }

  const sortedNeighbors = new Map<string, string[]>()
  for (const [key, neighbors] of adj.entries()) {
    const p = coords.get(key)!
    const arr = [...neighbors].sort((ka, kb) => {
      const a = coords.get(ka)!
      const b = coords.get(kb)!
      return Math.atan2(a.y - p.y, a.x - p.x) - Math.atan2(b.y - p.y, b.x - p.x)
    })
    sortedNeighbors.set(key, arr)
  }

  const visited = new Set<string>()
  const faces: Point2D[][] = []

  for (const [startKey, neighbors] of sortedNeighbors.entries()) {
    for (const firstNext of neighbors) {
      const edgeId = `${startKey}->${firstNext}`
      if (visited.has(edgeId)) continue

      const path: string[] = [startKey]
      let curr = startKey
      let next = firstNext
      let valid = false

      for (let step = 0; step < 1000; step++) {
        const id = `${curr}->${next}`
        if (visited.has(id)) break
        visited.add(id)
        path.push(next)
        if (next === startKey) {
          valid = true
          break
        }
        const nbList = sortedNeighbors.get(next)
        if (!nbList || nbList.length < 2) break
        const idx = nbList.indexOf(curr)
        if (idx === -1) break
        const nextIdx = (idx - 1 + nbList.length) % nbList.length
        curr = next
        next = nbList[nextIdx]
      }

      if (!valid) continue
      const nodeKeys = path.slice(0, -1)
      if (nodeKeys.length < 3) continue
      if (new Set(nodeKeys).size !== nodeKeys.length) continue

      const poly = nodeKeys.map((k) => coords.get(k)!)
      let sum = 0
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i]
        const b = poly[(i + 1) % poly.length]
        sum += a.x * b.y - b.x * a.y
      }
      const signedAreaCm2 = sum / 2
      if (signedAreaCm2 > 10000) {
        faces.push(poly)
      }
    }
  }

  return faces
}
