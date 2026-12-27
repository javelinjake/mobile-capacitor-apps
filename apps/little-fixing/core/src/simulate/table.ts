import type { GearId, PlaceId, Village, VillageId } from '../rules/types'
import type { Kind } from './kinds'
import type { Played } from './play'
import type { Milestone, Missed } from './year'
import { monthOf } from '../rules/calendar'
import { everyPart, isDone } from '../rules/items'
import { villages } from '../rules/villages'
import { earnedInAMonth, workingIn } from './business'
import { grid } from './columns'
import { partsFor } from './kinds'
import { daysOf, furthestOff, IN_ITS_MONTH, NEAR_ENOUGH } from './year'

/** What two hundred games come to, as the tables in the spec. */

export interface Summary {
  kind: Kind
  games: number
  /** Games they got to the end of inside a year. */
  finished: number
  /** The fewest parts anybody fitted, and how many there are: the 60, and what is down the line for somebody who goes. */
  parts: number
  outOf: number
  /** The names of any fitted in that game which this player had no use for, but was asked for first. */
  extras: string[]
  /** Everything from here on is the middle one of all the games, except for what says it is the worst of them. */
  days: number
  hours: number
  /** Share of the time, from 0 to 1. */
  walking: number
  /** Seconds. */
  averageWalk: number
  /** Minutes, and the part that ended it. The worst of them all. */
  longestWait: number
  waitedFor: string
  /** The day each place opened, and the day the light came back on. Nothing for one that somebody never got to. */
  opened: Partial<Record<Milestone | VillageId, number>>
  /** Whichever was furthest from its month, in the worst of them all. */
  offMonth: Missed
  /** Minutes in the free month, by somebody who knows the way. */
  may: number
  /** Mornings running with nothing to do and no lie-in to be had, in the worst of them all. */
  emptyMornings: number
  /** Games in which everything up to the second works bay was bought. */
  boughtAll: number
  /** In each place of work, the share of days each printer had something on, the busiest first. */
  working: Partial<Record<PlaceId, number[]>>
  /** Pounds that came in each month from May. */
  earned: number[]
}

/** The middle one, or halfway between the middle two. */
export function median(numbers: readonly number[]): number {
  const sorted = numbers.toSorted((a, b) => a - b)
  const half = sorted.length / 2
  return (sorted[Math.ceil(half) - 1]! + sorted[Math.floor(half)]!) / 2
}

/** Bought by the end, by somebody who buys everything. */
const ALL_OF_IT: GearId[] = ['backpack', 'large-printer', 'bike', 'travelling-printer']

export function summarise(village: Village, kind: Kind, games: readonly Played[]): Summary {
  const middle = (measure: (game: Played) => number) => median(games.map(measure))
  const count = ({ save }: Played) => everyPart(village).filter(({ id }) => isDone(village, save, id)).length
  const fewest = games.reduce((least, game) => count(game) < count(least) ? game : least)
  const wanted = partsFor(village, kind)
  const longest = games.reduce((most, game) => game.longestWait > most.longestWait ? game : most)
  const days = games.map(daysOf)
  const milestones = (Object.keys(IN_ITS_MONTH) as Milestone[]).filter(id => days.every(game => game[id] !== undefined))
  const reached = villages.map(({ id }) => id).filter(id => games.every(({ opened }) => opened[id] !== undefined))
  return {
    kind,
    games: games.length,
    finished: games.filter(({ finished }) => finished).length,
    parts: count(fewest),
    outOf: partsFor(village, { ...kind, parts: 'all' }).size,
    extras: everyPart(village).filter(({ id }) => isDone(village, fewest.save, id) && !wanted.has(id)).map(({ name }) => name),
    days: middle(({ save }) => save.day),
    hours: middle(({ seconds }) => seconds / 3600),
    walking: middle(({ walking, seconds }) => walking / seconds),
    averageWalk: middle(({ between, walks }) => between / walks),
    longestWait: longest.longestWait / 60,
    waitedFor: longest.waitedFor,
    opened: Object.fromEntries([...milestones, ...reached].map(id => [id, median(days.map(game => game[id]!))])),
    offMonth: furthestOff(games),
    may: middle(({ may }) => may / 60),
    emptyMornings: Math.max(...games.map(({ emptyMornings }) => emptyMornings)),
    boughtAll: games.filter(({ save, moved }) => moved['works-2'] !== undefined && ALL_OF_IT.every(id => save.gear.includes(id))).length,
    working: workingIn(village, games),
    earned: earnedInAMonth(games),
  }
}

/** The numbers in the spec's Balance section, printed beside today's: walking, average walk, longest wait. Its days and hours were from before there was a year. */
const SPEC: Record<string, [string, string, string]> = {
  'Does everything': ['40%', '15s', '28m'],
  'Only the parts the story needs': ['56%', '18s', '54m'],
  'Never buys the travelling printer': ['44%', '19s', ''],
  'No bike, never takes the tram': ['48%', '22s', ''],
  'No backpack, bike, tram or travelling printer': ['52%', '24s', ''],
}
/** The one row where the parts are not the spec's as well. */
const SPEC_PARTS: Record<string, number> = { 'Only the parts the story needs': 23 }

