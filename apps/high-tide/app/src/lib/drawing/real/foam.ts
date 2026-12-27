import type { Tide } from '@ld/high-tide-core'
import { ACROSS, DOWN, SEA } from '@ld/high-tide-core'

/*
 * How much froth is on each square, 0 to 1. It is made where water is rough: at the front of a wave, over the top of a
 * wall and against anything that stops it. Then it rides along with the water and fades. Only for looking at.
 */
const SQUARES = ACROSS * DOWN
/** A step's worth of fading: half of it goes in about a second. */
const FADES = 0.982
/** After a gap this long there is nothing left to carry on from. */
const FORGETS = 45
const THIN = 0.012

const surface = new Float32Array(SQUARES)
/** No faster than this, in squares a step, or it would jump about. */
const FASTEST = 0.4
const held = (speed: number) => speed > FASTEST ? FASTEST : speed < -FASTEST ? -FASTEST : speed

export class Foam {
  readonly amount = new Float32Array(SQUARES)
  readonly #moved = new Float32Array(SQUARES)
  #step = 0

  /** Brings it up to a tide's step. A tide that has gone back to the start has none. */
  follow(tide: Tide) {
    const since = tide.step - this.#step
    this.#step = tide.step
    if (since < 0 || since > FORGETS)
      this.amount.fill(0)
    if (since > 0)
      this.#carry(tide, Math.min(since, 6))
  }

  #carry(tide: Tide, steps: number) {
    const { water, ground, sand, rock } = tide
    const { amount } = this
    const moved = this.#moved
    const fades = FADES ** steps
    const sinks = fades ** 2.5
    for (let square = 0; square < SQUARES; square++)
      surface[square] = ground[square]! + sand[square]! + water[square]!
    for (let row = SEA - 2; row < DOWN; row++) {
      for (let column = 0; column < ACROSS; column++) {
        const here = row * ACROSS + column
        // What a wave leaves behind it on the sand sinks in quickly.
        moved[here] = water[here]! < THIN ? amount[here]! * sinks : Math.min(1, this.#flow(tide, row, column, steps, fades))
      }
    }
    // It gathers round a rock, and up its sides.
    for (let square = SEA * ACROSS; square < SQUARES - ACROSS; square++) {
      if (rock[square])
        moved[square] = Math.max(moved[square - 1]!, moved[square + 1]!, moved[square - ACROSS]!, moved[square + ACROSS]!) * 0.96
    }
    amount.set(moved)
  }

  /** What has come along with the water, less what has faded, and what is made here. */
  #flow({ water, right, down, sand, rock }: Tide, row: number, column: number, steps: number, fades: number): number {
    const here = row * ACROSS + column
    const west = column > 0 ? here - 1 : here
    const east = column < ACROSS - 1 ? here + 1 : here
    const north = here - ACROSS
    const south = row < DOWN - 1 ? here + ACROSS : here
    const share = 0.05 / Math.max(water[here]!, 0.08)
    const speedX = held((right[here]! + (column > 0 ? right[west]! : 0)) * share)
    const speedY = held((down[here]! + down[north]!) * share)
    const speed = Math.sqrt(speedX * speedX + speedY * speedY)

    // The front of a wave is rough. Its back is not.
    const steepX = rock[east] || rock[west] ? 0 : Math.abs(surface[east]! - surface[west]!)
    const steepY = rock[south] || rock[north] ? 0 : Math.max(surface[north]! - surface[south]!, 0)
    const isFront = water[west]! < THIN || water[east]! < THIN || water[north]! < THIN || water[south]! < THIN
    const rough = Math.max(0, steepX + steepY - 0.2) * 0.4 + (isFront ? speed * 1.6 : 0) + (sand[here]! > 0.25 ? speed * 0.9 : 0)
    return this.#before(column - speedX * steps, row - speedY * steps) * fades + rough * 0.11 * steps
  }

  /** How much there was at a place between squares. */
  #before(column: number, row: number): number {
    const x = Math.max(0, Math.min(ACROSS - 1.001, column))
    const y = Math.max(0, Math.min(DOWN - 1.001, row))
    const left = Math.floor(x)
    const top = Math.floor(y)
    const at = top * ACROSS + left
    const partX = x - left
    const { amount } = this
    const upper = amount[at]! + (amount[at + 1]! - amount[at]!) * partX
    const lower = amount[at + ACROSS]! + (amount[at + ACROSS + 1]! - amount[at + ACROSS]!) * partX
    return upper + (lower - upper) * (y - top)
  }
}
