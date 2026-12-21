import type { LayoutId } from '../balance'
import type { RouteDefinition, Waypoint } from './route'

/**
 * The first house as data: the bedroom's floor and furniture footprints, the hallway beyond its door, and the
 * routes of its four circuits. The renderer draws from these numbers and the track tests check against them, so a
 * car never drives through a bed leg the player can see. Metres; see `geometry.ts` for the axes.
 *
 * Toy scale: the room is a real room, the cars and track are drawn about three times the size of a die-cast toy so a
 * phone can show them (a car is 24 cm long). The spec's smaller scale is recorded in the product's change file.
 */
export interface TrackDimensions {
  /** Centre of each lane from the centreline. */
  laneOffset: number
  /** Road edge (inner face of the rail) from the centreline. */
  halfWidth: number
  rail: { width: number, height: number }
  car: { length: number, width: number, height: number }
  /** Bend radius limit for the centreline. */
  minRadius: number
  /** Steepest rise over run. */
  maxGrade: number
  /** Thickness of a raised deck. */
  deck: number
  /** Room between a car's roof and anything above it. */
  headroom: number
  /** Gap between two runs of track side by side, rail to rail. */
  gap: number
}

export const TRACK: TrackDimensions = {
  laneOffset: 0.075,
  halfWidth: 0.17,
  rail: { width: 0.02, height: 0.035 },
  car: { length: 0.24, width: 0.11, height: 0.085 },
  minRadius: 0.35,
  maxGrade: 0.3,
  deck: 0.03,
  headroom: 0.02,
  gap: 0.05,
}

/** An axis-aligned box on the plan: a footprint from `x0,z0` to `x1,z1`, occupying heights `y0` to `y1`. */
export interface Box {
  id: string
  x0: number
  x1: number
  z0: number
  z1: number
  y0: number
  y1: number
}

export interface Floor {
  id: string
  x0: number
  x1: number
  z0: number
  z1: number
}

export interface House {
  /** The bedroom's floor, and the hallway beyond the left wall's doorway. */
  floors: { bedroom: Floor, hallway: Floor }
  /** The doorway in the left wall (x = 0), from `z0` to `z1`. */
  door: { z0: number, z1: number, height: number }
  wallHeight: number
  /** Things a car must never touch. The bed's frame is raised: cars run underneath it. */
  obstacles: Box[]
}

function leg(id: string, x: number, z: number, size: number, height: number): Box {
  return { id, x0: x, x1: x + size, z0: z, z1: z + size, y0: 0, y1: height }
}

/** Four legs inset at the corners of a footprint, and the raised body they carry. */
function onLegs(id: string, x0: number, x1: number, z0: number, z1: number, under: number, top: number, size: number): Box[] {
  return [
    { id, x0, x1, z0, z1, y0: under, y1: top },
    leg(`${id}-leg`, x0, z0, size, under),
    leg(`${id}-leg`, x1 - size, z0, size, under),
    leg(`${id}-leg`, x0, z1 - size, size, under),
    leg(`${id}-leg`, x1 - size, z1 - size, size, under),
  ]
}

const WALL = 0.04

export const HOUSE: House = {
  floors: {
    bedroom: { id: 'bedroom', x0: 0, x1: 3.6, z0: 0, z1: 3.4 },
    hallway: { id: 'hallway', x0: -1.35, x1: 0, z0: 0, z1: 3.4 },
  },
  door: { z0: 2.25, z1: 3.38, height: 2.0 },
  wallHeight: 2.4,
  obstacles: [
    ...onLegs('bed', 0, 1.0, 0, 2.05, 0.24, 0.5, 0.06),
    { id: 'nightstand', x0: 1.08, x1: 1.5, z0: 0.02, z1: 0.42, y0: 0, y1: 0.55 },
    ...onLegs('desk', 2.56, 3.6, 0.02, 0.62, 0.7, 0.75, 0.05),
    ...onLegs('chair', 2.66, 3.1, 0.74, 1.19, 0.42, 0.46, 0.035),
    { id: 'back-wall', x0: -1.35, x1: 3.6, z0: -WALL, z1: 0, y0: 0, y1: 2.4 },
    { id: 'left-wall', x0: -WALL, x1: 0, z0: 0, z1: 2.25, y0: 0, y1: 2.4 },
    { id: 'left-wall', x0: -WALL, x1: 0, z0: 3.38, z1: 3.4, y0: 0, y1: 2.4 },
  ],
}

/** Figure-of-eight: two lobes round these centres, crossing at the midpoint on a bridge. */
const LOBE_RADIUS = 0.52
const LEFT_LOBE = { x: 1.1, z: 2.25 }
const RIGHT_LOBE = { x: 2.7, z: 2.25 }
const CROSS = { x: (LEFT_LOBE.x + RIGHT_LOBE.x) / 2, z: LEFT_LOBE.z }
/** Angle of the diagonals: each is tangent to both lobes. */
const DIAGONAL = Math.asin(2 * LOBE_RADIUS / (RIGHT_LOBE.x - LEFT_LOBE.x))
const BRIDGE = { height: 0.14, plateau: 0.28, ramp: 0.7 }

function along(from: { x: number, z: number }, heading: number, distance: number) {
  return { x: from.x + distance * Math.cos(heading), z: from.z + distance * Math.sin(heading) }
}

