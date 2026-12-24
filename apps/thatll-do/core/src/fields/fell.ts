import type { FieldPlan } from './types'
import { BOTTOM, BOTTOM_LEFT, BOTTOM_RIGHT, MIDDLE, TOP_RIGHT } from './lots'

/** Fields 21 to 30: walls to steer round, bridges, and a road with a car now and then. Three hundred sheep at the end. */
export const FELL: FieldPlan[] = [
  { id: 21, name: 'The Long Wall', tip: 'A wall with only one end. Steer the flock round it.', adds: 8, lambs: 18, rams: 2, lots: [BOTTOM_LEFT], crossings: [{ kind: 'wall', y: 0.56, ways: [{ x: 0.82, width: 0.36 }] }], seconds: 150 },
  { id: 22, name: 'Beck Bridge', tip: 'Sheep won’t paddle. Everyone goes over the bridge.', adds: 8, lambs: 18, rams: 2, lots: [BOTTOM], crossings: [{ kind: 'stream', y: 0.55, ways: [{ x: 0.5, width: 0.28 }] }], seconds: 150 },
  { id: 23, name: 'Back Road', tip: 'There’s a road. The odd car stops for sheep, and beeps about it.', adds: 8, lambs: 16, rams: 2, lots: [BOTTOM], road: { y: 0.52, every: 20 }, seconds: 240 },
  { id: 24, name: 'Zigzag', tip: 'Two walls, one from each side. There and back again.', adds: 8, lambs: 18, rams: 2, lots: [BOTTOM], crossings: [{ kind: 'wall', y: 0.68, ways: [{ x: 0.2, width: 0.4 }] }, { kind: 'wall', y: 0.46, ways: [{ x: 0.8, width: 0.4 }] }], seconds: 180 },
  { id: 25, name: 'Gap in the Wall', tip: 'Two gaps in the wall. Choose one, or they’ll split.', adds: 8, lambs: 20, rams: 2, lots: [BOTTOM_LEFT, BOTTOM_RIGHT], crossings: [{ kind: 'wall', y: 0.56, ways: [{ x: 0.25, width: 0.26 }, { x: 0.75, width: 0.26 }] }], seconds: 180 },
  { id: 26, name: 'Two Bridges', tip: 'Some are over the water already. Bring the rest across to them.', adds: 8, lambs: 20, rams: 2, lots: [BOTTOM_LEFT, TOP_RIGHT], crossings: [{ kind: 'stream', y: 0.58, ways: [{ x: 0.26, width: 0.26 }, { x: 0.76, width: 0.26 }] }], seconds: 165 },
  { id: 27, name: 'Milk Round', tip: 'A busier road, and a small gate after it. Let the car go first.', adds: 8, lambs: 18, rams: 2, lots: [BOTTOM], gate: { width: 0.9 }, road: { y: 0.42, every: 20 }, seconds: 240 },
  { id: 28, name: 'Raven Crag', tip: 'Over the beck, then round the wall. Keep the rams at the front.', adds: 8, lambs: 20, rams: 3, lots: [BOTTOM], crossings: [{ kind: 'stream', y: 0.68, ways: [{ x: 0.7, width: 0.3 }] }, { kind: 'wall', y: 0.46, ways: [{ x: 0.24, width: 0.44 }] }], seconds: 195 },
  { id: 29, name: 'Top Road', tip: 'A bridge, a road and three hundred nervous feet. Nearly there.', adds: 8, lambs: 22, rams: 3, lots: [BOTTOM], crossings: [{ kind: 'stream', y: 0.64, ways: [{ x: 0.5, width: 0.32 }] }], road: { y: 0.42, every: 18 }, seconds: 180 },
  { id: 30, name: 'The Big Gather', tip: 'Three hundred sheep, one gate. You’ll need all of them.', adds: 8, lambs: 30, rams: 3, lots: [MIDDLE], seconds: 240 },
]
