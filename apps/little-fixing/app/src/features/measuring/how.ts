import type { Shape } from '@/world/art/mat/carve'

/** How something is measured: closing the jaws on it, opening them inside it, or running a tape along it. */
export type How = 'outside' | 'inside' | 'tape'

export interface Thing {
  how: How
  shape: Shape
  /** Where a tape goes: along the top of something flat, or across the middle of something round. */
  along: 'top' | 'middle'
}

export const outside = (shape: Shape): Thing => ({ how: 'outside', shape, along: 'middle' })
export const inside = (shape: Shape): Thing => ({ how: 'inside', shape, along: 'middle' })
export const lying = (shape: Shape): Thing => ({ how: 'tape', shape, along: 'top' })