const round = (number: number) => String(Math.round(number * 10) / 10)

function partsCell({ kind, parts, outOf }: Summary): string {
  const spec = SPEC_PARTS[kind.name]
  return `${parts} of ${outOf}${spec === undefined ? '' : ` (${spec})`}`
}

/** Goes under the table, for a player who had to do more than they were after. */
export function whyMoreParts(summaries: readonly Summary[]): string[] {
  return summaries.filter(({ extras }) => extras.length > 0).map(({ kind, parts, extras }) =>
    `${kind.name}: the ending waits for ${parts - extras.length}, but everybody asks for one thing at a time, in order.\nThese ${extras.length} come first: ${extras.join(', ')}.`)
}

export function balanceTable(summaries: readonly Summary[]): string {
  return grid([
    ['Kind of player', 'Finished', 'Parts', 'Days', 'Hours', 'Walking', 'Average walk', 'Longest wait'],
    ...summaries.map((summary) => {
      const { kind, days, hours, walking, averageWalk, longestWait, waitedFor } = summary
      const now = [`${Math.round(walking * 100)}%`, `${Math.round(averageWalk)}s`, `${Math.round(longestWait)}m`]
      const cells = now.map((cell, index) => SPEC[kind.name]?.[index] ? `${cell} (${SPEC[kind.name]![index]})` : cell)
      return [kind.name, `${summary.finished} of ${summary.games}`, partsCell(summary), round(days), hours.toFixed(1), ...cells.slice(0, -1), `${cells.at(-1)}, for ${waitedFor}`]
    }),
  ])
}

/** When each place opens and the light comes back, for each kind of player, under the month the map page has it in. Down the line has none: it is there from its first day, for anybody who wants it. */
export function openedTable(village: Village, summaries: readonly Summary[]): string {
  const milestones = Object.keys(IN_ITS_MONTH) as Milestone[]
  const nameOf = (id: Milestone) => village.areas.find(area => area.id === id)?.name.replace(/^The (?:old )?/, '') ?? 'the light'
  return grid([
    ['When each place opens', ...milestones.map(id => `${nameOf(id)}, ${IN_ITS_MONTH[id]}`), ...villages.map(({ name }) => name), 'Furthest off', 'Empty mornings running'],
    ...summaries.map(({ kind, opened, offMonth, emptyMornings }) => [
      kind.name,
      ...[...milestones, ...villages.map(({ id }) => id)].map(id => opened[id] === undefined ? 'never' : `${monthOf(Math.round(opened[id]))}, day ${round(opened[id])}`),
      offMonth.days === 0 ? 'none' : `${offMonth.days} days, ${nameOf(offMonth.milestone)}`,
      String(emptyMornings),
    ]),
  ])
}

/** How long the free month is, for each kind of player, before and after the reading somebody new does. */
export function mayTable(summaries: readonly Summary[], reading: number): string {
  return grid([
    ['The free month', 'Knows the way', 'Somebody new, reading everything'],
    ...summaries.map(({ kind, may }) => [kind.name, `${Math.round(may)}m`, `${Math.round(may + reading / 60)}m`]),
  ])
}

/** The spec's "Targets to hold when anything changes", and the year's from the plan page, for somebody who does everything. */
export function targets({ games, finished, averageWalk, walking, longestWait, boughtAll, offMonth, emptyMornings }: Summary): { target: string, now: string, isHeld: boolean }[] {
  return [
    { target: 'Average walk under 20 seconds', now: round(averageWalk), isHeld: averageWalk < 20 },
    { target: 'Under half the time spent walking', now: `${Math.round(walking * 100)}%`, isHeld: walking < 0.5 },
    { target: 'Never more than 30 minutes between parts', now: round(longestWait), isHeld: longestWait <= 30 },
    { target: 'Everything up to the second works bay gets bought', now: `by ${boughtAll} of ${games}`, isHeld: boughtAll === games },
    { target: `Every place, and the light, within ${NEAR_ENOUGH} days of its month`, now: `${offMonth.days} off, at worst`, isHeld: offMonth.days <= NEAR_ENOUGH },
    { target: 'Never more than 2 empty mornings running with no lie-in to be had', now: String(emptyMornings), isHeld: emptyMornings <= 2 },
    { target: 'The end is reached in every game', now: `${finished} of ${games}`, isHeld: finished === games },
  ]
}

export function targetsTable(summary: Summary): string {
  return grid([[`Targets to hold: ${summary.kind.name}`, 'Now', 'Held'], ...targets(summary).map(({ target, now, isHeld }) => [target, now, isHeld ? 'yes' : 'NO'])])
}
