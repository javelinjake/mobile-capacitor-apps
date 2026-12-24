import type { BeachPlan, Scoop, Tide } from '../tide/types'
import type { Side, Watch, WaveNote } from './watch'
import { startTide, stepTide } from '../tide/water'
import { covered, startWatch, watchStep, wettestSide } from './watch'

/**
 * How the water beat a castle. `open` is nothing in the way at all, `worn` a wall that did not last, `over` one that was
 * not tall enough, `round` the end of one, `behind` the back, and `river` the back with a river there.
 */
export type Way = 'open' | 'worn' | 'over' | 'round' | 'behind' | 'river'

/** How a tide ended, which is all that is kept of it. The rest can be played again from the scoops. */
export interface Ending {
  /** Percent of the castle left, exactly. */
  left: number
  scoops: number
  /** The wave it went on, or the last one. */
  wave: number
  waves: number
  /** Only for a castle that went. */
  lost?: { way: Way, side: Side, castle?: 'left' | 'right' }
  notes: readonly WaveNote[]
}

/** Of the water that got in at the front, how much has to have gone over the wall for that to be what happened. */
const MOSTLY_OVER = 0.5

function wayIn({ beach }: Tide, { came, over, leftward }: Watch, before: number, after: number): { way: Way, side: Side } {
  const side = wettestSide(came) ?? 'front'
  if (side === 'behind')
    return { way: beach.springs ? 'river' : 'behind', side }
  if (before < 0.25)
    return { way: 'open', side }
  if (side !== 'front')
    return { way: 'round', side }
  if (after < before / 2)
    return { way: 'worn', side }
  // It came in at the front, but the wall there is still up: so either over it, or past the end of it.
  return over > came.front * MOSTLY_OVER ? { way: 'over', side } : { way: 'round', side: leftward > 0 ? 'left' : 'right' }
}

/** A tide with somebody watching it, a step at a time. The screen, the replays and the tests all go through this. */
export class WatchedTide {
  readonly tide: Tide
  readonly #watch: Watch
  readonly #scoops
  readonly #covered

  constructor(beach: BeachPlan, scoops: readonly Scoop[]) {
    this.tide = startTide(beach, scoops)
    this.#watch = startWatch(this.tide, scoops)
    this.#scoops = scoops.length
    this.#covered = covered(this.tide)
  }

  step() {
    stepTide(this.tide)
    watchStep(this.#watch, this.tide)
  }

  /** Walls that have gone so far. */
  get slumps() {
    return this.#watch.slumps
  }

  get notes(): readonly WaveNote[] {
    return this.#watch.notes
  }

  /** How it ended. Only means anything once it is over. */
  get ending(): Ending {
    const { beach, castles, left, wave } = this.tide
    const ending = { left, scoops: this.#scoops, wave, waves: beach.waves.length, notes: this.#watch.notes }
    if (left > 0)
      return ending
    const [first, second] = castles
    const castle = first && second ? { castle: (first.left <= second.left) === (first.castle.x < second.castle.x) ? 'left' as const : 'right' as const } : {}
    return { ...ending, lost: { ...wayIn(this.tide, this.#watch, this.#covered, covered(this.tide)), ...castle } }
  }
}

/** The whole tide at once: what a mate's phone does with a result it has been sent. */
export function playTide(beach: BeachPlan, scoops: readonly Scoop[]): Ending {
  const watched = new WatchedTide(beach, scoops)
  while (!watched.tide.isOver)
    watched.step()
  return watched.ending
}
