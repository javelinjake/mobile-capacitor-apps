import type { Customer, Save, Who } from '@ld/little-fixing-core'
import type { Spot } from './stall-words'
import type { Brush } from '@/world/art/paint'
import type { Look, Person } from '@/world/art/people'
import type { Sprite } from '@/world/places/types'
import { icon } from '@/world/art/icons'
import { TONES } from '@/world/art/kit/colours'
import { paintCounter } from '@/world/art/kit/counters'
import { picture, PLUM, stamp } from '@/world/art/paint'
import { paintPerson, paintPlayer, paintVisitor, PEOPLE } from '@/world/art/people'

/** What is the same at every stall of yours, wherever it stands: the table, the two of you behind it, and whoever has stopped. */

export interface AtTheStall {
  save: Save
  /** What is on the table, a spot for each thing. */
  table: Spot[]
  /** Whoever is at it, and what they have picked up. Nobody, once it is over. */
  customer: Customer | null
  holds: string | null
}

/** Paints your stall in one of its places, as it is at one moment. */
export type SetStall = (about: AtTheStall) => (brush: Brush, now: number, isCalm: boolean) => void

/** In every picture of it the table is here, and whoever has stopped is at the right of it. */
export const COUNTER = { x: 52, feet: 216, wide: 106 }
const CUSTOMER = { x: 164, feet: 203 }

/** Down from the back edge of the table, two rows of seven. */
const ROWS = [5, 11]
const A_ROW = 7
/** The table and everything on it, two rows of seven. What has gone leaves its space. `cloth` goes over the front. */
function paintTable(items: Spot[], cloth?: (brush: Brush, wide: number, tall: number) => void) {
  const on = items.flatMap((item, index) => {
    const row = Math.floor(index / A_ROW)
    return item ? [{ what: icon(item), x: 2 + (index % A_ROW) * 14 + row * 4, y: ROWS[row]! }] : []
  })
  const table = paintCounter({ wide: COUNTER.wide, front: 'chestnut', on })
  if (!cloth)
    return table
  return picture(table.width, table.height, (brush) => {
    brush.drawImage(table, 0, 0)
    cloth(brush, table.width, table.height)
  })
}

/** Which of the crowd each visitor is. The others are people you know. */
const VISITOR: Record<string, number> = { 'cagoule': 0, 'two-dogs': 1, 'chips': 2, 'engineer': 3, 'jar': 4, 'day-out': 5, 'changed-trains': 0 }
const isWho = (name: string): name is Who => Object.hasOwn(PEOPLE, name)
const personFor = ({ id, name }: Customer): Person => isWho(name) ? paintPerson(name) : paintVisitor(VISITOR[id] ?? 0)

function standing(name: string, person: Person, look: Look, x: number, feet: number, late = 0): Sprite {
  return {
    name,
    x,
    feet,
    looks: { stand: () => person[look].stand, blink: () => person[look].blink },
    now: ({ now, isCalm }) => !isCalm && (now + late) % 4 < 0.2 ? 'blink' : 'stand',
  }
}

const DOG = [
  '.........KK...',
  'KK......KDDKK.',
  'KDK....KDDKDDK',
  '.KDKKKKKDDDDDK',
  '.KDDDDDDDDKKK.',
  '.KDDDDDDDK....',
  '.KDKKKKKDK....',
  '.KDK...KDK....',
  '..K.....K.....',
]
const paintDog = (colour: string) => picture(14, 9, brush => stamp(brush, DOG, { K: PLUM, D: colour }))

/** Two of them have brought somebody. */
function company({ id }: Customer): Sprite[] {
  if (id === 'day-out')
    return [standing('partner', paintVisitor(1), 'left', CUSTOMER.x + 13, CUSTOMER.feet + 4, 2.2)]
  if (id !== 'two-dogs')
    return []
  return [
    { name: 'dog', x: CUSTOMER.x - 6, feet: CUSTOMER.feet + 10, looks: { plain: () => paintDog(TONES.honey.main) } },
    { name: 'other-dog', x: CUSTOMER.x + 12, feet: CUSTOMER.feet + 8, looks: { plain: () => paintDog(TONES.steel.light) } },
  ]
}

/** You and whoever minds it, the table, and whoever is at it. */
export function theStall({ table, customer, holds }: AtTheStall, minder: Who, cloth?: (brush: Brush, wide: number, tall: number) => void): Sprite[] {
  return [
    standing('you', paintPlayer(), 'down', COUNTER.x + 26, 176),
    standing('minder', paintPerson(minder), 'down', COUNTER.x + 62, 176.1, 1.7),
    { name: 'table', x: COUNTER.x, feet: COUNTER.feet, looks: { plain: () => paintTable(table, cloth) } },
    ...(customer ? [standing('customer', personFor(customer), 'left', CUSTOMER.x, CUSTOMER.feet, 0.9), ...company(customer)] : []),
    ...(customer && holds ? [{ name: 'holds', x: CUSTOMER.x, feet: CUSTOMER.feet - 27, layer: 'over', looks: { plain: () => icon(holds) } } satisfies Sprite] : []),
  ]
}

/** Strolling by, for when the picture is tall enough to see them. Never the same person as is at the stall. */
export function strollers(customer: Customer | null): Sprite[] {
  const spots = [{ look: 'up', x: 66, feet: 246 }, { look: 'up', x: 86, feet: 250 }, { look: 'left', x: 176, feet: 255 }] as const
  const busy = customer ? VISITOR[customer.id] : undefined
  const free = [4, 1, 2, 5].filter(index => index !== busy)
  return spots.map(({ look, x, feet }, index) => standing(`stroller-${index}`, paintVisitor(free[index]!), look, x, feet, index))
}
