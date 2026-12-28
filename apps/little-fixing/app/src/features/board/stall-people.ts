import type { Customer, CustomerKind, Save, Who } from '@ld/little-fixing-core'
import type { Spot } from './stall-words'
import type { Brush } from '@/world/art/paint'
import type { Look, Person } from '@/world/art/people'
import type { Sprite } from '@/world/places/types'
import { hasReward } from '@ld/little-fixing-core'
import { icon } from '@/world/art/icons'
import { TONES } from '@/world/art/kit/colours'
import { paintCounter } from '@/world/art/kit/counters'
import { paintBunting } from '@/world/art/months/seaside'
import { box, CREAM, outlined, picture, PLUM, stamp } from '@/world/art/paint'
import { paintAtTheStall, paintPerson, paintPlayer, paintVisitor, PEOPLE } from '@/world/art/people'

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

/** Which of the crowd each visitor is. The others are people you know, or only ever come to a stall. */
const VISITOR: Record<string, number> = { 'A man in a cagoule': 0, 'A woman with two dogs': 1, 'A man eating chips': 2, 'A retired engineer': 3, 'A boy with a jar': 4, 'A couple on a day out': 5 }
const isWho = (name: string): name is Who => Object.hasOwn(PEOPLE, name)
const personFor = ({ name }: Customer): Person => isWho(name) ? paintPerson(name) : paintAtTheStall(name) ?? paintVisitor(VISITOR[name] ?? 0)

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
function company({ name }: Customer): Sprite[] {
  if (name === 'A couple on a day out')
    return [standing('partner', paintVisitor(1), 'left', CUSTOMER.x + 13, CUSTOMER.feet + 4, 2.2)]
  if (name !== 'A woman with two dogs')
    return []
  return [
    { name: 'dog', x: CUSTOMER.x - 6, feet: CUSTOMER.feet + 10, looks: { plain: () => paintDog(TONES.honey.main) } },
    { name: 'other-dog', x: CUSTOMER.x + 12, feet: CUSTOMER.feet + 8, looks: { plain: () => paintDog(TONES.steel.light) } },
  ]
}

/** The thing in their hand, turned this many quarters round. */
function turned(id: string, quarters: number): HTMLCanvasElement {
  const thing = icon(id)
  return picture(thing.width, thing.height, (brush) => {
    brush.translate(thing.width / 2, thing.height / 2)
    brush.rotate(quarters * Math.PI / 2)
    brush.drawImage(thing, -thing.width / 2, -thing.height / 2)
  })
}

/** On its string, with the price on it, and a thumb over the price. */
function paintTicket() {
  return picture(11, 13, (brush) => {
    box(brush, PLUM, 5, 0, 1, 4)
    outlined(brush, CREAM, 0, 3, 11, 10)
    for (const y of [6, 8])
      box(brush, TONES.coral.main, 3, y, 5, 1)
  })
}
function paintGlove() {
  return picture(6, 6, (brush) => {
    outlined(brush, TONES.enamel.light, 0, 1, 6, 5)
    outlined(brush, TONES.enamel.light, 1, 0, 3, 3)
    box(brush, TONES.enamel.light, 2, 1, 1, 3)
  })
}

/** How each kind holds a thing. It is the quickest way to tell who you have got. */
const HOLDS: Record<CustomerKind, (id: string) => Sprite[]> = {
  // Over on its side, to look underneath for a name.
  neighbour: id => [held('holds', () => turned(id, 1), 0, 0)],
  // It is the ticket they have hold of.
  bargain: id => [held('holds', () => icon(id), 0, -2), held('ticket', paintTicket, -8, 7)],
  // By the edges, in white gloves.
  collector: id => [held('holds', () => icon(id), 0, -3), held('glove', paintGlove, -4, 1), held('other-glove', paintGlove, 12, 1)],
  unsure: id => [held('holds', () => turned(id, 2), 0, 0)],
}
function held(name: string, paint: () => HTMLCanvasElement, x: number, down: number): Sprite {
  return { name, x: CUSTOMER.x + x, feet: CUSTOMER.feet - 27 + down, layer: 'over', looks: { plain: paint } }
}

/** Behind somebody who is not sure there are always two more who are not, either. */
function watching(customer: Customer): Sprite[] {
  if (customer.kind !== 'unsure')
    return []
  const [one, two] = [4, 5, 2].filter(index => index !== VISITOR[customer.name])
  return [
    standing('watching', paintVisitor(one!), 'left', CUSTOMER.x + 20, CUSTOMER.feet - 5, 1.3),
    standing('watching-too', paintVisitor(two!), 'left', CUSTOMER.x + 34, CUSTOMER.feet + 3, 2.6),
  ]
}

/** You and whoever minds it, the table, and whoever is at it. */
export function theStall({ save, table, customer, holds }: AtTheStall, minder: Who, cloth?: (brush: Brush, wide: number, tall: number) => void): Sprite[] {
  return [
    standing('you', paintPlayer(), 'down', COUNTER.x + 26, 176),
    standing('minder', paintPerson(minder), 'down', COUNTER.x + 62, 176.1, 1.7),
    { name: 'table', x: COUNTER.x, feet: COUNTER.feet, looks: { plain: () => paintTable(table, cloth) } },
    ...(hasReward(save, 'bunting') ? [{ name: 'bunting', x: COUNTER.x + 2, feet: COUNTER.feet + 0.1, looks: { plain: () => paintBunting(COUNTER.wide - 4, 4) }, at: () => ({ x: 0, y: -8 }) }] : []),
    ...(customer ? [standing('customer', personFor(customer), 'left', CUSTOMER.x, CUSTOMER.feet, 0.9), ...company(customer), ...watching(customer)] : []),
    ...(customer && holds ? HOLDS[customer.kind](holds) : []),
  ]
}

/** Strolling by, for when the picture is tall enough to see them. Never the same person as is at the stall. */
export function strollers(customer: Customer | null): Sprite[] {
  const spots = [{ look: 'up', x: 66, feet: 246 }, { look: 'up', x: 86, feet: 250 }, { look: 'left', x: 176, feet: 255 }] as const
  const busy = customer ? VISITOR[customer.name] : undefined
  const free = [1, 3, 0, 2].filter(index => index !== busy)
  return spots.map(({ look, x, feet }, index) => standing(`stroller-${index}`, paintVisitor(free[index]!), look, x, feet, index))
}
