import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { paintCup, paintPlate, paintTeapot, paintUnits } from '../kit/cookery'
import { paintCakeCase, paintCoffeeMachine, paintCounter, paintTill } from '../kit/counters'
import { mug } from '../kit/cupboards'
import { FLOORS } from '../kit/floors'
import { paintChair, paintTable } from '../kit/furniture'
import { hangingLampLit } from '../kit/lamps'
import { writeMiddle } from '../kit/letters'
import { FEET, PAPERS } from '../kit/papers'
import { roomPicture, roomShell } from '../kit/rooms'
import { line, oval, roundThing } from '../kit/shapes'
import { shelf } from '../kit/shelves'
import { mat, wayOut } from '../kit/ways'
import { shopWindow, shopWindowNight } from '../kit/windows'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'
import { paintLampOnAFlex } from './flex'

/** The Chipped Mug, 13 by 9: steam at one end, sun at the other, and twelve cups with nowhere to go. */
const SHAPE = { across: 13, down: 9, tall: 58, front: 12 }
export const CAFE_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = CAFE_PICTURE

const WINDOW = { x: 1, y: -55, wide: 80, tall: 42 }
/** The lamp over the table with the cloth on. */
export const CAFE_LAMP = { x: 50, y: 20, drop: 22 }

export function paintCafe() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.cafeTiles, foot: FEET.tealPanels, floor: FLOORS.teaLino })
    brush.translate(left, top)
    shopWindow(brush, WINDOW.x, WINDOW.y, WINDOW)
    nameOnTheGlass(brush)
    soupBoard(brush, 85, -54)
    shelf(brush, 113, -57, 94, 'jars', { salt: 5 })
    windowSeat(brush, 0, -14)
    mat(brush, 92, 131, { tone: 'coral' })
    wayOut(brush, 94, 144, { door: 'coral' })
  })
}

/** The name of the place, from the inside, so it is the wrong way round. */
function nameOnTheGlass(brush: Brush) {
  brush.save()
  brush.translate(WINDOW.x + WINDOW.wide - 6, WINDOW.y + 6)
  brush.scale(-1, 1)
  writeMiddle(brush, 'Chipped Mug', 0, 0, 68, '#FFFDF4')
  brush.restore()
}

/** What there is today, and how to find out. */
function soupBoard(brush: Brush, x: number, y: number) {
  outlined(brush, '#A2683A', x, y, 26, 36)
  box(brush, '#3B4A48', x + 2, y + 2, 22, 32)
  writeMiddle(brush, 'Soup', x, y + 5, 26, '#FFF3DC')
  box(brush, '#C9D2C6', x + 5, y + 12, 16, 1)
  writeMiddle(brush, 'Ask', x, y + 16, 26, '#FFE08A')
  writeMiddle(brush, 'Go on', x, y + 26, 26, '#8FD6CC')
}

/** Sun on the floor under the window, 84 by 34. It goes in when the lamps come on. */
export function paintSun() {
  return picture(84, 34, (brush) => {
    for (let row = 0; row < 34; row++)
      box(brush, 'rgba(255, 247, 214, 0.36)', Math.floor(row / 2), row, 64, 1)
  })
}

/** Cushions all along under the glass, and one place that is Dev's. */
function windowSeat(brush: Brush, x: number, y: number) {
  shade(brush, x, y + 28, 82, 4)
  outlined(brush, '#1E7470', x, y + 10, 82, 20)
  for (let board = 10; board < 80; board += 14)
    box(brush, '#175A5C', x + board, y + 17, 1, 11)
  for (let cushion = 0; cushion < 5; cushion++) {
    const [main, light] = [[CORAL, '#F78E7C'], [CREAM, '#FFFFFF'], [YELLOW, '#FFE08A'], [CREAM, '#FFFFFF'], [CORAL, '#F78E7C']][cushion]!
    outlined(brush, main!, x + 1 + cushion * 16, y + 6, 16, 10)
    box(brush, light!, x + 2 + cushion * 16, y + 7, 14, 2)
  }
  // The middle one has given up.
  box(brush, '#C98622', x + 37, y + 9, 8, 3)
  outlined(brush, '#8FA3E8', x + 4, y - 3, 12, 11)
  box(brush, '#C9CBF0', x + 5, y - 2, 10, 2)
  outlined(brush, TEAL, x + 63, y - 3, 12, 11)
  box(brush, '#48BDAA', x + 64, y - 2, 10, 2)
}

