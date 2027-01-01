import { useMemo, useRef, useEffect, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Grid, OrbitControls, PointerLockControls, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'
import type { Element, Floor, Room, Wall, WallFinish } from '../../types'

const texCache: Record<string, THREE.CanvasTexture> = {}
function canvasTex(key: string, draw: (ctx: CanvasRenderingContext2D, s: number) => void, rx = 1, ry = 1) {
  if (texCache[key]) return texCache[key]
  const c = document.createElement('canvas')
  c.width = 256; c.height = 256
  const ctx = c.getContext('2d')!
  draw(ctx, 256)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry); t.anisotropy = 4
  texCache[key] = t
  return t
}
const getBrickTex = () => canvasTex('brick', (ctx, s) => {
  ctx.fillStyle = '#d8cfc2'; ctx.fillRect(0, 0, s, s)
  const bh = 32, bw = 64
  for (let row = 0; row * bh < s; row++) {
    const off = (row % 2) * (bw / 2)
    for (let x = -bw; x < s + bw; x += bw) {
      const v = 140 + ((row * 7 + x * 3) % 35)
      ctx.fillStyle = `rgb(${v}, ${Math.floor(v * 0.5)}, ${Math.floor(v * 0.32)})`
      ctx.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4)
    }
  }
}, 3, 2)
const getPanelTex = () => canvasTex('panel', (ctx, s) => {
  ctx.fillStyle = '#9ca3af'; ctx.fillRect(0, 0, s, s)
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2
  for (let y = 0; y < s; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke() }
  for (let x = 0; x < s; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke() }
}, 2, 2)
const getFloorTex = () => canvasTex('floor', (ctx, s) => {
  ctx.fillStyle = '#e7e2d8'; ctx.fillRect(0, 0, s, s)
  ctx.strokeStyle = '#c9c2b4'; ctx.lineWidth = 3
  for (let i = 0; i <= s; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, s); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(s, i); ctx.stroke()
  }
}, 4, 4)
const getRoofTex = () => canvasTex('roof', (ctx, s) => {
  ctx.fillStyle = '#7a2e12'; ctx.fillRect(0, 0, s, s)
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3
  for (let x = 0; x < s; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke() }
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1
  for (let x = 8; x < s; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke() }
}, 6, 3)

function WallMesh({ wall, yOffset, isActive, isLight, finish }: { wall: Wall; yOffset: number; isActive: boolean; isLight: boolean; finish: WallFinish }) {
  const dx = (wall.end.x - wall.start.x) / 100, dz = (wall.end.y - wall.start.y) / 100
  const length = Math.hypot(dx, dz)
  if (length < 0.01) return null
  const height = wall.height / 100
  const thickness = Math.max(0.08, wall.thickness / 100)
  const midX = (wall.start.x + wall.end.x) / 200, midZ = (wall.start.y + wall.end.y) / 200
  const angle = Math.atan2(-dz, dx)
  const map = finish === 'brick' ? getBrickTex() : finish === 'panel' ? getPanelTex() : undefined
  const baseColor = finish === 'paint' ? (isLight ? '#f3efe6' : '#cbd5e1') : '#ffffff'
  return (
    <mesh position={[midX, yOffset + height / 2, midZ]} rotation={[0, angle, 0]} castShadow receiveShadow>
      <boxGeometry args={[length + thickness * 0.5, height, thickness]} />
      <meshStandardMaterial
        color={isActive ? baseColor : (isLight ? '#d6d3cb' : '#64748b')}
        map={map}
        roughness={finish === 'paint' ? 0.9 : 0.75}
        metalness={0.02}
        transparent={!isActive}
        opacity={isActive ? 1 : 0.45}
      />
    </mesh>
  )
}

