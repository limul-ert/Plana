import { create } from 'zustand'
import type { Point2D } from '../types'

export type ToolType = 'select' | 'wall' | 'room'
export type ViewMode = '2d' | '3d'
export type ThemeMode = 'light' | 'dark'
export type RightTab = 'properties' | 'rab'

interface CanvasSize {
  width: number
  height: number
}

interface UIState {
  activeTool: ToolType
  viewMode: ViewMode
  theme: ThemeMode
  rightTab: RightTab
  cursorCm: Point2D
  zoom: number
  pan: Point2D
  canvasSize: CanvasSize
  panelWidth: number
  selectedRoomId: string | null
  selectedWallId: string | null
  projectsModalOpen: boolean
  setActiveTool: (tool: ToolType) => void
  setViewMode: (mode: ViewMode) => void
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  setRightTab: (tab: RightTab) => void
  setCursorCm: (pos: Point2D) => void
  setSelectedRoomId: (id: string | null) => void
  setSelectedWallId: (id: string | null) => void
  setZoom: (zoom: number) => void
  setPan: (pan: Point2D) => void
  zoomAt: (factor: number, anchorPx: Point2D) => void
  zoomCenter: (factor: number) => void
  resetView: () => void
  setCanvasSize: (size: CanvasSize) => void
  setPanelWidth: (width: number) => void
  setProjectsModalOpen: (open: boolean) => void
}

const clampZoom = (z: number) => Math.min(4, Math.max(0.2, z))

export const useUIStore = create<UIState>((set, get) => ({
  activeTool: 'wall',
  viewMode: '2d',
  theme: 'light',
  rightTab: 'rab',
  cursorCm: { x: 0, y: 0 },
  zoom: 1,
  pan: { x: 40, y: 40 },
  canvasSize: { width: 800, height: 600 },
  panelWidth: 380,
  selectedRoomId: null,
  selectedWallId: null,
  projectsModalOpen: false,

  setActiveTool: (tool) =>
    set({ activeTool: tool, selectedRoomId: null, selectedWallId: null }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () =>
    set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
  setRightTab: (tab) => set({ rightTab: tab }),
  setCursorCm: (pos) => set({ cursorCm: pos }),
  setSelectedRoomId: (id) =>
    set({ selectedRoomId: id, selectedWallId: id ? null : get().selectedWallId }),
  setSelectedWallId: (id) =>
    set({ selectedWallId: id, selectedRoomId: id ? null : get().selectedRoomId }),
  setZoom: (zoom) => set({ zoom: clampZoom(zoom) }),
  setPan: (pan) => set({ pan }),

  zoomAt: (factor, anchorPx) =>
    set((state) => {
      const nextZoom = clampZoom(state.zoom * factor)
      if (nextZoom === state.zoom) return {}
      const worldX = (anchorPx.x - state.pan.x) / state.zoom
      const worldY = (anchorPx.y - state.pan.y) / state.zoom
      return {
        zoom: nextZoom,
        pan: {
          x: anchorPx.x - worldX * nextZoom,
          y: anchorPx.y - worldY * nextZoom,
        },
      }
    }),

  zoomCenter: (factor) => {
    const { canvasSize, zoomAt } = get()
    zoomAt(factor, { x: canvasSize.width / 2, y: canvasSize.height / 2 })
  },

  resetView: () => set({ zoom: 1, pan: { x: 40, y: 40 } }),

  setCanvasSize: (canvasSize) => set({ canvasSize }),

  setPanelWidth: (width) =>
    set({ panelWidth: Math.min(640, Math.max(280, width)) }),

  setProjectsModalOpen: (open) => set({ projectsModalOpen: open }),
}))
