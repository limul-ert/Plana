import { useMemo, useRef, useEffect, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Grid, OrbitControls, PointerLockControls, ContactShadows, Environment, Sky } from '@react-three/drei'
import * as THREE from 'three'
import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'
import type { Element, Floor, Room, Wall, WallFinish } from '../../types'

const texCache: Record<string, THREE.CanvasTexture> = {}
function canvasTex(key: string, draw: (ctx: CanvasRenderingContext2D, s: number) => void, rx = 1, ry = 1) {
  if (texCache[key]) return texCache[key]
  const c = document.createElement('canvas'); c.width = 256; c.height = 256
  const ctx = c.getContext('2d')!; draw(ctx, 256)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4
  texCache[key] = t; return t
}
const getBrickTex = () => canvasTex('brick', (ctx, s) => {
  ctx.fillStyle = '#d8cfc2'; ctx.fillRect(0, 0, s, s)
  const bh = 32, bw = 64
  for (let row = 0; row * bh < s; row++) {
    const off = (row % 2) * (bw / 2)
    for (let x = -bw; x < s + bw; x += bw) {
      const v = 150 + ((row * 7 + x * 3) % 30)
      ctx.fillStyle = `rgb(${v}, ${Math.floor(v * 0.48)}, ${Math.floor(v * 0.3)})`
      ctx.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4)
    }
  }
}, 3, 2)
const getFloorTex = () => canvasTex('floor', (ctx, s) => {
  ctx.fillStyle = '#efe9dd'; ctx.fillRect(0, 0, s, s)
  for (let i = 0; i < 4000; i++) { ctx.fillStyle = `rgba(120,100,80,${Math.random() * 0.08})`; ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2) }
}, 4, 4)
const getRoofTex = () => canvasTex('roof', (ctx, s) => {
  ctx.fillStyle = '#8a3b18'; ctx.fillRect(0, 0, s, s)
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3
  for (let x = 0; x < s; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke() }
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1
  for (let x = 8; x < s; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke() }
}, 6, 3)

function getWoodTex() {
  return canvasTex('wood', (ctx, s) => {
    ctx.fillStyle = '#a06a33'; ctx.fillRect(0, 0, s, s)
    for (let i = 0; i < s; i += 16) {
      ctx.strokeStyle = i % 32 === 0 ? 'rgba(60,30,10,0.35)' : 'rgba(255,220,170,0.18)'
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(s, i); ctx.stroke()
    }
  }, 3, 3)
}
function WallMesh({ wall, yOffset, isActive, finish }: { wall: Wall; yOffset: number; isActive: boolean; finish: WallFinish }) {
  const dx = (wall.end.x - wall.start.x) / 100, dz = (wall.end.y - wall.start.y) / 100
  const length = Math.hypot(dx, dz); if (length < 0.01) return null
  const height = wall.height / 100, thickness = Math.max(0.08, wall.thickness / 100)
  const midX = (wall.start.x + wall.end.x) / 200, midZ = (wall.start.y + wall.end.y) / 200
  const angle = Math.atan2(-dz, dx)
  const wallColor = useProjectStore((s) => s.project.settings.wallColor)
  const map = finish === 'brick' ? getBrickTex() : finish === 'wood' ? getWoodTex() : undefined
  const color = finish === 'paint' ? wallColor : finish === 'panel' ? '#9ca3af' : finish === 'concrete' ? '#b8b5ad' : '#ffffff'
  return (
    <mesh position={[midX, yOffset + height / 2, midZ]} rotation={[0, angle, 0]} castShadow receiveShadow>
      <boxGeometry args={[length + thickness * 0.5, height, thickness]} />
      <meshStandardMaterial color={color} map={map} roughness={0.88} metalness={0.02} transparent={!isActive} opacity={isActive ? 1 : 0.5} />
    </mesh>
  )
}

