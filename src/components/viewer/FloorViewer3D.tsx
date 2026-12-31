import { useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { Grid, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useProjectStore } from '../../store/useProjectStore'
import type { Floor, Room, Wall } from '../../types'

function WallMesh({
  wall,
  yOffset,
  isActive,
}: {
  wall: Wall
  yOffset: number
  isActive: boolean
}) {
  const dx = (wall.end.x - wall.start.x) / 100
  const dz = (wall.end.y - wall.start.y) / 100
  const length = Math.hypot(dx, dz)
  if (length < 0.01) return null

  const height = wall.height / 100
  const thickness = Math.max(0.08, wall.thickness / 100)
  const midX = (wall.start.x + wall.end.x) / 200
  const midZ = (wall.start.y + wall.end.y) / 200
  const angle = Math.atan2(-dz, dx)

  return (
    <mesh position={[midX, yOffset + height / 2, midZ]} rotation={[0, angle, 0]}>
      <boxGeometry args={[length + thickness * 0.5, height, thickness]} />
      <meshStandardMaterial
        color={isActive ? '#e2e8f0' : '#64748b'}
        roughness={0.75}
        metalness={0.05}
        transparent={!isActive}
        opacity={isActive ? 1 : 0.45}
      />
    </mesh>
  )
}

function RoomSlab({
  room,
  yOffset,
  isActive,
}: {
  room: Room
  yOffset: number
  isActive: boolean
}) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    room.polygon.forEach((pt, idx) => {
      const x = pt.x / 100
      const y = -pt.y / 100
      if (idx === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    })
    shape.closePath()
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.06,
      bevelEnabled: false,
    })
  }, [room.polygon])

  return (
    <mesh
      geometry={geometry}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, yOffset - 0.06, 0]}
    >
      <meshStandardMaterial
        color={isActive ? '#3b82f6' : '#475569'}
        transparent
        opacity={isActive ? 0.45 : 0.25}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function FloorGroup({ floor, isActive }: { floor: Floor; isActive: boolean }) {
  const yOffset = floor.level * (floor.height / 100)
  return (
    <group>
      {floor.rooms
        .filter((r) => r.polygon.length >= 3)
        .map((room) => (
          <RoomSlab
            key={room.id}
            room={room}
            yOffset={yOffset}
            isActive={isActive}
          />
        ))}
      {floor.walls.map((wall) => (
        <WallMesh
          key={wall.id}
          wall={wall}
          yOffset={yOffset}
          isActive={isActive}
        />
      ))}
    </group>
  )
}

export default function FloorViewer3D() {
  const project = useProjectStore((s) => s.project)
  const activeFloorLevel = useProjectStore((s) => s.activeFloorLevel)

  const bounds = useMemo(() => {
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    let hasData = false
    let maxHeight = 3

    for (const floor of project.floors) {
      maxHeight = Math.max(
        maxHeight,
        floor.level * (floor.height / 100) + floor.height / 100
      )
      for (const w of floor.walls) {
        hasData = true
        minX = Math.min(minX, w.start.x, w.end.x)
        maxX = Math.max(maxX, w.start.x, w.end.x)
        minY = Math.min(minY, w.start.y, w.end.y)
        maxY = Math.max(maxY, w.start.y, w.end.y)
      }
      for (const r of floor.rooms) {
        for (const pt of r.polygon) {
          hasData = true
          minX = Math.min(minX, pt.x)
          maxX = Math.max(maxX, pt.x)
          minY = Math.min(minY, pt.y)
          maxY = Math.max(maxY, pt.y)
        }
      }
    }

    const camY = Math.max(7.5, maxHeight + 5)

    if (!hasData) {
      return { centerX: 5, centerZ: 5, camX: 11, camY, camZ: 11, hasData: false }
    }

    const cx = (minX + maxX) / 200
    const cz = (minY + maxY) / 200
    const span = Math.max((maxX - minX) / 100, (maxY - minY) / 100, 6)
    const dist = Math.max(8, span * 1.1)
    return {
      centerX: cx,
      centerZ: cz,
      camX: cx + dist,
      camY,
      camZ: cz + dist,
      hasData: true,
    }
  }, [project.floors])

  return (
    <div className="relative w-full h-full bg-[#0b1220]">
      <Canvas
        camera={{
          position: [bounds.camX, bounds.camY, bounds.camZ],
          fov: 50,
          near: 0.1,
          far: 200,
        }}
      >
        <color attach="background" args={['#0b1220']} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[12, 18, 10]} intensity={1.4} />
        <directionalLight position={[-10, 8, -12]} intensity={0.45} />

        <Grid
          args={[60, 60]}
          cellSize={0.5}
          cellColor="#1e293b"
          sectionSize={2}
          sectionColor="#334155"
          fadeDistance={45}
          infiniteGrid
          position={[bounds.centerX, -0.065, bounds.centerZ]}
        />

        {project.floors.map((floor) => (
          <FloorGroup
            key={floor.id}
            floor={floor}
            isActive={floor.level === activeFloorLevel}
          />
        ))}

        <OrbitControls
          makeDefault
          target={[bounds.centerX, 1.2, bounds.centerZ]}
          maxPolarAngle={Math.PI / 2 - 0.04}
          minDistance={3}
          maxDistance={60}
        />
      </Canvas>

      {!bounds.hasData && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="rounded-xl border border-slate-700 bg-slate-900/90 px-5 py-4 text-center space-y-1">
            <div className="text-sm font-semibold text-slate-200">
              Belum ada geometri 3D
            </div>
            <div className="text-xs text-slate-400">
              Kembali ke tampilan 2D, gambar dinding atau ruangan dulu.
            </div>
          </div>
        </div>
      )}

      <div className="absolute bottom-3 left-3 rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-1.5 text-[11px] text-slate-400 pointer-events-none">
        Drag kiri: putar • Drag kanan: geser • Scroll: zoom
      </div>
    </div>
  )
}
