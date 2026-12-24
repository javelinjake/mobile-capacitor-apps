import type { BeachPlan } from '../src'

/** The five beaches exactly as the prototype on the design canvas has them, for the bit-for-bit check. */
const castle = { x: 195, y: 470, r: 44 }
export const PROTOTYPE_BEACHES: Record<string, BeachPlan> = {
  'First Paddle': { id: 'p1', name: 'First Paddle', tip: '', slope: 0.035, castle, waves: [1.1, 1.5, 2.1, 2.55] },
  'The Gully': { id: 'p2', name: 'The Gully', tip: '', slope: 0.035, castle, waves: [1.4, 1.9, 2.4, 2.8], lumps: [{ x: 195, y: 300, r: 90, h: -0.7 }, { x: 60, y: 330, r: 110, h: 0.7 }, { x: 330, y: 330, r: 110, h: 0.7 }] },
  'Three Rocks': { id: 'p3', name: 'Three Rocks', tip: '', slope: 0.035, castle: { x: 200, y: 460, r: 44 }, waves: [1.6, 2.2, 2.7, 3.1, 3.3], rocks: [{ x: 90, y: 330, r: 30 }, { x: 205, y: 290, r: 26 }, { x: 318, y: 345, r: 32 }] },
  'Side Swell': { id: 'p4', name: 'Side Swell', tip: '', slope: 0.035, castle: { x: 195, y: 465, r: 44 }, waves: [1.4, 1.9, 2.4, 2.8, 3.0], lean: 0.45 },
  'Big Friday': { id: 'p5', name: 'Big Friday', tip: '', slope: 0.036, castle: { x: 195, y: 480, r: 44 }, waves: [1.5, 2.0, 2.5, 2.9, 3.2, 3.5] },
}
