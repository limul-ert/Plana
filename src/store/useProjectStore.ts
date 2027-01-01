import { create } from 'zustand'
import type { Project, Floor, Wall, Point2D, QualityTier, Element, ElementType, WallFinish } from '../types'
import { polygonAreaM2 } from '../engine/geometry'
import { DEFAULT_PRICE_PER_M2 } from '../engine/rabEngine'
import { detectRoomsFromWalls } from '../engine/wallAnalysis'
import { saveProjectToDB } from '../engine/db'
import { getCatalogItem, getDefaultVariant } from '../data/catalog'
import { buildTemplate } from '../data/templates'

const makeId = () => Math.random().toString(36).slice(2, 10)
const createEmptyFloor = (level: number): Floor => ({ id: makeId(), level, height: 300, walls: [], rooms: [], elements: [] })
const createDefaultProject = (): Project => ({
  id: makeId(), name: 'Rumah Tanpa Nama', floors: [createEmptyFloor(0)],
  createdAt: new Date(), updatedAt: new Date(),
  settings: { city: 'jakarta', quality: 'medium', pricePerM2: DEFAULT_PRICE_PER_M2.medium, wallFinish: 'paint', wallColor: '#f7f4ee' },
})
const normalizeProject = (raw: Project): Project => {
  const quality: QualityTier = raw.settings?.quality ?? 'medium'
  return {
    ...raw,
    createdAt: new Date(raw.createdAt), updatedAt: new Date(raw.updatedAt),
    settings: {
      city: raw.settings?.city ?? 'jakarta', quality,
      pricePerM2: raw.settings?.pricePerM2 ?? DEFAULT_PRICE_PER_M2[quality],
      wallFinish: raw.settings?.wallFinish ?? 'paint',
      wallColor: raw.settings?.wallColor ?? '#f7f4ee',
    },
    floors: raw.floors.map((f) => ({
      ...f,
      elements: (f.elements ?? []).map((el) => {
        const def = getCatalogItem(el.type, el.variant)
        return { ...el, variant: def.id, name: def.label, width: def.width, height: def.height, depth: def.depth }
      }),
    })),
  }
}

interface ProjectState {
  project: Project; activeFloorLevel: number; lastSavedAt: Date | null; isSaving: boolean
  setProjectName: (name: string) => void
  setCity: (cityId: string) => void
  setQuality: (quality: QualityTier) => void
  setPricePerM2: (price: number) => void
  setWallFinish: (finish: WallFinish) => void
  setWallColor: (color: string) => void
  setActiveFloor: (level: number) => void
  addWall: (start: Point2D, end: Point2D) => void
  removeWall: (wallId: string) => void
  addRoom: (polygon: Point2D[], name?: string) => void
  removeRoom: (roomId: string) => void
  updateRoomName: (roomId: string, name: string) => void
  addElement: (type: ElementType, position: Point2D, rotationDeg: number, variant?: string) => void
  updateElementVariant: (id: string, variant: string) => void
  removeElement: (elementId: string) => void
  detectRoomsFromCurrentWalls: () => number
  loadTemplate: (tipe: 36 | 45 | 60) => void
  addFloor: () => void
  resetProject: () => void
  newProject: () => void
  loadProject: (project: Project) => void
  saveCurrentProject: () => Promise<void>
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  project: createDefaultProject(), activeFloorLevel: 0, lastSavedAt: null, isSaving: false,
  setProjectName: (name) => set((s) => ({ project: { ...s.project, name, updatedAt: new Date() } })),
  setCity: (cityId) => set((s) => ({ project: { ...s.project, settings: { ...s.project.settings, city: cityId }, updatedAt: new Date() } })),
  setQuality: (quality) => set((s) => ({ project: { ...s.project, settings: { ...s.project.settings, quality, pricePerM2: DEFAULT_PRICE_PER_M2[quality] }, updatedAt: new Date() } })),
  setPricePerM2: (price) => set((s) => ({ project: { ...s.project, settings: { ...s.project.settings, pricePerM2: Math.max(0, Math.round(price)) }, updatedAt: new Date() } })),
  setWallFinish: (finish) => set((s) => ({ project: { ...s.project, settings: { ...s.project.settings, wallFinish: finish }, updatedAt: new Date() } })),
  setWallColor: (color) => set((s) => ({ project: { ...s.project, settings: { ...s.project.settings, wallColor: color }, updatedAt: new Date() } })),
  setActiveFloor: (level) => set({ activeFloorLevel: level }),