function ElementMesh({ el, yOffset, isLight }: { el: Element; yOffset: number; isLight: boolean }) {
  const cx = el.position.x / 100, cz = el.position.y / 100
  const w = el.width / 100, h = (el.height ?? 200) / 100
  const d = Math.max(0.2, (el.depth ?? 15) / 100)
  const angle = (-(el.rotation ?? 0) * Math.PI) / 180
  const gp = { position: [cx, yOffset, cz] as [number, number, number], rotation: [0, angle, 0] as [number, number, number] }

  if (el.type === 'door') {
    const v = el.variant ?? 'panel'
    const wood = isLight ? '#7c4a21' : '#9a5b24'
    const panelColor = v === 'sliding' ? '#93c5fd' : v === 'garage' ? '#64748b' : wood
    const transp = v === 'sliding'
    return (
      <group {...gp}>
        <mesh position={[-w / 2 - 0.04, h / 2, 0]} castShadow><boxGeometry args={[0.08, h + 0.08, d]} /><meshStandardMaterial color={isLight ? '#e7e5e4' : '#334155'} roughness={0.7} /></mesh>
        <mesh position={[w / 2 + 0.04, h / 2, 0]} castShadow><boxGeometry args={[0.08, h + 0.08, d]} /><meshStandardMaterial color={isLight ? '#e7e5e4' : '#334155'} roughness={0.7} /></mesh>
        <mesh position={[0, h + 0.04, 0]} castShadow><boxGeometry args={[w + 0.16, 0.08, d]} /><meshStandardMaterial color={isLight ? '#e7e5e4' : '#334155'} roughness={0.7} /></mesh>
        <mesh position={[0, h / 2, 0]} castShadow>
          <boxGeometry args={[w, h, d * 0.5]} />
          <meshStandardMaterial color={panelColor} transparent={transp} opacity={transp ? 0.55 : 1} roughness={v === 'sliding' ? 0.1 : 0.6} metalness={v === 'sliding' ? 0.3 : 0.05} />
        </mesh>
        {v === 'double' && <mesh position={[0, h / 2, 0.06]}><boxGeometry args={[0.04, h, 0.08]} /><meshStandardMaterial color="#3f2a1d" /></mesh>}
        {v === 'garage' && Array.from({ length: 4 }).map((_, i) => (
          <mesh key={i} position={[0, (h * (i + 1)) / 5, d * 0.26]}><boxGeometry args={[w, 0.03, 0.02]} /><meshStandardMaterial color="#475569" /></mesh>
        ))}
        {v !== 'sliding' && v !== 'garage' && (
          <mesh position={[w / 2 - 0.12, h * 0.45, d * 0.3]} castShadow>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
          </mesh>
        )}
      </group>
    )
  }

  if (el.type === 'window') {
    const v = el.variant ?? 'casement'
    const mull = v === 'fixed_large' ? 2 : v === 'small' ? 0 : 1
    const y0 = 0.9
    return (
      <group {...gp}>
        <mesh position={[0, y0 + h / 2, 0]} castShadow>
          <boxGeometry args={[w + 0.12, h + 0.12, d * 0.5]} />
          <meshStandardMaterial color={isLight ? '#e2e8f0' : '#475569'} roughness={0.6} />
        </mesh>
        <mesh position={[0, y0 + h / 2, 0]}>
          <boxGeometry args={[w, h, 0.04]} />
          <meshStandardMaterial color="#a5d8ff" transparent opacity={0.45} roughness={0.05} metalness={0.5} />
        </mesh>
        {Array.from({ length: mull }).map((_, i) => (
          <mesh key={i} position={[-w / 2 + (w * (i + 1)) / (mull + 1), y0 + h / 2, 0]}>
            <boxGeometry args={[0.05, h, d * 0.55]} />
            <meshStandardMaterial color={isLight ? '#cbd5e1' : '#64748b'} />
          </mesh>
        ))}
        <mesh position={[0, y0 - 0.04, 0]} castShadow>
          <boxGeometry args={[w + 0.24, 0.08, d * 0.9]} />
          <meshStandardMaterial color={isLight ? '#d6d3d1' : '#475569'} roughness={0.7} />
        </mesh>
      </group>
    )
  }

  if (el.type === 'fence') {
    const isIron = el.variant === 'iron'
    const fenceD = el.variant === 'brick' ? 0.16 : 0.12
    const post = isLight ? '#cbd5e1' : '#475569'
    return (
      <group {...gp}>
        {isIron ? (
          <>
            <mesh position={[0, h - 0.08, 0]} castShadow><boxGeometry args={[w, 0.06, 0.06]} /><meshStandardMaterial color="#111827" metalness={0.75} roughness={0.28} /></mesh>
            <mesh position={[0, 0.12, 0]} castShadow><boxGeometry args={[w, 0.06, 0.06]} /><meshStandardMaterial color="#111827" metalness={0.75} roughness={0.28} /></mesh>
            {Array.from({ length: 9 }).map((_, i) => {
              const x = -w / 2 + 0.04 + (i * (w - 0.08)) / 8
              return <mesh key={i} position={[x, h / 2, 0]} castShadow><boxGeometry args={[0.03, h, 0.03]} /><meshStandardMaterial color="#111827" metalness={0.75} roughness={0.28} /></mesh>
            })}
          </>
        ) : (
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, fenceD]} />
            <meshStandardMaterial color={el.variant === 'brick' ? '#b45309' : '#9ca3af'} map={el.variant === 'brick' ? getBrickTex() : undefined} roughness={0.9} />
          </mesh>
        )}
        {[-w / 2, w / 2].map((x, i) => (
          <mesh key={i} position={[x, h / 2, 0]} castShadow>
            <boxGeometry args={[0.12, h + 0.06, fenceD + 0.04]} />
            <meshStandardMaterial color={post} roughness={0.8} />
          </mesh>
        ))}
      </group>
    )
  }

  if (el.type === 'furniture') {
    const v = el.variant ?? 'sofa'
    const fd = (el.depth ?? 60) / 100
    const wood = isLight ? '#8a5a2b' : '#a06a33'
    const cWood = { color: wood, roughness: 0.75, metalness: 0.05 }

    if (v === 'sofa') {
      return (
        <group {...gp}>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow><boxGeometry args={[w, 0.44, fd]} /><meshStandardMaterial color="#6b7280" roughness={0.95} /></mesh>
          <mesh position={[0, 0.62, -fd / 2 + 0.12]} castShadow><boxGeometry args={[w, 0.5, 0.24]} /><meshStandardMaterial color="#5b6270" roughness={0.95} /></mesh>
          <mesh position={[-w / 2 + 0.1, 0.42, 0]} castShadow><boxGeometry args={[0.2, 0.5, fd]} /><meshStandardMaterial color="#5b6270" roughness={0.95} /></mesh>
          <mesh position={[w / 2 - 0.1, 0.42, 0]} castShadow><boxGeometry args={[0.2, 0.5, fd]} /><meshStandardMaterial color="#5b6270" roughness={0.95} /></mesh>
          {[-0.28, 0, 0.28].map((o, i) => (
            <mesh key={i} position={[o * w * 0.9, 0.48, 0.02]} castShadow>
              <boxGeometry args={[w / 3 - 0.06, 0.12, fd - 0.3]} />
              <meshStandardMaterial color="#7a8290" roughness={0.95} />
            </mesh>
          ))}
        </group>
      )
    }
    if (v === 'bed') {
      return (
        <group {...gp}>
          <mesh position={[0, 0.15, 0]} castShadow receiveShadow><boxGeometry args={[w, 0.3, fd]} /><meshStandardMaterial {...cWood} /></mesh>
          <mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[w - 0.06, 0.22, fd - 0.06]} /><meshStandardMaterial color="#f1f5f9" roughness={0.9} /></mesh>
          <mesh position={[0, 0.56, -fd / 2 + 0.25]} castShadow><boxGeometry args={[w - 0.25, 0.12, 0.35]} /><meshStandardMaterial color="#ffffff" roughness={0.9} /></mesh>
          <mesh position={[0, 0.56, fd * 0.12]} castShadow><boxGeometry args={[w - 0.05, 0.08, fd * 0.55]} /><meshStandardMaterial color="#64748b" roughness={0.95} /></mesh>
        </group>
      )
    }
    if (v === 'table' || v === 'dining') {
      const topThick = 0.05
      return (
        <group {...gp}>
          <mesh position={[0, h - topThick / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, topThick, fd]} /><meshStandardMaterial {...cWood} /></mesh>
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <mesh key={i} position={[sx * (w / 2 - 0.08), (h - topThick) / 2, sz * (fd / 2 - 0.08)]} castShadow>
              <boxGeometry args={[0.07, h - topThick, 0.07]} />
              <meshStandardMaterial color={isLight ? '#6b4423' : '#8a5a2b'} roughness={0.8} />
            </mesh>
          ))}
        </group>
      )
    }
    if (v === 'wardrobe') {
      return (
        <group {...gp}>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, fd]} /><meshStandardMaterial color={isLight ? '#78350f' : '#92400e'} roughness={0.7} /></mesh>
          {[-w / 4, w / 4].map((x, i) => (
            <mesh key={i} position={[x, h / 2, fd / 2 + 0.012]} castShadow>
              <boxGeometry args={[w / 2 - 0.03, h - 0.08, 0.03]} />
              <meshStandardMaterial color={isLight ? '#9a5b24' : '#b45309'} roughness={0.55} />
            </mesh>
          ))}
          {[-0.06, 0.06].map((x, i) => (
            <mesh key={i} position={[x, h / 2, fd / 2 + 0.05]}>
              <boxGeometry args={[0.025, 0.22, 0.03]} />
              <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
      )
    }
    if (v === 'fridge') {
      return (
        <group {...gp}>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, fd]} /><meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.35} /></mesh>
          <mesh position={[0, h * 0.62, fd / 2 + 0.012]}><boxGeometry args={[w - 0.04, 0.02, 0.02]} /><meshStandardMaterial color="#64748b" /></mesh>
          <mesh position={[-w / 2 + 0.08, h * 0.72, fd / 2 + 0.04]}><boxGeometry args={[0.03, 0.3, 0.04]} /><meshStandardMaterial color="#475569" metalness={0.7} /></mesh>
          <mesh position={[-w / 2 + 0.08, h * 0.3, fd / 2 + 0.04]}><boxGeometry args={[0.03, 0.3, 0.04]} /><meshStandardMaterial color="#475569" metalness={0.7} /></mesh>
        </group>
      )
    }
    if (v === 'stove') {
      return (
        <group {...gp}>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, fd]} /><meshStandardMaterial color="#374151" roughness={0.5} metalness={0.35} /></mesh>
          {[-w / 4, w / 4].map((x, i) => (
            <mesh key={i} position={[x, h + 0.006, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.09, 0.012, 20]} />
              <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.6} />
            </mesh>
          ))}
          {[-w / 3, 0, w / 3].map((x, i) => (
            <mesh key={i} position={[x, h * 0.7, fd / 2 + 0.01]}>
              <cylinderGeometry args={[0.025, 0.025, 0.02, 12]} rotation={[Math.PI / 2, 0, 0]} />
              <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
        </group>
      )
    }
    if (v === 'tv') {
      return (
        <group {...gp}>
          <mesh position={[0, 0.03, 0]} castShadow><boxGeometry args={[w * 0.8, 0.06, fd * 0.7]} /><meshStandardMaterial color="#111827" roughness={0.6} /></mesh>
          <mesh position={[0, 0.06 + h / 2, 0]} castShadow><boxGeometry args={[w, h, 0.05]} /><meshStandardMaterial color="#111827" roughness={0.4} /></mesh>
          <mesh position={[0, 0.06 + h / 2, 0.03]}><boxGeometry args={[w - 0.08, h - 0.08, 0.01]} /><meshStandardMaterial color="#1e293b" emissive="#0f172a" emissiveIntensity={0.6} roughness={0.15} metalness={0.2} /></mesh>
        </group>
      )
    }
    if (v === 'toilet') {
      return (
        <group {...gp}>
          <mesh position={[0, 0.35, -fd / 2 + 0.14]} castShadow><boxGeometry args={[w, 0.7, 0.2]} /><meshStandardMaterial color="#f8fafc" roughness={0.35} /></mesh>
          <mesh position={[0, 0.2, 0.05]} castShadow><cylinderGeometry args={[w / 2, w / 2 * 0.8, 0.4, 24]} /><meshStandardMaterial color="#f8fafc" roughness={0.3} /></mesh>
          <mesh position={[0, 0.42, 0.05]} castShadow><cylinderGeometry args={[w / 2 + 0.03, w / 2 + 0.03, 0.05, 24]} /><meshStandardMaterial color="#e2e8f0" roughness={0.3} /></mesh>
        </group>
      )
    }
    return (
      <group {...gp}>
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, fd]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.75} />
        </mesh>
      </group>
    )
  }

  return (
    <mesh position={[cx, yOffset + h / 2, cz]} rotation={[0, angle, 0]} castShadow receiveShadow>
      {el.variant === 'round' ? <cylinderGeometry args={[w / 2, w / 2, h, 24]} /> : <boxGeometry args={[w, h, d]} />}
      <meshStandardMaterial color={isLight ? '#94a3b8' : '#cbd5e1'} roughness={0.8} />
    </mesh>
  )
}

