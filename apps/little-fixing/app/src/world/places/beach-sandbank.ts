import type { Moment, Place, Sprite } from './types'
import { isIn } from '@ld/little-fixing-core'
import { SANDBANK_PICTURE } from '../art/beach/layout'
import { FAR_LIGHT, FAR_WHEEL, paintFarLightLit, paintFarWheelLit, paintFlag, paintLyingSeal, paintMagsWaiting, paintOldPier, paintSandbank, paintSandbankLit } from '../art/beach/sandbank'
import { paintSandbankSea } from '../art/beach/sea'
import { paintSeal } from '../art/harbour/bits'
import { asItIs } from '../art/kit/months'
import { paintPerson } from '../art/people'
import { paintGull } from '../art/street/sign'
import { bobs, isLightOn, whileIt } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns } from './types'
import { washedUp } from './washed-up'

/** Where Mags takes you, once the harbour has something to thank you for. */

const { left, top, width, height } = SANDBANK_PICTURE

/** It comes up, has a look at you, and goes to tell the others. */
function surfaces({ now, isCalm }: Pick<Moment, 'now' | 'isCalm'>) {
  const turn = isCalm ? 0 : now % 11
  return turn < 6 ? (turn % 2.6 > 2.45 ? 'blinking' : 'up') : turn < 6.8 ? 'ring' : null
}

const sprites: Sprite[] = [
  {
    name: 'sea',
    layer: 'floor',
    x: -left,
    feet: height - top,
    looks: { one: () => paintSandbankSea(0), two: () => paintSandbankSea(1) },
    now: moment => takeTurns(moment, 2, 1.1) === 0 ? 'one' : 'two',
  },
  // The two lights along there that are only on because of you.
  still('far-light-lit', FAR_LIGHT.x, FAR_LIGHT.feet, paintFarLightLit, { isLit: true, now: whileIt(isLightOn) }),
  { name: 'far-wheel-lit', x: FAR_WHEEL.x, feet: FAR_WHEEL.feet, isLit: true, looks: { one: () => paintFarWheelLit(0), two: () => paintFarWheelLit(1) }, now: moment => !isIn('big-wheel-gear')(moment.save) ? null : takeTurns(moment, 2, 0.6) === 0 ? 'one' : 'two' },
  still('old-pier', 298, 96, paintOldPier),
  { name: 'flag', x: 200, feet: 128, looks: { one: () => paintFlag(0), two: () => paintFlag(1) }, now: moment => takeTurns(moment, 2, 0.4) === 0 ? 'one' : 'two' },
  { name: 'seal-one', sheet: 'lying-seal', x: 30, feet: 112, looks: { down: () => paintLyingSeal(false), up: () => paintLyingSeal(true) }, now: moment => takeTurns(moment, 7, 1.3) === 4 ? 'up' : 'down' },
  { name: 'seal-two', sheet: 'lying-seal', x: 48, feet: 101, looks: { down: () => paintLyingSeal(false), up: () => paintLyingSeal(true) }, now: moment => takeTurns({ ...moment, now: moment.now + 5 }, 8, 1.3) === 2 ? 'up' : 'down' },
  { name: 'seal-three', x: 404, feet: 176, looks: { up: () => paintSeal('up'), blinking: () => paintSeal('blinking'), ring: () => paintSeal('ring') }, now: surfaces },
  still('mags', 190, 218, () => paintMagsWaiting(asItIs(() => paintPerson('Mags')).down.stand), { at: bobs(1.4) }),
  { name: 'post-gull', sheet: 'gull', x: 324, feet: 96.05, looks: { left: () => paintGull(0), right: () => paintGull(1) }, now: moment => takeTurns(moment, 3, 1.6) === 1 ? 'right' : 'left', at: () => ({ x: 0, y: -35 }) },
  ...washedUp('sandbank'),
]

export const sandbank: Place = {
  paint: paintSandbank,
  paintLit: paintSandbankLit,
  picture: { x: -left, y: -top, width, height },
  bounds: { x: -left, y: -top, width, height },
  sprites,
  glows: [],
}
