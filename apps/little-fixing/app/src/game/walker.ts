import type { Direction, Tile, Walk } from '@ld/little-fixing-core'
import { ahead, facing } from '@ld/little-fixing-core'

export interface WalkerRules {
  isFree: (tile: Tile) => boolean
  /** A door was walked into: the step stops here and the game takes over. True when there was one. */
  goThrough: (tile: Tile) => boolean
  /** A door here goes back where you have just come from. */
  isWayBack: (tile: Tile) => boolean
  /** You have set off for the next tile. */
  setOff: (from: Tile) => void
  /** You have come to a stop on a tile, or turned. */
  arrived: () => void
  /** The end of a tapped walk that finishes with a press of A. */
  press: () => void
  /** Somebody has stopped in the way of a tapped walk: another way there, if there is one. */
  goRound: () => Walk | null
}

/** You: always on a tile, or on the way to the next one. Knows nothing about jobs or drawing. */
export function createWalker(start: { at: Tile, facing: Direction }, rules: WalkerRules) {
  let at = start.at
  let from = start.at
  /** How far along the step from `from` to `at`, from 0 to 1. */
  let along = 1
  let facingNow = start.facing
  let steps = 0
  let walk: Walk | null = null
  /** What was held as you came through a door, until it is let go. It never takes you straight back through. */
  let stillHeld: Direction | null = null

  /** Turns that way, and sets off if the tile is free. */
  function setOff(direction: Direction): boolean {
    const turned = facingNow !== direction
    facingNow = direction
    const next = ahead(at, direction)
    if (stillHeld === direction && rules.isWayBack(next))
      return false
    if (rules.goThrough(next)) {
      stillHeld = walk ? null : direction
      walk = null
      return false
    }
    if (!rules.isFree(next)) {
      if (turned)
        rules.arrived()
      return false
    }
    from = at
    at = next
    along = 0
    steps++
    rules.setOff(from)
    return true
  }

  /** The next step of a tapped walk, or what it does once it is there. */
  function followWalk(): boolean {
    if (!walk)
      return false
    const [next, ...rest] = walk.path
    if (next) {
      walk = { ...walk, path: rest }
      if (setOff(facing(at, next)!))
        return true
      walk = rules.goRound()
      return false
    }
    const { turn, then } = walk
    walk = null
    if (turn && then === 'step')
      return setOff(turn)
    if (turn && facingNow !== turn) {
      facingNow = turn
      rules.arrived()
    }
    if (then === 'press')
      rules.press()
    return false
  }

  return {
    get at() { return at },
    get facing() { return facingNow },
    /** Counts every tile walked, so the feet take turns. */
    get steps() { return steps },
    get along() { return along },
    get isMoving() { return along < 1 },
    get isFollowing() { return walk !== null },
    /** Where you are between two tiles, in tiles. */
    get between(): Tile {
      return { x: from.x + (at.x - from.x) * along, y: from.y + (at.y - from.y) * along }
    },

    follow(next: Walk) {
      walk = next
    },

    stopFollowing() {
      walk = null
    },

    face(direction: Direction) {
      facingNow = direction
    },

    put(place: { at: Tile, facing: Direction }) {
      at = place.at
      from = place.at
      along = 1
      facingNow = place.facing
      walk = null
    },

    /** Walks for this long, at this many tiles a second. `held` is asked at every tile; what is left of a step goes into the next. */
    advance(seconds: number, speed: number, held: () => Direction | null) {
      let left = seconds * speed
      while (left > 0) {
        if (along < 1) {
          const used = Math.min(left, 1 - along)
          left -= used
          along = 1 - along - used < 1e-9 ? 1 : along + used
          if (along < 1)
            return
          rules.arrived()
        }
        const direction = held()
        if (direction)
          walk = null
        if (direction !== stillHeld)
          stillHeld = null
        if (!(direction ? setOff(direction) : followWalk()))
          return
      }
    },
  }
}

export type Walker = ReturnType<typeof createWalker>
