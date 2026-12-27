import type { Mistake } from '../../rules/types'

/** Somewhere that writes to you. Nothing it says is about what is broken, so it can send anything. */
export interface Place {
  /** What the picture on its postcards is called. */
  id: string
  /** "the ferry hut, Long Wick" */
  name: string
  /** Whoever has the pen: somebody else each time they come round again. */
  writers: readonly [string, string, string]
  hello: string
  bye: string
  /** On the postcard, when it could not have been made better. */
  extra: string
}

/** The same three once a place has written before, when you are not strangers any more. */
export type Later = Pick<Place, 'hello' | 'bye' | 'extra'>

/** Something broken in an envelope. Nothing it says is about where it came from. The clues are with the part, and are in the letter as they stand. */
export interface AwayJob {
  thing: string
  carry: string
  /** What was in the envelope. */
  sent: string
  /** What happened to it: a different thing each time it comes round. */
  causes: readonly [string, string, string]
  measured: string
  /** What the postcard says when it went in and it works. */
  works: readonly [string, string]
  /** When it was made of the wrong thing. It gives none of it away. */
  wrong: string
  /** When it works, and something about it shows. */
  mistakes: Partial<Record<Mistake, string>>
}
