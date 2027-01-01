import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'
import { isPointInPolygon } from '../../engine/geometry'
import { findNearestWall } from '../../engine/wallSnap'
import { getCatalogItem } from '../../data/catalog'
import CatalogPalette from '../layout/CatalogPalette'
import type { Point2D, ElementType } from '../../types'

const GRID_CM = 50, MAJOR_GRID_CM = 100, SNAP_CM = 10
const snap = (v: number) => Math.round(v / SNAP_CM) * SNAP_CM
const distToSegment = (p: Point2D, a: Point2D, b: Point2D) => {
  const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2; t = Math.max(0, Math.min(1, t))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

export default function FloorCanvas2D() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ width: 800, height: 600 })
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const addWall = useProjectStore((s) => s.addWall)
  const addRoom = useProjectStore((s) => s.addRoom)
  const addElement = useProjectStore((s) => s.addElement)
  const activeTool = useUIStore((s) => s.activeTool)
  const selectedVariant = useUIStore((s) => s.selectedVariant)
  const theme = useUIStore((s) => s.theme)
  const zoom = useUIStore((s) => s.zoom)
  const pan = useUIStore((s) => s.pan)
  const setPan = useUIStore((s) => s.setPan)
  const setCanvasSize = useUIStore((s) => s.setCanvasSize)
  const cursorCm = useUIStore((s) => s.cursorCm)
  const setCursorCm = useUIStore((s) => s.setCursorCm)
  const selectedRoomId = useUIStore((s) => s.selectedRoomId)
  const setSelectedRoomId = useUIStore((s) => s.setSelectedRoomId)
  const selectedWallId = useUIStore((s) => s.selectedWallId)
  const setSelectedWallId = useUIStore((s) => s.setSelectedWallId)
  const selectedElementId = useUIStore((s) => s.selectedElementId)
  const setSelectedElementId = useUIStore((s) => s.setSelectedElementId)
  const activeFloor = project.floors.find((f) => f.level === activeFloorLevel) ?? project.floors[0]

  const [dragStart, setDragStart] = useState<Point2D | null>(null)
  const [dragCurrent, setDragCurrent] = useState<Point2D | null>(null)
  const [roomDraft, setRoomDraft] = useState<Point2D[]>([])
  const [wallChain, setWallChain] = useState<Point2D[]>([])
  const [spaceHeld, setSpaceHeld] = useState(false)
  const [isPanning, setIsPanning] = useState(false)

  useEffect(() => { if (activeTool !== 'room') setRoomDraft([]) }, [activeTool])
  useEffect(() => { if (activeTool !== 'polyline') setWallChain([]) }, [activeTool])

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.code === 'Space') { e.preventDefault(); setSpaceHeld(true) }
    }
    const onUp = (e: KeyboardEvent) => { if (e.code === 'Space') setSpaceHeld(false) }
    window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp)
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp) }
  }, [])

  useEffect(() => {
    const el = canvasRef.current?.parentElement
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      const next = { width: Math.max(300, Math.floor(width)), height: Math.max(300, Math.floor(height)) }
      setSize(next); setCanvasSize(next)
    })
    ro.observe(el); return () => ro.disconnect()
  }, [setCanvasSize])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = canvas.getBoundingClientRect()
      const ui = useUIStore.getState()
      if (e.ctrlKey || e.metaKey) {
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12
        ui.zoomAt(factor, { x: e.clientX - rect.left, y: e.clientY - rect.top })
      } else {
        const dx = e.shiftKey ? e.deltaY : e.deltaX
        const dy = e.shiftKey ? 0 : e.deltaY
        ui.setPan({ x: ui.pan.x - dx, y: ui.pan.y - dy })
      }
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [])

  const pxToCm = (clientX: number, clientY: number): Point2D => {
    const rect = canvasRef.current!.getBoundingClientRect()
    return { x: snap((clientX - rect.left - pan.x) / zoom), y: snap((clientY - rect.top - pan.y) / zoom) }
  }

  const finishRoom = (pts: Point2D[]) => {
    const cleaned: Point2D[] = []
    for (const pt of pts) { const prev = cleaned[cleaned.length - 1]; if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 1) cleaned.push(pt) }
    if (cleaned.length >= 3) addRoom(cleaned)
    setRoomDraft([])
  }
  const finishChain = (close: boolean) => {
    if (wallChain.length >= 2) {
      for (let i = 0; i < wallChain.length - 1; i++) addWall(wallChain[i], wallChain[i + 1])
      if (close && wallChain.length >= 3) addWall(wallChain[wallChain.length - 1], wallChain[0])
    }
    setWallChain([])
  }

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d'); if (!ctx) return
    const isLight = theme === 'light'
    const dpr = window.devicePixelRatio || 1
    canvas.width = size.width * dpr; canvas.height = size.height * dpr
    canvas.style.width = `${size.width}px`; canvas.style.height = `${size.height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = isLight ? '#f6f5f1' : '#101113'
    ctx.fillRect(0, 0, size.width, size.height)

    const left = -pan.x / zoom, top = -pan.y / zoom, right = (size.width - pan.x) / zoom, bottom = (size.height - pan.y) / zoom
    const drawGrid = (stepCm: number, color: string) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1
      const sX = Math.floor(left / stepCm) * stepCm
      for (let x = sX; x <= right; x += stepCm) { const sx = Math.round(x * zoom + pan.x) + 0.5; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, size.height); ctx.stroke() }
      const sY = Math.floor(top / stepCm) * stepCm
      for (let y = sY; y <= bottom; y += stepCm) { const sy = Math.round(y * zoom + pan.y) + 0.5; ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(size.width, sy); ctx.stroke() }
    }
    drawGrid(GRID_CM, isLight ? '#ebe8e0' : '#18191c')
    drawGrid(MAJOR_GRID_CM, isLight ? '#dedbd2' : '#27282c')

    const toSx = (x: number) => x * zoom + pan.x
    const toSy = (y: number) => y * zoom + pan.y
    const drawLabel = (text: string, x: number, y: number) => {
      ctx.font = '600 12px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      const w = ctx.measureText(text).width + 12, h = 20, bx = x - w / 2, by = y - h / 2, r = 4
      ctx.beginPath(); ctx.moveTo(bx + r, by); ctx.arcTo(bx + w, by, bx + w, by + h, r); ctx.arcTo(bx + w, by + h, bx, by + h, r); ctx.arcTo(bx, by + h, bx, by, r); ctx.arcTo(bx, by, bx + w, by, r); ctx.closePath()
      ctx.fillStyle = isLight ? 'rgba(24,24,27,0.92)' : 'rgba(241,240,236,0.95)'; ctx.fill()
      ctx.fillStyle = isLight ? '#ffffff' : '#18181b'; ctx.fillText(text, x, y + 0.5); ctx.textBaseline = 'alphabetic'
    }

    // Rooms
    for (const room of activeFloor.rooms) {
      if (room.polygon.length < 3) continue
      const isSel = room.id === selectedRoomId
      ctx.beginPath(); room.polygon.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(toSx(pt.x), toSy(pt.y)); else ctx.lineTo(toSx(pt.x), toSy(pt.y)) }); ctx.closePath()
      ctx.fillStyle = isLight ? (isSel ? 'rgba(15, 92, 77, 0.18)' : 'rgba(15, 92, 77, 0.08)') : (isSel ? 'rgba(59, 130, 246, 0.24)' : 'rgba(59, 130, 246, 0.10)'); ctx.fill()
      ctx.strokeStyle = isLight ? (isSel ? '#0f5c4d' : '#4b8c7d') : (isSel ? '#60a5fa' : '#3b82f6'); ctx.lineWidth = isSel ? 2 : 1.5; ctx.stroke()
      const cx = room.polygon.reduce((s, p) => s + p.x, 0) / room.polygon.length, cy = room.polygon.reduce((s, p) => s + p.y, 0) / room.polygon.length
      ctx.fillStyle = isLight ? '#18181b' : '#e4e4e7'; ctx.font = '600 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(room.name, toSx(cx), toSy(cy) - 6)
      ctx.fillStyle = isLight ? '#52525b' : '#a1a1aa'; ctx.font = '11px ui-monospace, monospace'; ctx.fillText(`${room.area} m²`, toSx(cx), toSy(cy) + 10)
    }

    // Walls
    for (const w of activeFloor.walls) {
      const isSel = w.id === selectedWallId
      ctx.strokeStyle = isSel ? (isLight ? '#b91c1c' : '#f87171') : (isLight ? '#18181b' : '#f1f0ec')
      ctx.lineWidth = Math.max(1.5, w.thickness * zoom); ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(toSx(w.start.x), toSy(w.start.y)); ctx.lineTo(toSx(w.end.x), toSy(w.end.y)); ctx.stroke()
    }

    // Elements (pintu/jendela/pagar/tiang) — digambar di atas dinding, kontras + label
    for (const el of activeFloor.elements) {
      const isSel = el.id === selectedElementId
      const variant = el.variant ?? (el.type === 'door' ? 'panel' : el.type === 'window' ? 'casement' : el.type === 'fence' ? 'brick' : 'concrete')
      const width = el.width ?? (el.type === 'door' ? 90 : el.type === 'window' ? 100 : el.type === 'fence' ? 200 : 30)
      const depth = el.depth ?? (el.type === 'door' || el.type === 'window' ? 10 : 15)
      const cx = toSx(el.position.x), cy = toSy(el.position.y)
      const w = width * zoom
      const t = Math.max(8, depth * zoom)
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(((el.rotation ?? 0) * Math.PI) / 180)

      if (el.type === 'door') {
        const fill = isSel ? '#fecaca' : (isLight ? '#ffffff' : '#1f2937')
        const stroke = isSel ? '#b91c1c' : (isLight ? '#7c2d12' : '#fbbf24')
        ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2
        if (variant === 'sliding') {
          ctx.fillRect(-w / 2, -t / 2, w / 2 - 2, t); ctx.strokeRect(-w / 2, -t / 2, w / 2 - 2, t)
          ctx.fillRect(2, -t / 2, w / 2 - 2, t); ctx.strokeRect(2, -t / 2, w / 2 - 2, t)
        } else if (variant === 'double') {
          ctx.fillRect(-w / 2, -t / 2, w, t); ctx.strokeRect(-w / 2, -t / 2, w, t)
          ctx.beginPath(); ctx.moveTo(0, -t / 2); ctx.lineTo(0, t / 2); ctx.stroke()
          ctx.lineWidth = 1.5
          ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -w / 2); ctx.stroke()
          ctx.beginPath(); ctx.arc(-w / 2, 0, w / 2, -Math.PI / 2, 0); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, -w / 2); ctx.stroke()
          ctx.beginPath(); ctx.arc(w / 2, 0, w / 2, Math.PI, Math.PI * 1.5); ctx.stroke()
        } else if (variant === 'garage') {
          ctx.fillStyle = isSel ? '#fecaca' : (isLight ? '#e5e7eb' : '#334155')
          ctx.fillRect(-w / 2, -t / 2, w, t); ctx.strokeRect(-w / 2, -t / 2, w, t)
          for (let i = 1; i < 4; i++) { const y = -t / 2 + (t * i) / 4; ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(w / 2, y); ctx.stroke() }
        } else {
          ctx.fillRect(-w / 2, -t / 2, w, t); ctx.strokeRect(-w / 2, -t / 2, w, t)
          ctx.lineWidth = 1.5
          ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -w); ctx.stroke()
          ctx.beginPath(); ctx.arc(-w / 2, 0, w, -Math.PI / 2, 0); ctx.stroke()
        }
      } else if (el.type === 'window') {
        const fill = isSel ? '#bfdbfe' : (isLight ? '#dbeafe' : '#1e3a8a')
        const stroke = isSel ? '#1d4ed8' : '#2563eb'
        ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2
        ctx.fillRect(-w / 2, -t / 2, w, t); ctx.strokeRect(-w / 2, -t / 2, w, t)
        const mull = variant === 'fixed_large' ? 3 : variant === 'small' ? 0 : 1
        for (let i = 1; i <= mull; i++) { const x = -w / 2 + (w * i) / (mull + 1); ctx.beginPath(); ctx.moveTo(x, -t / 2); ctx.lineTo(x, t / 2); ctx.stroke() }
      } else if (el.type === 'fence') {
        const stroke = isSel ? '#b91c1c' : (isLight ? '#57534e' : '#a8a29e')
        ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.setLineDash([6, 4])
        ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.stroke(); ctx.setLineDash([])
        const n = Math.max(2, Math.round(w / 40))
        ctx.fillStyle = isSel ? '#fca5a5' : (isLight ? '#78716c' : '#d6d3d1')
        for (let i = 0; i <= n; i++) { const x = -w / 2 + (w * i) / n; ctx.fillRect(x - 2, -t / 2, 4, t) }
      } else if (el.type === 'furniture') {
        const fw = width * zoom, fd = (el.depth ?? 60) * zoom
        ctx.fillStyle = isSel ? '#fca5a5' : (isLight ? '#d6d3cb' : '#475569'); ctx.fillRect(-fw / 2, -fd / 2, fw, fd)
        ctx.strokeStyle = isSel ? '#b91c1c' : (isLight ? '#57534e' : '#94a3b8'); ctx.lineWidth = 1.5; ctx.strokeRect(-fw / 2, -fd / 2, fw, fd)
      } else if (el.type === 'column') {
        const s = width * zoom
        ctx.fillStyle = isSel ? '#fca5a5' : (isLight ? '#64748b' : '#94a3b8'); ctx.fillRect(-s / 2, -s / 2, s, s)
        ctx.strokeStyle = isSel ? '#b91c1c' : (isLight ? '#1e293b' : '#e2e8f0'); ctx.lineWidth = 1.5; ctx.strokeRect(-s / 2, -s / 2, s, s)
      }
      ctx.restore()
      // Label nama elemen supaya jelas ada di situ
      const label = el.type === 'furniture' ? el.name : el.type === 'door' ? 'Pintu' : el.type === 'window' ? 'Jendela' : el.type === 'fence' ? 'Pagar' : 'Tiang'
      ctx.fillStyle = isLight ? '#18181b' : '#e4e4e7'
      ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'center'
      ctx.fillText(label, cx, cy - Math.max(t, 14) - 6)
    }

    // Drag wall preview
    if (dragStart && dragCurrent) {
      const x1 = toSx(dragStart.x), y1 = toSy(dragStart.y), x2 = toSx(dragCurrent.x), y2 = toSy(dragCurrent.y)
      ctx.strokeStyle = isLight ? '#0f5c4d' : '#60a5fa'; ctx.lineWidth = Math.max(2, 15 * zoom); ctx.lineCap = 'round'; ctx.setLineDash([6, 6])
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([])
      const lenM = Math.hypot(dragCurrent.x - dragStart.x, dragCurrent.y - dragStart.y) / 100
      if (lenM > 0.001) drawLabel(`${lenM.toFixed(2)} m`, (x1 + x2) / 2, (y1 + y2) / 2 - 16)
    }

    // Room draft preview
    if (activeTool === 'room' && roomDraft.length > 0) {
      ctx.strokeStyle = isLight ? '#0f5c4d' : '#38bdf8'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath()
      roomDraft.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(toSx(pt.x), toSy(pt.y)); else ctx.lineTo(toSx(pt.x), toSy(pt.y)) })
      ctx.lineTo(toSx(cursorCm.x), toSy(cursorCm.y)); ctx.stroke(); ctx.setLineDash([])
      roomDraft.forEach((pt, idx) => { ctx.beginPath(); ctx.arc(toSx(pt.x), toSy(pt.y), idx === 0 ? 5 : 3, 0, Math.PI * 2); ctx.fillStyle = idx === 0 ? (isLight ? '#0f5c4d' : '#38bdf8') : '#94a3b8'; ctx.fill() })
      const last = roomDraft[roomDraft.length - 1]; const segLenM = Math.hypot(cursorCm.x - last.x, cursorCm.y - last.y) / 100
      if (segLenM > 0.001) drawLabel(`${segLenM.toFixed(2)} m`, (toSx(last.x) + toSx(cursorCm.x)) / 2, (toSy(last.y) + toSy(cursorCm.y)) / 2 - 14)
    }

    // Polyline wall preview
    if (activeTool === 'polyline' && wallChain.length > 0) {
      ctx.strokeStyle = isLight ? '#0f5c4d' : '#38bdf8'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath()
      wallChain.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(toSx(pt.x), toSy(pt.y)); else ctx.lineTo(toSx(pt.x), toSy(pt.y)) })
      ctx.lineTo(toSx(cursorCm.x), toSy(cursorCm.y)); ctx.stroke(); ctx.setLineDash([])
      wallChain.forEach((pt, idx) => { ctx.beginPath(); ctx.arc(toSx(pt.x), toSy(pt.y), idx === 0 ? 5 : 3, 0, Math.PI * 2); ctx.fillStyle = idx === 0 ? (isLight ? '#0f5c4d' : '#38bdf8') : '#94a3b8'; ctx.fill() })
      const last = wallChain[wallChain.length - 1]; const segLenM = Math.hypot(cursorCm.x - last.x, cursorCm.y - last.y) / 100
      if (segLenM > 0.001) drawLabel(`${segLenM.toFixed(2)} m`, (toSx(last.x) + toSx(cursorCm.x)) / 2, (toSy(last.y) + toSy(cursorCm.y)) / 2 - 14)
    }

    // Element preview hover
    const isElementPreview = activeTool === 'door' || activeTool === 'window' || activeTool === 'fence' || activeTool === 'column' || activeTool === 'furniture'
    if (isElementPreview) {
      const elType: ElementType = activeTool
      const def = getCatalogItem(elType, selectedVariant)
      const isCol = elType === 'column' || elType === 'furniture'
      const snapWall = isCol ? null : findNearestWall(cursorCm, activeFloor.walls)
      const pos = snapWall ? snapWall.point : cursorCm
      const angle = snapWall ? snapWall.angleDeg : 0
      ctx.save(); ctx.translate(toSx(pos.x), toSy(pos.y)); ctx.rotate((angle * Math.PI) / 180)
      const wPx = def.width * zoom
      ctx.fillStyle = elType === 'door' ? 'rgba(251, 146, 60, 0.7)' : elType === 'window' ? 'rgba(96, 165, 250, 0.7)' : elType === 'fence' ? 'rgba(120, 113, 108, 0.65)' : 'rgba(100, 116, 139, 0.7)'
      if (isCol) { const s = def.width * zoom; ctx.fillRect(-s / 2, -s / 2, s, s) } else ctx.fillRect(-wPx / 2, -7, wPx, 14)
      ctx.restore()
    }
  }, [size, activeFloor.walls, activeFloor.rooms, activeFloor.elements, zoom, pan, dragStart, dragCurrent, activeTool, roomDraft, wallChain, cursorCm, selectedRoomId, selectedWallId, selectedElementId, selectedVariant, theme])

  const handleMouseDown = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    if (e.button === 1 || (e.button === 0 && spaceHeld)) {
      e.preventDefault(); const startX = e.clientX, startY = e.clientY, panX = pan.x, panY = pan.y; setIsPanning(true)
      const onMove = (ev: MouseEvent) => setPan({ x: panX + (ev.clientX - startX), y: panY + (ev.clientY - startY) })
      const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); setIsPanning(false) }
      window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp); return
    }
    if (e.button !== 0) return
    const p = pxToCm(e.clientX, e.clientY)

    if (activeTool === 'select') {
      const hitEl = [...activeFloor.elements].reverse().find((el) => Math.hypot(p.x - el.position.x, p.y - el.position.y) <= Math.max(el.width, el.depth ?? 20) / 2 + 25)
      if (hitEl) { setSelectedElementId(hitEl.id); return }
      const hitRoom = [...activeFloor.rooms].reverse().find((r) => isPointInPolygon(p, r.polygon))
      if (hitRoom) { setSelectedRoomId(hitRoom.id); return }
      let closestWall: { id: string; dist: number } | null = null
      for (const w of activeFloor.walls) { const d = distToSegment(p, w.start, w.end); const tol = Math.max(20, w.thickness / 2 + 12); if (d <= tol && (!closestWall || d < closestWall.dist)) closestWall = { id: w.id, dist: d } }
      if (closestWall) { setSelectedWallId(closestWall.id); return }
      setSelectedRoomId(null); setSelectedWallId(null); setSelectedElementId(null); return
    }
    if (activeTool === 'wall') { setDragStart(p); setDragCurrent(p); return }
    if (activeTool === 'polyline') {
      if (e.detail >= 2) { finishChain(false); return }
      if (wallChain.length >= 3) { const first = wallChain[0]; if (Math.hypot(p.x - first.x, p.y - first.y) <= 30) { finishChain(true); return } }
      setWallChain((prev) => [...prev, p]); return
    }
    if (activeTool === 'room') {
      if (e.detail >= 2) { finishRoom(roomDraft); return }
      if (roomDraft.length >= 3) { const first = roomDraft[0]; if (Math.hypot(p.x - first.x, p.y - first.y) <= 30) { finishRoom(roomDraft); return } }
      setRoomDraft((prev) => [...prev, p]); return
    }
    if (activeTool === 'door' || activeTool === 'window' || activeTool === 'fence' || activeTool === 'column' || activeTool === 'furniture') {
      const elType: ElementType = activeTool
      if (elType === 'column' || elType === 'furniture') { addElement(elType, p, 0, selectedVariant); return }
      const snapWall = findNearestWall(p, activeFloor.walls)
      if (snapWall) addElement(elType, snapWall.point, snapWall.angleDeg, selectedVariant)
      else addElement(elType, p, 0, selectedVariant)   // fallback: pasang di posisi klik
    }
  }

  const handleMouseMove = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    if (isPanning) return
    const p = pxToCm(e.clientX, e.clientY); setCursorCm(p); if (dragStart) setDragCurrent(p)
  }
  const handleMouseUp = () => {
    if (isPanning) return; if (activeTool !== 'wall') return
    if (!dragStart || !dragCurrent) return
    const dist = Math.hypot(dragCurrent.x - dragStart.x, dragCurrent.y - dragStart.y)
    if (dist >= SNAP_CM) addWall(dragStart, dragCurrent)
    setDragStart(null); setDragCurrent(null)
  }
  const cursorClass = isPanning ? 'cursor-grabbing block' : spaceHeld ? 'cursor-grab block'
    : activeTool === 'select' ? 'cursor-default block'
    : activeTool === 'room' ? 'cursor-copy block' : 'cursor-crosshair block'

  return (
    <div className="relative w-full h-full overflow-hidden bg-canvas">
      <canvas ref={canvasRef} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}
        onMouseLeave={() => { if (!isPanning && dragStart) { setDragStart(null); setDragCurrent(null) } }} className={cursorClass} />
      <CatalogPalette />
    </div>
  )
}

