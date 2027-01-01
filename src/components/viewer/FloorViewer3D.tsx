import { useMemo, useRef, useEffect, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Grid, OrbitControls, PointerLockControls, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { useProjectStore } from '../../store/useProjectStore'
import { useUIStore } from '../../store/useUIStore'
import type { Element, Floor, Room, Wall, WallFinish } from '../../types'

let brickTex: THREE.CanvasTexture | null = null
function getBrickTexture() {
  if (brickTex) return brickTex
  const c = document.createElement('canvas'); c.width = 128; c.height = 128
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#b45309'; ctx.fillRect(0, 0, 128, 128)
  ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 4
  for (let y = 0; y < 128; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke()
    for (let x = (y / 32 % 2) * 32; x < 128; x += 64) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke() }
  }
  brickTex = new THREE.CanvasTexture(c)
  brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping
  brickTex.repeat.set(3, 2)
  return brickTex
}

function WallMesh({ wall, yOffset, isActive, isLight, finish }: { wall: Wall; yOffset: number; isActive: boolean; isLight: boolean; finish: WallFinish }) {
  const dx = (wall.end.x - wall.start.x) / 100, dz = (wall.end.y - wall.start.y) / 100
  const length = Math.hypot(dx, dz); if (length < 0.01) return null
  const height = wall.height / 100, thickness = Math.max(0.08, wall.thickness / 100)
  const midX = (wall.start.x + wall.end.x) / 200, midZ = (wall.start.y + wall.end.y) / 200
  const angle = Math.atan2(-dz, dx)
  const baseColor = finish === 'paint' ? (isLight ? '#f8f7f2' : '#cbd5e1') : finish === 'panel' ? (isLight ? '#94a3b8' : '#475569') : '#ffffff'
  return (
    <mesh position={[midX, yOffset + height / 2, midZ]} rotation={[0, angle, 0]} castShadow receiveShadow>
      <boxGeometry args={[length + thickness * 0.5, height, thickness]} />
      <meshStandardMaterial
        color={isActive ? baseColor : (isLight ? '#d6d3cb' : '#64748b')}
        map={finish === 'brick' ? getBrickTexture() : undefined}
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
  const d = Math.max(0.20, (el.depth ?? 15) / 100)
  const angle = (-el.rotation * Math.PI) / 180

  if (el.type === 'furniture') {
    const colors: Record<string, string> = { sofa: '#6b7280', bed: '#e5e7eb', table: '#a16207', dining: '#92400e', wardrobe: '#78350f', fridge: '#cbd5e1', stove: '#374151', tv: '#111827', toilet: '#f8fafc' }
    const color = colors[el.variant ?? ''] ?? '#94a3b8'
    return (
      <mesh position={[cx, yOffset + h / 2, cz]} rotation={[0, angle, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, (el.depth ?? 60) / 100]} />
        <meshStandardMaterial color={color} roughness={0.7} metalness={el.variant === 'fridge' || el.variant === 'tv' ? 0.4 : 0.05} />
      </mesh>
    )
  }
  if (el.type === 'door') {
    const isSliding = el.variant === 'sliding', isDouble = el.variant === 'double', isGarage = el.variant === 'garage'
    const wood = isLight ? '#8b3a1a' : '#b45309'
    return (
      <group position={[cx, yOffset + h / 2, cz]} rotation={[0, angle, 0]}>
        <mesh castShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={isSliding ? '#93c5fd' : isGarage ? '#64748b' : wood} transparent={isSliding} opacity={isSliding ? 0.5 : 1} roughness={0.55} metalness={0.05} />
        </mesh>
        {isDouble && (
          <mesh position={[0, 0, 0.03]} castShadow>
            <boxGeometry args={[0.04, h, d + 0.02]} />
            <meshStandardMaterial color={isLight ? '#3f2a1d' : '#e2e8f0'} roughness={0.5} />
          </mesh>
        )}
        {isGarage && (
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[w + 0.06, h + 0.06, d - 0.02]} />
            <meshStandardMaterial color="#475569" roughness={0.6} wireframe />
          </mesh>
        )}
      </group>
    )
  }

  if (el.type === 'window') {
    const mull = el.variant === 'fixed_large' ? 2 : el.variant === 'small' ? 0 : 1
    return (
      <group position={[cx, yOffset + 0.9 + h / 2, cz]} rotation={[0, angle, 0]}>
        <mesh castShadow>
          <boxGeometry args={[w + 0.12, h + 0.12, d]} />
          <meshStandardMaterial color={isLight ? '#334155' : '#cbd5e1'} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, d / 2 + 0.005]}>
          <boxGeometry args={[w, h, 0.03]} />
          <meshStandardMaterial color="#60a5fa" transparent opacity={0.55} roughness={0.08} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0, -(d / 2 + 0.005)]}>
          <boxGeometry args={[w, h, 0.03]} />
          <meshStandardMaterial color="#60a5fa" transparent opacity={0.55} roughness={0.08} metalness={0.35} />
        </mesh>
        {Array.from({ length: mull }).map((_, i) => (
          <mesh key={i} position={[-w / 2 + (w * (i + 1)) / (mull + 1), 0, d / 2 + 0.02]}>
            <boxGeometry args={[0.04, h, 0.04]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
        ))}
      </group>
    )
  }

  if (el.type === 'fence') {
    const y = yOffset + h / 2
    const isIron = el.variant === 'iron'
    return (
      <group position={[cx, y, cz]} rotation={[0, angle, 0]}>
        {isIron ? (
          <>
            <mesh position={[0, h / 2 - 0.08, 0]} castShadow><boxGeometry args={[w, 0.06, 0.06]} /><meshStandardMaterial color="#111827" metalness={0.7} roughness={0.3} /></mesh>
            <mesh position={[0, -h / 2 + 0.12, 0]} castShadow><boxGeometry args={[w, 0.06, 0.06]} /><meshStandardMaterial color="#111827" metalness={0.7} roughness={0.3} /></mesh>
            {Array.from({ length: 7 }).map((_, i) => {
              const x = -w / 2 + 0.05 + (i * (w - 0.1)) / 6
              return <mesh key={i} position={[x, 0, 0]} castShadow><boxGeometry args={[0.03, h, 0.03]} /><meshStandardMaterial color="#111827" metalness={0.7} roughness={0.3} /></mesh>
            })}
          </>
        ) : (
          <mesh castShadow receiveShadow>
            <boxGeometry args={[w, h, Math.max(0.15, d)]} />
            <meshStandardMaterial color={el.variant === 'brick' ? '#b45309' : '#9ca3af'} roughness={0.9} />
          </mesh>
        )}
      </group>
    )
  }

  return (
    <mesh position={[cx, yOffset + h / 2, cz]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={isLight ? '#94a3b8' : '#cbd5e1'} roughness={0.85} />
    </mesh>
  )
}

