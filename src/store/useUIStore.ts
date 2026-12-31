import { create } from 'zustand'
import type { Point2D } from '../types'

export type ToolType = 'select' | 'wall' | 'room'
export type ViewMode = '2d' | '3d'
export type ThemeMode = 'light' | 'dark'
export type RightTab = 'properties' | 'rab'

interface UIState {
  activeTool: ToolType
  viewMode: ViewMode
  theme: ThemeMode
  rightTab: RightTab
  cursorCm: Point2D
  zoom: number
  selectedRoomId: string | null
  setActiveTool: (tool: ToolType) => void
  setViewMode: (mode: ViewMode) => void
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  setRightTab: (tab: RightTab) => void
  setCursorCm: (pos: Point2D) => void
  setSelectedRoomId: (id: string | null) => void
}

export const useUIStore = create<UIState>((set) => ({
  activeTool: 'wall',
  viewMode: '2d',
  theme: 'light',
  rightTab: 'properties',
  cursorCm: { x: 0, y: 0 },
  zoom: 0.5,
  selectedRoomId: null,
  setActiveTool: (tool) => set({ activeTool: tool, selectedRoomId: null }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () =>
    set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
  setRightTab: (tab) => set({ rightTab: tab }),
  setCursorCm: (pos) => set({ cursorCm: pos }),
  setSelectedRoomId: (id) => set({ selectedRoomId: id }),
}))
