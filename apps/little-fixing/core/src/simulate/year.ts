import type { Month } from '../rules/calendar'
import type { AreaId, Village, VillageId } from '../rules/types'
import type { Played } from './play'
import { inOrder } from '../bench'
import { villageWords } from '../check/words'
import { bagsAt } from '../games/mending-morning'
import { rooms } from '../places/rooms'
import { DAYS_IN_A_MONTH, MONTHS } from '../rules/calendar'
import { houseParts } from '../rules/house'
import { bigDayWords, heardAtHome, idle, mendingRemarks, mendingThings, partWords, teaches } from '../story'
import { LETTERS_A_SECOND } from './errands'

/** The year as the map page draws it, `2026-12-25-the-full-game.md`: which month each place opens in, and how long the free one is. */

/** The light coming back on is the end of the story, and it has a month like everywhere else. */
export type Milestone = Exclude<AreaId, 'home' | 'street' | VillageId> | 'the light'

export const IN_ITS_MONTH: Record<Milestone, Month> = {
  'harbour': 'June',
  'allotments': 'June',
  'pier': 'July',
  'station': 'August',
  'works': 'September',
  'observatory': 'October',
  'lighthouse': 'November',
  'the light': 'November',
}
const MILESTONES = Object.keys(IN_ITS_MONTH) as Milestone[]

/** Nobody plays to the day, so this many either side of the month is as good as in it. */
export const NEAR_ENOUGH = 3

/** The day they got to each place, and the day the light came back on. Nothing for one they never got to. */
export function daysOf({ opened, save }: Pick<Played, 'opened' | 'save'>): Partial<Record<Milestone | VillageId, number>> {
  return { ...opened, 'the light': save.fitted['lens-gear']?.day }
}

/** How many days a day is outside a month of the first year. None when it is in it. */
export function daysOutside(day: number, month: Month): number {
  const last = (MONTHS.indexOf(month) + 1) * DAYS_IN_A_MONTH
  return Math.max(0, day - last, last - DAYS_IN_A_MONTH + 1 - day)
}

export interface Missed {
  days: number
  milestone: Milestone
}

/** The one that was furthest from its month in any of these games, and by how many days. Somewhere nobody got to is as far off as can be. */
export function furthestOff(games: readonly Pick<Played, 'opened' | 'save'>[]): Missed {
  const all = games.flatMap((game) => {
    const days = daysOf(game)
    return MILESTONES.map((milestone): Missed => ({ milestone, days: days[milestone] === undefined ? Number.POSITIVE_INFINITY : daysOutside(days[milestone], IN_ITS_MONTH[milestone]) }))
  })
  return all.reduce((worst, one) => one.days > worst.days ? one : worst)
}

/** What everybody has to say from the first day. The rest wait for the story. */
const FROM_THE_FIRST_DAY = 3
/** Bought with money, or with a ticket, so nobody reads them on the way round. */
const NOT_IN_MAY = ['garage', 'shop', 'tram']

/**
 * Seconds somebody new spends reading in May that somebody who knows the way does not: everything there is to look at in
 * the house and on the high street, once, whatever goes bang in the night, everybody who lives there, until they start again
 * from the beginning, whoever teaches them what those repairs ask for at the bench, and all there is to hear at Mending
 * Morning. Being asked, the clues and the thank yous are in `TAKES` already.
 */
export function readingInMay(village: Village): number {
  const atHome = houseParts(village).filter(({ from = 1 }) => from <= DAYS_IN_A_MONTH)
  const free = [...village.parts.filter(({ area }) => area === 'home' || area === 'street'), ...atHome]
  const onTheWay = Object.values(rooms).filter(({ id, area }) => (area === 'home' || area === 'street') && !NOT_IN_MAY.includes(id)).map(({ id }): string => id)
  const looks = villageWords(village).lines.filter(({ from }) => onTheWay.includes(from)).map(({ words }) => words)
  const repairs = free.flatMap(({ id }) => {
    const { broken, waiting, mended } = partWords[id]!
    return [broken, waiting, mended]
  })
  const noises = atHome.flatMap(({ id }) => heardAtHome[id]!.map(({ words }) => words))
  const people = [...new Set(free.map(({ who }) => who))].flatMap(who => idle[who].slice(0, FROM_THE_FIRST_DAY).map(({ says }) => says))
  const lessons = inOrder(free.flatMap(({ skills = [] }) => skills)).flatMap(skill => teaches[skill].map(({ words }) => words))
  return [...looks, ...repairs, ...noises, ...people, ...lessons, ...atMendingMorning()].reduce((sum, words) => sum + words.length, 0) / LETTERS_A_SECOND
}

/** Somebody who has never been hears out all eight about what they brought, and whoever is watching, and has a word with each of them before, during and after. */
function atMendingMorning(): string[] {
  const { news, asks, lent, before, during, after } = bigDayWords['mending-morning']!
  const [teller] = Object.values(news)
  const overTheTable = bagsAt(0).flatMap(({ id }) => {
    const { brings, sign, clue, right } = mendingThings[id]
    return [brings, sign, clue, right]
  })
  const beside = [before, during, after].flatMap(says => Object.values(says).map(said => [said].flat()[0]!))
  return [...teller!, ...[...asks, ...lent, ...mendingRemarks[0].right].map(({ words }) => words), ...overTheTable, ...beside]
}
