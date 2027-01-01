export type QualityTier = 'basic' | 'medium' | 'premium'
export type WallFinish = 'paint' | 'brick' | 'panel' | 'wood' | 'concrete'
export interface Point2D { x: number; y: number }
export interface ProjectSettings { city: string; quality: QualityTier; pricePerM2: number; wallFinish: WallFinish; wallColor: string }
export interface Project { id: string; name: string; floors: Floor[]; createdAt: Date; updatedAt: Date; settings: ProjectSettings }
export interface Floor { id: string; level: number; height: number; walls: Wall[]; rooms: Room[]; elements: Element[] }
export interface Wall { id: string; start: Point2D; end: Point2D; thickness: number; height: number }
export interface Room { id: string; name: string; polygon: Point2D[]; area: number }
export type ElementType = 'door' | 'window' | 'fence' | 'column' | 'furniture'
export interface Element {
  id: string
  type: ElementType
  name: string
  variant: string
  position: Point2D
  rotation: number
  width: number
  height: number
  depth?: number
}
export interface RABItem { name: string; unit: string; quantity: number; unitPrice: number; total: number }
export interface RABCategory { category: string; items: RABItem[]; subtotal: number }
export interface RABResult { total: number; breakdown: RABCategory[]; contingency: number; grandTotal: number }
export interface MaterialPrice { id: string; name: string; unit: string; price: number }
export interface RABPerM2Summary { areaM2: number; pricePerM2: number; subtotal: number; contingencyRate: number; contingency: number; grandTotal: number }


