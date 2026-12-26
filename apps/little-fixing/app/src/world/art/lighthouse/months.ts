import type { Month } from '@ld/little-fixing-core'
import type { Brush } from '../paint'
import type { Fussy } from '../kit/months'
import type { Time } from './outside'
import { paintGull } from '../harbour/chips'
import { onTheGlass } from '../kit/glass'
import { dressNow, isWeatherFor, SNOW } from '../kit/months'
import { paintWashingLine } from '../kit/street-things'
import { paintSwift } from '../months/air'
import { paintAppleCrates, paintLogs, paintPumpkins, paintWeb } from '../months/autumn'
import { paintLeaves } from '../months/flowers'
import { paintIceCreamSign, paintParasol, paintStrawberryTable } from '../months/seaside'
import { paintKite, paintUmbrella } from '../months/spring'
import { paintIce, paintLittleTree, paintRobin, paintSnowman } from '../months/winter'
import { picture } from '../paint'
import { TOWER_PICTURE, WINDOWS } from './layout'

/** What the month has put on the end of the harbour wall, and on the rock, where the lighthouse can keep an eye on it. */

/** What each is, its left edge, where its feet are, and whether it minds the weather. */
type Placed = [paint: () => HTMLCanvasElement, x: number, feet: number, fussy?: Fussy]

const { x: LEFT, width: WIDE, height: TALL } = TOWER_PICTURE
/** The top of the harbour wall, the top of the rock, and a good way up. */
const WALL = 607
const ROCK = 616

const gull = () => paintGull('standing')
const BROUGHT: Partial<Record<Month, Placed[]>> = {
  June: [[paintStrawberryTable, -50, WALL], [() => paintSwift(0, 0), 330, 150], [() => paintSwift(0, 1), 350, 170], [() => paintSwift(0, 0), -30, 130], [() => paintSwift(0, 1), 336, 390]],
  July: [[() => paintParasol(), -48, WALL], [gull, 326, ROCK]],
  August: [[paintIceCreamSign, -50, WALL], [gull, -20, WALL], [gull, 322, ROCK], [gull, 338, ROCK]],
  September: [[paintAppleCrates, -50, WALL], [paintWeb, WINDOWS[1].x, WINDOWS[1].y + 16], [paintWeb, WINDOWS[3].x, WINDOWS[3].y + 16]],
  October: [[paintPumpkins, -50, WALL], [() => paintLeaves(44, 16), 322, 560], [() => paintLeaves(44, 16), -50, 596]],
  November: [[paintLogs, -50, WALL], [() => paintRobin(false), 326, ROCK]],
  December: [[paintLittleTree, -48, WALL], [paintLittleTree, 324, ROCK]],
  January: [[() => paintSnowman(7), -48, WALL], [() => paintRobin(false), 326, ROCK]],
  February: [[() => paintIce(44, 7), -56, WALL + 5, 'ice'], [gull, 326, ROCK], [() => paintRobin(false), -30, WALL]],
  March: [[() => paintKite(0), 330, 250, 'kite'], [paintWashingLine, -56, WALL]],
  April: [[() => paintUmbrella('yellow'), -48, WALL], [gull, 326, ROCK]],
}

/** Paint does not glow, so it goes with the light it is standing in. */
const SHADES: Record<Time, string | null> = { day: null, gold: 'rgba(214, 140, 84, 0.3)', dusk: 'rgba(96, 72, 140, 0.45)', night: 'rgba(24, 28, 92, 0.68)' }

function shaded(thing: HTMLCanvasElement, time: Time): HTMLCanvasElement {
  const shade = SHADES[time]
  return shade === null
    ? thing
    : picture(thing.width, thing.height, (brush) => {
        brush.drawImage(thing, 0, 0)
        brush.globalCompositeOperation = 'source-atop'
        brush.fillStyle = shade
        brush.fillRect(0, 0, thing.width, thing.height)
      })
}

/** Painted into the view, before the window bars. The brush is already where the tower’s own numbers are. */
export function theMonthOutside(brush: Brush, time: Time) {
  const { month, weather } = dressNow()
  if (weather === 'snow' || month === 'January') {
    for (const [x, y, wide] of [[LEFT, 603, 52], [326, 611, 18], [336, 625, 22], [318, 633, 26]] as const)
      brush.drawImage(shaded(picture(wide, 3, snow => snowCap(snow, wide)), time), x, y)
  }
  for (const [paint, x, feet, fussy] of BROUGHT[month] ?? []) {
    if (fussy && !isWeatherFor(fussy, weather))
      continue
    const thing = shaded(paint(), time)
    brush.drawImage(thing, x, feet - thing.height)
  }
  onTheGlass(brush, { x: LEFT, y: 0, width: WIDE, height: TALL }, time === 'night')
}

function snowCap(brush: Brush, wide: number) {
  brush.fillStyle = SNOW.top
  brush.fillRect(0, 0, wide, 2)
  brush.fillStyle = SNOW.shade
  brush.fillRect(0, 2, wide, 1)
}