function ElementMesh({ el, yOffset }: { el: Element; yOffset: number }) {
  const cx = el.position.x / 100, cz = el.position.y / 100
  const w = el.width / 100, h = (el.height ?? 200) / 100
  const d = Math.max(0.22, (el.depth ?? 15) / 100)
  const angle = (-(el.rotation ?? 0) * Math.PI) / 180
  const gp = { position: [cx, yOffset, cz] as [number, number, number], rotation: [0, angle, 0] as [number, number, number] }

  if (el.type === 'door') {
    const v = el.variant ?? 'panel'
    const wood = '#7c4a21'
    return (
      <group {...gp}>
        <mesh position={[-w / 2 - 0.05, h / 2, 0]} castShadow><boxGeometry args={[0.1, h + 0.1, d]} /><meshStandardMaterial color="#f1efe9" roughness={0.7} /></mesh>
        <mesh position={[w / 2 + 0.05, h / 2, 0]} castShadow><boxGeometry args={[0.1, h + 0.1, d]} /><meshStandardMaterial color="#f1efe9" roughness={0.7} /></mesh>
        <mesh position={[0, h + 0.05, 0]} castShadow><boxGeometry args={[w + 0.2, 0.1, d]} /><meshStandardMaterial color="#f1efe9" roughness={0.7} /></mesh>
        <mesh position={[0, h / 2, 0]} castShadow>
          <boxGeometry args={[w, h, d * 0.92]} />
          <meshStandardMaterial color={v === 'sliding' || v === 'glass' ? '#9ec9f5' : v === 'garage' ? '#5b6573' : wood} transparent={v === 'sliding' || v === 'glass'} opacity={v === 'sliding' || v === 'glass' ? 0.55 : 1} roughness={0.55} metalness={v === 'sliding' || v === 'glass' ? 0.3 : 0.05} />
        </mesh>
        {v === 'double' && <mesh position={[0, h / 2, d * 0.3]}><boxGeometry args={[0.04, h, 0.06]} /><meshStandardMaterial color="#3f2a1d" /></mesh>}
        {v !== 'sliding' && v !== 'garage' && (
          <mesh position={[w / 2 - 0.12, h * 0.45, d * 0.32]} castShadow>
            <sphereGeometry args={[0.05, 12, 12]} /><meshStandardMaterial color="#c8a24a" metalness={0.9} roughness={0.25} />
          </mesh>
        )}
      </group>
    )
  }

  if (el.type === 'window') {
    const v = el.variant ?? 'casement'
    const mull = v === 'fixed_large' ? 2 : v === 'small' ? 0 : v === 'vertical' ? 0 : v === 'ribbon' ? 3 : 1
    const y0 = 0.9
    const frosted = v === 'frosted'
    return (
      <group {...gp}>
        <mesh position={[0, y0 + h / 2, 0]}>
          <boxGeometry args={[w, h, d * 0.95]} />
          <meshStandardMaterial color={frosted ? '#e2e8f0' : '#bfe3ff'} transparent opacity={frosted ? 0.75 : 0.32} roughness={frosted ? 0.5 : 0.03} metalness={frosted ? 0.05 : 0.6} />
        </mesh>
        <mesh position={[-w / 2 - 0.05, y0 + h / 2, 0]} castShadow><boxGeometry args={[0.1, h + 0.14, d]} /><meshStandardMaterial color="#f1efe9" roughness={0.65} /></mesh>
        <mesh position={[w / 2 + 0.05, y0 + h / 2, 0]} castShadow><boxGeometry args={[0.1, h + 0.14, d]} /><meshStandardMaterial color="#f1efe9" roughness={0.65} /></mesh>
        <mesh position={[0, y0 + h + 0.05, 0]} castShadow><boxGeometry args={[w + 0.2, 0.1, d]} /><meshStandardMaterial color="#f1efe9" roughness={0.65} /></mesh>
        <mesh position={[0, y0 - 0.05, 0]} castShadow><boxGeometry args={[w + 0.3, 0.1, d * 1.25]} /><meshStandardMaterial color="#dedad1" roughness={0.7} /></mesh>
        {Array.from({ length: mull }).map((_, i) => (
          <mesh key={i} position={[-w / 2 + (w * (i + 1)) / (mull + 1), y0 + h / 2, 0]}>
            <boxGeometry args={[0.06, h, d * 0.95]} />
            <meshStandardMaterial color="#e5e2da" roughness={0.6} />
          </mesh>
        ))}
      </group>
    )
  }
  if (el.type === 'fence') {
    const isIron = el.variant === 'iron'
    return (
      <group {...gp}>
        {isIron ? (
          <>
            <mesh position={[0, h - 0.08, 0]} castShadow><boxGeometry args={[w, 0.06, 0.06]} /><meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.3} /></mesh>
            <mesh position={[0, 0.12, 0]} castShadow><boxGeometry args={[w, 0.06, 0.06]} /><meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.3} /></mesh>
            {Array.from({ length: 9 }).map((_, i) => {
              const x = -w / 2 + 0.04 + (i * (w - 0.08)) / 8
              return <mesh key={i} position={[x, h / 2, 0]} castShadow><boxGeometry args={[0.03, h, 0.03]} /><meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.3} /></mesh>
            })}
          </>
        ) : (
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, 0.18]} />
            <meshStandardMaterial color="#b45309" map={el.variant === 'brick' ? getBrickTex() : undefined} roughness={0.9} />
          </mesh>
        )}
        {[-w / 2, w / 2].map((x, i) => (
          <mesh key={i} position={[x, h / 2, 0]} castShadow><boxGeometry args={[0.14, h + 0.08, 0.2]} /><meshStandardMaterial color="#d6d3d1" roughness={0.8} /></mesh>
        ))}
      </group>
    )
  }

  if (el.type === 'furniture') {
    const v = el.variant ?? 'sofa'
    const fd = (el.depth ?? 60) / 100
    const wood = '#8a5a2b'
    if (v === 'sofa') return (
      <group {...gp}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow><boxGeometry args={[w, 0.44, fd]} /><meshStandardMaterial color="#6b7280" roughness={0.95} /></mesh>
        <mesh position={[0, 0.62, -fd / 2 + 0.12]} castShadow><boxGeometry args={[w, 0.5, 0.24]} /><meshStandardMaterial color="#5b6270" roughness={0.95} /></mesh>
        <mesh position={[-w / 2 + 0.1, 0.42, 0]} castShadow><boxGeometry args={[0.2, 0.5, fd]} /><meshStandardMaterial color="#5b6270" roughness={0.95} /></mesh>
        <mesh position={[w / 2 - 0.1, 0.42, 0]} castShadow><boxGeometry args={[0.2, 0.5, fd]} /><meshStandardMaterial color="#5b6270" roughness={0.95} /></mesh>
      </group>
    )
    if (v === 'bed') return (
      <group {...gp}>
        <mesh position={[0, 0.15, 0]} castShadow receiveShadow><boxGeometry args={[w, 0.3, fd]} /><meshStandardMaterial color={wood} roughness={0.75} /></mesh>
        <mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[w - 0.06, 0.22, fd - 0.06]} /><meshStandardMaterial color="#f1f5f9" roughness={0.9} /></mesh>
        <mesh position={[0, 0.56, -fd / 2 + 0.25]} castShadow><boxGeometry args={[w - 0.25, 0.12, 0.35]} /><meshStandardMaterial color="#ffffff" roughness={0.9} /></mesh>
        <mesh position={[0, 0.56, fd * 0.12]} castShadow><boxGeometry args={[w - 0.05, 0.08, fd * 0.55]} /><meshStandardMaterial color="#64748b" roughness={0.95} /></mesh>
      </group>
    )
    if (v === 'table' || v === 'dining') return (
      <group {...gp}>
        <mesh position={[0, h - 0.025, 0]} castShadow receiveShadow><boxGeometry args={[w, 0.05, fd]} /><meshStandardMaterial color={wood} roughness={0.7} /></mesh>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
          <mesh key={i} position={[sx * (w / 2 - 0.08), (h - 0.05) / 2, sz * (fd / 2 - 0.08)]} castShadow>
            <boxGeometry args={[0.07, h - 0.05, 0.07]} /><meshStandardMaterial color="#6b4423" roughness={0.8} />
          </mesh>
        ))}
      </group>
    )
    if (v === 'wardrobe') return (
      <group {...gp}>
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, fd]} /><meshStandardMaterial color="#78350f" roughness={0.7} /></mesh>
        {[-w / 4, w / 4].map((x, i) => (
          <mesh key={i} position={[x, h / 2, fd / 2 + 0.015]} castShadow><boxGeometry args={[w / 2 - 0.03, h - 0.08, 0.03]} /><meshStandardMaterial color="#9a5b24" roughness={0.55} /></mesh>
        ))}
      </group>
    )
    if (v === 'fridge') return (
      <group {...gp}>
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, fd]} /><meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.35} /></mesh>
      </group>
    )
    if (v === 'stove') return (
      <group {...gp}>
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, fd]} /><meshStandardMaterial color="#374151" roughness={0.5} metalness={0.35} /></mesh>
        {[-w / 4, w / 4].map((x, i) => (
          <mesh key={i} position={[x, h + 0.006, 0]} castShadow><cylinderGeometry args={[0.09, 0.09, 0.012, 20]} /><meshStandardMaterial color="#111827" roughness={0.4} metalness={0.6} /></mesh>
        ))}
      </group>
    )
    if (v === 'tv') return (
      <group {...gp}>
        <mesh position={[0, 0.03, 0]} castShadow><boxGeometry args={[w * 0.8, 0.06, fd * 0.7]} /><meshStandardMaterial color="#111827" roughness={0.6} /></mesh>
        <mesh position={[0, 0.06 + h / 2, 0]} castShadow><boxGeometry args={[w, h, 0.05]} /><meshStandardMaterial color="#111827" roughness={0.4} /></mesh>
        <mesh position={[0, 0.06 + h / 2, 0.03]}><boxGeometry args={[w - 0.08, h - 0.08, 0.01]} /><meshStandardMaterial color="#0f172a" roughness={0.15} metalness={0.3} /></mesh>
      </group>
    )
    if (v === 'toilet') return (
      <group {...gp}>
        <mesh position={[0, 0.35, -fd / 2 + 0.14]} castShadow><boxGeometry args={[w, 0.7, 0.2]} /><meshStandardMaterial color="#f8fafc" roughness={0.35} /></mesh>
        <mesh position={[0, 0.2, 0.05]} castShadow><cylinderGeometry args={[w / 2, w / 2 * 0.8, 0.4, 24]} /><meshStandardMaterial color="#f8fafc" roughness={0.3} /></mesh>
      </group>
    )
    return (
      <group {...gp}>
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, fd]} /><meshStandardMaterial color="#94a3b8" roughness={0.75} /></mesh>
      </group>
    )
  }

  return (
    <mesh position={[cx, yOffset + h / 2, cz]} rotation={[0, angle, 0]} castShadow receiveShadow>
      {el.variant === 'round' ? <cylinderGeometry args={[w / 2, w / 2, h, 24]} /> : <boxGeometry args={[w, h, d]} />}
      <meshStandardMaterial color="#d6d3d1" roughness={0.8} />
    </mesh>
  )
}

