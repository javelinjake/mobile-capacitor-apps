import type { Drawing, ShapeState } from '@ld/little-fixing-core'
import type { Bench } from '../skill-page'

/**
 * A drawing is ten strokes or so, and "Not now" should not cost you nine of them. One you shut the page on is still on the
 * bench when you come back to it, for as long as the game is open. It is a scrap of paper and not part of the village, so it
 * is not saved.
 */

type Play = Bench['play']

const papers = new WeakMap<Play, Map<Drawing, ShapeState>>()

export const unfinished = (play: Play, { drawing }: ShapeState): ShapeState | undefined => papers.get(play)?.get(drawing)

/** An empty one is not worth keeping. */
export function putAside(play: Play, state: ShapeState, isEmpty: boolean) {
  if (isEmpty)
    return throwAway(play, state)
  papers.set(play, (papers.get(play) ?? new Map<Drawing, ShapeState>()).set(state.drawing, state))
}

/** Printed, so the next one is drawn from the beginning. */
export function throwAway(play: Play, { drawing }: ShapeState) {
  papers.get(play)?.delete(drawing)
}
