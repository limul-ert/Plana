import { jsPDF } from 'jspdf'
import type { Point2D, Project, Floor } from '../types'
import { detectRoomsFromWalls } from './wallAnalysis'
import { polygonAreaM2 } from './geometry'
import { calculateRABDetail, formatIDR } from './rabEngine'

interface ExportRoom {
  name: string
  polygon: Point2D[]
  area: number
}

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'proyek'

export function exportFloorPNG(project: Project, floor: Floor): boolean {
  const rooms: ExportRoom[] =
    floor.rooms.length > 0
      ? floor.rooms.map((r) => ({ name: r.name, polygon: r.polygon, area: r.area }))
      : detectRoomsFromWalls(floor.walls).map((poly, idx) => ({
          name: `Ruangan ${idx + 1}`,
          polygon: poly,
          area: polygonAreaM2(poly),
        }))

  const points: Point2D[] = []
  floor.walls.forEach((w) => points.push(w.start, w.end))
  rooms.forEach((r) => points.push(...r.polygon))
  if (points.length === 0) return false

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const p of points) {
    minX = Math.min(minX, p.x)
    maxX = Math.max(maxX, p.x)
    minY = Math.min(minY, p.y)
    maxY = Math.max(maxY, p.y)
  }

  const scale = 2
  const pad = 90
  const headerH = 70
  const footerH = 60
  const widthCm = Math.max(100, maxX - minX)
  const heightCm = Math.max(100, maxY - minY)

  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(widthCm * scale + pad * 2)
  canvas.height = Math.ceil(heightCm * scale + pad * 2 + headerH + footerH)
  const ctx = canvas.getContext('2d')
  if (!ctx) return false

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const ox = pad - minX * scale
  const oy = headerH + pad - minY * scale
  const sx = (x: number) => x * scale + ox
  const sy = (y: number) => y * scale + oy

  ctx.fillStyle = '#111827'
  ctx.font = '700 22px system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`${project.name} — Denah Lantai ${floor.level}`, pad, 34)
  ctx.fillStyle = '#6b7280'
  ctx.font = '13px ui-monospace, monospace'
  ctx.fillText(
    `Skala 1 cm = ${scale} px • ${new Date().toLocaleDateString('id-ID')}`,
    pad,
    54
  )

  const startX = Math.floor(minX / 100) * 100
  const startY = Math.floor(minY / 100) * 100
  ctx.strokeStyle = '#e5e7eb'
  ctx.lineWidth = 1
  for (let x = startX; x <= maxX; x += 100) {
    ctx.beginPath()
    ctx.moveTo(sx(x), sy(minY) - 20)
    ctx.lineTo(sx(x), sy(maxY) + 20)
    ctx.stroke()
  }
  for (let y = startY; y <= maxY; y += 100) {
    ctx.beginPath()
    ctx.moveTo(sx(minX) - 20, sy(y))
    ctx.lineTo(sx(maxX) + 20, sy(y))
    ctx.stroke()
  }

  for (const room of rooms) {
    if (room.polygon.length < 3) continue
    ctx.beginPath()
    room.polygon.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(sx(pt.x), sy(pt.y))
      else ctx.lineTo(sx(pt.x), sy(pt.y))
    })
    ctx.closePath()
    ctx.fillStyle = 'rgba(15, 92, 77, 0.12)'
    ctx.fill()
    ctx.strokeStyle = '#0f5c4d'
    ctx.lineWidth = 1.5
    ctx.stroke()

    const cx = room.polygon.reduce((s, p) => s + p.x, 0) / room.polygon.length
    const cy = room.polygon.reduce((s, p) => s + p.y, 0) / room.polygon.length
    ctx.fillStyle = '#111827'
    ctx.font = '600 13px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(room.name, sx(cx), sy(cy) - 8)
    ctx.fillStyle = '#4b5563'
    ctx.font = '12px ui-monospace, monospace'
    ctx.fillText(`${room.area.toFixed(2)} m²`, sx(cx), sy(cy) + 10)
  }

  for (const w of floor.walls) {
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = Math.max(2, w.thickness * scale)
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(sx(w.start.x), sy(w.start.y))
    ctx.lineTo(sx(w.end.x), sy(w.end.y))
    ctx.stroke()
  }

  const barPx = 500 * scale
  const bx = pad
  const by = canvas.height - 28
  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(bx, by)
  ctx.lineTo(bx + barPx, by)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(bx, by - 6)
  ctx.lineTo(bx, by + 6)
  ctx.moveTo(bx + barPx, by - 6)
  ctx.lineTo(bx + barPx, by + 6)
  ctx.stroke()
  ctx.fillStyle = '#111827'
  ctx.font = '12px ui-monospace, monospace'
  ctx.textAlign = 'left'
  ctx.fillText('5 m', bx + barPx + 10, by + 4)

  const filename = `denah-${slug(project.name)}-lt${floor.level}.png`
  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }, 'image/png')

  return true
}

