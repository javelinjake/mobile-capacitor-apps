import type { Looks, Says } from '../mistakes/types'
import type { Line, PartWords } from '../types'

/** What one side quest says, a file to a quest. The steps, in the same order, are in `rules/quests.json`. */
export interface QuestWords {
  /** "The wobbly table", in the notebook and at the top of its page. */
  name: string
  /** Asking, before you have said anything. */
  asks: Line[]
  /** The same another day, once you have said "Not now". Short, because you have heard it. */
  asksAgain: Line[]
  /** What it comes to, in a line, on the page where you say yes or not now. */
  about: string
  yes: Line[]
  /** To "Not now". It is always all right. */
  notNow: Line[]
  /** One for each step after the asking. */
  steps: StepWords[]
  answers: Record<string, AnswerWords>
}

/** `next` is what to do, in a line. `waiting` is what whoever asked says if you talk to them in the meantime. */
interface Doing {
  next: string
  waiting: string
}

export type StepWords
  = | Doing & { kind: 'hear', says: Line[] }
  /** `label` is what A does: "Look at the table", "Pick up the bottle", "Give Mags the bottle". */
    | Doing & { kind: 'look' | 'find' | 'give', label: string, says: Line[] }
    | Doing & { kind: 'choose', question: string }
    | { kind: 'make', part: string } & MakeWords

/** The same words as a repair has. `mended` is only for one that goes in before you choose: after that it is `AnswerWords.after`. */
export type MakeWords = Omit<PartWords, 'asks' | 'mended'> & {
  mended?: string
  /** What there is to see when it did not come out right, for each way it can. True whichever answer you gave. */
  looksWrong: Looks
  /** What whoever asked says when it snaps, or has a bit sticking out, as it goes in. What they wanted it for goes on just the same. */
  saysWrong?: Says
}

export interface AnswerWords {
  /** On the button. */
  label: string
  /** Under it, smaller: what it comes to. */
  about: string
  /** The moment you say so. */
  says: Line[]
  /** The end of it, once everything is done. */
  ends: Line[]
  /** Looking at it from then on. */
  after: string
  /** What A calls it by then, if the thing you measured was a gap: “the chess set”, and no longer “the empty square”. */
  called?: string
}