function RoomSlab({ room, yOffset, isActive }: { room: Room; yOffset: number; isActive: boolean }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    room.polygon.forEach((pt, idx) => { const x = pt.x / 100, y = -pt.y / 100; if (idx === 0) shape.moveTo(x, y); else shape.lineTo(x, y) })
    shape.closePath()
    return new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false })
  }, [room.polygon])
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, yOffset - 0.08, 0]} receiveShadow castShadow>
      <meshStandardMaterial color="#ffffff" map={getFloorTex()} roughness={0.75} side={THREE.DoubleSide} transparent={!isActive} opacity={isActive ? 1 : 0.65} />
    </mesh>
  )
}

function HippedRoof({ minX, maxX, minY, maxY, y, height = 1.9 }: { minX: number; maxX: number; minY: number; maxY: number; y: number; height?: number }) {
  const w = (maxX - minX) / 100, d = (maxY - minY) / 100
  const cx = (minX + maxX) / 200, cz = (minY + maxY) / 200
  const geom = useMemo(() => {
    const g = new THREE.ConeGeometry(1, 1, 4, 1)
    g.rotateY(Math.PI / 4)
    g.scale((w / 2) * 1.414, height, (d / 2) * 1.414)
    return g
  }, [w, d, height])
  return (
    <mesh geometry={geom} position={[cx, y + height / 2, cz]} castShadow receiveShadow>
      <meshStandardMaterial color="#ffffff" map={getRoofTex()} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
  )
}

