import { create } from 'zustand'
import type { Point2D, ElementType } from '../types'
import { getDefaultVariant } from '../data/catalog'

export type ToolType = 'select' | 'wall' | 'polyline' | 'room' | 'door' | 'window' | 'fence' | 'column' | 'furniture'
export type ViewMode = '2d' | '3d'
export type ThemeMode = 'light' | 'dark'
export type RightTab = 'properties' | 'rab'
interface CanvasSize { width: number; height: number }

const isElementTool = (t: ToolType): t is ElementType => t === 'door' || t === 'window' || t === 'fence' || t === 'column' || t === 'furniture'

interface UIState {
  activeTool: ToolType; viewMode: ViewMode; theme: ThemeMode; rightTab: RightTab
  cursorCm: Point2D; zoom: number; pan: Point2D; canvasSize: CanvasSize; panelWidth: number
  selectedVariant: string
  selectedRoomId: string | null; selectedWallId: string | null; selectedElementId: string | null
  projectsModalOpen: boolean
  setActiveTool: (tool: ToolType) => void
  setSelectedVariant: (variant: string) => void
  setViewMode: (mode: ViewMode) => void
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  setRightTab: (tab: RightTab) => void
  setCursorCm: (pos: Point2D) => void
  setSelectedRoomId: (id: string | null) => void
  setSelectedWallId: (id: string | null) => void
  setSelectedElementId: (id: string | null) => void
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
  activeTool: 'wall', viewMode: '2d', theme: 'light', rightTab: 'rab',
  cursorCm: { x: 0, y: 0 }, zoom: 1, pan: { x: 40, y: 40 }, canvasSize: { width: 800, height: 600 }, panelWidth: 380,
  selectedVariant: 'panel',
  selectedRoomId: null, selectedWallId: null, selectedElementId: null, projectsModalOpen: false,

  setActiveTool: (tool) => set((s) => ({
    activeTool: tool, selectedRoomId: null, selectedWallId: null, selectedElementId: null,
    selectedVariant: isElementTool(tool) ? getDefaultVariant(tool) : s.selectedVariant,
  })),
  setSelectedVariant: (variant) => set({ selectedVariant: variant }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
  setRightTab: (tab) => set({ rightTab: tab }),
  setCursorCm: (pos) => set({ cursorCm: pos }),
  setSelectedRoomId: (id) => set({ selectedRoomId: id, selectedWallId: id ? null : get().selectedWallId, selectedElementId: id ? null : get().selectedElementId }),
  setSelectedWallId: (id) => set({ selectedWallId: id, selectedRoomId: id ? null : get().selectedRoomId, selectedElementId: id ? null : get().selectedElementId }),
  setSelectedElementId: (id) => set({ selectedElementId: id, selectedRoomId: id ? null : get().selectedRoomId, selectedWallId: id ? null : get().selectedWallId }),
  setZoom: (zoom) => set({ zoom: clampZoom(zoom) }),
  setPan: (pan) => set({ pan }),
  zoomAt: (factor, anchorPx) => set((s) => {
    const nz = clampZoom(s.zoom * factor); if (nz === s.zoom) return {}
    const wx = (anchorPx.x - s.pan.x) / s.zoom, wy = (anchorPx.y - s.pan.y) / s.zoom
    return { zoom: nz, pan: { x: anchorPx.x - wx * nz, y: anchorPx.y - wy * nz } }
  }),
  zoomCenter: (factor) => { const { canvasSize, zoomAt } = get(); zoomAt(factor, { x: canvasSize.width / 2, y: canvasSize.height / 2 }) },
  resetView: () => set({ zoom: 1, pan: { x: 40, y: 40 } }),
  setCanvasSize: (canvasSize) => set({ canvasSize }),
  setPanelWidth: (width) => set({ panelWidth: Math.min(640, Math.max(280, width)) }),
  setProjectsModalOpen: (open) => set({ projectsModalOpen: open }),
}))

