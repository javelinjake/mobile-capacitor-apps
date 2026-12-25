import type { AreaId, GearId, Village } from '../rules/types'
import type { Kind } from './kinds'
import type { Played } from './play'
import { everyPart, isDone } from '../rules/items'
import { villages } from '../rules/villages'
import { partsFor } from './kinds'

/** What two hundred games come to, as the tables in the spec. */

export interface Summary {
  kind: Kind
  games: number
  /** The fewest parts anybody fitted, and how many there are: the 60, and what is down the line for somebody who goes. */
  parts: number
  outOf: number
  /** The names of any fitted in that game which this player had no use for, but was asked for first. */
  extras: string[]
  /** Everything from here on is the middle one of all the games, except the longest wait, which is the longest of all. */
  days: number
  hours: number
  /** Share of the time, from 0 to 1. */
  walking: number
  /** Seconds. */
  averageWalk: number
  /** Minutes, and the part that ended it. */
  longestWait: number
  waitedFor: string
  opened: Partial<Record<AreaId, number>>
  /** Games in which everything up to the second works bay was bought. */
  boughtAll: number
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
  const areas = [...village.areas, ...villages].map(({ id }) => id).filter(id => games.every(({ opened }) => opened[id] !== undefined))
  return {
    kind,
    games: games.length,
    parts: count(fewest),
    outOf: partsFor(village, { ...kind, parts: 'all' }).size,
    extras: everyPart(village).filter(({ id }) => isDone(village, fewest.save, id) && !wanted.has(id)).map(({ name }) => name),
    days: middle(({ save }) => save.day),
    hours: middle(({ seconds }) => seconds / 3600),
    walking: middle(({ walking, seconds }) => walking / seconds),
    averageWalk: middle(({ between, walks }) => between / walks),
    longestWait: longest.longestWait / 60,
    waitedFor: longest.waitedFor,
    opened: Object.fromEntries(areas.map(id => [id, middle(({ opened }) => opened[id]!)])),
    boughtAll: games.filter(({ save, moved }) => moved['works-2'] !== undefined && ALL_OF_IT.every(id => save.gear.includes(id))).length,
  }
}

/** The numbers in the spec's Balance section, printed beside today's: days, hours, walking, average walk, longest wait. */
const SPEC: Record<string, [string, string, string, string, string]> = {
  'Does everything': ['26', '2.9', '40%', '15s', '28m'],
  'Only the parts the story needs': ['36', '2.6', '56%', '18s', '54m'],
  'Never buys the travelling printer': ['26', '3.1', '44%', '19s', ''],
  'No bike, never takes the tram': ['28', '3.3', '48%', '22s', ''],
  'No backpack, bike, tram or travelling printer': ['30', '3.6', '52%', '24s', ''],
}
/** The one row where the parts are not the spec's as well. */
const SPEC_PARTS: Record<string, number> = { 'Only the parts the story needs': 23 }

function grid(rows: readonly (readonly string[])[]): string {
  const widths = rows[0]!.map((_, column) => Math.max(...rows.map(row => row[column]!.length)))
  return rows.map(row => row.map((cell, column) => cell.padEnd(widths[column]!)).join('  ').trimEnd()).join('\n')
}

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
    ['Kind of player', 'Parts', 'Days', 'Hours', 'Walking', 'Average walk', 'Longest wait'],
    ...summaries.map((summary) => {
      const { kind, days, hours, walking, averageWalk, longestWait, waitedFor } = summary
      const now = [round(days), hours.toFixed(1), `${Math.round(walking * 100)}%`, `${Math.round(averageWalk)}s`, `${Math.round(longestWait)}m`]
      const cells = now.map((cell, index) => SPEC[kind.name]?.[index] ? `${cell} (${SPEC[kind.name]![index]})` : cell)
      return [kind.name, partsCell(summary), ...cells.slice(0, -1), `${cells.at(-1)}, for ${waitedFor}`]
    }),
  ])
}

export function openedTable(village: Village, summaries: readonly Summary[]): string {
  const areas = [...village.areas, ...villages].filter(({ id }) => id !== 'home')
  return grid([
    ['The day each place opens', ...areas.map(({ name }) => name.replace(/^The (?:old )?/, ''))],
    ...summaries.map(({ kind, opened }) => [kind.name, ...areas.map(({ id }) => opened[id] === undefined ? 'never' : round(opened[id]))]),
  ])
}

/** The spec's "Targets to hold when anything changes", for somebody who does everything. */
export function targets({ games, averageWalk, walking, longestWait, days, boughtAll }: Summary): { target: string, now: string, isHeld: boolean }[] {
  return [
    { target: 'Average walk under 20 seconds', now: round(averageWalk), isHeld: averageWalk < 20 },
    { target: 'Under half the time spent walking', now: `${Math.round(walking * 100)}%`, isHeld: walking < 0.5 },
    { target: 'Never more than 30 minutes between parts', now: round(longestWait), isHeld: longestWait <= 30 },
    { target: 'At least 20 days before the ending', now: round(days), isHeld: days >= 20 },
    { target: 'Everything up to the second works bay gets bought', now: `by ${boughtAll} of ${games}`, isHeld: boughtAll === games },
  ]
}

export function targetsTable(summary: Summary): string {
  return grid([[`Targets to hold: ${summary.kind.name}`, 'Now', 'Held'], ...targets(summary).map(({ target, now, isHeld }) => [target, now, isHeld ? 'yes' : 'NO'])])
}
