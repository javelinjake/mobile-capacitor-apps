import type { Customer, Save, Who } from '@ld/little-fixing-core'
import type { Spot } from './stall-words'
import type { Brush } from '@/world/art/paint'
import type { Person } from '@/world/art/people'
import type { Place, Sprite } from '@/world/places/types'
import { lightAt } from '@ld/little-fixing-core'
import { icon } from '@/world/art/icons'
import { TONES } from '@/world/art/kit/colours'
import { paintCounter } from '@/world/art/kit/counters'
import { fence } from '@/world/art/kit/fences'
import { planks } from '@/world/art/kit/ground'
import { bulbs } from '@/world/art/kit/lamps'
import { line, roundThing } from '@/world/art/kit/shapes'
import { paintAwning } from '@/world/art/kit/signs'
import { paintStreetLamp, streetLampGlow, streetLampLit } from '@/world/art/kit/street-things'
import { water } from '@/world/art/kit/water'
import { box, outlined, picture, PLUM, stamp } from '@/world/art/paint'
import { paintPerson, paintPlayer, paintVisitor, PEOPLE } from '@/world/art/people'
import { PIER_SKY, sky } from '@/world/art/scenes/sky'
import { takeTurns } from '@/world/places/types'
import { STALL } from './stall-size'
import { setStill } from './still'

/** Your stall on the pier at dusk, with whoever has stopped to talk, and on the table what is on the table. */

const { width, height } = STALL
const SEA = { y: 100, tall: 26 }
const RAIL_FEET = 130
const COUNTER = { x: 52, feet: 216, wide: 106 }
/** Down from the back edge of the table, two rows of seven. */
const ROWS = [5, 11]
const A_ROW = 7
const LAMP = { x: 190, feet: 198 }
const CUSTOMER = { x: 164, feet: 203 }
/** Whenever you open it, the lamps are on and the sky is half way from rose to blue: the stall at its best. */
const DUSK = 21 * 60 + 10

const CARS = [TONES.teal, TONES.blue, TONES.pink, TONES.coral, TONES.wine, TONES.wine, TONES.coral, TONES.yellow]
const WHEEL = { x: 84, y: 60, reach: 48 }

/** So far out from the middle of the wheel, at an angle. */
const onWheel = (angle: number, far: number): [number, number] => [Math.round(WHEEL.x + Math.cos(angle) * far), Math.round(WHEEL.y + Math.sin(angle) * far)]

function bigWheel(brush: Brush) {
  const { x, y, reach } = WHEEL
  const spokes = CARS.map((_, index) => index * Math.PI / 4 + 0.2)
  for (const angle of spokes)
    line(brush, TONES.enamel.shade, x, y, ...onWheel(angle, reach))
  for (let step = 0; step < 96; step++)
    box(brush, TONES.enamel.main, ...onWheel(step * Math.PI / 48, reach), 2, 2)
  line(brush, TONES.navy.main, x - 1, y, x - 13, SEA.y + 14, 3)
  line(brush, TONES.navy.main, x - 1, y, x + 12, SEA.y + 14, 3)
  spokes.forEach((angle, index) => {
    const [carX, carY] = onWheel(angle, reach)
    outlined(brush, CARS[index]!.main, carX - 7, carY - 2, 15, 11)
    box(brush, TONES.enamel.shade, carX - 6, carY, 13, 3)
    outlined(brush, CARS[index]!.shade, carX - 7, carY - 5, 15, 4)
  })
  roundThing(brush, TONES.brass.main, x - 6, y - 6, 13, 13)
}

const BULBS = [TONES.yellow.light, TONES.enamel.light, TONES.coral.light, TONES.blue.light]
/** A light every fourth dot round the rim, down to where the sea hides it, and the middle lit up. The dusk does not dim them. */
function wheelLights(brush: Brush) {
  for (let step = 0; step < 96; step += 4) {
    const [x, y] = onWheel(step * Math.PI / 48, WHEEL.reach)
    if (y < SEA.y - 2)
      box(brush, BULBS[step / 4 % BULBS.length]!, x, y, 2, 2)
  }
  roundThing(brush, TONES.yellow.light, WHEEL.x - 3, WHEEL.y - 3, 7, 7)
}

/** The sky, the wheel, and the boards. It is the same every Saturday, so it is only painted once. */
let pier: HTMLCanvasElement | null = null
function paintPier() {
  return pier ??= picture(width, height, (brush) => {
    sky(brush, PIER_SKY, width, SEA.y + 2)
    bigWheel(brush)
    planks(brush, 0, SEA.y + SEA.tall, width, height - SEA.y - SEA.tall)
  })
}

function paintSea(frame: number) {
  return () => picture(width, SEA.tall, (brush) => {
    water(brush, 0, 0, width, SEA.tall, frame, 'harbour')
    // The wheel’s feet, and the rail in front of it all.
    fence(brush, 'seafront', 0, SEA.tall, width)
  })
}

