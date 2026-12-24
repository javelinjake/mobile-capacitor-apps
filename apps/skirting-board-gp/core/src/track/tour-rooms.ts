import type { TourLayoutId } from '../ids'
import type { Room } from './room'
import type { RouteDefinition } from './route'
import { block, onLegs } from './furniture'
import { backAndLeft, circuit, ramp, START } from './rooms-kit'

/** The rooms only met on tour, as data: the same rules as `rooms.ts`. */
export const TOUR_ROOMS: Record<TourLayoutId, Room> = {
  bathroom: {
    id: 'bathroom',
    edge: 'walls',
    floors: [{ id: 'bathroom', x0: 0, x1: 3.5, z0: 0, z1: 3.2 }],
    obstacles: [
      ...backAndLeft(3.5, 3.2),
      ...onLegs('bath', 0.95, 2.6, 0.06, 0.84, 0.17, 0.5, 0.06),
      block('stool', 1.4, 1.74, 2.22, 2.56, 0.3),
      block('basin', 2.35, 2.7, 1.3, 1.65, 0.62),
      block('duck', 0.72, 0.92, 1.35, 1.52, 0.16),
    ],
  },
  playroom: {
    id: 'playroom',
    edge: 'walls',
    floors: [{ id: 'playroom', x0: 0, x1: 3.9, z0: 0, z1: 3.4 }],
    obstacles: [
      ...backAndLeft(3.9, 3.4),
      block('blocks', 1.75, 2.12, 0.98, 1.35, 0.5),
      block('horse', 0.2, 0.85, 0.45, 1.05, 0.62),
      block('dolls-house', 2.95, 3.65, 0.08, 0.62, 0.95),
      block('drum', 1.75, 2.1, 2.24, 2.59, 0.24),
    ],
  },
  cellar: {
    id: 'cellar',
    edge: 'walls',
    floors: [{ id: 'cellar', x0: 0, x1: 3.6, z0: 0, z1: 3.05 }],
    obstacles: [
      ...backAndLeft(3.6, 3.05),
      block('rack', 2.62, 2.88, 1.05, 1.95, 0.85),
      block('coal', 0, 0.2, 2.8, 3.02, 0.12),
    ],
  },
  utility: {
    id: 'utility',
    edge: 'walls',
    floors: [{ id: 'utility', x0: 0, x1: 3.2, z0: 0, z1: 2.8 }],
    obstacles: [
      ...backAndLeft(3.2, 2.8),
      block('washer', 0.08, 0.72, 0.02, 0.6, 0.85),
      block('dryer', 0.76, 1.4, 0.02, 0.6, 0.85),
      block('basket', 1.25, 1.75, 1.45, 1.85, 0.32),
      block('iron', 2.2, 2.42, 1.2, 1.7, 0.18),
    ],
  },
  shed: {
    id: 'shed',
    edge: 'walls',
    floors: [{ id: 'shed', x0: 0, x1: 4.0, z0: 0, z1: 2.6 }],
    obstacles: [
      ...backAndLeft(4.0, 2.6),
      block('seeds', 1.7, 2.3, 0.02, 0.5, 0.42),
      block('sack', 1.72, 2.28, 2.1, 2.5, 0.3),
      block('mower', 0.75, 1.15, 1.1, 1.5, 0.36),
      block('pots', 2.86, 3.12, 1.16, 1.42, 0.34),
    ],
  },
  terrace: {
    id: 'terrace',
    edge: 'fence',
    floors: [{ id: 'terrace', x0: 0, x1: 4.2, z0: 0, z1: 3.4 }],
    obstacles: [
      block('fence', 0, 4.2, -0.04, 0, 0.9),
      block('fence', -0.04, 0, 0, 3.4, 0.9),
      block('skylight', 1.2, 2.2, 1.05, 1.65, 0.22),
      ...onLegs('table', 2.35, 2.95, 1.75, 2.3, 0.4, 0.44, 0.04),
      block('lavender', 1.1, 1.75, 1.95, 2.2, 0.3),
      block('gull', 3.55, 3.75, 0.35, 0.55, 0.3),
    ],
  },
}

