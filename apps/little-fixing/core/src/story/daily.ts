import type { Gift, Puzzle, PuzzleKind } from '../daily'
import { dayOf } from '../daily/dates'
import { finishCalled } from '../rules/finishes'
import { village } from '../rules/village'

/** The words in the puzzle tin. There is one number in them, and it is how many you have ever done. Nobody mentions the others. */

interface PuzzleWords {
  /** On the lid. */
  title: string
  done: string
}

export const puzzleWords: Record<PuzzleKind | 'half', PuzzleWords> = {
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
  half: {
    title: 'The other half',
    done: 'That’s the pair of them.',
  },
}

/** A drawing with half of it gone has a name of its own on the lid. */
export const wordsFor = (puzzle: Puzzle): PuzzleWords => puzzleWords[puzzle.kind === 'drawing' && puzzle.drawing.clue.kind === 'half' ? 'half' : puzzle.kind]

/** The gears and the drawings say what to do themselves. A plate is packed another way when nothing is to be printed. */
export const plateWords = {
  asks: 'Get them all on, as low as they’ll go. Tap one to turn it.',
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

/** Somebody had the tin before you, and wrote inside the lid. There is one to read each day, whether or not you have done the puzzle. */
export const IN_THE_LID: readonly string[] = [
  'Did this one in the bath. Do not recommend the bath.',
  'Stuck. Had a biscuit. Not stuck.',
  'Lent this tin to my sister. Got back a different tin, and a sister who knows all the answers.',
  'The trick is to stop looking at it. Then look at it.',
  'Finished before the kettle. The kettle says that it was a draw.',
  'Wet Sunday. Did it twice, to be sure of the Sunday.',
  'The cat did the last bit. We don’t talk about it.',
  'There used to be toffees in here. I’d like it known that I miss them.',
  'It’s always the piece that you put down first.',
  'Did it upside down on the train. So did the man opposite, but he had no choice.',
  'If you’ve found a small brass screw, it’s mine. If you haven’t, keep looking.',
  'Not my best. The tin’s been very decent about it.',
  'Turned the lid round. Same lid. Worth a try.',
  'Showed somebody how. They didn’t need showing. Nor did the next person.',
  'Took me all of breakfast, and some of the marmalade.',
  'I thought that I’d lost a piece. I was sitting on it. It’s now slightly bent, and so am I.',
  'Mice, if you’re reading this: the other tin.',
  'Easy. (I’ve crossed that out twice.)',
  'Did it by candle. Then I did the candle.',
  'Whoever made these had a tidy mind and a very long winter.',
  'The dog looked at the answer, and then at me. I took the hint.',
  'Hummed all the way through. It didn’t help, but it’s a good tune.',
  'Put the lid on. Took it off to check. Put it on.',
  'Today’s tip: elbows off the table. It isn’t manners. They’re on the pieces.',
  'A neighbour came in to borrow sugar, and stayed until it was done. We never found the sugar.',
  'Nearly gave up. Glad I didn’t. The soup isn’t.',
  'I’ve worked out what the dent is from. It’s from me.',
  'Did it with my gloves on. It was that sort of February.',
  'If this is your first one, hello. If it’s not, hello again.',
  'It rattles. It always has. I’ve stopped wondering, mostly.',
  'Good one, this. I’d do it again if I could forget it.',
]

export function inTheLid(date: string): string {
  const many = IN_THE_LID.length
  return `Inside the lid, in pencil: “${IN_THE_LID[(((dayOf(date) ?? 0) % many) + many) % many]!}”`
}
