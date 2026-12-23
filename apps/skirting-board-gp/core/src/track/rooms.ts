import type { RoomId, VenueLayoutId } from '../balance'
import type { Corner } from './loop'
import type { Room } from './room'
import type { Rise, RouteDefinition } from './route'
import { block, onLegs } from './furniture'
import { HOUSE } from './house'
import { loop } from './loop'

/**
 * The rooms beyond the first house as data: floors, the furniture a car must miss, and the shape of each circuit. As in
 * `house.ts`, the renderer draws from these numbers and the track tests check against them. Metres; see `geometry.ts`.
 */
const WALL = 0.04

function backAndLeft(width: number, depth: number, height = 2.4) {
  return [block('back-wall', 0, width, -WALL, 0, height), block('left-wall', -WALL, 0, 0, depth, height)]
}

export const ROOMS: Record<RoomId, Room> = {
  bedroom: { id: 'bedroom', edge: 'walls', floors: [HOUSE.floors.bedroom, HOUSE.floors.hallway], obstacles: HOUSE.obstacles },
  landing: {
    id: 'landing',
    edge: 'walls',
    floors: [{ id: 'landing', x0: 0, x1: 3.6, z0: 0, z1: 3.1 }],
    obstacles: [
      ...backAndLeft(3.6, 3.1),
      block('banister', 1.0, 2.6, 1.28, 1.34, 0.6),
      block('linen', 1.25, 1.75, 0.85, 1.2, 0.42),
      block('basket', 1.5, 1.9, 2.48, 2.9, 0.4),
    ],
  },
  study: {
    id: 'study',
    edge: 'walls',
    floors: [{ id: 'study', x0: 0, x1: 3.6, z0: 0, z1: 3.2 }],
    obstacles: [
      ...backAndLeft(3.6, 3.2),
      block('bookcase', 0.3, 1.5, 0, 0.28, 1.5),
      block('globe', 0.9, 1.25, 1.05, 1.4, 0.62),
      ...onLegs('armchair', 0.85, 1.6, 1.62, 2.35, 0.14, 0.42, 0.07),
      block('books', 2.32, 2.58, 0.84, 1.06, 0.3),
      block('books', 1.88, 2.26, 1.8, 2.2, 0.22),
    ],
  },
  kitchen: {
    id: 'kitchen',
    edge: 'walls',
    floors: [{ id: 'kitchen', x0: 0, x1: 3.6, z0: 0, z1: 3.4 }],
    obstacles: [
      ...backAndLeft(3.6, 3.4),
      block('units', 0.02, 2.75, 0, 0.55, 0.9),
      block('fridge', 2.8, 3.4, 0, 0.6, 1.5),
      ...onLegs('table', 0.86, 2.7, 1.3, 2.5, 0.7, 0.74, 0.06),
      block('stool', 1.6, 1.94, 1.28, 1.62, 0.45),
    ],
  },
  lounge: {
    id: 'lounge',
    edge: 'walls',
    floors: [{ id: 'lounge', x0: 0, x1: 3.8, z0: 0, z1: 3.2 }],
    obstacles: [
      ...backAndLeft(3.8, 3.2),
      ...onLegs('sofa', 0.95, 2.75, 0.06, 0.92, 0.17, 0.42, 0.06),
      ...onLegs('coffee-table', 0.95, 1.95, 1.3, 1.85, 0.34, 0.38, 0.05),
      ...onLegs('armchair', 2.85, 3.65, 2.1, 2.95, 0.14, 0.42, 0.07),
    ],
  },
  hall: {
    id: 'hall',
    edge: 'walls',
    floors: [{ id: 'hall', x0: 0, x1: 5.0, z0: 0, z1: 1.95 }],
    obstacles: [
      ...backAndLeft(5.0, 1.95),
      block('radiator', 1.5, 2.9, 0.02, 0.12, 0.62, 0.12),
      block('shoes', 2.05, 2.75, 1.42, 1.72, 0.14),
      block('umbrellas', 4.72, 4.94, 0.06, 0.28, 0.5),
    ],
  },
  garage: {
    id: 'garage',
    edge: 'walls',
    floors: [{ id: 'garage', x0: 0, x1: 3.6, z0: 0, z1: 3.4 }],
    obstacles: [
      ...backAndLeft(3.6, 3.4),
      block('bench', 1.75, 3.45, 0, 0.32, 0.85),
      block('tyres', 0.2, 0.72, 0.5, 1.02, 0.55),
      // The family car on its wheels: the pit straight runs under its boot.
      { id: 'car', x0: 1.62, x1: 2.72, z0: 1.05, z1: 3.3, y0: 0.24, y1: 0.8 },
      block('car-wheel', 1.62, 1.78, 1.35, 1.77, 0.42),
      block('car-wheel', 2.56, 2.72, 1.35, 1.77, 0.42),
      block('car-wheel', 1.62, 1.78, 2.28, 2.7, 0.42),
      block('car-wheel', 2.56, 2.72, 2.28, 2.7, 0.42),
      block('toolbox', 0.95, 1.3, 2.2, 2.45, 0.24),
    ],
  },
  garden: {
    id: 'garden',
    edge: 'fence',
    floors: [{ id: 'garden', x0: 0, x1: 4.0, z0: 0, z1: 3.4 }],
    obstacles: [
      block('fence', 0, 4.0, -WALL, 0, 0.9),
      block('fence', -WALL, 0, 0, 3.4, 0.9),
      block('pot', 1.35, 1.7, 1.15, 1.5, 0.36),
      block('pot', 1.75, 1.98, 1.35, 1.58, 0.24),
      block('pond', 1.0, 2.1, 1.85, 2.45, 0.05),
      block('watering-can', 2.9, 3.2, 1.0, 1.25, 0.3),
      block('gnome', 0.12, 0.3, 0.3, 0.48, 0.4),
    ],
  },
  loft: {
    id: 'loft',
    edge: 'walls',
    floors: [{ id: 'loft', x0: 0, x1: 3.6, z0: 0, z1: 3.0 }],
    obstacles: [
      ...backAndLeft(3.6, 3.0),
      block('tank', 0.15, 0.85, 0.12, 0.82, 0.75),
      block('box', 1.72, 2.12, 0.92, 1.28, 0.36),
      block('box', 2.62, 3.1, 2.22, 2.68, 0.42),
      block('trunk', 0.85, 1.75, 1.72, 2.05, 0.34),
      // A low cardboard tunnel the back straight runs through.
      { id: 'tunnel', x0: 1.95, x1: 2.75, z0: 0.22, z1: 0.78, y0: 0.18, y1: 0.42 },
      block('tunnel-side', 1.95, 2.75, 0.22, 0.26, 0.18),
      block('tunnel-side', 1.95, 2.75, 0.74, 0.78, 0.18),
    ],
  },
  conservatory: {
    id: 'conservatory',
    edge: 'glass',
    floors: [{ id: 'conservatory', x0: 0, x1: 3.5, z0: 0, z1: 3.2 }],
    obstacles: [
      block('back-wall', 0, 3.5, -WALL, 0, 2.0),
      block('left-wall', -WALL, 0, 0, 3.2, 2.0),
      ...onLegs('wicker', 0.78, 1.12, 1.35, 1.9, 0.2, 0.4, 0.04),
      block('palm', 0.95, 1.25, 0.8, 1.02, 0.3),
      block('cactus', 1.75, 1.95, 1.54, 1.66, 0.2),
      block('cactus', 2.35, 2.5, 1.54, 1.66, 0.14),
    ],
  },
  club: {
    id: 'club',
    edge: 'walls',
    floors: [{ id: 'club', x0: 0, x1: 4.2, z0: 0, z1: 3.4 }],
    obstacles: [
      ...backAndLeft(4.2, 3.4),
      block('stage', 1.25, 2.95, 0, 0.5, 0.26),
      block('chairs', 1.8, 2.4, 2.7, 3.05, 0.5),
      block('urn', 1.05, 1.25, 1.55, 1.75, 0.35),
    ],
  },
  cup: {
    id: 'cup',
    edge: 'walls',
    floors: [{ id: 'cup', x0: 0, x1: 4.2, z0: 0, z1: 3.6 }],
    obstacles: [
      ...backAndLeft(4.2, 3.6),
      block('dresser', 0.1, 1.35, 0, 0.36, 1.35),
      block('podium', 0.95, 1.55, 1.75, 2.1, 0.3),
      ...onLegs('dining-table', 2.32, 2.7, 1.62, 1.92, 0.7, 0.74, 0.04),
      block('grandstand', 1.0, 3.2, 2.62, 2.84, 0.3),
    ],
  },
}

