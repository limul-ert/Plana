import { create } from 'zustand'
import type { Project, Floor, Wall, Point2D } from '../types'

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
  },
})

interface ProjectState {
  project: Project
  activeFloorLevel: number
  setProjectName: (name: string) => void
  setActiveFloor: (level: number) => void
  addWall: (start: Point2D, end: Point2D) => void
  removeWall: (wallId: string) => void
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
