import type { LayoutId, RoomId } from '../balance'
import type { Box, Floor } from './house'
import type { RouteDefinition } from './route'

/**
 * What the road is covered with where it is not plain track. Each changes how fast a car goes in a race: see
 * `career/config.ts`. `cones` is plain track laid out as a slalom.
 */
export const SURFACES = ['wet', 'rug', 'oil', 'gravel', 'dust', 'sun', 'cones'] as const
export type Surface = typeof SURFACES[number]

/** A stretch of the lap on another surface, as fractions of the lap from the start line. */
export interface Patch {
  surface: Surface
  from: number
  to: number
}

/** A circuit: its route, and the second way round some of them have. */
export interface Circuit {
  layout: LayoutId
  room: RoomId
  route: RouteDefinition
  /** The other way round, sharing everything outside the fork with `route`. */
  other?: RouteDefinition
  /** What is on the road day to day. A race can lay its own instead. */
  patches: Patch[]
}

/** A room as the track checks and the renderer both read it. Furniture a car must miss, and the floor it stands on. */
export interface Room {
  id: RoomId
  floors: Floor[]
  obstacles: Box[]
  /** `walls`: a back and a left wall. `glass`: the same, glazed. `fence`: outdoors. */
  edge: 'walls' | 'glass' | 'fence'
}