function RoomSlab({ room, yOffset, isActive, isLight }: { room: Room; yOffset: number; isActive: boolean; isLight: boolean }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    room.polygon.forEach((pt, idx) => { const x = pt.x / 100, y = -pt.y / 100; if (idx === 0) shape.moveTo(x, y); else shape.lineTo(x, y) })
    shape.closePath()
    return new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false })
  }, [room.polygon])
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, yOffset - 0.06, 0]} receiveShadow>
      <meshStandardMaterial
        color={isLight ? '#ffffff' : '#94a3b8'}
        map={getFloorTex()}
        transparent
        opacity={isActive ? 0.95 : 0.55}
        roughness={0.8}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function RoofMesh({ room, y, isLight }: { room: Room; y: number; isLight: boolean }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    room.polygon.forEach((pt, idx) => { const x = pt.x / 100, y2 = -pt.y / 100; if (idx === 0) shape.moveTo(x, y2); else shape.lineTo(x, y2) })
    shape.closePath()
    return new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false })
  }, [room.polygon])
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} castShadow receiveShadow>
      <meshStandardMaterial color={isLight ? '#ffffff' : '#cbd5e1'} map={getRoofTex()} roughness={0.9} />
    </mesh>
  )
}

function FloorGroup({ floor, isActive, isLight, finish }: { floor: Floor; isActive: boolean; isLight: boolean; finish: WallFinish }) {
  const yOffset = floor.level * (floor.height / 100)
  return (
    <group>
      {floor.rooms.filter((r) => r.polygon.length >= 3).map((room) => (
        <RoomSlab key={room.id} room={room} yOffset={yOffset} isActive={isActive} isLight={isLight} />
      ))}
      {floor.walls.map((wall) => (
        <WallMesh key={wall.id} wall={wall} yOffset={yOffset} isActive={isActive} isLight={isLight} finish={finish} />
      ))}
      {floor.elements.map((el) => (
        <ElementMesh key={el.id} el={el} yOffset={yOffset} isLight={isLight} />
      ))}
    </group>
  )
}