function FloorGroup({ floor, isActive, finish }: { floor: Floor; isActive: boolean; finish: WallFinish }) {
  const yOffset = floor.level * (floor.height / 100)
  return (
    <group>
      {floor.rooms.filter((r) => r.polygon.length >= 3).map((room) => (
        <RoomSlab key={room.id} room={room} yOffset={yOffset} isActive={isActive} />
      ))}
      {floor.walls.map((wall) => (
        <WallMesh key={wall.id} wall={wall} yOffset={yOffset} isActive={isActive} finish={finish} />
      ))}
      {floor.elements.map((el) => (
        <ElementMesh key={el.id} el={el} yOffset={yOffset} />
      ))}
    </group>
  )
}

function WalkRig({ active, centerX, centerZ }: { active: boolean; centerX: number; centerZ: number }) {
  const { camera } = useThree()
  const keys = useRef<Record<string, boolean>>({})
  useEffect(() => { if (active) { camera.position.set(centerX, 1.65, centerZ); camera.lookAt(centerX + 1, 1.65, centerZ) } }, [active, camera, centerX, centerZ])
  useEffect(() => {
    const down = (e: KeyboardEvent) => { keys.current[e.code] = true }
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])
  useFrame((_, delta) => {
    if (!active) return
    const speed = 3.2 * Math.min(delta, 0.05)
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0
    if (fwd.lengthSq() < 0.0001) fwd.set(0, 0, -1)
    fwd.normalize()
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize()
    const mv = new THREE.Vector3()
    if (keys.current['KeyW'] || keys.current['ArrowUp']) mv.add(fwd)
    if (keys.current['KeyS'] || keys.current['ArrowDown']) mv.sub(fwd)
    if (keys.current['KeyD'] || keys.current['ArrowRight']) mv.add(right)
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) mv.sub(right)
    if (mv.lengthSq() > 0) { mv.normalize(); camera.position.addScaledVector(mv, speed); camera.position.y = 1.65 }
  })
  return null
}

