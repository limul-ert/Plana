import { create } from 'zustand'
import type { Point2D } from '../types'

export type ToolType = 'select' | 'wall'

interface UIState {
  activeTool: ToolType
  cursorCm: Point2D
  zoom: number
  setActiveTool: (tool: ToolType) => void
  setCursorCm: (pos: Point2D) => void
}

export const useUIStore = create<UIState>((set) => ({
  activeTool: 'wall',
  cursorCm: { x: 0, y: 0 },
  zoom: 0.5,
  setActiveTool: (tool) => set({ activeTool: tool }),
  setCursorCm: (pos) => set({ cursorCm: pos }),
}))
