import type { Moment, Sprite } from './types'
import { isIn } from '@ld/little-fixing-core'
import { picture } from '../art/paint'
import { deck, farEdge } from '../art/pier/ground'
import { DECK, SHORE } from '../art/pier/layout'
import { carAt, CARS, paintCar, paintRim, paintRimLit, paintSteps, RIM, STEPS } from '../art/pier/wheel'
import { still } from './helpers'
import { takeTurns } from './types'

/** Olwen's wheel. You mended it at the harbour, so here it goes round, whatever you do, for as long as its gear does. */

/** Seconds for a whole turn. */
const TURN = 40
const GEAR = 'big-wheel-gear'
const steps = ({ save, now, isCalm }: Moment) => isCalm || !isIn(GEAR)(save) ? 0 : Math.floor(now / TURN * CARS * STEPS)

/** What hides the bottom of it: the edge of the planks, which is nearer. The rail stands on this. */
const EDGE = { from: SHORE + 4, wide: 174, tall: 66 }
const LOW = DECK.top + 2

export const wheel: Sprite[] = [
  { name: 'rim', x: RIM.x, feet: LOW, breaksWith: GEAR, looks: look => paintRim(Number(look)), now: moment => String(steps(moment) % STEPS) },
  ...Array.from({ length: CARS }, (_, car): Sprite => ({
    name: `wheel-car-${car}`,
    sheet: `wheel-car-${car % 5}`,
    x: 0,
    feet: LOW + 0.1,
    breaksWith: GEAR,
    looks: { car: () => paintCar(car % 5) },
    now: () => 'car',
    at: (moment) => {
      const { x, y } = carAt(car, steps(moment) % (CARS * STEPS))
      return { x: x - 11, y: y + 20 - LOW }
    },
  })),
  still('wheel-edge', EDGE.from, LOW + 0.2, () => picture(EDGE.wide, EDGE.tall, (brush) => {
    brush.translate(-EDGE.from, -DECK.top)
    deck(brush, EDGE.from, DECK.top, EDGE.wide, EDGE.tall, 0)
    farEdge(brush, EDGE.from, DECK.top, EDGE.wide)
  }), { at: () => ({ x: 0, y: EDGE.tall - 2 }) }),
  { name: 'rim-lit', x: RIM.x, feet: LOW, isLit: true, looks: look => paintRimLit(Number(look)), now: moment => String(takeTurns(moment, 2, 0.7)) },
  still('steps', 175, 112, paintSteps),
]
