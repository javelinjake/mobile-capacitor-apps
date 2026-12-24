import type { FieldPlan } from './types'
import { BOTTOM, BOTTOM_LEFT, LEFT, MIDDLE, RIGHT, TOP_RIGHT } from './lots'

/** Fields 1 to 10: gathering groups, bushes and lambs. About a hundred sheep by the end. */
export const LOWLAND: FieldPlan[] = [
  { id: 1, name: 'Home Field', tip: 'Drag anywhere to run. Get behind the flock and push it through the gate.', adds: 10, lots: [MIDDLE], seconds: 60 },
  { id: 2, name: 'Stile Field', tip: 'Eight more, and they’re off to one side. Go round them before you push.', adds: 8, lots: [LEFT], seconds: 60 },
  { id: 3, name: 'Three Corners', tip: 'Ten more sheep, in three lots. Bring them together first.', adds: 10, lots: [MIDDLE, LEFT, RIGHT], seconds: 75 },
  { id: 4, name: 'Bramble End', tip: 'Mind the brambles. Sheep go round them, and so do you.', adds: 10, lots: [BOTTOM_LEFT, RIGHT], bushes: [{ x: 0.5, y: 0.56, r: 34 }], seconds: 75 },
  { id: 5, name: 'Lambing', tip: 'Eighteen lambs. They’re quick, but they stick close to the others.', adds: 12, lambs: 18, lots: [MIDDLE, LEFT, RIGHT], bushes: [{ x: 0.3, y: 0.52, r: 26 }, { x: 0.72, y: 0.6, r: 30 }], seconds: 90 },
  { id: 6, name: 'Far Hedge', tip: 'Two lots, a long way apart. Fetch the far one first.', adds: 10, lambs: 6, lots: [BOTTOM_LEFT, TOP_RIGHT], seconds: 90 },
  { id: 7, name: 'The Orchard', tip: 'Four apple trees and four lots of sheep. Take the long way round.', adds: 10, lambs: 8, lots: [LEFT, RIGHT, BOTTOM_LEFT, TOP_RIGHT], bushes: [{ x: 0.36, y: 0.46, r: 20 }, { x: 0.64, y: 0.46, r: 20 }, { x: 0.36, y: 0.72, r: 20 }, { x: 0.64, y: 0.72, r: 20 }], seconds: 105 },
  { id: 8, name: 'Lane End', tip: 'All of them, right at the bottom. A long steady push.', adds: 10, lambs: 10, lots: [BOTTOM], seconds: 90 },
  { id: 9, name: 'Nettle Bank', tip: 'Three lots with nettles between them. Don’t rush the corners.', adds: 12, lambs: 12, lots: [LEFT, RIGHT, BOTTOM_LEFT], bushes: [{ x: 0.5, y: 0.5, r: 24 }, { x: 0.5, y: 0.74, r: 30 }, { x: 0.86, y: 0.5, r: 22 }], seconds: 105 },
  { id: 10, name: 'Market Day', tip: 'Everyone you’ve kept, in four lots. Gather, then go.', adds: 13, lambs: 14, lots: [MIDDLE, LEFT, RIGHT, BOTTOM_LEFT], seconds: 120 },
]