function WalkRig({ active, centerX, centerZ }: { active: boolean; centerX: number; centerZ: number }) {
  const { camera } = useThree()
  const keys = useRef<Record<string, boolean>>({})
  useEffect(() => {
    if (active) { camera.position.set(centerX, 1.65, centerZ); camera.lookAt(centerX + 1, 1.65, centerZ) }
  }, [active, camera, centerX, centerZ])
  useEffect(() => {
    const down = (e: KeyboardEvent) => { keys.current[e.code] = true }
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])
  useFrame((_, delta) => {
    if (!active) return
    const speed = 3.2 * Math.min(delta, 0.05)
    const forward = new THREE.Vector3(); camera.getWorldDirection(forward); forward.y = 0
    if (forward.lengthSq() < 0.0001) forward.set(0, 0, -1)
    forward.normalize()
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize()
    const move = new THREE.Vector3()
    if (keys.current['KeyW'] || keys.current['ArrowUp']) move.add(forward)
    if (keys.current['KeyS'] || keys.current['ArrowDown']) move.sub(forward)
    if (keys.current['KeyD'] || keys.current['ArrowRight']) move.add(right)
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) move.sub(right)
    if (move.lengthSq() > 0) { move.normalize(); camera.position.addScaledVector(move, speed); camera.position.y = 1.65 }
  })
  return null
}

