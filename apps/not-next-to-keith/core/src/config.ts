/** Every number the game runs on. Change one here and the maker, the check and the app all follow. */
export const GAME = {
  /** The longest a clue may be, so it fits on one line. */
  clueLength: 38,
  /** The most clues a shipped wedding may have, so the list never needs much scrolling. */
  mostClues: 9,
  /** The fewest different kinds of clue a shipped wedding may use. */
  fewestKinds: 3,
  /** Guests you can pencil in above one chair. */
  pencilMarks: 3,
  /** How many moves can be taken back. */
  undoSteps: 50,
  /** Hints given away with every wedding. */
  freeHints: 1,
  /** Archive weddings open to everyone, in each size. */
  freeArchive: 3,
  /** Archive weddings in each size. */
  archivePerSize: 20,
  /** The most full-screen ads in one day. */
  adsPerDay: 2,
  /** The purchase is offered once, after this many weddings. */
  offerAfter: 7,
  /** The daily reminder is offered once, after this many weddings. */
  reminderAfter: 3,
  /** When the reminder goes off unless they choose another time, in minutes after midnight. */
  reminderAt: 8 * 60,
  /** How close a dragged guest must be to a chair to land in it, on a table drawn 390 wide. */
  dropDistance: 50,
} as const

/** What each day of the week gets: 0 is Monday. */
export interface DayPlan { seats: 6 | 8 | 10, fewestRounds: number, mostRounds: number }

/** Weekends are big, because that is when weddings are. */
export const WEEK: readonly DayPlan[] = [
  { seats: 6, fewestRounds: 1, mostRounds: 2 },
  { seats: 6, fewestRounds: 1, mostRounds: 2 },
  { seats: 8, fewestRounds: 1, mostRounds: 2 },
  { seats: 8, fewestRounds: 1, mostRounds: 2 },
  { seats: 8, fewestRounds: 3, mostRounds: 99 },
  { seats: 10, fewestRounds: 2, mostRounds: 3 },
  { seats: 10, fewestRounds: 4, mostRounds: 99 },
]