export const TOUR_ROUTES: Record<TourLayoutId, RouteDefinition> = {
  /** Under the bath, and in and out round the stool. */
  bathroom: circuit('bathroom', [
    { x: 3.05, z: 2.75, radius: 0.42, mark: { name: 'start', at: 0.2 } },
    { x: 1.95, z: 2.75, radius: 0.36 },
    { x: 1.95, z: 1.9, radius: 0.36 },
    { x: 1.18, z: 1.9, radius: 0.36 },
    { x: 1.18, z: 2.75, radius: 0.36 },
    { x: 0.45, z: 2.75, radius: 0.36 },
    { x: 0.45, z: 0.45, radius: 0.45 },
    { x: 3.05, z: 0.45, radius: 0.5 },
  ]),
  /** Up the ramp of blocks to the top of a T, and down the other side. */
  playroom: circuit('playroom', [
    { x: 3.42, z: 2.95, radius: 0.42, mark: START },
    { x: 0.48, z: 2.95, radius: 0.42 },
    { x: 0.48, z: 1.98, radius: 0.42 },
    { x: 1.32, z: 1.98, radius: 0.4 },
    { x: 1.32, z: 0.5, radius: 0.45, mark: { name: 'top', at: 0.5 } },
    { x: 2.56, z: 0.5, radius: 0.45 },
    { x: 2.56, z: 1.98, radius: 0.4 },
    { x: 3.42, z: 1.98, radius: 0.42 },
  ], [ramp('top', 0.2)]),
  /** Back and forth between the racks: the longest way round a small room. */
  cellar: circuit('cellar', [
    { x: 3.15, z: 2.62, radius: 0.5, mark: START },
    { x: 0.46, z: 2.62, radius: 0.36 },
    { x: 0.46, z: 1.88, radius: 0.36 },
    { x: 2.36, z: 1.88, radius: 0.36 },
    { x: 2.36, z: 1.14, radius: 0.36 },
    { x: 0.46, z: 1.14, radius: 0.355 },
    { x: 0.46, z: 0.42, radius: 0.355 },
    { x: 3.15, z: 0.42, radius: 0.5 },
  ]),
  /** A short lap past the washing machine. */
  utility: circuit('utility', [
    { x: 2.78, z: 2.35, radius: 0.45, mark: START },
    { x: 0.5, z: 2.35, radius: 0.5 },
    { x: 0.5, z: 1.02, radius: 0.45 },
    { x: 1.72, z: 0.95, radius: 0.4 },
    { x: 2.1, z: 0.42, radius: 0.4 },
    { x: 2.78, z: 0.42, radius: 0.4 },
  ]),
  /** A dog bone, pinched in the middle by the seeds and the sacks. */
  shed: circuit('shed', [
    { x: 2.75, z: 2.12, radius: 0.36 },
    { x: 2.35, z: 1.62, radius: 0.36, mark: { name: 'start', at: 0.5 } },
    { x: 1.65, z: 1.62, radius: 0.36 },
    { x: 1.25, z: 2.12, radius: 0.36 },
    { x: 0.42, z: 2.12, radius: 0.38 },
    { x: 0.42, z: 0.45, radius: 0.38 },
    { x: 1.25, z: 0.45, radius: 0.36 },
    { x: 1.65, z: 0.95, radius: 0.36 },
    { x: 2.35, z: 0.95, radius: 0.36 },
    { x: 2.75, z: 0.45, radius: 0.36 },
    { x: 3.58, z: 0.45, radius: 0.38 },
    { x: 3.58, z: 2.12, radius: 0.38 },
  ]),
  /** Wide open and fast, with one long climb along the back. */
  terrace: circuit('terrace', [
    { x: 3.65, z: 2.9, radius: 0.85, mark: START },
    { x: 0.55, z: 2.9, radius: 0.8 },
    { x: 0.55, z: 0.52, radius: 0.7, mark: { name: 'top', at: 0.5 } },
    { x: 2.75, z: 0.52, radius: 0.7 },
    { x: 3.65, z: 1.3, radius: 0.6 },
  ], [ramp('top', 0.2)]),
}
