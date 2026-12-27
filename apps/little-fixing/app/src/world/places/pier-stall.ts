import type { Save } from '@ld/little-fixing-core'
import type { Table } from '../art/pier/stall'
import type { Sprite } from './types'
import { stallIsOn, toPutOut } from '@ld/little-fixing-core'
import { ON_SHOW, paintAwningDown, paintAwningLit, paintAwningUp, paintTable } from '../art/pier/stall'
import { isIn, seeThrough } from './harbour-helpers'
import { visitor } from './pier-people'
import { takeTurns } from './types'

/** Your stall, under the wheel. */

const isUp = isIn('stall-pegs')
const tableAt = { x: 160, feet: 208 }
const awningAt = { x: 152, feet: 208.2 }
const behind = seeThrough(9, 15, [7, 8, 9])

/** What you are putting out: one of everything, then the second of everything, until the table is full. */
export function onShow(save: Save): string[] {
  const { stock } = save
  const out = toPutOut(save)
  const most = Math.max(0, ...out.map(key => stock[key]!))
  return Array.from({ length: Math.min(most, ON_SHOW) }, (_, turn) => out.filter(id => stock[id]! > turn)).flat().slice(0, ON_SHOW)
}

export const stall: Sprite[] = [
  {
    name: 'stall',
    ...tableAt,
    looks: (look) => {
      const [table, ...goods] = look.split('/')
      return paintTable(table as Table, goods)
    },
    now: ({ save }) => !isUp(save) ? 'bare' : stallIsOn(save) ? ['open', ...onShow(save)].join('/') : 'saturdays',
  },
  {
    name: 'awning',
    ...awningAt,
    part: 'stall-pegs',
    looks: look => look.startsWith('down') ? paintAwningDown(Number(look.at(-1))) : paintAwningUp(Number(look.at(-1)), look.startsWith('loose')),
    now: moment => `${isUp(moment.save) ? 'up' : 'down'}/${takeTurns(moment, 2, isUp(moment.save) ? 0.9 : 0.4)}`,
    // One peg has split and the rest are holding. In a heap it would be on top of Bex and everything she is selling.
    cracked: moment => `loose/${takeTurns(moment, 2, 0.4)}`,
    alpha: moment => isUp(moment.save) ? behind(moment) : 1,
  },
  { name: 'awning-lit', ...awningAt, isLit: true, breaksWith: 'stall-pegs', looks: look => paintAwningLit(Number(look)), now: moment => isUp(moment.save) ? String(takeTurns(moment, 2, 0.8)) : null },
  visitor('pier', 'customer', 0, 'up'),
  visitor('pier', 'customer-2', 5, 'up'),
  visitor('pier', 'customer-3', 2, 'left'),
]
