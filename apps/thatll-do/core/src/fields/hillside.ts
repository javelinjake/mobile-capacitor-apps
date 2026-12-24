import type { FieldPlan } from './types'
import { BOTTOM, BOTTOM_LEFT, BOTTOM_RIGHT, LEFT, MIDDLE, RIGHT, TOP_RIGHT } from './lots'

/** Fields 11 to 20: rams, narrower gates, and two gates in a row. About two hundred sheep by the end. */
export const HILLSIDE: FieldPlan[] = [
  { id: 11, name: 'Two Rams', tip: 'Rams don’t scare easily. The others follow them.', adds: 10, lambs: 14, rams: 2, lots: [MIDDLE, LEFT, RIGHT, BOTTOM_LEFT], seconds: 120 },
  { id: 12, name: 'Long Meadow', tip: 'Bring the three lots together before you push. Twenty-two lambs and one ram.', adds: 12, lambs: 22, rams: 1, lots: [LEFT, MIDDLE, RIGHT], seconds: 120 },
  { id: 13, name: 'Narrow Gate', tip: 'A smaller gate. Push too hard and they’ll jam in it.', adds: 10, lambs: 10, rams: 1, lots: [MIDDLE], gate: { width: 0.7 }, seconds: 105 },
  { id: 14, name: 'Thorn Bank', tip: 'Thorns all down the middle. Pick a side and stay on it.', adds: 12, lambs: 16, rams: 1, lots: [BOTTOM_LEFT, RIGHT], bushes: [{ x: 0.34, y: 0.5, r: 20 }, { x: 0.4, y: 0.66, r: 18 }], seconds: 195 },
  { id: 15, name: 'Two Gates', tip: 'One gate, then another. Keep them moving through both.', adds: 12, lambs: 12, rams: 1, lots: [BOTTOM], crossings: [{ kind: 'wall', y: 0.55, ways: [{ x: 0.5, width: 0.3 }] }], seconds: 120 },
  { id: 16, name: 'The Fold', tip: 'The gate’s in the corner today, and it’s a small one.', adds: 12, lambs: 18, rams: 2, lots: [MIDDLE, BOTTOM_RIGHT], gate: { x: 0.28, width: 0.8 }, seconds: 150 },
  { id: 17, name: 'Stony Brow', tip: 'Two gates, and they don’t line up. Turn the flock between them.', adds: 12, lambs: 14, rams: 1, lots: [BOTTOM], crossings: [{ kind: 'wall', y: 0.56, ways: [{ x: 0.28, width: 0.3 }] }], seconds: 135 },
  { id: 18, name: 'The Dip', tip: 'Four lots, two bushes and two rams who’d rather stay.', adds: 12, lambs: 20, rams: 2, lots: [MIDDLE, LEFT, RIGHT, BOTTOM_LEFT], bushes: [{ x: 0.3, y: 0.66, r: 22 }, { x: 0.74, y: 0.54, r: 22 }], seconds: 165 },
  { id: 19, name: 'Slate Gap', tip: 'A low gate on the right, then a small one home.', adds: 12, lambs: 16, rams: 2, lots: [BOTTOM], gate: { width: 0.8 }, crossings: [{ kind: 'wall', y: 0.56, ways: [{ x: 0.7, width: 0.28 }] }], seconds: 150 },
  { id: 20, name: 'Shepherd’s Rest', tip: 'Some start above the wall and some below. Fetch the low ones first.', adds: 11, lambs: 24, rams: 2, lots: [BOTTOM_LEFT, TOP_RIGHT, BOTTOM_RIGHT], crossings: [{ kind: 'wall', y: 0.58, ways: [{ x: 0.5, width: 0.32 }] }], seconds: 165 },
]
