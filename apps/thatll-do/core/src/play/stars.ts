/** How a go at a field ended. */
export interface Go {
  /** Sheep that started. */
  count: number
  home: number
  /** How long it took. */
  seconds: number
  /** Until dusk. */
  given: number
  /** Played with No dusk on: there is no clock, so there is nothing to be quick against. */
  noDusk?: boolean
}

export type Stars = 0 | 1 | 2 | 3

/** The share that has to come home for a field to be passed, in tenths, so there is no rounding to argue with. */
const PASS_TENTHS = 9

export function isPassed({ count, home }: Pick<Go, 'count' | 'home'>): boolean {
  return home * 10 >= count * PASS_TENTHS
}

/** One for nine in ten, two for all of them, three for all of them in half the time there was. */
export function starsFor(go: Go): Stars {
  if (!isPassed(go))
    return 0
  if (go.home < go.count)
    return 1
  return !go.noDusk && go.seconds <= go.given / 2 ? 3 : 2
}
