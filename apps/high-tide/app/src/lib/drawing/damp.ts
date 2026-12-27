import type { Tide } from '@ld/high-tide-core'
import { ACROSS, DOWN, SEA } from '@ld/high-tide-core'

/** Sand goes dark where water has been, then dries out in about nine seconds. */
const DRIES = 1 / 550
/** A film of water this deep, and no less, wets the sand as much as any. */
const FILM = 0.018
/** How damp that is, which is where the edge of the damp is drawn. */
export const DAMP = 0.35

/** How lately each square was wet, 1 to 0. */
export class Damp {
  readonly #amount = new Float32Array(ACROSS * DOWN)
  #step = 0

  /** Brings it up to a tide's step. A tide that has gone back to the start is dry again. */
  follow({ water, step }: Tide): Float32Array {
    const since = step < this.#step ? 0 : step - this.#step
    if (step < this.#step)
      this.#amount.fill(0)
    this.#step = step
    if (step === 0)
      return this.#amount
    // Less where the water was only a film, so the edge of the damp runs as smoothly as the edge of the water did.
    for (let square = SEA * ACROSS; square < water.length; square++)
      this.#amount[square] = Math.max(Math.min(1, water[square]! / FILM * DAMP), this.#amount[square]! - since * DRIES)
    return this.#amount
  }
}
