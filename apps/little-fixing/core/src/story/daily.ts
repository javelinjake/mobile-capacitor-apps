import type { Gift, PuzzleKind } from '../daily'
import { finishCalled } from '../rules/finishes'
import { village } from '../rules/village'

/** The words in the puzzle tin. There is one number in them, and it is how many you have ever done. Nobody mentions the others. */

interface PuzzleWords {
  /** On the lid. */
  title: string
  done: string
}

export const puzzleWords: Record<PuzzleKind, PuzzleWords> = {
  plate: {
    title: 'A plate to pack',
    done: 'All on, and as low as it goes.',
  },
  gears: {
    title: 'Some gears',
    done: 'Round it goes, the way it should.',
  },
  drawing: {
    title: 'A number missing',
    done: 'Every square of it.',
  },
}

/** The gears and the drawings say what to do themselves. A plate is packed another way when nothing is to be printed. */
export const plateWords = {
  asks: 'Get every piece on, and keep it as low as it’ll go. You can turn them over. There’s one best way.',
  notYet: 'They’re all on. There’s a lower way.',
}

/** After “Show me one”. It is a puzzle, so being shown is no worse. */
export const SHOWN_ONE = 'That’s one put on for you.'

/** While it is being made, on a phone that takes a moment over it. */
export const OPENING = 'The lid’s a bit stiff.'

/** The only number there is. */
export const everDone = (count: number): string => count === 1 ? 'That’s your first.' : `That’s ${count} you’ve done.`

/** On the page when today’s is done already. */
export const COME_BACK = 'That’s today’s. There’ll be another tomorrow.'

/** What was in the bottom of the tin. Nothing, most days. */
export function underThePuzzle({ finish, hasTin }: Gift): string[] {
  return [
    ...finish ? [`There’s a spool under it: ${finishCalled(village, finish).name.toLowerCase()}.`] : [],
    ...hasTin ? ['There’s a tin of something. Nobody can say what. It’s in the box for the stall.'] : [],
  ]
}
