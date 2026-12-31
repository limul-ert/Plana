import { create } from 'zustand'
import type { Point2D } from '../types'

export type ToolType = 'select' | 'wall' | 'room'

interface UIState {
  activeTool: ToolType
  cursorCm: Point2D
  zoom: number
  selectedRoomId: string | null
  setActiveTool: (tool: ToolType) => void
  setCursorCm: (pos: Point2D) => void
  setSelectedRoomId: (id: string | null) => void
}

export const useUIStore = create<UIState>((set) => ({
  activeTool: 'wall',
  cursorCm: { x: 0, y: 0 },
  zoom: 0.5,
  selectedRoomId: null,
  setActiveTool: (tool) => set({ activeTool: tool, selectedRoomId: null }),
  setCursorCm: (pos) => set({ cursorCm: pos }),
  setSelectedRoomId: (id) => set({ selectedRoomId: id }),
}))