export default function FloorViewer3D() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
  const theme = useUIStore((s) => s.theme)
  const isLight = theme === 'light'
  const bgColor = isLight ? '#ebe8e0' : '#101113'
  const finish = project.settings.wallFinish
  const [walkMode, setWalkMode] = useState(false)
  const [showRoof, setShowRoof] = useState(true)

  const bounds = useMemo(() => {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, hasData = false, maxHeight = 3
    for (const floor of project.floors) {
      maxHeight = Math.max(maxHeight, floor.level * (floor.height / 100) + floor.height / 100)
      for (const w of floor.walls) { hasData = true; minX = Math.min(minX, w.start.x, w.end.x); maxX = Math.max(maxX, w.start.x, w.end.x); minY = Math.min(minY, w.start.y, w.end.y); maxY = Math.max(maxY, w.start.y, w.end.y) }
      for (const r of floor.rooms) { for (const pt of r.polygon) { hasData = true; minX = Math.min(minX, pt.x); maxX = Math.max(maxX, pt.x); minY = Math.min(minY, pt.y); maxY = Math.max(maxY, pt.y) } }
      for (const el of floor.elements) { hasData = true; minX = Math.min(minX, el.position.x); maxX = Math.max(maxX, el.position.x); minY = Math.min(minY, el.position.y); maxY = Math.max(maxY, el.position.y) }
    }
    const camY = Math.max(7.5, maxHeight + 5)
    if (!hasData) return { centerX: 5, centerZ: 5, camX: 11, camY, camZ: 11, hasData: false }
    const cx = (minX + maxX) / 200, cz = (minY + maxY) / 200
    const span = Math.max((maxX - minX) / 100, (maxY - minY) / 100, 6)
    const dist = Math.max(8, span * 1.15)
    return { centerX: cx, centerZ: cz, camX: cx + dist, camY, camZ: cz + dist, hasData: true }
  }, [project.floors])

  const topFloor = project.floors[project.floors.length - 1]

  return (
    <div className="relative w-full h-full" style={{ backgroundColor: bgColor }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05, antialias: true }}
        camera={{ position: [bounds.camX, bounds.camY, bounds.camZ], fov: 48, near: 0.1, far: 250 }}
      >
        <color attach="background" args={[bgColor]} />
        <ambientLight intensity={isLight ? 0.38 : 0.28} />
        <hemisphereLight intensity={0.55} color={isLight ? '#fff7ed' : '#94a3b8'} groundColor={isLight ? '#d6d3cb' : '#0f172a'} />
        <directionalLight
          position={[18, 28, 14]}
          intensity={isLight ? 2.4 : 1.9}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-35}
          shadow-camera-right={35}
          shadow-camera-top={35}
          shadow-camera-bottom={-35}
          shadow-camera-near={0.5}
          shadow-camera-far={90}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-14, 10, -16]} intensity={0.55} color="#bfdbfe" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[bounds.centerX, -0.07, bounds.centerZ]} receiveShadow>
          <planeGeometry args={[220, 220]} />
          <meshStandardMaterial color={isLight ? '#ded9cd' : '#0b0d10'} roughness={1} />
        </mesh>
        <Grid args={[60, 60]} cellSize={0.5} cellColor={isLight ? '#d5d1c6' : '#1e293b'} sectionSize={2} sectionColor={isLight ? '#b9b4a5' : '#334155'} fadeDistance={45} infiniteGrid position={[bounds.centerX, -0.065, bounds.centerZ]} />
        <ContactShadows position={[bounds.centerX, -0.06, bounds.centerZ]} scale={46} opacity={isLight ? 0.32 : 0.45} blur={2.2} far={12} />
        {project.floors.map((floor) => (
          <FloorGroup key={floor.id} floor={floor} isActive={floor.level === activeFloorLevel} isLight={isLight} finish={finish} />
        ))}
        {showRoof && topFloor && topFloor.rooms.filter((r) => r.polygon.length >= 3).map((room) => (
          <RoofMesh key={room.id} room={room} y={topFloor.level * (topFloor.height / 100) + topFloor.height / 100 + 0.02} isLight={isLight} />
        ))}
        <WalkRig active={walkMode} centerX={bounds.centerX} centerZ={bounds.centerZ} />
        {walkMode && <PointerLockControls selector="#walk-lock-btn" />}
        <OrbitControls makeDefault enabled={!walkMode} target={[bounds.centerX, 1.2, bounds.centerZ]} maxPolarAngle={Math.PI / 2 - 0.04} minDistance={3} maxDistance={70} />
      </Canvas>

      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
        <button onClick={() => setShowRoof((v) => !v)} className="rounded-md border border-line bg-surface/95 px-2.5 py-1.5 text-[11px] font-mono text-ink hover:border-accent transition">
          Atap: {showRoof ? 'ON' : 'OFF'}
        </button>
        <button onClick={() => setWalkMode((v) => !v)} className="rounded-md border border-line bg-surface/95 px-2.5 py-1.5 text-[11px] font-mono text-ink hover:border-accent transition">
          {walkMode ? 'Keluar Jelajah' : 'Jelajah 1:1'}
        </button>
      </div>

      {walkMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 rounded-md border border-line bg-surface/95 px-3 py-2 text-[11px] text-muted">
          <button id="walk-lock-btn" className="rounded bg-accent text-accent-fg px-2.5 py-1 font-semibold">Klik kunci mouse</button>
          <span>WASD gerak • ESC lepas mouse • tinggi mata 1,65 m</span>
        </div>
      )}

      {!bounds.hasData && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="rounded-md border border-line bg-surface/95 px-5 py-4 text-center space-y-1 shadow-sm">
            <div className="text-sm font-semibold text-ink">Belum ada geometri 3D</div>
            <div className="text-xs text-muted">Kembali ke 2D, gambar dinding/ruangan dulu.</div>
          </div>
        </div>
      )}
      <div className="absolute bottom-3 left-3 rounded-md bg-surface/90 border border-line px-3 py-1.5 text-[11px] text-muted pointer-events-none font-mono">
        {walkMode ? 'Jelajah 1:1 aktif — skala nyata meter' : 'Drag kiri: orbit • Drag kanan: pan • Scroll: zoom'}
      </div>
    </div>
  )
}