function RoomSlab({ room, yOffset, isActive, isLight }: { room: Room; yOffset: number; isActive: boolean; isLight: boolean }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    room.polygon.forEach((pt, idx) => { const x = pt.x / 100, y = -pt.y / 100; if (idx === 0) shape.moveTo(x, y); else shape.lineTo(x, y) })
    shape.closePath(); return new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false })
  }, [room.polygon])
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, yOffset - 0.06, 0]} receiveShadow>
      <meshStandardMaterial color={isLight ? (isActive ? '#0f5c4d' : '#94a3b8') : (isActive ? '#3b82f6' : '#475569')} transparent opacity={isActive ? (isLight ? 0.28 : 0.45) : 0.2} side={THREE.DoubleSide} />
    </mesh>
  )
}

function RoofMesh({ room, y, isLight }: { room: Room; y: number; isLight: boolean }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    room.polygon.forEach((pt, idx) => { const x = pt.x / 100, y2 = -pt.y / 100; if (idx === 0) shape.moveTo(x, y2); else shape.lineTo(x, y2) })
    shape.closePath(); return new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false })
  }, [room.polygon])
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} castShadow receiveShadow>
      <meshStandardMaterial color={isLight ? '#a16207' : '#78350f'} roughness={0.9} />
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
  const lightRef = useRef<THREE.DirectionalLight>(null)

  useEffect(() => {
    const l = lightRef.current
    if (!l) return
    l.shadow.mapSize.set(1024, 1024)
    l.shadow.camera.left = -30; l.shadow.camera.right = 30; l.shadow.camera.top = 30; l.shadow.camera.bottom = -30
    l.shadow.camera.near = 0.5; l.shadow.camera.far = 80
    l.shadow.camera.updateProjectionMatrix()
  }, [])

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
    const dist = Math.max(8, span * 1.1)
    return { centerX: cx, centerZ: cz, camX: cx + dist, camY, camZ: cz + dist, hasData: true }
  }, [project.floors])

  const topFloor = project.floors[project.floors.length - 1]

  return (
    <div className="relative w-full h-full" style={{ backgroundColor: bgColor }}>
      <Canvas shadows camera={{ position: [bounds.camX, bounds.camY, bounds.camZ], fov: 50, near: 0.1, far: 200 }}>
        <color attach="background" args={[bgColor]} />
        <ambientLight intensity={isLight ? 0.55 : 0.4} />
        <hemisphereLight intensity={0.55} color={isLight ? '#ffffff' : '#94a3b8'} groundColor={isLight ? '#d6d3cb' : '#0f172a'} />
        <directionalLight ref={lightRef} position={[15, 25, 12]} intensity={isLight ? 1.4 : 1.2} castShadow />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[bounds.centerX, -0.07, bounds.centerZ]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color={isLight ? '#e5e1d8' : '#0d0f12'} roughness={1} />
        </mesh>
        <Grid args={[60, 60]} cellSize={0.5} cellColor={isLight ? '#d5d1c6' : '#1e293b'} sectionSize={2} sectionColor={isLight ? '#b9b4a5' : '#334155'} fadeDistance={45} infiniteGrid position={[bounds.centerX, -0.065, bounds.centerZ]} />
        <ContactShadows position={[bounds.centerX, -0.06, bounds.centerZ]} scale={40} opacity={0.35} blur={2} far={10} />
        {project.floors.map((floor) => (
          <FloorGroup key={floor.id} floor={floor} isActive={floor.level === activeFloorLevel} isLight={isLight} finish={finish} />
        ))}
        {showRoof && topFloor && topFloor.rooms.filter((r) => r.polygon.length >= 3).map((room) => (
          <RoofMesh key={room.id} room={room} y={topFloor.level * (topFloor.height / 100) + topFloor.height / 100 + 0.02} isLight={isLight} />
        ))}
        <WalkRig active={walkMode} centerX={bounds.centerX} centerZ={bounds.centerZ} />
        {walkMode && <PointerLockControls selector="#walk-lock-btn" />}
        <OrbitControls makeDefault enabled={!walkMode} target={[bounds.centerX, 1.2, bounds.centerZ]} maxPolarAngle={Math.PI / 2 - 0.04} minDistance={3} maxDistance={60} />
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