const paintBulbs = (frame: number) => () => picture(COUNTER.wide - 6, 2, brush => bulbs(brush, 0, 0, COUNTER.wide - 6, { frame }))
function paintPosts() {
  return picture(COUNTER.wide - 6, 60, (brush) => {
    for (const post of [0, COUNTER.wide - 10])
      outlined(brush, TONES.chestnut.main, post, 0, 4, 60)
  })
}

/** The table and everything on it, two rows of seven. What has gone leaves its space. */
function paintTable(items: Spot[]) {
  const on = items.flatMap((item, index) => {
    const row = Math.floor(index / A_ROW)
    return item ? [{ what: icon(item), x: 2 + (index % A_ROW) * 14 + row * 4, y: ROWS[row]! }] : []
  })
  return paintCounter({ wide: COUNTER.wide, front: 'chestnut', on })
}

/** Which of the crowd each visitor is. The others are people you know. */
const VISITOR: Record<string, number> = { 'cagoule': 0, 'two-dogs': 1, 'chips': 2, 'engineer': 3, 'jar': 4, 'day-out': 5 }
const isWho = (name: string): name is Who => Object.hasOwn(PEOPLE, name)
const personFor = ({ id, name }: Customer): Person => isWho(name) ? paintPerson(name) : paintVisitor(VISITOR[id] ?? 0)

function standing(name: string, person: Person, look: 'down' | 'up' | 'left' | 'right', x: number, feet: number, late = 0): Sprite {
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

/** Strolling by, for when the picture is tall enough to see them. Never the same person as is at the stall. */
function strollers(busy: number | undefined): Sprite[] {
  const spots = [{ look: 'up', x: 66, feet: 246 }, { look: 'up', x: 86, feet: 250 }, { look: 'left', x: 176, feet: 255 }] as const
  const free = [4, 1, 2, 5].filter(index => index !== busy)
  return spots.map(({ look, x, feet }, index) => standing(`stroller-${index}`, paintVisitor(free[index]!), look, x, feet, index))
}

/** `customer` is whoever is at the table, and `holds` what they have picked up. Nobody, once the evening is over. */
export function setStall({ save, table, customer, holds }: { save: Save, table: Spot[], customer: Customer | null, holds: string | null }) {
  const light = lightAt(DUSK)
  const place: Place = {
    paint: paintPier,
    paintLit: () => picture(width, height, (brush) => {
      wheelLights(brush)
      streetLampLit(brush, LAMP.x, LAMP.feet)
    }),
    picture: { x: 0, y: 0, width, height },
    bounds: { x: 0, y: 0, width, height },
    glows: [
      streetLampGlow(LAMP.x, LAMP.feet),
      { x: COUNTER.x + COUNTER.wide / 2, y: COUNTER.feet - 40, reach: { x: 74, y: 44 } },
      { x: WHEEL.x, y: WHEEL.y, reach: { x: 34, y: 30 } },
    ],
    sprites: [
      { name: 'sea', x: 0, feet: RAIL_FEET - 4, layer: 'floor', looks: { one: paintSea(0), two: paintSea(1) }, now: moment => ['one', 'two'][takeTurns(moment, 2, 0.9)]! },
      { name: 'posts', x: COUNTER.x + 3, feet: 184.2, looks: { plain: paintPosts } },
      standing('you', paintPlayer(), 'down', COUNTER.x + 26, 176),
      standing('bex', paintPerson('Bex'), 'down', COUNTER.x + 62, 176.1, 1.7),
      { name: 'table', x: COUNTER.x, feet: COUNTER.feet, looks: { plain: () => paintTable(table) } },
      { name: 'awning', x: COUNTER.x - 2, feet: 148, layer: 'over', looks: { plain: () => paintAwning(COUNTER.wide + 4, TONES.teal.main, 17) } },
      { name: 'bulbs', x: COUNTER.x + 3, feet: 129, isLit: true, looks: { one: paintBulbs(0), two: paintBulbs(1) }, now: moment => ['one', 'two'][takeTurns(moment, 2, 0.8)]! },
      { name: 'lamp', x: LAMP.x, feet: LAMP.feet, looks: { plain: paintStreetLamp } },
      ...strollers(customer ? VISITOR[customer.id] : undefined),
      ...(customer ? [standing('customer', personFor(customer), 'left', CUSTOMER.x, CUSTOMER.feet, 0.9), ...company(customer)] : []),
      ...(customer && holds ? [{ name: 'holds', x: CUSTOMER.x, feet: CUSTOMER.feet - 27, layer: 'over', looks: { plain: () => icon(holds) } } satisfies Sprite] : []),
    ],
  }
  const paint = setStill(place, light)
  return (brush: Brush, now: number, isCalm: boolean) => {
    paint(brush, { save, now, isCalm, lamps: light.lamps, you: { x: 0, y: 0 } })
  }
}
