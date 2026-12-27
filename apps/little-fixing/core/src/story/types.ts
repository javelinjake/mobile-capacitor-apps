import type { RoomId } from '../places/types'
import type { Page } from '../play/outcome'
import type { CustomerKind } from '../rules/haggling'
import type { Save, Village, Who } from '../rules/types'

/** One speech box: 110 characters at most. */
export interface Line {
  /** Nobody when the game itself is telling you. */
  who: Who | null
  words: string
}

export const LONGEST_LINE = 110

/** Everything said about one of the parts. */
export interface PartWords {
  /** The broken thing: "the radio". A says "Measure the radio". */
  thing: string
  /** What you carry to it, in a word or two: "the knob". A says "Fit the knob". */
  carry: string
  /** Where the broken thing is, to follow its name: "in Len’s kitchen". */
  where: string
  /** Looking at it before anybody has asked. */
  broken: string
  /** Why it can wait, for one that nobody would thank you for yet: anything with a `from` in the table. The tram lever says what it always has. */
  notYet?: string
  /** Asking you to mend it. */
  asks: Line[]
  /** Talking to them again while you have not measured it. */
  waiting: string
  /** Talking to them, or looking at it, once it is measured. */
  measured: string
  /** What is said when it goes in. */
  fitted: Line[]
  /** Looking at it from then on. */
  mended: string
  /** Asking again, when the wrong plastic has given way. Nobody is ever cross. */
  cracked: string
  /** Who else comes to see it go in. */
  watching?: Who[]
}

/** A moment of the story. It plays once, as soon as you walk in where it happens, or talk to who it is with. */
export interface Scene {
  id: string
  /** Where it plays as you walk in. With two, everybody in it waits in the one your printers are in. */
  rooms?: RoomId[]
  /** Or whom you have to talk to. */
  with?: Who
  when: (village: Village, save: Save) => boolean
  says: Line[]
  /** A page to open once it has been said: Len holds out the ticket. */
  opens?: Page
  /** It is somebody asking: this part goes in the notebook. */
  asks?: string
  /** And you know the size of it already, so there is nothing to measure. */
  isByHeart?: true
  /** Things you know how to print after it, by id. */
  designs?: string[]
  /** The clock goes on to this minute of the day while it plays, if it is not as late as that already. When it gets dark depends on the month. Or it goes on to the next whole hour. */
  lastsUntil?: ((day: number) => number) | 'the-hour'
  /** Who has to be there. They come to the spot called `scene-<id>`, or `scene-<id>-2` and so on. */
  cast?: Who[]
  /** What the line at the bottom says while it waits. Only for the few that nobody in the village would send you to, and every one down the line that has to be walked up to: you could go home without it. */
  leads?: string
}

/** Something overheard on the tram. */
export interface Chat {
  id: string
  /** Who is on board, besides Len, who drives. */
  riders: Who[]
  when?: (village: Village, save: Save) => boolean
  says: Line[]
}

/** Somebody at the stall who has picked something up. */
export interface Customer {
  id: string
  /** One of the twenty, or a visitor by description: "A man in a cagoule". */
  name: string
  /** What they are after. What they say and do has to point at this and at no other kind: `check` sees to it. */
  kind: CustomerKind
  /** `{thing}` is what they are holding: "a music box key". */
  says: string
  /** How they stand, and what they are doing with it. */
  does: string
  /** What they say to the answer that suits them. `{who}`, for a neighbour, is the person you made the first one for. */
  best: string
  /** To any of the others. A neighbour and somebody who is not sure buy it all the same, and the other two put it back. */
  other: string
}
