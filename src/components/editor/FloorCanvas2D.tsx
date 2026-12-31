import { useEffect, useRef, useState } from 'react'
import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'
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

  const activeTool = useUIStore((s) => s.activeTool)
  const zoom = useUIStore((s) => s.zoom)
  const setCursorCm = useUIStore((s) => s.setCursorCm)

  const activeFloor =
    project.floors.find((f) => f.level === activeFloorLevel) ?? project.floors[0]

  const [dragStart, setDragStart] = useState<Point2D | null>(null)
  const [dragCurrent, setDragCurrent] = useState<Point2D | null>(null)

  useEffect(() => {
    const el = canvasRef.current?.parentElement
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      setSize({ width: Math.max(300, Math.floor(width)), height: Math.max(300, Math.floor(height)) })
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

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    canvas.width = size.width * dpr
    canvas.height = size.height * dpr
    canvas.style.width = `${size.width}px`
    canvas.style.height = `${size.height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, size.width, size.height)

    const stepPx = GRID_CM * zoom
    ctx.lineWidth = 1
    for (let x = 0; x < size.width; x += stepPx) {
      const isMajor = Math.round(x / zoom) % 100 === 0
      ctx.strokeStyle = isMajor ? '#1e293b' : '#172033'
      ctx.beginPath()
      ctx.moveTo(x + 0.5, 0)
      ctx.lineTo(x + 0.5, size.height)
      ctx.stroke()
    }
    for (let y = 0; y < size.height; y += stepPx) {
      const isMajor = Math.round(y / zoom) % 100 === 0
      ctx.strokeStyle = isMajor ? '#1e293b' : '#172033'
      ctx.beginPath()
      ctx.moveTo(0, y + 0.5)
      ctx.lineTo(size.width, y + 0.5)
      ctx.stroke()
    }

    for (const w of activeFloor.walls) {
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = Math.max(2, w.thickness * zoom)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(w.start.x * zoom, w.start.y * zoom)
      ctx.lineTo(w.end.x * zoom, w.end.y * zoom)
      ctx.stroke()
    }

    if (dragStart && dragCurrent) {
      ctx.strokeStyle = '#60a5fa'
      ctx.lineWidth = Math.max(2, 15 * zoom)
      ctx.lineCap = 'round'
      ctx.setLineDash([6, 6])
      ctx.beginPath()
      ctx.moveTo(dragStart.x * zoom, dragStart.y * zoom)
      ctx.lineTo(dragCurrent.x * zoom, dragCurrent.y * zoom)
      ctx.stroke()
      ctx.setLineDash([])
    }
  }, [size, activeFloor.walls, zoom, dragStart, dragCurrent])

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTool !== 'wall') return
    const p = pxToCm(e.clientX, e.clientY)
    setDragStart(p)
    setDragCurrent(p)
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const p = pxToCm(e.clientX, e.clientY)
    setCursorCm(p)
    if (dragStart) setDragCurrent(p)
  }

  const handleMouseUp = () => {
    if (!dragStart || !dragCurrent) return
    const dist = Math.hypot(dragCurrent.x - dragStart.x, dragCurrent.y - dragStart.y)
    if (dist >= SNAP_CM) addWall(dragStart, dragCurrent)
    setDragStart(null)
    setDragCurrent(null)
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-900">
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
        className={activeTool === 'wall' ? 'cursor-crosshair block' : 'cursor-default block'}
      />
    </div>
  )
}
