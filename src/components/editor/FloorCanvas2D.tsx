import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'
import { isPointInPolygon } from '../../engine/geometry'
import type { Point2D } from '../../types'

const GRID_CM = 50
const SNAP_CM = 10
const snap = (value: number) => Math.round(value / SNAP_CM) * SNAP_CM

export default function FloorCanvas2D() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ width: 800, height: 600 })

  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const addWall = useProjectStore((s) => s.addWall)
  const addRoom = useProjectStore((s) => s.addRoom)

  const activeTool = useUIStore((s) => s.activeTool)
  const theme = useUIStore((s) => s.theme)
  const zoom = useUIStore((s) => s.zoom)
  const cursorCm = useUIStore((s) => s.cursorCm)
  const setCursorCm = useUIStore((s) => s.setCursorCm)
  const selectedRoomId = useUIStore((s) => s.selectedRoomId)
  const setSelectedRoomId = useUIStore((s) => s.setSelectedRoomId)

  const activeFloor =
    project.floors.find((f) => f.level === activeFloorLevel) ?? project.floors[0]

  const [dragStart, setDragStart] = useState<Point2D | null>(null)
  const [dragCurrent, setDragCurrent] = useState<Point2D | null>(null)
  const [roomDraft, setRoomDraft] = useState<Point2D[]>([])

  useEffect(() => {
    if (activeTool !== 'room') setRoomDraft([])
  }, [activeTool])

  useEffect(() => {
    const el = canvasRef.current?.parentElement
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      setSize({
        width: Math.max(300, Math.floor(width)),
        height: Math.max(300, Math.floor(height)),
      })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const pxToCm = (clientX: number, clientY: number): Point2D => {
    const rect = canvasRef.current!.getBoundingClientRect()
    const x = (clientX - rect.left) / zoom
    const y = (clientY - rect.top) / zoom
    return { x: snap(x), y: snap(y) }
  }

  const finishRoom = (pts: Point2D[]) => {
    const cleaned: Point2D[] = []
    for (const pt of pts) {
      const prev = cleaned[cleaned.length - 1]
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 1) {
        cleaned.push(pt)
      }
    }
    if (cleaned.length >= 3) addRoom(cleaned)
    setRoomDraft([])
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const isLight = theme === 'light'
    const dpr = window.devicePixelRatio || 1
    canvas.width = size.width * dpr
    canvas.height = size.height * dpr
    canvas.style.width = `${size.width}px`
    canvas.style.height = `${size.height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    ctx.fillStyle = isLight ? '#f6f5f1' : '#101113'
    ctx.fillRect(0, 0, size.width, size.height)

    const stepPx = GRID_CM * zoom
    ctx.lineWidth = 1
    for (let x = 0; x < size.width; x += stepPx) {
      const isMajor = Math.round(x / zoom) % 100 === 0
      ctx.strokeStyle = isLight
        ? isMajor
          ? '#dedbd2'
          : '#ebe8e0'
        : isMajor
          ? '#27282c'
          : '#18191c'
      ctx.beginPath()
      ctx.moveTo(x + 0.5, 0)
      ctx.lineTo(x + 0.5, size.height)
      ctx.stroke()
    }
    for (let y = 0; y < size.height; y += stepPx) {
      const isMajor = Math.round(y / zoom) % 100 === 0
      ctx.strokeStyle = isLight
        ? isMajor
          ? '#dedbd2'
          : '#ebe8e0'
        : isMajor
          ? '#27282c'
          : '#18191c'
      ctx.beginPath()
      ctx.moveTo(0, y + 0.5)
      ctx.lineTo(size.width, y + 0.5)
      ctx.stroke()
    }

    for (const room of activeFloor.rooms) {
      if (room.polygon.length < 3) continue
      const isSelected = room.id === selectedRoomId

      ctx.beginPath()
      room.polygon.forEach((pt, idx) => {
        const px = pt.x * zoom
        const py = pt.y * zoom
        if (idx === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      })
      ctx.closePath()
      ctx.fillStyle = isLight
        ? isSelected
          ? 'rgba(15, 92, 77, 0.18)'
          : 'rgba(15, 92, 77, 0.08)'
        : isSelected
          ? 'rgba(59, 130, 246, 0.24)'
          : 'rgba(59, 130, 246, 0.10)'
      ctx.fill()
      ctx.strokeStyle = isLight
        ? isSelected
          ? '#0f5c4d'
          : '#4b8c7d'
        : isSelected
          ? '#60a5fa'
          : '#3b82f6'
      ctx.lineWidth = isSelected ? 2 : 1.5
      ctx.stroke()

      const cx =
        room.polygon.reduce((sum, p) => sum + p.x, 0) / room.polygon.length
      const cy =
        room.polygon.reduce((sum, p) => sum + p.y, 0) / room.polygon.length

      ctx.fillStyle = isLight ? '#18181b' : '#e4e4e7'
      ctx.font = '600 11px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(room.name, cx * zoom, cy * zoom - 6)
      ctx.fillStyle = isLight ? '#52525b' : '#a1a1aa'
      ctx.font = '11px ui-monospace, monospace'
      ctx.fillText(`${room.area} m²`, cx * zoom, cy * zoom + 10)
    }

    for (const w of activeFloor.walls) {
      ctx.strokeStyle = isLight ? '#18181b' : '#f1f0ec'
      ctx.lineWidth = Math.max(2, w.thickness * zoom)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(w.start.x * zoom, w.start.y * zoom)
      ctx.lineTo(w.end.x * zoom, w.end.y * zoom)
      ctx.stroke()
    }

    if (dragStart && dragCurrent) {
      ctx.strokeStyle = isLight ? '#0f5c4d' : '#60a5fa'
      ctx.lineWidth = Math.max(2, 15 * zoom)
      ctx.lineCap = 'round'
      ctx.setLineDash([6, 6])
      ctx.beginPath()
      ctx.moveTo(dragStart.x * zoom, dragStart.y * zoom)
      ctx.lineTo(dragCurrent.x * zoom, dragCurrent.y * zoom)
      ctx.stroke()
      ctx.setLineDash([])
    }

    if (activeTool === 'room' && roomDraft.length > 0) {
      ctx.strokeStyle = isLight ? '#0f5c4d' : '#38bdf8'
      ctx.lineWidth = 1.5
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      roomDraft.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x * zoom, pt.y * zoom)
        else ctx.lineTo(pt.x * zoom, pt.y * zoom)
      })
      ctx.lineTo(cursorCm.x * zoom, cursorCm.y * zoom)
      ctx.stroke()
      ctx.setLineDash([])

      roomDraft.forEach((pt, idx) => {
        ctx.beginPath()
        ctx.arc(pt.x * zoom, pt.y * zoom, idx === 0 ? 5 : 3, 0, Math.PI * 2)
        ctx.fillStyle = idx === 0 ? (isLight ? '#0f5c4d' : '#38bdf8') : '#94a3b8'
        ctx.fill()
      })
    }
  }, [
    size,
    activeFloor.walls,
    activeFloor.rooms,
    zoom,
    dragStart,
    dragCurrent,
    activeTool,
    roomDraft,
    cursorCm,
    selectedRoomId,
    theme,
  ])

  const handleMouseDown = (e: MouseEvent<HTMLCanvasElement>) => {
    const p = pxToCm(e.clientX, e.clientY)

    if (activeTool === 'select') {
      const hit = [...activeFloor.rooms]
        .reverse()
        .find((r) => isPointInPolygon(p, r.polygon))
      setSelectedRoomId(hit ? hit.id : null)
      return
    }

    if (activeTool === 'wall') {
      setDragStart(p)
      setDragCurrent(p)
      return
    }

    if (activeTool === 'room') {
      if (e.detail >= 2) {
        finishRoom(roomDraft)
        return
      }
      if (roomDraft.length >= 3) {
        const first = roomDraft[0]
        if (Math.hypot(p.x - first.x, p.y - first.y) <= 30) {
          finishRoom(roomDraft)
          return
        }
      }
      setRoomDraft((prev) => [...prev, p])
    }
  }

  const handleMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
    const p = pxToCm(e.clientX, e.clientY)
    setCursorCm(p)
    if (dragStart) setDragCurrent(p)
  }

  const handleMouseUp = () => {
    if (activeTool !== 'wall') return
    if (!dragStart || !dragCurrent) return
    const dist = Math.hypot(dragCurrent.x - dragStart.x, dragCurrent.y - dragStart.y)
    if (dist >= SNAP_CM) addWall(dragStart, dragCurrent)
    setDragStart(null)
    setDragCurrent(null)
  }

  const cursorClass =
    activeTool === 'select'
      ? 'cursor-default block'
      : activeTool === 'wall'
        ? 'cursor-crosshair block'
        : 'cursor-copy block'

  return (
    <div className="relative w-full h-full overflow-hidden bg-canvas">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          if (dragStart) {
            setDragStart(null)
            setDragCurrent(null)
          }
        }}
        className={cursorClass}
      />
    </div>
  )
}
