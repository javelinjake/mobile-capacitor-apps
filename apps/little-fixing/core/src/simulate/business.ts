import type { PlaceId, Village } from '../rules/types'
import type { Played } from './play'
import type { Summary } from './table'
import { MONTHS } from '../rules/calendar'
import { grid } from './columns'

/** Whether there is work for every printer a place has room for, and how fast the money comes in. */

/** A printer that has something on less often than one day in eight is standing idle, and a place should not have room for it. */
export const STANDS_IDLE = 1 / 8

/** The share of its days each printer had something on, over all of the games, the busiest first. */
export function workingIn({ places }: Village, games: readonly Played[]): Partial<Record<PlaceId, number[]>> {
  return Object.fromEntries(places.flatMap(({ id, printers: most }) => {
    const shares = Array.from({ length: most }, (_, index) => {
      const each = games.flatMap(({ printers }) => printers[id]?.[index] ?? [])
      return each.reduce((sum, { worked }) => sum + worked, 0) / each.reduce((sum, { days }) => sum + days, 0)
    }).filter(share => !Number.isNaN(share))
    return shares.length > 0 ? [[id, shares.toSorted((a, b) => b - a)]] : []
  }))
}

export function earnedInAMonth(games: readonly Played[]): number[] {
  const months = Math.max(...games.map(({ earned }) => earned.length))
  return Array.from({ length: months }, (_, month) => games.reduce((sum, { earned }) => sum + (earned[month] ?? 0), 0) / games.length)
}

/** Every printer in every place, as the share of days it had something on. */
export function workingTable({ places }: Village, summaries: readonly Summary[]): string {
  return grid([
    ['Days each printer has something on', ...places.map(({ name, printers }) => `${name}, ${printers}`)],
    ...summaries.map(({ kind, working }) => [kind.name, ...places.map(({ id }) => working[id]?.map(share => `${Math.round(share * 100)}%`).join(' ') ?? 'never there')]),
  ])
}

/** What came in when every printer made one thing at a time and there were up to 24 of them, in pounds a month, to hold these numbers up against. */
export const BEFORE_BOXES: readonly number[] = [392, 700, 1218, 1891, 2641, 3379, 1550]

export function moneyTable(summaries: readonly Summary[]): string {
  const months = Math.max(...summaries.map(({ earned }) => earned.length), BEFORE_BOXES.length)
  const row = (name: string, earned: readonly number[]) => [name, ...Array.from({ length: months }, (_, month) => earned[month] === undefined ? '' : `£${Math.round(earned[month])}`), `£${Math.round(earned.reduce((sum, money) => sum + money, 0))}`]
  return grid([
    ['Money that comes in', ...MONTHS.slice(0, months), 'In all'],
    ...summaries.map(({ kind, earned }) => row(kind.name, earned)),
    row('Does everything, before there were boxes', BEFORE_BOXES),
  ])
}