export default function FloorViewer3D() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)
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
    if (!hasData) return { minX: 0, maxX: 1000, minY: 0, maxY: 1000, centerX: 5, centerZ: 5, camX: 13, camY, camZ: 13, hasData: false, maxHeight }
    const cx = (minX + maxX) / 200, cz = (minY + maxY) / 200
    const span = Math.max((maxX - minX) / 100, (maxY - minY) / 100, 6)
    const dist = Math.max(9, span * 1.15)
    return { minX, maxX, minY, maxY, centerX: cx, centerZ: cz, camX: cx + dist, camY, camZ: cz + dist, hasData: true, maxHeight }
  }, [project.floors])

  const topFloor = project.floors[project.floors.length - 1]
  const roofY = topFloor ? topFloor.level * (topFloor.height / 100) + topFloor.height / 100 + 0.05 : 3.1
  const groundW = Math.max(30, (bounds.maxX - bounds.minX) / 100 + 14)
  const groundD = Math.max(30, (bounds.maxY - bounds.minY) / 100 + 14)

  return (
    <div className="relative w-full h-full bg-[#bcd7ea]">
      <Canvas shadows dpr={[1, 2]} gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0, antialias: true }}
        camera={{ position: [bounds.camX, bounds.camY, bounds.camZ], fov: 46, near: 0.1, far: 300 }}>
        <Sky distance={450000} sunPosition={[12, 18, 10]} inclination={0.52} azimuth={0.25} turbidity={4} rayleigh={1.5} />
        <Environment preset="city" background={false} />
        <ambientLight intensity={0.35} />
        <hemisphereLight intensity={0.5} color="#fff7ed" groundColor="#6b8f4a" />
        <directionalLight position={[18, 26, 14]} intensity={2.2} castShadow
          shadow-mapSize-width={2048} shadow-mapSize-height={2048}
          shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40}
          shadow-camera-near={0.5} shadow-camera-far={100} shadow-bias={-0.0003} shadow-radius={4} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[bounds.centerX, -0.08, bounds.centerZ]} receiveShadow>
          <planeGeometry args={[groundW + 60, groundD + 60]} />
          <meshStandardMaterial color="#6f9a4e" roughness={1} />
        </mesh>
        <mesh position={[bounds.centerX, -0.35, bounds.centerZ]} receiveShadow castShadow>
          <boxGeometry args={[groundW, 0.55, groundD]} />
          <meshStandardMaterial color="#8b6a4a" roughness={1} />
        </mesh>
        <mesh position={[bounds.centerX, -0.075, bounds.centerZ]} receiveShadow>
          <boxGeometry args={[(bounds.maxX - bounds.minX) / 100 + 6, 0.05, (bounds.maxY - bounds.minY) / 100 + 6]} />
          <meshStandardMaterial color="#b7b0a1" roughness={0.95} />
        </mesh>
        <Grid args={[60, 60]} cellSize={0.5} cellColor="#7ea35e" sectionSize={2} sectionColor="#6b8f4a" fadeDistance={50} infiniteGrid position={[bounds.centerX, -0.07, bounds.centerZ]} />
        <ContactShadows position={[bounds.centerX, -0.065, bounds.centerZ]} scale={groundW + 10} opacity={0.35} blur={2.2} far={14} />

        {project.floors.map((floor) => (
          <FloorGroup key={floor.id} floor={floor} isActive={floor.level === activeFloorLevel} finish={finish} />
        ))}
        {showRoof && bounds.hasData && (
          <HippedRoof minX={bounds.minX} maxX={bounds.maxX} minY={bounds.minY} maxY={bounds.maxY} y={roofY} height={Math.max(1.5, Math.min(2.4, ((bounds.maxX - bounds.minX) / 100 + (bounds.maxY - bounds.minY) / 100) * 0.12))} />
        )}

        <WalkRig active={walkMode} centerX={bounds.centerX} centerZ={bounds.centerZ} />
        {walkMode && <PointerLockControls selector="#walk-lock-btn" />}
        <OrbitControls makeDefault enabled={!walkMode} target={[bounds.centerX, 1.2, bounds.centerZ]} maxPolarAngle={Math.PI / 2 - 0.04} minDistance={3} maxDistance={80} />
      </Canvas>

      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
        <button onClick={() => setShowRoof((v) => !v)} className="rounded-md border border-line bg-surface/95 px-2.5 py-1.5 text-[11px] font-mono text-ink hover:border-accent transition">Atap: {showRoof ? 'ON' : 'OFF'}</button>
        <button onClick={() => setWalkMode((v) => !v)} className="rounded-md border border-line bg-surface/95 px-2.5 py-1.5 text-[11px] font-mono text-ink hover:border-accent transition">{walkMode ? 'Keluar Jelajah' : 'Jelajah 1:1'}</button>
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

