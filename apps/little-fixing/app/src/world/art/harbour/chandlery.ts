import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { paintCounter, paintJar, paintTill } from '../kit/counters'
import { FLOORS } from '../kit/floors'
import { paintRopeCoil } from '../kit/harbour-things'
import { hangingLampLit, paintHangingLamp } from '../kit/lamps'
import { writeMiddle } from '../kit/letters'
import { paintDustSheet } from '../kit/machines'
import { FEET, PAPERS } from '../kit/papers'
import { roomPicture, roomShell } from '../kit/rooms'
import { line, oval, roundThing } from '../kit/shapes'
import { rodRack, ropeRack } from '../kit/shelves'
import { paintBicycle } from '../kit/street-things'
import { wallSign } from '../kit/wall-things'
import { mat, wayOut } from '../kit/ways'
import { porthole, portholeNight } from '../kit/windows'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'

/** Dov's chandlery, 12 by 9: rope by the yard, more or less, and nothing made after 1970 if he can help it. */
const SHAPE = { across: 12, down: 9, tall: 54, front: 12 }
export const CHANDLERY_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = CHANDLERY_PICTURE

const PORTHOLE = { x: 3, y: -48 }
/** Where the lamp hangs, over the counter. */
export const LAMP = { x: 170, y: -54, drop: 14 }

export function paintChandlery() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.bluePlanks, foot: FEET.white, floor: FLOORS.paleBoards })
    brush.translate(left, top)
    porthole(brush, PORTHOLE.x, PORTHOLE.y)
    rodRack(brush, 24, -52, 24)
    ropeRack(brush, 51, -50, 60)
    yardstick(brush, 52, -20)
    // It has dripped off the oilskins for years, and gone round by the boots.
    for (const [x, y, wide, deep] of [[4, 66, 26, 5], [12, 71, 14, 3], [28, 69, 9, 3]] as const)
      oval(brush, 'rgba(96, 132, 160, 0.4)', x, y, wide, deep)
    for (const [x, y] of [[40, 75], [47, 83], [55, 90], [62, 98]] as const)
      box(brush, 'rgba(96, 132, 160, 0.3)', x, y, 3, 2)
    mat(brush, 76, 131, { tone: 'navy' })
    wayOut(brush, 78, 144, { door: 'blue' })
  })
}

/** Thirty-three inches, and a pencil mark where the rest would be. */
function yardstick(brush: Brush, x: number, y: number) {
  outlined(brush, YELLOW, x, y, 50, 5)
  for (let inch = 4; inch < 48; inch += 4)
    box(brush, PLUM, x + inch, y + 1, 1, inch % 12 === 0 ? 3 : 2)
  box(brush, PLUM, x + 55, y, 1, 5)
}

export function paintChandleryLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    portholeNight(brush, PORTHOLE.x, PORTHOLE.y)
    hangingLampLit(brush, LAMP.x, LAMP.y, { drop: LAMP.drop })
  })
}

export const paintLamp = () => paintHangingLamp({ tone: 'navy', drop: LAMP.drop })

/** The house rule, 54 by 13, and what is left of it. */
export function paintRule(isMended: boolean) {
  return picture(54, 13, (brush) => {
    wallSign(brush, isMended ? 'one plastic' : 'no plastic', 0, 0, 54, { tone: isMended ? 'teal' : 'coral' })
  })
}

/** The counter, with the till he does not trust and a bobbin of nylon once there is any to sell. 80 wide. */
export function paintDovsCounter(hasNylon: boolean) {
  return paintCounter({
    wide: 80,
    front: 'blue',
    on: [
      { what: paintTill({ tone: 'navy' }), x: 26 },
      { what: paintJar({ sweets: [CREAM, '#C9CED8', '#E9D9B4'] }), x: 48 },
      ...hasNylon ? [{ what: paintBobbin(), x: 62 }] : [],
    ],
  })
}

function paintBobbin() {
  return picture(12, 12, (brush) => {
    outlined(brush, '#D6ECF2', 2, 2, 8, 8)
    box(brush, '#FFFFFF', 3, 3, 2, 6)
    outlined(brush, tones('honey').main, 0, 0, 12, 4)
    outlined(brush, tones('honey').main, 0, 8, 12, 4)
  })
}

