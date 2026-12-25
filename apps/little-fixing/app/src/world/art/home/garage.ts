import type { Brush } from '../paint'
import { FLOORS } from '../kit/floors'
import { stripLight, stripLightLit } from '../kit/lamps'
import { paintPrinterTable } from '../kit/machines'
import { FEET, PAPERS } from '../kit/papers'
import { roomPicture, roomShell, wear } from '../kit/rooms'
import { line, oval, within } from '../kit/shapes'
import { shelf } from '../kit/shelves'
import { windowIn, windowInNight } from '../kit/windows'
import { box, CREAM, outlined, picture, PLUM, shade } from '../paint'
import { canoe, chairOnThreeLegs, cobweb, kite } from './projects'

/** The garage: your four printers on one side, everything Bex has nearly finished on the other, and the car in the way. */

const SHAPE = { across: 12, down: 9, tall: 54, front: 12 }
export const GARAGE_PICTURE = roomPicture(SHAPE)

/** The two benches: where each starts, and how far down it a printer stands. */
export const BENCHES = { back: { x: 96, y: -3 }, island: { x: 96, y: 70 }, wide: 96, feet: 12 }

const ORANGE = '#F0803C'

export function paintGarage() {
  const { left, top, width, height } = GARAGE_PICTURE
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.brick, foot: FEET.brown, floor: FLOORS.garage })
    brush.translate(left, top)
    wear(brush, 0, 6, 192, 136, '#A9A195', 5)
    oilStain(brush, 70, 116)
    wall(brush)
    canoe(brush, 18, -49)
    kite(brush, 39, -46)
    chairOnThreeLegs(brush, 45, -6)
    cable(brush)
    for (const { x, y } of [BENCHES.back, BENCHES.island])
      bench(brush, x, y)
    threshold(brush, 80, 144)
  })
}

function wall(brush: Brush) {
  windowIn(brush, 64, -51, { wide: 30, tall: 27, view: 'garden' })
  shelf(brush, 98, -51, 46, 'spools', { salt: 2 })
  shelf(brush, 146, -51, 44, 'mixed', { salt: 11 })
  stripLight(brush, 6, -54, 48)
  cobweb(brush, 0, -54)
}

/** One long bench, and a spool on it beside every printer. A large one stands in front of its spool. */
function bench(brush: Brush, x: number, y: number) {
  brush.drawImage(paintPrinterTable({ wide: BENCHES.wide }), x, y)
  for (const [bay, colour, light] of [[0, '#4B6BE0', '#7F97F2'], [48, '#2B8C7E', '#48BDAA']] as const) {
    outlined(brush, colour, x + bay + 33, y + 1, 11, 10)
    box(brush, light, x + bay + 35, y + 2, 7, 1)
    oval(brush, PLUM, x + bay + 36, y + 4, 5, 4)
  }
}

/** One socket in the whole garage, and it is on the far wall. */
function cable(brush: Brush) {
  outlined(brush, CREAM, 88, -17, 8, 7)
  box(brush, PLUM, 90, -14, 1, 1)
  box(brush, PLUM, 93, -14, 1, 1)
  const run = [[92, -10], [92, 20], [89, 30], [80, 34], [78, 42], [86, 47], [92, 44], [91, 38], [84, 40], [83, 52], [90, 62], [97, 74]] as const
  for (const [index, [x, y]] of run.slice(1).entries())
    line(brush, 'rgba(32, 18, 58, 0.22)', run[index]![0] + 1, run[index]![1] + 2, x + 1, y + 2, 2)
  for (const [index, [x, y]] of run.slice(1).entries())
    line(brush, ORANGE, run[index]![0], run[index]![1], x, y, 2)
}

function oilStain(brush: Brush, x: number, y: number) {
  oval(brush, 'rgba(42, 31, 61, 0.16)', x, y, 30, 10)
  oval(brush, 'rgba(42, 31, 61, 0.16)', x + 7, y + 2, 14, 5)
  oval(brush, 'rgba(42, 31, 61, 0.16)', x + 27, y + 9, 9, 4)
}

/** The big door is up, all day. Bricks outside, and the grass beyond. */
function threshold(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x - 2, y, 36, 12)
  within(brush, x, y, 32, 12, () => FLOORS.flags(brush, x, y, 32, 12))
  shade(brush, x, y, 32, 3, 0.3)
  for (const side of [x - 5, x + 34])
    outlined(brush, '#8FC9A6', side, y - 1, 4, 14)
}

/** The strip light, and the night outside. */
export function paintGarageInsideLit() {
  const { left, top, width } = GARAGE_PICTURE
  return picture(width, top, (brush) => {
    brush.translate(left, top)
    windowInNight(brush, 64, -51, { wide: 30, tall: 27, view: 'garden' })
    stripLightLit(brush, 6, -54, 48)
  })
}

/** Daylight in through the door, along the floor. 60 by 44. */
export function paintDoorLight() {
  return picture(60, 44, (brush) => {
    for (let row = 0; row < 44; row++) {
      const lean = Math.round((44 - row) * 0.3)
      box(brush, 'rgba(255, 243, 196, 0.26)', 14 - lean, row, 32 + lean * 2, 1)
    }
  })
}

/** Somebody has moved in on your benches since you left them. Seed trays, end to end. 92 by 14. */
export function paintSeedTrays() {
  return picture(92, 14, (brush) => {
    for (const [tray, tone] of ['#5A5280', '#2F8A57', '#5A5280', '#A9543D'].entries()) {
      const x = tray * 23
      outlined(brush, tone, x, 6, 22, 8)
      box(brush, '#6B4A3A', x + 1, 7, 20, 3)
      for (let sprout = 0; sprout < 5; sprout++) {
        const tall = 3 + (sprout * 2 + tray) % 4
        box(brush, '#48B06E', x + 3 + sprout * 4, 8 - tall, 1, tall)
        box(brush, '#7FD48E', x + 2 + sprout * 4, 8 - tall, 3, 1)
      }
    }
  })
}
