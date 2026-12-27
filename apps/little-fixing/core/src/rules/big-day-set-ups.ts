import type { RoomId } from '../places/types'
import type { Patch, Reward } from './quests'
import type { PlasticId, Who } from './types'
import type { Direction } from './walk'
import bonfireNight from './big-days/bonfire-night.json'
import christmasDinner from './big-days/christmas-dinner.json'
import clocksForward from './big-days/clocks-forward.json'
import eggHunt from './big-days/egg-hunt.json'
import fete from './big-days/fete.json'
import lanternWalk from './big-days/lantern-walk.json'
import longTable from './big-days/long-table.json'
import longestNight from './big-days/longest-night.json'
import marrowShow from './big-days/marrow-show.json'
import mendingMorning from './big-days/mending-morning.json'
import pancakeRace from './big-days/pancake-race.json'
import regatta from './big-days/regatta.json'
import wakingTheTrees from './big-days/waking-the-trees.json'

/**
 * What each big day is made of, apart from its game and its words: who runs it, who comes and where they stand, what is put
 * out, what you print for it and what you are given. One file a day in `rules/big-days`, and one line each in here. When it
 * is and where is in `big-days.json`, and how to add one is in `docs/products/little-fixing/reference/adding-a-big-day.md`.
 */

/** Somebody who comes, and where they are for it. Somebody listed twice goes from the one place to the next. */
export interface Comer {
  who: Who
  room: RoomId
  at: [x: number, y: number]
  facing: Direction
  /** They are here from this minute of the day. Nothing means from when it opens. */
  from?: number
  /** They are here once you have done your part: sitting down to eat, or on the platform with the cup. */
  isAfter?: true
  /** With `isAfter`: only when it went this one of the `ends`. */
  onlyFor?: string
  /** They only come once this scene has played: somebody from down the line, when their own village is mended. */
  once?: string
}

/** Something put out for it, all that day from the morning. */
export interface BigDayThing {
  id: string
  room: RoomId
  at: Patch
  /** What counts as a tap on it as well: the part of the picture that stands above its tiles. */
  tap?: Patch
  /** A on it starts your part, the same as a word with whoever runs it. */
  starts?: true
}

/** The thing you print for it. A day with a choice to make at the printer has two or three. */
export interface BigDayPrint {
  id: string
  name: string
  plastic: PlasticId
  minutes: number
}

export interface SetUp {
  /** Whoever runs it. They come early, and a word with them starts it. */
  host: Who
  comes: Comer[]
  things: BigDayThing[]
  prints: BigDayPrint[]
  /** Village minutes that go by while you do your part, and the real seconds it takes somebody, for `simulate`. */
  takes: { minutes: number, seconds: number }
  /** Doing your part takes you there: everybody walks from the one place to the other. Nothing means you are still where you began. `onlyFor` is for one that only does when it goes that way. */
  endsAt?: { room: RoomId, at: [x: number, y: number], facing: Direction, onlyFor?: string }
  /** Every way it can go, the best first, and what you are given for each. */
  ends: Record<string, Reward[]>
  /**
   * There is something to do in more than one place, so shutting a page is not walking off. It is over when you tell
   * whoever runs it that you are done, or when there is nothing left to do.
   */
  isAllOver?: true
  /** Nothing to play. A word with whoever runs it is all there is to do, and it goes the best way it can. */
  hasNoPage?: true
}

const written: Record<string, unknown> = {
  // May
  'mending-morning': mendingMorning,
  // June
  'long-table': longTable,
  // July
  'fete': fete,
  // August
  'regatta': regatta,
  // September
  'marrow-show': marrowShow,
  // October
  'lantern-walk': lanternWalk,
  // November
  'bonfire-night': bonfireNight,
  // December
  'longest-night': longestNight,
  'christmas-dinner': christmasDinner,
  // January
  'waking-the-trees': wakingTheTrees,
  // February
  'pancake-race': pancakeRace,
  // March
  'clocks-forward': clocksForward,
  // April
  'egg-hunt': eggHunt,
}

export const setUps = written as Record<string, SetUp>

/** Null for one that nobody has made anything of yet: then the day is only a name on the calendar. */
export const setUpOf = (id: string): SetUp | null => setUps[id] ?? null

const prints = Object.entries(setUps).flatMap(([day, setUp]) => setUp.prints.map(print => ({ ...print, day })))

/** Something made for a big day, by its own id, and which day that is. */
export const madeForADay = (item: string): (BigDayPrint & { day: string }) | null => prints.find(({ id }) => id === item) ?? null
