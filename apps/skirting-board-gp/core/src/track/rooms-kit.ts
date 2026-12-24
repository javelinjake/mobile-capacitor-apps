import type { Corner } from './loop'
import type { Rise, RouteDefinition } from './route'
import { block } from './furniture'
import { loop } from './loop'

/** Shared by the two files of rooms: walls, ramps and how a circuit is written down. */
export const WALL = 0.04

export function backAndLeft(width: number, depth: number, height = 2.4) {
  return [block('back-wall', 0, width, -WALL, 0, height), block('left-wall', -WALL, 0, 0, depth, height)]
}

export const ramp = (at: string, height: number, plateau = 0.2): Rise => ({ at, height, plateau, ramp: height * 5.2 })

export function circuit(id: string, corners: Corner[], rises: Rise[] = []): RouteDefinition {
  return { id, start: 'start', rises, waypoints: loop(corners) }
}

export const START = { name: 'start', at: 0.35 }
