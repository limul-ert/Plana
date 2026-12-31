import { create } from 'zustand'
import type { Project, Floor, Wall, Point2D, QualityTier } from '../types'
import { polygonAreaM2 } from '../engine/geometry'
import { DEFAULT_PRICE_PER_M2 } from '../engine/rabEngine'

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
    city: 'Jakarta',
    quality: 'medium',
    pricePerM2: DEFAULT_PRICE_PER_M2.medium,
  },
})

interface ProjectState {
  project: Project
  activeFloorLevel: number
  setProjectName: (name: string) => void
  setQuality: (quality: QualityTier) => void
  setPricePerM2: (price: number) => void
  setActiveFloor: (level: number) => void
  addWall: (start: Point2D, end: Point2D) => void
  removeWall: (wallId: string) => void
  addRoom: (polygon: Point2D[], name?: string) => void
  removeRoom: (roomId: string) => void
  updateRoomName: (roomId: string, name: string) => void
  addFloor: () => void
  resetProject: () => void
}

export const useProjectStore = create<ProjectState>((set) => ({
  project: createDefaultProject(),
  activeFloorLevel: 0,

  setProjectName: (name) =>
    set((state) => ({
      project: { ...state.project, name, updatedAt: new Date() },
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
    }),
}))
