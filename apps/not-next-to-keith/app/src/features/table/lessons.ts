import type { TableState } from './table-state'

/** What the two introduction weddings add to the ordinary table: Nan, talking you through it. */
export interface Lesson {
  /** Under the couple's names, where a daily has its date. */
  subtitle: string
  /** Over the clues. */
  heading: string
  /** What Nan says now. */
  says: (state: TableState) => string
  /** Chairs Nan points at before anything has moved. */
  pointsAt: number[]
}

function hasMoved(state: TableState): boolean {
  return state.playing.before.length > 0
}

export const LESSONS: Record<string, Lesson | undefined> = {
  first: {
    subtitle: 'A small wedding to start',
    heading: 'What the family wants',
    says: state => hasMoved(state)
      ? 'Not there, love. Red means trouble. Try the chair by itself.'
      : 'Drag Keith over there, love. Well away from Jean.',
    pointsAt: [4],
  },
  second: {
    subtitle: 'One more to practise',
    heading: 'What the family wants',
    says: (state) => {
      if (state.held)
        return 'Now tap a chair. If it’s taken, they’ll swap.'
      return hasMoved(state)
        ? 'Green’s happy, red isn’t. Tap a clue if it’s not plain.'
        : 'Drag them, or tap somebody and tap a chair.'
    },
    pointsAt: [],
  },
}