const ramp = (at: string, height: number, plateau = 0.2): Rise => ({ at, height, plateau, ramp: height * 5.2 })

function circuit(id: string, corners: Corner[], rises: Rise[] = []): RouteDefinition {
  return { id, start: 'start', rises, waypoints: loop(corners) }
}

const START = { name: 'start', at: 0.35 }

/** The back half of the study, shared by both ways round. */
const STUDY_BACK: Corner[] = [
  { x: 0.5, z: 2.75, radius: 0.5 },
  { x: 0.5, z: 0.58, radius: 0.5 },
]

export const VENUE_ROUTES: Record<VenueLayoutId, RouteDefinition> = {
  /** Up a ramp of books along the back, down the far side, and round the washing basket. */
  landing: circuit('landing', [
    { x: 0.45, z: 2.62, radius: 0.45 },
    { x: 0.45, z: 0.45, radius: 0.45, mark: { name: 'top', at: 0.5 } },
    { x: 3.15, z: 0.45, radius: 0.45 },
    { x: 3.15, z: 2.62, radius: 0.45, mark: { name: 'start', at: 0.4 } },
    { x: 2.3, z: 2.62, radius: 0.4 },
    { x: 1.9, z: 2.07, radius: 0.36 },
    { x: 1.5, z: 2.07, radius: 0.36 },
    { x: 1.1, z: 2.62, radius: 0.36 },
  ], [ramp('top', 0.18)]),
  /** The long way round: out past the desk lamp and back. */
  study: circuit('study', [
    { x: 3.1, z: 2.75, radius: 0.5, mark: { name: 'start', at: 0.62 } },
    ...STUDY_BACK,
    { x: 3.1, z: 0.58, radius: 0.5 },
  ]),
  /** In and out under the table. */
  kitchen: circuit('kitchen', [
    { x: 3.12, z: 2.92, radius: 0.5, mark: START },
    { x: 0.48, z: 2.92, radius: 0.5 },
    { x: 0.48, z: 0.98, radius: 0.42 },
    { x: 1.32, z: 0.98, radius: 0.42 },
    { x: 1.32, z: 2.02, radius: 0.42 },
    { x: 2.22, z: 2.02, radius: 0.42 },
    { x: 2.22, z: 0.98, radius: 0.42 },
    { x: 3.12, z: 0.98, radius: 0.42 },
  ]),
  /** Behind the coffee table, under the sofa and round the armchair. */
  lounge: circuit('lounge', [
    { x: 2.4, z: 2.72, radius: 0.5, mark: START },
    { x: 0.5, z: 2.72, radius: 0.5 },
    { x: 0.5, z: 0.5, radius: 0.5 },
    { x: 3.35, z: 0.5, radius: 0.5 },
    { x: 3.35, z: 1.62, radius: 0.5 },
    { x: 2.4, z: 1.62, radius: 0.42 },
  ]),
  /** Long and thin, with a swerve round the shoes. */
  hall: circuit('hall', [
    { x: 4.55, z: 1.5, radius: 0.5, mark: { name: 'start', at: 0.3 } },
    { x: 3.1, z: 1.5, radius: 0.36 },
    { x: 2.72, z: 1.06, radius: 0.36 },
    { x: 1.98, z: 1.06, radius: 0.36 },
    { x: 1.6, z: 1.5, radius: 0.36 },
    { x: 0.45, z: 1.5, radius: 0.5 },
    { x: 0.45, z: 0.42, radius: 0.5 },
    { x: 4.55, z: 0.42, radius: 0.5 },
  ]),
  /** Under the family car, past the workbench and home over a plank. */
  garage: circuit('garage', [
    { x: 3.12, z: 2.95, radius: 0.5, mark: { name: 'start', at: 0.1 } },
    { x: 0.5, z: 2.95, radius: 0.5 },
    { x: 0.5, z: 1.5, radius: 0.42 },
    { x: 1.32, z: 1.5, radius: 0.4 },
    { x: 1.32, z: 0.66, radius: 0.4 },
    { x: 3.12, z: 0.66, radius: 0.5 },
  ]),
  /** Round the pots and the pond. */
  garden: circuit('garden', [
    { x: 2.75, z: 2.9, radius: 0.45, mark: START },
    { x: 0.62, z: 2.9, radius: 0.55 },
    { x: 0.55, z: 1.5, radius: 0.6 },
    { x: 1.0, z: 0.55, radius: 0.45 },
    { x: 2.3, z: 0.62, radius: 0.5 },
    { x: 2.55, z: 1.6, radius: 0.4 },
    { x: 3.55, z: 1.6, radius: 0.42 },
    { x: 3.4, z: 2.75, radius: 0.4 },
  ]),
  /** Through the cardboard tunnel and between the boxes. */
  loft: circuit('loft', [
    { x: 2.28, z: 2.52, radius: 0.42, mark: START },
    { x: 0.5, z: 2.52, radius: 0.42 },
    { x: 0.5, z: 1.35, radius: 0.42 },
    { x: 1.35, z: 1.35, radius: 0.4 },
    { x: 1.35, z: 0.5, radius: 0.4 },
    { x: 3.12, z: 0.5, radius: 0.5 },
    { x: 3.12, z: 1.65, radius: 0.42 },
    { x: 2.28, z: 1.65, radius: 0.4 },
  ]),
  /** A tight hairpin in the middle of a square. */
  conservatory: circuit('conservatory', [
    { x: 3.02, z: 2.72, radius: 0.36, mark: START },
    { x: 0.48, z: 2.72, radius: 0.5 },
    { x: 0.48, z: 0.48, radius: 0.5 },
    { x: 3.02, z: 0.48, radius: 0.36 },
    { x: 3.02, z: 1.22, radius: 0.36 },
    { x: 1.48, z: 1.22, radius: 0.36 },
    { x: 1.48, z: 1.98, radius: 0.36 },
    { x: 3.02, z: 1.98, radius: 0.36 },
  ]),
  /** A big figure of eight with a bridge in the middle of the hall. */
  club: circuit('club', [
    { x: 0.5, z: 0.62, radius: 0.5, mark: { name: 'cross-under', at: 0.5 } },
    { x: 3.7, z: 2.85, radius: 0.5 },
    { x: 3.7, z: 0.62, radius: 0.5, mark: { name: 'cross-over', at: 0.5 } },
    { x: 0.5, z: 2.85, radius: 0.5, mark: { name: 'start', at: 0.5 } },
  ], [{ at: 'cross-over', height: 0.14, plateau: 0.3, ramp: 0.75 }]),
  /** The final: a loop over its own back straight, then all the way round the dining room. */
  cup: circuit('cup', [
    { x: 3.7, z: 3.15, radius: 0.5, mark: START },
    { x: 0.5, z: 3.15, radius: 0.5 },
    { x: 0.5, z: 1.2, radius: 0.5, mark: { name: 'cross-under', at: 0.53 } },
    { x: 3.02, z: 1.2, radius: 0.42 },
    { x: 3.02, z: 2.3, radius: 0.42 },
    { x: 2.0, z: 2.3, radius: 0.42, mark: { name: 'cross-over', at: 0.61 } },
    { x: 2.0, z: 0.5, radius: 0.42 },
    { x: 3.7, z: 0.5, radius: 0.5 },
  ], [{ at: 'cross-over', height: 0.14, plateau: 0.3, ramp: 0.75 }]),
}

/** The study's short way: off the back straight, down between the books and back in at the front. */
export const STUDY_SHORT: RouteDefinition = circuit('study-short', [
  { x: 2.65, z: 2.75, radius: 0.42, mark: { name: 'start', at: 0.42 } },
  ...STUDY_BACK,
  { x: 1.9, z: 0.58, radius: 0.38 },
  { x: 1.9, z: 1.38, radius: 0.36 },
  { x: 2.65, z: 1.38, radius: 0.36 },
])