export function paintCafeLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    shopWindowNight(brush, WINDOW.x, WINDOW.y, WINDOW)
    nameOnTheGlass(brush)
    hangingLampLit(brush, CAFE_LAMP.x, CAFE_LAMP.y, { drop: CAFE_LAMP.drop })
  })
}

export const paintCafeLamp = () => paintLampOnAFlex({ tone: 'yellow', drop: CAFE_LAMP.drop })

/** Under the cups: cupboards, a teapot for each sort of day, and bread. 80 by 53. */
export function paintBackCounter() {
  return picture(96, 50, (brush) => {
    brush.drawImage(paintUnits({ wide: 96, tone: 'cream', sink: 74 }), 0, 5)
    brush.drawImage(paintTeapot({ cosy: 'teal' }), 55, 3)
  })
}

const CUPS = [CREAM, CORAL, TEAL, YELLOW, '#8FA3E8', CREAM, '#F093B4', TEAL, CORAL, CREAM, YELLOW, '#8FA3E8']
const CHIPPED = 5
const RAIL = { wide: 94, apart: 7.6 }

/** The rail with twelve cups on it, 94 by 17, each with its own hook. One of them is chipped. */
export function paintCupsUp() {
  return picture(RAIL.wide, 62, (brush) => {
    rail(brush)
    CUPS.forEach((colour, cup) => {
      const x = Math.round(2 + cup * RAIL.apart)
      box(brush, '#48BDAA', x + 2, 4, 2, 3)
      mug(brush, colour, x, 7)
      if (cup === CHIPPED)
        chip(brush, x, 7)
    })
  })
}

function rail(brush: Brush) {
  outlined(brush, '#A2683A', 0, 0, RAIL.wide, 5)
  box(brush, '#D6995E', 1, 1, RAIL.wide - 2, 1)
}

/** The famous one. */
function chip(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x + 2, y + 1, 2, 1)
  brush.clearRect(x + 2, y, 2, 1)
  box(brush, CORAL, x + 2, y + 4, 2, 1)
}

const HEAP = [[0, 0], [8, 0], [16, 0], [24, 0], [32, 0], [4, 6], [12, 6], [20, 6], [28, 6], [9, 12], [18, 12], [14, 18]] as const

/** Twelve holes along a rail, and under it twelve cups in a heap, holding on to each other. The top ones lean `sway`. */
export function paintCupHeap(sway = 0) {
  return picture(RAIL.wide, 62, (brush) => {
    rail(brush)
    for (let hole = 0; hole < 12; hole++)
      box(brush, PLUM, Math.round(4 + hole * RAIL.apart), 2, 1, 2)
    HEAP.forEach(([x, up], cup) => {
      const across = 8 + x + (up > 11 ? sway : up > 5 ? Math.sign(sway) : 0)
      mug(brush, CUPS[cup]!, across, 23 - up, cup % 3 === 0)
      if (cup === CHIPPED)
        chip(brush, across, 23 - up)
    })
  })
}

/** Sunita's counter, 96 wide, with everything on it but the coffee machine. */
export function paintSunitasCounter() {
  return paintCounter({
    wide: 96,
    front: 'coral',
    worktop: 'cream',
    on: [
      // The till is low, and in the gap, so you can see her over it.
      { what: paintTill({ tone: 'teal' }), x: 37, y: 13 },
      { what: paintLowCakeCase(), x: 55, y: 18 },
      { what: paintFlag(), x: 85, y: -5 },
    ],
  })
}

/** The kit's cake case with the bottom shelf left out, 40 by 17, so it never hides whoever is behind it. */
export function paintLowCakeCase() {
  const tall = paintCakeCase({ wide: 40 })
  return picture(40, 17, (brush) => {
    brush.drawImage(tall, 0, 0, 40, 13, 0, 0, 40, 13)
    brush.drawImage(tall, 0, 21, 40, 4, 0, 13, 40, 4)
  })
}

/** On the last flapjack. It says who it is for. */
function paintFlag() {
  return picture(9, 9, (brush) => {
    box(brush, PLUM, 0, 0, 1, 9)
    outlined(brush, YELLOW, 0, 0, 9, 6)
    box(brush, PLUM, 2, 2, 5, 1)
  })
}

