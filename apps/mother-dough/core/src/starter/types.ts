/**
 * What he is doing. There are five in the spec: just fed, rising, doubled, hungry and neglected. `settled` is the gap
 * between them: he has sunk back, or half of him has been used, and it is not yet a day since he was fed. Nothing here
 * means dead, and nothing ever may.
 */
export type Mood = 'justFed' | 'rising' | 'doubled' | 'settled' | 'hungry' | 'neglected'

/** The last feed: a step on each slider, 0 to 7. */
export interface Feed { flour: number, water: number }

/** How he was last fed and what has been done with him since. All of it can be worked out from without a server. */
export interface Jar extends Feed {
  /** With `slow` changed, this is moved so that he stays where he was. `lastFedAt` on the server is the real one. */
  fedAt: number
  /** The date it was there when he was fed, which sets how warm the kitchen was. */
  fedOn: string
  fridgeSince?: number
  /** Everything takes twice as long. */
  slow: boolean
  /** Feeds still to go before he forgives being left. 0 unless he is sulking. */
  feedsOwed: number
  /** Baked with or given away since he last doubled. Either uses half. */
  halfTaken: boolean
  /** Days in a row he has been fed with extra water, up to and including `fedOn`. */
  wetDays: number
}

export interface Starter extends Jar {
  id: string
  name: string
  /** The one he was split from. */
  parent: string | null
  born: number
  /** Off until it is turned on, and picked from a list. */
  town?: string
}

export interface State { level: number, mood: Mood }
