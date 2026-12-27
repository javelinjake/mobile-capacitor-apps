import type { Tide } from '@ld/high-tide-core'
import { ACROSS, DOWN, SEA } from '@ld/high-tide-core'

/*
 * Where the water's surface meets the sand. The rules keep a depth of water for each square, and 0 for a dry one, which
 * says nothing about how far below the top of a wall the water beside it stands. Drawn straight from that, water creeps
 * half a square into every wall it touches and looks as if it has got underneath. So a dry square is given a depth below
 * nothing here: how far the water next to it would have to rise. The edge of the water, where the depth is 0, then falls
 * part of the way up the wall's side, as high as the water really is, and water only shows on a wall when it is over it.
 */

/** Less water than this on a square is not enough to say how high it stands. */
const WET = 0.01
/** Dry sand with no wall on it is this far from wet, so the edge of a wave lies close to the squares it has reached. */
const DRY = -0.04
/** How high the sea lies when nothing is happening, which is just on to the sand. */
const LEVEL = 0.05
/** How far a rock stands out of the sand in the rules. It is drawn on top, so the water carries on under it. */
const ROCK = 6
/** The sea breaks against a rock and does not cover it, so it is only shown this much of the way up. */
const ROCK_SOAKS = 0.45
/** The bed of the sea is a step in the rules. It is drawn as a slope, from this deep at the top to almost nothing. */
const BED = { top: -2.1, shore: -0.1 }

const SQUARES = ACROSS * DOWN

export interface Shown {
  /** Height of the sand, with whatever has been piled on it or dug out, and no rocks. */
  readonly solid: Float32Array
  /** Depth of water, or how far below the sand its surface is. */
  readonly depth: Float32Array
}

export const nothingShown = (): Shown => ({ solid: new Float32Array(SQUARES), depth: new Float32Array(SQUARES) })

/** How deep the sea looks at each row, before the beach starts. */
export function bedAt(row: number): number {
  const out = (SEA - 0.5 - row) / SEA
  return BED.shore + (BED.top - BED.shore) * Math.min(1, out * (0.8 + 0.2 * out))
}

/** The water's surface at each square that has some, and then the highest of any next to it. Used over and over. */
const surface = new Float32Array(SQUARES)
const across = new Float32Array(SQUARES)
const NONE = -1000

/** How high the water stands beside a square, for all of them: the highest of the nine round it, sideways and then down. */
function findSurface({ ground, sand, water, rock }: Tide) {
  for (let square = SEA * ACROSS; square < SQUARES; square++)
    surface[square] = water[square]! > WET && !rock[square] ? ground[square]! + sand[square]! + water[square]! : NONE
  for (let row = SEA; row < DOWN; row++) {
    const start = row * ACROSS
    for (let column = 0; column < ACROSS; column++) {
      const here = start + column
      let highest = surface[here]!
      if (column > 0 && surface[here - 1]! > highest)
        highest = surface[here - 1]!
      if (column < ACROSS - 1 && surface[here + 1]! > highest)
        highest = surface[here + 1]!
      across[here] = highest
    }
  }
}

function levelBeside(square: number, row: number): number {
  let level = row < SEA + 3 ? LEVEL : NONE
  if (across[square]! > level)
    level = across[square]!
  if (row > SEA && across[square - ACROSS]! > level)
    level = across[square - ACROSS]!
  if (row < DOWN - 1 && across[square + ACROSS]! > level)
    level = across[square + ACROSS]!
  return level
}

/** Works out both for a tide, into lists that are used over and over. */
export function showWater(tide: Tide, shown: Shown): Shown {
  const { ground, sand, water, rock } = tide
  const { solid, depth } = shown
  findSurface(tide)
  for (let row = 0; row < DOWN; row++) {
    const bed = row < SEA ? bedAt(row) : 0
    for (let column = 0; column < ACROSS; column++) {
      const here = row * ACROSS + column
      if (row < SEA) {
        // The rules let the sea sink out of sight between waves. Here it only ever comes up from where it lay.
        depth[here] = Math.max(LEVEL, ground[here]! + water[here]!) - bed
        solid[here] = bed
        continue
      }
      solid[here] = ground[here]! + sand[here]! - (rock[here] ? ROCK : 0)
      if (water[here]! > WET && !rock[here]) {
        depth[here] = water[here]!
        continue
      }
      const level = levelBeside(here, row)
      const above = level - solid[here]!
      if (rock[here])
        depth[here] = Math.max(DRY, above * ROCK_SOAKS)
      else
        depth[here] = level === NONE ? DRY : Math.min(row < SEA + 3 ? LEVEL : DRY, above)
    }
  }
  return shown
}