  addWall: (start, end) => set((s) => {
    const newWall: Wall = { id: makeId(), start, end, thickness: 15, height: 300 }
    const floors = s.project.floors.map((f) => f.level !== s.activeFloorLevel ? f : { ...f, walls: [...f.walls, newWall] })
    return { project: { ...s.project, floors, updatedAt: new Date() } }
  }),
  removeWall: (wallId) => set((s) => {
    const floors = s.project.floors.map((f) => f.level !== s.activeFloorLevel ? f : { ...f, walls: f.walls.filter((w) => w.id !== wallId) })
    return { project: { ...s.project, floors, updatedAt: new Date() } }
  }),
  addRoom: (polygon, name) => set((s) => {
    if (polygon.length < 3) return s
    const af = s.project.floors.find((f) => f.level === s.activeFloorLevel)
    const roomName = name ?? `Ruangan ${(af?.rooms.length ?? 0) + 1}`
    const newRoom = { id: makeId(), name: roomName, polygon, area: polygonAreaM2(polygon) }
    const floors = s.project.floors.map((f) => f.level !== s.activeFloorLevel ? f : { ...f, rooms: [...f.rooms, newRoom] })
    return { project: { ...s.project, floors, updatedAt: new Date() } }
  }),
  removeRoom: (roomId) => set((s) => {
    const floors = s.project.floors.map((f) => f.level !== s.activeFloorLevel ? f : { ...f, rooms: f.rooms.filter((r) => r.id !== roomId) })
    return { project: { ...s.project, floors, updatedAt: new Date() } }
  }),
  updateRoomName: (roomId, name) => set((s) => {
    const floors = s.project.floors.map((f) => f.level !== s.activeFloorLevel ? f : { ...f, rooms: f.rooms.map((r) => r.id === roomId ? { ...r, name } : r) })
    return { project: { ...s.project, floors, updatedAt: new Date() } }
  }),

  addElement: (type, position, rotationDeg, variant) => set((s) => {
    const def = getCatalogItem(type, variant ?? getDefaultVariant(type))
    const el: Element = { id: makeId(), type, name: def.label, variant: def.id, position, rotation: rotationDeg, width: def.width, height: def.height, depth: def.depth }
    const floors = s.project.floors.map((f) => f.level !== s.activeFloorLevel ? f : { ...f, elements: [...f.elements, el] })
    return { project: { ...s.project, floors, updatedAt: new Date() } }
  }),
  updateElementVariant: (id, variant) => set((s) => {
    const floors = s.project.floors.map((f) => f.level !== s.activeFloorLevel ? f : {
      ...f,
      elements: f.elements.map((el) => {
        if (el.id !== id) return el
        const def = getCatalogItem(el.type, variant)
        return { ...el, variant: def.id, name: def.label, width: def.width, height: def.height, depth: def.depth }
      }),
    })
    return { project: { ...s.project, floors, updatedAt: new Date() } }
  }),
  removeElement: (elementId) => set((s) => {
    const floors = s.project.floors.map((f) => f.level !== s.activeFloorLevel ? f : { ...f, elements: f.elements.filter((e) => e.id !== elementId) })
    return { project: { ...s.project, floors, updatedAt: new Date() } }
  }),

  detectRoomsFromCurrentWalls: () => {
    const state = get()
    const af = state.project.floors.find((f) => f.level === state.activeFloorLevel)
    if (!af) return 0
    const faces = detectRoomsFromWalls(af.walls)
    const newRooms = faces.map((polygon, idx) => ({ id: makeId(), name: `Ruangan ${idx + 1}`, polygon, area: polygonAreaM2(polygon) })).filter((r) => r.area >= 0.5)
    if (newRooms.length === 0) return 0
    const floors = state.project.floors.map((f) => f.level !== state.activeFloorLevel ? f : { ...f, rooms: newRooms })
    set({ project: { ...state.project, floors, updatedAt: new Date() } })
    return newRooms.length
  },

  loadTemplate: (tipe) => set(() => { const p = buildTemplate(tipe); return { project: p, activeFloorLevel: 0, lastSavedAt: null, isSaving: false } }),
  addFloor: () => set((s) => ({ project: { ...s.project, floors: [...s.project.floors, createEmptyFloor(s.project.floors.length)], updatedAt: new Date() } })),
  resetProject: () => set({ project: createDefaultProject(), activeFloorLevel: 0, lastSavedAt: null, isSaving: false }),
  newProject: () => set({ project: createDefaultProject(), activeFloorLevel: 0, lastSavedAt: null, isSaving: false }),
  loadProject: (raw) => set(() => { const p = normalizeProject(raw); return { project: p, activeFloorLevel: 0, lastSavedAt: p.updatedAt, isSaving: false } }),
  saveCurrentProject: async () => {
    const { project } = get(); set({ isSaving: true })
    const stamped: Project = { ...project, updatedAt: new Date() }
    try { await saveProjectToDB(stamped); set({ project: stamped, lastSavedAt: stamped.updatedAt, isSaving: false }) }
    catch (err) { console.error(err); set({ isSaving: false }) }
  },
}))


