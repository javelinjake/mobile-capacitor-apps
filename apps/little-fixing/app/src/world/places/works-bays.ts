import type { Sprite } from './types'
import { printerAt, village } from '@ld/little-fixing-core'
import { paintDustSheet } from '../art/kit/machines'
import { paintTableSheet } from '../art/works/belt'
import { paintChain, paintColumn, paintColumnLit } from '../art/works/iron'
import { paintHum, paintSpoolsOut, paintSupplies, paintSwitches, paintTube } from '../art/works/lamps'
import { BAYS, CHAIN, COLUMNS, FEET_ON_TABLE, pitchOf, SHELF, tableWide, TOP } from '../art/works/shape'
import { printerSprites } from './common'
import { hasBay } from './works-light'

/** The three printer bays: shut up under dust sheets behind a chain, and then full of your printers. */

const costOf = (id: string) => village.places.find(place => place.id === id)!.costs

/** Where the printers stand, table by table. Which of them is on which is up to the rules. */
const stands = BAYS.flatMap(({ tables, across }, bay) =>
  tables.flatMap(({ x, y }) => Array.from({ length: across }, (_, place) => ({ bay, x: x + 1 + Math.round(place * pitchOf(across)), feet: y + FEET_ON_TABLE }))))

/** A large printer stands taller than the lane behind its table is deep, so it fades while you are in there. */
function fadesOverYou(slot: number, x: number, feet: number): NonNullable<Sprite['alpha']> {
  return ({ save, you }) => {
    const isBeside = Math.abs(you.x * 16 + 8 - (x + 20)) < 28
    const back = feet - (you.y * 16 + 16)
    return isBeside && back > 0 && back < 44 && printerAt(save, slot)?.kind === 'large' ? 0.45 : 1
  }
}

const printers = stands.flatMap(({ bay, x, feet }, slot) => {
  const fades = fadesOverYou(slot, x, feet)
  return printerSprites(slot, x, feet, hasBay[bay]).map((sprite): Sprite => ({
    ...sprite,
    alpha: moment => (sprite.alpha?.(moment) ?? 1) * fades(moment),
  }))
})

/** What shines out of each one while it is working, so that at night you see the printers before you see the bay. */
const hums = stands.map(({ bay, x, feet }, slot): Sprite => ({
  name: `hum-${slot}`,
  sheet: 'hum',
  isLit: true,
  x,
  feet,
  looks: paintHum,
  now: ({ save }) => {
    const printer = hasBay[bay]!(save) ? printerAt(save, slot) : undefined
    return printer?.job ? printer.kind : null
  },
  alpha: moment => fadesOverYou(slot, x, feet)(moment) * (moment.isCalm ? 1 : 0.86 + 0.14 * Math.sin(moment.now * 2.1 + slot * 1.7)),
}))

const shutUp = BAYS.flatMap(({ x, wide, tables, across }, bay): Sprite[] => [
  ...tables.map((table, index): Sprite => ({
    name: `sheet-${bay}-${index}`,
    x: table.x,
    feet: table.y + 28.5,
    looks: { plain: () => paintTableSheet(tableWide(across), bay * 3 + index) },
    now: ({ save }) => hasBay[bay]!(save) ? null : 'plain',
  })),
  {
    name: `chain-${bay}`,
    x: x - 4,
    feet: CHAIN.feet + 0.5,
    looks: { plain: () => paintChain(wide + 8, `Bay ${bay + 1}`, costOf(`works-${bay + 1}`)) },
    now: ({ save }) => hasBay[bay]!(save) ? null : 'plain',
  },
  {
    name: `tube-${bay}`,
    isLit: true,
    x: x + 8,
    feet: TOP + 6,
    looks: { on: () => paintTube(wide - 16) },
    now: ({ save }) => hasBay[bay]!(save) ? 'on' : null,
  },
])

/** Which bay's lamp is on each column. */
const LAMP_OF = [0, 0, 1, 2]

const columns = COLUMNS.flatMap(({ x, feet }, index): Sprite[] => [
  {
    name: `column-${index}`,
    sheet: 'column',
    x,
    feet,
    looks: { off: () => paintColumn(false), on: () => paintColumn(true) },
    now: ({ save }) => hasBay[LAMP_OF[index]!]!(save) ? 'on' : 'off',
  },
  {
    name: `column-lamp-${index}`,
    sheet: 'column-lamp',
    isLit: true,
    x,
    feet,
    looks: { on: paintColumnLit },
    now: ({ save }) => hasBay[LAMP_OF[index]!]!(save) ? 'on' : null,
  },
])

/** A spool beside each printer, which a large one stands in front of, and what is kept under the table. */
const supplies = BAYS.flatMap(({ tables, across }, bay) => tables.flatMap(({ x, y }, index): Sprite[] => {
  const now: Sprite['now'] = ({ save }) => hasBay[bay]!(save) ? 'plain' : null
  const salt = bay * 3 + index
  return [
    { name: `spools-${bay}-${index}`, x, feet: y + FEET_ON_TABLE - 0.5, looks: { plain: () => paintSpoolsOut(tableWide(across), across, salt) }, now },
    { name: `supplies-${bay}-${index}`, x, feet: y + 28.2, looks: { plain: () => paintSupplies(tableWide(across), across, salt) }, now },
  ]
}))

export const baySprites: Sprite[] = [
  { name: 'switchboard', layer: 'floor', x: 352, feet: TOP + 50, looks: { off: () => paintSwitches(false), on: () => paintSwitches(true) }, now: ({ save }) => hasBay[0](save) ? 'on' : 'off' },
  // Under a sheet as well, until it has something on it.
  { name: 'shelf-sheet', x: SHELF.x, feet: SHELF.feet, looks: { plain: () => paintDustSheet({ wide: 32, tall: 34 }) }, now: ({ save }) => hasBay[0](save) ? null : 'plain' },
  ...printers,
  ...supplies,
  ...hums,
  ...shutUp,
  ...columns,
]
