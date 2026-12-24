import type { Rng } from '@ld/utils/random/rng'
import type { Day } from '../days/types'
import type { Point, Surge } from '../grid/types'
import type { Occasion, Twist } from './occasions'
import { createRng } from '@ld/utils/random/rng'
import { DAILY } from './numbers'
import { OCCASIONS, SPECIAL_DAYS, TWIST_WORDS, TWISTS } from './occasions'

/** One of today's grids: a day like any other, with a line for its card. */
export interface DailyDay extends Day {
  /** "Two surges and a gale". Goes on the home card, the share picture, and tomorrow's promise. */
  headline: string
  twist: Twist
}

const toTenth = (value: number) => Math.round(value * 10) / 10
const between = (rng: Rng, { least, most }: { least: number, most: number }) => least + rng.next() * (most - least)
const range = ([least, most]: readonly [number, number]) => ({ least, most })

function pickOccasions(rng: Rng, date: string): readonly Occasion[] {
  const special = SPECIAL_DAYS[date.slice(5)]
  if (special)
    return special.surges
  const count = rng.next() < DAILY.chanceOfTwo ? 2 : 1
  return rng.shuffle(OCCASIONS).slice(0, count)
}

function makeSurges(rng: Rng, occasions: readonly Occasion[]): Surge[] {
  const isAlone = occasions.length === 1
  return occasions.map((occasion, index) => ({
    ...occasion,
    at: Math.round(between(rng, range(isAlone ? DAILY.oneSurge.at : DAILY.twoSurges.at[index]!))),
    size: toTenth(between(rng, range(isAlone ? DAILY.oneSurge.size : DAILY.twoSurges.size))),
    rise: Math.round(between(rng, DAILY.rise)),
    fade: Math.round(between(rng, DAILY.fade)),
  }))
}

/** The slow curve: it leans one way until somewhere in the middle, then the other. A cold snap only ever climbs. */
function makeDemand(rng: Rng, twist: Twist): Point[] {
  const start = toTenth(between(rng, DAILY.demand))
  const drift = between(rng, DAILY.drift)
  const middle = Math.round(between(rng, { least: 45, most: 75 }))
  if (twist === 'climb')
    return [[0, start], [middle, toTenth(start + drift)], [DAILY.seconds, toTenth(start + drift + DAILY.drift.most)]]
  const lean = rng.next() < 0.5 ? -1 : 1
  return [[0, start], [middle, toTenth(start + lean * drift)], [DAILY.seconds, toTenth(start + lean * drift / 2)]]
}

/** Quiet weather wanders a little. A gale builds up and then blows itself out. */
function makeWind(rng: Rng, twist: Twist): { points: Point[], says: string } {
  const start = toTenth(between(rng, DAILY.wind))
  const turn = Math.round(between(rng, { least: 55, most: 72 }))
  if (twist === 'gale') {
    const peak = toTenth(start + 1.5)
    return {
      points: [[0, start], [turn, peak], [turn + 9, toTenth(peak - DAILY.galeDrops)], [DAILY.seconds, toTenth(peak - DAILY.galeDrops)]],
      says: 'Builds up, then drops away',
    }
  }
  const change = toTenth(rng.next() * 1.6 - 0.8)
  const says = change < -0.2 ? 'Eases off as it goes' : change > 0.2 ? 'Picks up a little' : 'Much the same all evening'
  return { points: [[0, start], [turn, toTenth(start + change)], [DAILY.seconds, toTenth(start + change / 2)]], says }
}

/** Nobody is told when. That is what makes it a trip. */
function makeNuclear(rng: Rng, twist: Twist): Point[] {
  if (twist !== 'trip')
    return [[0, DAILY.nuclear]]
  const at = Math.round(between(rng, { least: 56, most: 70 }))
  return [[0, DAILY.nuclear], [at, DAILY.nuclear], [at + 0.5, DAILY.nuclear - DAILY.stationTrips]]
}

function headlineFor(date: string, surges: number, twist: Twist): string {
  const special = SPECIAL_DAYS[date.slice(5)]
  if (special)
    return special.headline
  return `${surges === 1 ? 'One surge' : 'Two surges'} and ${TWIST_WORDS[twist].called}`
}

/** One try at a day. The same date and try always give the same day, on every phone. */
export function drawDay(date: string, attempt: number): DailyDay {
  const rng = createRng(`half-time ${date}`).fork(attempt)
  const special = SPECIAL_DAYS[date.slice(5)]
  const twist = special?.twist ?? rng.pick(TWISTS)
  const surges = makeSurges(rng, pickOccasions(rng, date))
  const wind = makeWind(rng, twist)
  const headline = headlineFor(date, surges.length, twist)

  return {
    id: date,
    name: 'Today’s grid',
    headline,
    twist,
    picture: special?.picture ?? TWIST_WORDS[twist].picture,
    isFree: true,
    seconds: DAILY.seconds,
    clock: { opensAt: DAILY.opensAt, minutesASecond: DAILY.minutesASecond },
    demand: makeDemand(rng, twist),
    surges,
    wind: wind.points,
    gusts: Math.round(between(rng, DAILY.gusts) * 100) / 100,
    nuclear: makeNuclear(rng, twist),
    controls: twist === 'no-imports' ? ['gas', 'hydro'] : ['gas', 'hydro', 'imports'],
    reservoirRefills: twist !== 'freeze',
    targets: { steady: 0, cost: 0 },
    words: {
      line: [`${headline}.`, TWIST_WORDS[twist].line],
      forecast: 'Tonight’s forecast',
      report: 'Your evening',
      partOfDay: 'evening',
      wind: wind.says,
      lesson: 'Everybody gets the same grid today, and one go at it.',
    },
  }
}
