import type { SetStall } from './stall-people'
import type { Brush } from '@/world/art/paint'
import type { Place } from '@/world/places/types'
import { hasReward, lightAt } from '@ld/little-fixing-core'
import { paintStallSign } from '@/world/art/home/given'
import { TONES } from '@/world/art/kit/colours'
import { fence } from '@/world/art/kit/fences'
import { planks } from '@/world/art/kit/ground'
import { bulbs } from '@/world/art/kit/lamps'
import { line, roundThing } from '@/world/art/kit/shapes'
import { paintAwning } from '@/world/art/kit/signs'
import { paintStreetLamp, streetLampGlow, streetLampLit } from '@/world/art/kit/street-things'
import { water } from '@/world/art/kit/water'
import { box, outlined, picture } from '@/world/art/paint'
import { PIER_SKY, sky } from '@/world/art/scenes/sky'
import { takeTurns } from '@/world/places/types'
import { setStill } from '@/world/still'
import { COUNTER, strollers, theStall } from './stall-people'
import { STALL } from './stall-size'

/** Your stall on the pier at dusk, with whoever has stopped to talk, and on the table what is on the table. */

const { width, height } = STALL
const SEA = { y: 100, tall: 26 }
const RAIL_FEET = 130
const LAMP = { x: 190, feet: 198 }
/** On top of the awning, when Olwen has painted you one. */
const SIGN = { wide: 76, feet: 128 }
/** Whenever you open it, in any month, the lamps are on and the sky is half way from rose to blue: the stall at its best. */
const DUSK = lightAt(21 * 60 + 10, 'May')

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

export const setStall: SetStall = (about) => {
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
      ...theStall(about, 'Bex'),
      { name: 'awning', x: COUNTER.x - 2, feet: 148, layer: 'over', looks: { plain: () => paintAwning(COUNTER.wide + 4, TONES.teal.main, 17) } },
      { name: 'sign', x: COUNTER.x + (COUNTER.wide - SIGN.wide) / 2, feet: SIGN.feet, layer: 'over', looks: { plain: paintStallSign }, now: ({ save }) => hasReward(save, 'painted-sign') ? 'plain' : null },
      { name: 'bulbs', x: COUNTER.x + 3, feet: 129, isLit: true, looks: { one: paintBulbs(0), two: paintBulbs(1) }, now: moment => ['one', 'two'][takeTurns(moment, 2, 0.8)]! },
      { name: 'lamp', x: LAMP.x, feet: LAMP.feet, looks: { plain: paintStreetLamp } },
      ...strollers(about.customer),
    ],
  }
  const paint = setStill(place, DUSK)
  return (brush, now, isCalm) => {
    paint(brush, { save: about.save, now, isCalm, lamps: DUSK.lamps, you: { x: 0, y: 0 } })
  }
}