export function exportRABPDF(
  project: Project,
  getBasePrice: (id: string) => number
): void {
  const detail = calculateRABDetail(project, getBasePrice)
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageW = 210
  const margin = 14
  let y = 18

  const ensure = (need: number) => {
    if (y + need > 282) {
      doc.addPage()
      y = 18
    }
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text('PLANA — Rencana Anggaran Biaya', margin, y)
  y += 7
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`Proyek: ${project.name}`, margin, y)
  doc.text(new Date().toLocaleDateString('id-ID'), pageW - margin, y, {
    align: 'right',
  })
  y += 5
  doc.setFontSize(8.5)
  doc.setTextColor(90)
  doc.text(
    `Kota: ${project.settings.city} • Kualitas: ${project.settings.quality} • Luas: ${detail.areaM2.toFixed(2)} m² • Panjang dinding: ${detail.wallLengthM.toFixed(2)} m`,
    margin,
    y
  )
  doc.setTextColor(0)
  y += 4
  doc.setDrawColor(190)
  doc.line(margin, y, pageW - margin, y)
  y += 7

  for (const cat of detail.result.breakdown) {
    ensure(14)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.text(cat.category, margin, y)
    doc.text(formatIDR(cat.subtotal), pageW - margin, y, { align: 'right' })
    y += 4.5
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    for (const item of cat.items) {
      ensure(5)
      const name =
        item.name.length > 44 ? `${item.name.slice(0, 41)}...` : item.name
      doc.text(name, margin + 2, y)
      doc.text(
        `${item.quantity} ${item.unit} × ${formatIDR(item.unitPrice)}`,
        145,
        y,
        { align: 'right' }
      )
      doc.text(formatIDR(item.total), pageW - margin, y, { align: 'right' })
      y += 4
    }
    y += 2.5
  }

  ensure(34)
  doc.setDrawColor(190)
  doc.line(margin, y, pageW - margin, y)
  y += 6
  doc.setFontSize(9)
  doc.text('Total Material + Upah', margin, y)
  doc.text(formatIDR(detail.result.total), pageW - margin, y, {
    align: 'right',
  })
  y += 5
  doc.text('Kontingensi (7%)', margin, y)
  doc.text(formatIDR(detail.result.contingency), pageW - margin, y, {
    align: 'right',
  })
  y += 7
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('GRAND TOTAL', margin, y)
  doc.text(formatIDR(detail.result.grandTotal), pageW - margin, y, {
    align: 'right',
  })
  y += 5.5
  if (detail.areaM2 > 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(90)
    doc.text(
      `Estimasi per m²: ${formatIDR(
        Math.round(detail.result.grandTotal / detail.areaM2)
      )}`,
      pageW - margin,
      y,
      { align: 'right' }
    )
  }

  doc.save(`RAB-${slug(project.name)}.pdf`)
}