const NYLON = { main: '#D6ECF2', light: '#FFFFFF', dark: '#A9CBDA' }
/** How far the end of the handle is from the middle, a quarter of a turn at a time. */
const CRANK = [-11, 0, 11, 0]

/** The big reel, 54 by 58: enough nylon to go round the village twice. With no handle there is a mole wrench on it, and it shows. */
export function paintBigReel(isMended: boolean, turn = 0) {
  return picture(54, 58, (brush) => {
    const wood = tones('honey')
    shade(brush, 1, 53, 50, 5)
    for (const x of [3, 33])
      outlined(brush, wood.dark, x, 26, 7, 30)
    outlined(brush, wood.shade, 0, 50, 45, 7)
    box(brush, wood.main, 1, 51, 43, 2)
    outlined(brush, NYLON.main, 10, 6, 26, 40)
    for (let row = 8 + turn % 4; row < 45; row += 4)
      box(brush, NYLON.dark, 11, row, 24, 1)
    box(brush, NYLON.light, 14, 7, 4, 38)
    for (const x of [3, 30]) {
      roundThing(brush, wood.main, x, 0, 12, 50)
      oval(brush, wood.light, x + 2, 2, 5, 44)
      box(brush, wood.dark, x + 5, 12, 2, 8)
      box(brush, wood.dark, x + 5, 31, 2, 8)
      outlined(brush, PLUM, x + 4, 23, 5, 5)
    }
    if (isMended)
      crank(brush, 42, 25, CRANK[turn % 4]!)
    else
      makeshift(brush)
  })
}

/** Coral, so he can see where it is. He says it is so he can see where it isn't. */
function crank(brush: Brush, x: number, y: number, reach: number) {
  box(brush, PLUM, x - 3, y - 1, 6, 4)
  outlined(brush, CORAL, x, Math.min(y, y + reach) - 2, 5, Math.abs(reach) + 6)
  outlined(brush, '#FF9A86', x + 2, y + reach - 3, 10, 8)
  box(brush, '#FFC9BC', x + 3, y + reach - 2, 7, 2)
}

/** A bare square shaft, a wrench that slips off it, and what came off the reel the last time it did. */
function makeshift(brush: Brush) {
  box(brush, PLUM, 39, 23, 6, 5)
  box(brush, '#C9CED8', 39, 24, 5, 3)
  line(brush, PLUM, 43, 27, 49, 42, 4)
  line(brush, '#8D95AE', 44, 28, 49, 41, 2)
  for (const [x, y, wide, tall] of [[16, 43, 14, 11], [24, 46, 20, 9], [36, 47, 14, 8]] as const) {
    roundThing(brush, 'rgba(0, 0, 0, 0)', x, y, wide, tall)
    oval(brush, NYLON.dark, x, y, wide, tall)
    oval(brush, NYLON.light, x + 1, y + 1, wide - 2, tall - 2)
    oval(brush, NYLON.dark, x + 3, y + 3, wide - 6, tall - 6)
  }
  line(brush, NYLON.light, 20, 36, 26, 47)
}

/** Yellow oilskins on a rail, 36 by 42, and a price that has run. */
export function paintOilskins(isDripping = false) {
  return picture(36, 44, (brush) => {
    shade(brush, 1, 39, 34, 3)
    for (const x of [1, 31])
      outlined(brush, '#6E7690', x, 2, 4, 39)
    outlined(brush, '#8D95AE', 0, 2, 36, 4)
    for (const [index, colour] of ['#E0A02E', YELLOW, '#E8AA32', '#F7C65A'].entries()) {
      const x = 4 + index * 7
      box(brush, PLUM, x + 3, 4, 1, 4)
      outlined(brush, colour, x, 7, 9, 27 + index % 2 * 2)
      box(brush, 'rgba(255, 255, 255, 0.45)', x + 2, 9, 1, 20)
      box(brush, 'rgba(42, 31, 61, 0.25)', x + 6, 10, 1, 22)
    }
    outlined(brush, CREAM, 22, 13, 9, 7)
    box(brush, CORAL, 24, 15, 5, 1)
    box(brush, CORAL, 24, 17, 3, 1)
    if (isDripping)
      box(brush, '#8FC4DC', 15, 38, 1, 3)
  })
}