/** The coffee machine, 44 by 36, in a good light. With pliers on it, it lets go in three places at once. */
export function paintSteamer(hasKnob: boolean) {
  return picture(38, 34, (brush) => {
    brush.drawImage(paintCoffeeMachine({ hasKnob }), 0, 8)
    if (hasKnob) {
      roundThing(brush, '#48BDAA', 25, 14, 10, 9)
      box(brush, '#8FEBD8', 27, 16, 3, 2)
      return
    }
    // A pair of pliers, holding on for all of us.
    line(brush, PLUM, 29, 19, 37, 11, 4)
    line(brush, PLUM, 29, 20, 37, 22, 4)
    line(brush, CORAL, 32, 17, 36, 12, 2)
    line(brush, CORAL, 32, 21, 36, 22, 2)
    outlined(brush, '#C9CED8', 26, 16, 6, 6)
  })
}

/** A jet of steam, 26 by 24, from bottom left to top right, in four puffs. */
export function paintJet(puff: number) {
  return picture(28, 26, (brush) => {
    for (let cloud = 0; cloud <= puff; cloud++) {
      const size = 4 + cloud * 3
      const strength = 0.85 - (puff - cloud) * 0.12 - cloud * 0.08
      oval(brush, `rgba(255, 255, 255, ${strength})`, cloud * 5, 20 - cloud * 6, size, size)
      oval(brush, `rgba(211, 227, 238, ${strength * 0.7})`, cloud * 5 + 1, 21 - cloud * 6 + Math.floor(size / 2), size - 2, Math.floor(size / 2) - 1)
    }
  })
}

/** The good table, 48 by 40: a cloth, a pot of tea, and biscuits with the middles gone until Mrs Lall takes it in hand. */
export function paintTeaTable(isTidy: boolean) {
  return picture(48, 40, (brush) => {
    brush.drawImage(paintTable({ wide: 46, deep: 18, cloth: 'coral' }), 1, 9)
    brush.drawImage(paintTeapot({ tone: 'blue' }), 4, 4)
    brush.drawImage(paintCup({ tone: 'cream' }), 21, 9)
    if (isTidy) {
      brush.drawImage(paintPlate('cake'), 32, 9)
      for (const x of [22, 25, 28])
        box(brush, '#C9CED8', x, 19, 1, 5)
      return
    }
    roundThing(brush, CREAM, 31, 12, 15, 9)
    for (const [x, y] of [[33, 14], [39, 14], [36, 11]] as const) {
      roundThing(brush, '#C99257', x, y, 6, 5)
      box(brush, CREAM, x + 2, y + 2, 2, 1)
    }
    box(brush, '#C99257', 26, 21, 2, 1)
    box(brush, '#C99257', 30, 23, 1, 1)
  })
}

/** How much higher the corner table is on four thick feet, and its chair with it. */
export const TALLER = 10
/** Red feet, and how much higher each stands: one, as thick as the gap, or four of them and the tallest table in the room. */
const RAISED = { level: 0, tall: TALLER } as const

/**
 * The table that wobbles, 44 by 38. Ines has it now, with a ticket under the short leg. Until then it goes `down` at one end
 * and then the other. With new `feet` it does neither, and if they are tall it is 10 higher.
 */
export function paintCornerTable({ hasInes, down, feet }: { hasInes: boolean, down?: 'left' | 'right', feet?: keyof typeof RAISED }) {
  const up = feet ? RAISED[feet] : 0
  return picture(44, 38 + up, (brush) => {
    const table = paintTable({ wide: 44, deep: 17, tone: 'chestnut' })
    if (feet) {
      shade(brush, 1, 34 + up, 42, 4)
      for (const leg of [3, 36]) {
        outlined(brush, '#6E4530', leg, 26, 5, 8 + up)
        if (feet === 'tall' || leg === 3)
          outlined(brush, CORAL, leg - 1, 31 + up, 7, 5)
      }
    }
    if (!hasInes && !feet) {
      // Half of it, a pixel lower than the other half.
      brush.drawImage(table, 0, 0, 22, table.height, 0, down === 'left' ? 5 : 4, 22, table.height)
      brush.drawImage(table, 22, 0, 22, table.height, 22, down === 'right' ? 5 : 4, 22, table.height)
      outlined(brush, YELLOW, 4, 6, 36, 9)
      writeMiddle(brush, 'Wobbles', 4, 8, 36, PLUM)
      return
    }
    if (feet)
      brush.drawImage(table, 0, 0, 44, 24, 0, 4, 44, 24)
    else
      brush.drawImage(table, 0, 4)
    if (feet && !hasInes) {
      if (feet === 'level')
        return soup(brush, 14, 4)
      // The waiting list. It is on the table.
      outlined(brush, CREAM, 15, 5, 13, 11)
      for (const row of [7, 9, 11, 13])
        box(brush, row === 7 ? CORAL : '#8B83B0', 17, row, row === 13 ? 4 : 9, 1)
      return
    }
    outlined(brush, '#FFFDF4', 10, 6, 18, 11)
    box(brush, '#B9A98F', 18, 7, 1, 9)
    for (const [x, y, wide] of [[12, 8, 5], [12, 10, 4], [12, 12, 5], [21, 8, 5], [21, 10, 3]] as const)
      box(brush, '#4B6BE0', x, y, wide, 1)
    line(brush, PLUM, 26, 12, 32, 6, 2)
    if (feet === 'level')
      return soup(brush, 29, 4)
    brush.drawImage(paintCup({ tone: 'teal' }), 32, 8)
    if (!feet)
      outlined(brush, YELLOW, 1, 32, 9, 4)
  })
}

