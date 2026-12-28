import type { Save, Village, Who } from '../../rules/types'
import type { Line } from '../types'

/** What somebody says, or two or three things they might. */
export type Says = Partial<Record<Who, string | readonly string[]>>

/** Something put out for it. */
export interface BigDayThingWords {
  /** What A does to it when there is nothing to start: "Look at the tables". */
  label: string
  /** Before you have done your part, and after. */
  before: string
  after: string
  /** For something that is still out after the day itself: what it says for as long as that is so. See `rules/still-out.ts`. */
  stays?: string
}

/** One of the ways it can go. */
export interface BigDayEnd {
  /** On the calendar, after "You went.", for the rest of the year. */
  inShort: string
  /** As it ends. */
  says: Line[]
  /** For the rest of that day, the day after, and when it comes round again next year. On top of what they say however it went. */
  after: Says
  nextDay: Says
  lastYear: Says
}

/** Everything anybody says about a big day. `check` says who has been left with nothing to say. */
export interface BigDayWords {
  /**
   * In the two days before, from whichever of these you talk to first: what it is, when, where, and what there is to print for it.
   * Give it to a few people, so that somebody you were going to see anyway tells you.
   */
  news: Partial<Record<Who, readonly string[]>>
  /** One box as you wake up, on the day. */
  morning: string
  /** That morning, when it is a day late because of the light. */
  morningAfterTheLight?: string
  /** What A does to the thing that starts it: "Level the table". */
  starts: string
  /** The line at the bottom while it is on. */
  next: string
  /** The same, when all that is left of it is down the line, for a day that has something in one of the villages. */
  nextDownTheLine?: string
  /** Whoever runs it, as you start. After it comes `brought` when you printed something for it, or `lent` when you did not. */
  asks: Line[]
  brought: Line[]
  lent: Line[]
  things: Record<string, BigDayThingWords>
  /** By the ids of the set-up’s `ends`. */
  ends: Record<string, BigDayEnd>
  /** You walked off half way, however it was going. All that is said after this is what you are given for it, if anything. */
  left: Line[]
  /** The two days before, and that morning. */
  before: Says
  /** It is on, and you have not done your part. */
  during: Says
  /** You have, however it went. */
  after: Says
  /**
   * For a day with something in more than one place: whose each of them is. As soon as you have seen to theirs they have their
   * `after`, and once it is over and you never got to it, this instead.
   */
  theirs?: Partial<Record<Who, { thing: string, left: string }>>
  /** The day after, however it went. */
  nextDay: Says
  /** Once it is over, that day and the next, to somebody who never came. Nobody minds. */
  missed: Says
  /** What you print for it, by its id: its name in the middle of a sentence, and what it is for, on the printer’s page. */
  prints: Record<string, { carry: string, about: string }>
  /** Said first of all as it ends, by the `answer` that is written down: Kit, on whether Kit was right about the gravy. */
  answers?: Record<string, readonly Line[]>
  /**
   * Said before anything else as it ends, read out of the save while it is still half done: what is in its `bookmark`, say. It
   * is said however you come to the end of it, by the button, by B, or by coming back to one that was over.
   */
  first?: (save: Save) => readonly Line[]
  /** For a day when everybody has one thing to say to you: what it is, and what is at the bottom of the screen while there is anybody left to hear. */
  toYou?: {
    says: (village: Village, save: Save, who: Who) => string | null
    /** What that is about, as a word to keep, so that next year it is something else. */
    about: (village: Village, save: Save, who: Who) => string | undefined
    next: string
  }
  /** Everything else that is said in its game, under names of its own, so that `check` reads it with the rest. */
  also?: Record<string, readonly Line[]>
}