/** Forty left boots in a crate, 32 by 24, and the offer. */
export function paintLeftBoots() {
  return picture(32, 26, (brush) => {
    for (const [x, y, colour] of [[2, 3, '#3F7F62'], [9, 0, '#355F9E'], [16, 3, '#3F7F62'], [22, 1, CORAL]] as const) {
      outlined(brush, colour, x, y, 7, 14)
      box(brush, 'rgba(255, 255, 255, 0.4)', x + 1, y + 1, 5, 2)
      box(brush, PLUM, x + 2, y + 1, 3, 1)
    }
    outlined(brush, '#A5774E', 0, 11, 32, 14)
    box(brush, '#C08E60', 1, 12, 30, 2)
    box(brush, '#7A5638', 1, 18, 30, 1)
    outlined(brush, CREAM, 3, 14, 26, 9)
    writeMiddle(brush, 'buy 1', 3, 16, 26, PLUM)
  })
}

/** Something stuffed, in a case, 40 by 27. It has a badger's stripes, an otter's tail and somebody else's eyes. */
export function paintStuffed(isLooking = false) {
  return picture(40, 27, (brush) => {
    outlined(brush, '#5B3A2A', 0, 17, 40, 10)
    box(brush, '#7A5038', 1, 18, 38, 1)
    outlined(brush, '#3F5E6E', 1, 0, 38, 18)
    box(brush, '#557A8A', 2, 1, 36, 9)
    box(brush, '#7FA86A', 2, 14, 36, 3)
    // Tail, body, legs, and a face that is doing its best.
    outlined(brush, '#6B4B38', 5, 8, 9, 4)
    outlined(brush, '#6E6A7A', 11, 5, 16, 9)
    box(brush, '#8D899A', 12, 6, 14, 2)
    for (const x of [13, 21])
      box(brush, PLUM, x, 13, 3, 3)
    outlined(brush, '#F6F1E4', 24, 3, 11, 9)
    box(brush, PLUM, 26, 4, 2, 7)
    box(brush, PLUM, 31, 4, 2, 7)
    box(brush, YELLOW, isLooking ? 27 : 26, 6, 1, 2)
    box(brush, YELLOW, isLooking ? 32 : 31, 6, 1, 1)
    box(brush, PLUM, 34, 8, 2, 2)
    box(brush, 'rgba(255, 255, 255, 0.35)', 4, 2, 2, 11)
    box(brush, 'rgba(255, 255, 255, 0.2)', 7, 2, 1, 11)
    outlined(brush, CREAM, 2, 18, 36, 8)
    writeMiddle(brush, 'badger?', 2, 20, 36, PLUM)
  })
}

/** Something under a sheet, 46 by 42. The tag is the price of the sheet. */
export function paintPricedSheet() {
  return picture(46, 42, (brush) => {
    brush.drawImage(paintDustSheet({ wide: 46, tall: 42 }), 0, 0)
    line(brush, PLUM, 12, 11, 15, 17)
    outlined(brush, CREAM, 11, 17, 15, 9)
    writeMiddle(brush, '£4', 11, 19, 15, CORAL)
  })
}

/** What the cat has decided is a bed: a coil of the thick stuff, 30 by 12. */
export function paintCatsCoil() {
  return picture(30, 13, (brush) => {
    const coil = paintRopeCoil()
    brush.drawImage(coil, 0, 0, coil.width, coil.height, 0, 0, 30, 13)
  })
}

/** Tins stacked up for looking at, 26 by 22. Nobody has ever needed this much of whatever it is. */
export function paintTinTower() {
  return picture(28, 26, (brush) => {
    shade(brush, 1, 23, 26, 3)
    for (const [row, count] of [1, 2, 3].entries()) {
      for (let tin = 0; tin < count; tin++) {
        const x = 9 - row * 4.5 + tin * 9
        outlined(brush, ['#C9CED8', '#8FC4DC'][Math.floor(scatter(tin, row, 3) * 2)]!, Math.round(x), row * 8, 9, 9)
        box(brush, CORAL, Math.round(x) + 1, row * 8 + 3, 7, 3)
      }
    }
  })
}

/** A red bicycle against the counter, 34 by 24, with a ticket on the bars. One careful owner, and Dov. */
export function paintBikeForSale() {
  return picture(34, 25, (brush) => {
    brush.drawImage(paintBicycle('#C9503F'), 0, 2)
    outlined(brush, CREAM, 25, 0, 8, 6)
    box(brush, CORAL, 27, 2, 4, 1)
  })
}