/** The chair at the corner table once it is the tallest in the room, 14 by 36: the same one on longer legs, with a rung for your feet. */
export function paintHighChair() {
  const { shade: dark } = tones('chestnut')
  return picture(14, 26 + TALLER, (brush) => {
    shade(brush, 0, 33, 14, 3)
    for (const leg of [1, 10])
      outlined(brush, dark, leg, 15, 3, 10 + TALLER)
    outlined(brush, dark, 1, 26, 12, 3)
    brush.drawImage(paintChair({ facing: 'down', tone: 'chestnut', seat: 'teal' }), 0, 0, 14, 19, 0, 0, 14, 19)
  })
}

/** Right up to the top, and it is just sitting there. */
function soup(brush: Brush, x: number, y: number) {
  roundThing(brush, CREAM, x, y + 4, 15, 9)
  roundThing(brush, '#F08A3C', x + 1, y + 4, 13, 5)
  box(brush, '#FFC27A', x + 4, y + 5, 4, 1)
  box(brush, '#7FD48E', x + 8, y + 6, 2, 1)
}

/** Five umbrellas, 34 by 38: four in the stand, and one that somebody left open to dry. That was in March. */
export function paintUmbrellas() {
  return picture(34, 38, (brush) => {
    for (const [x, y, colour] of [[3, 5, '#33456E'], [9, 1, YELLOW], [15, 4, '#48B06E'], [21, 8, '#F093B4']] as const) {
      // A crook, and a rolled-up umbrella under it.
      outlined(brush, colour, x, y + 7, 5, 16)
      box(brush, 'rgba(255, 255, 255, 0.4)', x + 1, y + 8, 1, 12)
      for (const [part, tone] of [[1, PLUM], [0, '#B87A52']] as const) {
        box(brush, tone, x + 2 - part, y - part, 1 + part * 2, 8 + part)
        box(brush, tone, x - 1 - part, y - part, 3 + part * 2, 1 + part * 2)
        box(brush, tone, x - 1 - part, y - part, 1 + part * 2, 3 + part * 2)
      }
    }
    shade(brush, 1, 33, 32, 4)
    outlined(brush, '#6E7690', 1, 17, 24, 17)
    box(brush, '#98A1B3', 2, 18, 22, 2)
    openUmbrella(brush, 8, 20)
  })
}

/** Seen from the side, on its rim, with its handle in the air for once. */
function openUmbrella(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x + 12, y - 4, 3, 5)
  oval(brush, PLUM, x, y, 26, 26)
  oval(brush, CORAL, x + 1, y + 1, 24, 24)
  brush.clearRect(x, y + 13, 26, 13)
  oval(brush, '#F78E7C', x + 4, y + 2, 8, 9)
  box(brush, '#B23F3A', x + 12, y + 1, 1, 12)
  for (let rib = 0; rib < 4; rib++) {
    outlined(brush, rib % 2 === 0 ? CORAL : '#F78E7C', x + rib * 6, y + 11, 8, 6)
    box(brush, rib % 2 === 0 ? CORAL : '#F78E7C', x + 1 + rib * 6, y + 10, 6, 3)
  }
}

/** Whose table this is: a saucer, wiped very clean, 12 by 6. */
export function paintSaucer() {
  return picture(12, 6, (brush) => {
    roundThing(brush, CREAM, 0, 0, 12, 6)
    oval(brush, '#D8E6F2', 3, 1, 6, 3)
  })
}
