import { create } from 'zustand'
import type { Project, Floor, Wall, Point2D, QualityTier } from '../types'
import { polygonAreaM2 } from '../engine/geometry'
import { DEFAULT_PRICE_PER_M2 } from '../engine/rabEngine'
import { detectRoomsFromWalls } from '../engine/wallAnalysis'
import { saveProjectToDB } from '../engine/db'

const makeId = () => Math.random().toString(36).slice(2, 10)

const createEmptyFloor = (level: number): Floor => ({
  id: makeId(),
  level,
  height: 300,
  walls: [],
  rooms: [],
  elements: [],
})

const createDefaultProject = (): Project => ({
  id: makeId(),
  name: 'Rumah Tanpa Nama',
  floors: [createEmptyFloor(0)],
  createdAt: new Date(),
  updatedAt: new Date(),
  settings: {
    city: 'jakarta',
    quality: 'medium',
    pricePerM2: DEFAULT_PRICE_PER_M2.medium,
  },
})

const normalizeProject = (raw: Project): Project => {
  const quality: QualityTier = raw.settings?.quality ?? 'medium'
  return {
    ...raw,
    createdAt: new Date(raw.createdAt),
    updatedAt: new Date(raw.updatedAt),
    settings: {
      city: raw.settings?.city ?? 'jakarta',
      quality,
      pricePerM2: raw.settings?.pricePerM2 ?? DEFAULT_PRICE_PER_M2[quality],
    },
  }
}

interface ProjectState {
  project: Project
  activeFloorLevel: number
  lastSavedAt: Date | null
  isSaving: boolean
  setProjectName: (name: string) => void
  setCity: (cityId: string) => void
  setQuality: (quality: QualityTier) => void
  setPricePerM2: (price: number) => void
  setActiveFloor: (level: number) => void
  addWall: (start: Point2D, end: Point2D) => void
  removeWall: (wallId: string) => void
  addRoom: (polygon: Point2D[], name?: string) => void
  removeRoom: (roomId: string) => void
  updateRoomName: (roomId: string, name: string) => void
  detectRoomsFromCurrentWalls: () => number
  addFloor: () => void
  resetProject: () => void
  newProject: () => void
  loadProject: (project: Project) => void
  saveCurrentProject: () => Promise<void>
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  project: createDefaultProject(),
  activeFloorLevel: 0,
  lastSavedAt: null,
  isSaving: false,

  setProjectName: (name) =>
    set((state) => ({
      project: { ...state.project, name, updatedAt: new Date() },
    })),

  setCity: (cityId) =>
    set((state) => ({
      project: {
        ...state.project,
        settings: { ...state.project.settings, city: cityId },
        updatedAt: new Date(),
      },
    })),

  setQuality: (quality) =>
    set((state) => ({
      project: {
        ...state.project,
        settings: {
          ...state.project.settings,
          quality,
          pricePerM2: DEFAULT_PRICE_PER_M2[quality],
        },
        updatedAt: new Date(),
      },
    })),

  setPricePerM2: (price) =>
    set((state) => ({
      project: {
        ...state.project,
        settings: {
          ...state.project.settings,
          pricePerM2: Math.max(0, Math.round(price)),
        },
        updatedAt: new Date(),
      },
    })),

  setActiveFloor: (level) => set({ activeFloorLevel: level }),

  addWall: (start, end) =>
    set((state) => {
      const newWall: Wall = {
        id: makeId(),
        start,
        end,
        thickness: 15,
        height: 300,
      }
      const floors = state.project.floors.map((floor) => {
        if (floor.level !== state.activeFloorLevel) return floor
        return { ...floor, walls: [...floor.walls, newWall] }
      })
      return {
        project: { ...state.project, floors, updatedAt: new Date() },
      }
    }),

  removeWall: (wallId) =>
    set((state) => {
      const floors = state.project.floors.map((floor) => {
        if (floor.level !== state.activeFloorLevel) return floor
        return {
          ...floor,
          walls: floor.walls.filter((w) => w.id !== wallId),
        }
      })
      return {
        project: { ...state.project, floors, updatedAt: new Date() },
      }
    }),

  addRoom: (polygon, name) =>
    set((state) => {
      if (polygon.length < 3) return state
      const activeFloor = state.project.floors.find(
        (f) => f.level === state.activeFloorLevel
      )
      const roomName = name ?? `Ruangan ${(activeFloor?.rooms.length ?? 0) + 1}`
      const newRoom = {
        id: makeId(),
        name: roomName,
        polygon,
        area: polygonAreaM2(polygon),
      }
      const floors = state.project.floors.map((floor) => {
        if (floor.level !== state.activeFloorLevel) return floor
        return { ...floor, rooms: [...floor.rooms, newRoom] }
      })
      return {
        project: { ...state.project, floors, updatedAt: new Date() },
      }
    }),

  removeRoom: (roomId) =>
    set((state) => {
      const floors = state.project.floors.map((floor) => {
        if (floor.level !== state.activeFloorLevel) return floor
        return {
          ...floor,
          rooms: floor.rooms.filter((r) => r.id !== roomId),
        }
      })
      return {
        project: { ...state.project, floors, updatedAt: new Date() },
      }
    }),

  updateRoomName: (roomId, name) =>
    set((state) => {
      const floors = state.project.floors.map((floor) => {
        if (floor.level !== state.activeFloorLevel) return floor
        return {
          ...floor,
          rooms: floor.rooms.map((r) => (r.id === roomId ? { ...r, name } : r)),
        }
      })
      return {
        project: { ...state.project, floors, updatedAt: new Date() },
      }
    }),

  detectRoomsFromCurrentWalls: () => {
    const state = get()
    const activeFloor = state.project.floors.find(
      (f) => f.level === state.activeFloorLevel
    )
    if (!activeFloor) return 0
    const faces = detectRoomsFromWalls(activeFloor.walls)
    const newRooms = faces
      .map((polygon, idx) => ({
        id: makeId(),
        name: `Ruangan ${idx + 1}`,
        polygon,
        area: polygonAreaM2(polygon),
      }))
      .filter((r) => r.area >= 0.5)

    if (newRooms.length === 0) return 0

    const floors = state.project.floors.map((floor) => {
      if (floor.level !== state.activeFloorLevel) return floor
      return { ...floor, rooms: newRooms }
    })

    set({
      project: { ...state.project, floors, updatedAt: new Date() },
    })
    return newRooms.length
  },

  addFloor: () =>
    set((state) => {
      const nextLevel = state.project.floors.length
      const floors = [...state.project.floors, createEmptyFloor(nextLevel)]
      return {
        project: { ...state.project, floors, updatedAt: new Date() },
      }
    }),

  resetProject: () =>
    set({
      project: createDefaultProject(),
      activeFloorLevel: 0,
      lastSavedAt: null,
      isSaving: false,
    }),

  newProject: () =>
    set({
      project: createDefaultProject(),
      activeFloorLevel: 0,
      lastSavedAt: null,
      isSaving: false,
    }),

  loadProject: (raw) =>
    set(() => {
      const project = normalizeProject(raw)
      return {
        project,
        activeFloorLevel: 0,
        lastSavedAt: project.updatedAt,
        isSaving: false,
      }
    }),

  saveCurrentProject: async () => {
    const { project } = get()
    set({ isSaving: true })
    const stamped: Project = { ...project, updatedAt: new Date() }
    try {
      await saveProjectToDB(stamped)
      set({ project: stamped, lastSavedAt: stamped.updatedAt, isSaving: false })
    } catch (err) {
      console.error('Gagal menyimpan proyek:', err)
      set({ isSaving: false })
    }
  },
}))