/** The flyover's right lobe and both diagonals. */
const RIGHT_LOOP: Waypoint[] = [
  { name: 'cross-under', ...CROSS, heading: -DIAGONAL, radius: LOBE_RADIUS },
  { name: 'start', ...along(CROSS, -DIAGONAL, 0.34), heading: -DIAGONAL, radius: LOBE_RADIUS, word: 'LSL' },
  { name: 'east', x: RIGHT_LOBE.x + LOBE_RADIUS, z: RIGHT_LOBE.z, heading: Math.PI / 2, radius: LOBE_RADIUS, word: 'LSL' },
  { name: 'cross-over', ...CROSS, heading: Math.PI + DIAGONAL, radius: LOBE_RADIUS, word: 'RSR' },
]

/** Bends of the desk loop. Each waypoint sits where a bend ends, so the stretches between run straight up and across. */
const DESK_BEND = 0.36
/** Each bend stops this far short of straight. Exactly straight, rounding could send the join round a full circle. */
const EASE = 0.002
const FAR_SIDE = 3.36
/** Where the far side starts bending back, so the bend ends on the diagonal to the crossing. */
const FAR_BEND = CROSS.z + ((FAR_SIDE - LOBE_RADIUS - CROSS.x) * Math.sin(DIAGONAL) - LOBE_RADIUS) / Math.cos(DIAGONAL)
const DESK_START = along(CROSS, -DIAGONAL, 0.34)
/** The right lobe opened out: up past the chair, under the desk and back down the far wall. */
const DESK_LOOP: Waypoint[] = [
  { name: 'cross-under', ...CROSS, heading: -DIAGONAL, radius: LOBE_RADIUS },
  { name: 'start', ...DESK_START, heading: -DIAGONAL, radius: DESK_BEND, word: 'RSR' },
  { name: 'desk-up', x: DESK_START.x + DESK_BEND * (1 - Math.sin(DIAGONAL)) + EASE, z: 0.7, heading: -Math.PI / 2, radius: DESK_BEND, word: 'LSL' },
  { name: 'desk', x: 2.8, z: 0.7 - DESK_BEND - EASE, heading: 0, radius: DESK_BEND, word: 'LSL' },
  { name: 'desk-down', x: FAR_SIDE, z: 0.7, heading: Math.PI / 2, radius: LOBE_RADIUS },
  { name: 'desk-round', x: FAR_SIDE, z: FAR_BEND - EASE, heading: Math.PI / 2, radius: LOBE_RADIUS, word: 'LSL' },
  { name: 'cross-over', ...CROSS, heading: Math.PI + DIAGONAL, radius: LOBE_RADIUS, word: 'RSR' },
]

export const LAYOUTS: Record<LayoutId, RouteDefinition> = {
  /** A plain oval whose left end runs under the foot of the bed. */
  bedroom: {
    id: 'bedroom',
    start: 'start',
    rises: [],
    waypoints: [
      { name: 'start', x: 1.95, z: 2.92, heading: Math.PI, radius: 0.72 },
      { x: 0.6, z: 2.2, heading: Math.PI * 1.5, radius: 0.72 },
      { x: 1.95, z: 1.48, heading: 0, radius: 0.72 },
      { x: 3.3, z: 2.2, heading: Math.PI / 2, radius: 0.72 },
    ],
  },
  /** A figure of eight with a bridge where the diagonals cross. The left lobe runs under the bed. */
  flyover: {
    id: 'flyover',
    start: 'start',
    rises: [{ at: 'cross-over', ...BRIDGE }],
    waypoints: [
      ...RIGHT_LOOP,
      { name: 'west', x: LEFT_LOBE.x - LOBE_RADIUS, z: LEFT_LOBE.z, heading: Math.PI / 2, radius: LOBE_RADIUS, word: 'RSR' },
    ],
  },
  /** The flyover with its right lobe taken up the room and under the desk. */
  desk: {
    id: 'desk',
    start: 'start',
    rises: [{ at: 'cross-over', ...BRIDGE }],
    waypoints: [
      ...DESK_LOOP,
      { name: 'west', x: LEFT_LOBE.x - LOBE_RADIUS, z: LEFT_LOBE.z, heading: Math.PI / 2, radius: LOBE_RADIUS, word: 'RSR' },
    ],
  },
  /** The desk circuit with its left lobe opened out through the doorway and round the hallway. */
  hallway: {
    id: 'hallway',
    start: 'start',
    rises: [{ at: 'cross-over', ...BRIDGE }],
    waypoints: [
      ...DESK_LOOP,
      { name: 'west', x: LEFT_LOBE.x - LOBE_RADIUS, z: LEFT_LOBE.z, heading: Math.PI / 2, radius: 0.35, word: 'LSL' },
      { name: 'door-out', x: 0.1, z: 2.25 + 0.35, heading: Math.PI, radius: 0.35, word: 'LSL' },
      { name: 'hall-up', x: -0.3, z: 2.25, heading: Math.PI * 1.5, radius: 0.35, word: 'RSR' },
      { name: 'hall-top', x: -0.65, z: 0.5, heading: Math.PI, radius: 0.35, word: 'RSR' },
      { name: 'hall-down', x: -1.0, z: 2.8, heading: Math.PI / 2, radius: 0.35, word: 'RSR' },
      { name: 'door-in', x: 0.2, z: 3.15, heading: 0, radius: LOBE_RADIUS, word: 'RSR' },
    ],
  },
}

/** Timing lines as fractions of the lap: the end of each sector. The last is the start and finish line. */
export const SECTOR_FRACTIONS = [0.32, 0.66, 1] as const

/** The floors a layout may use: the hallway only once its door is open. */
export function floorsFor(layout: LayoutId, house: House = HOUSE): Floor[] {
  return layout === 'hallway' ? [house.floors.bedroom, house.floors.hallway] : [house.floors.bedroom]
}
