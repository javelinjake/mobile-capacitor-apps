import type { Brush } from '../../paint'
import { paintCup } from '../../kit/cookery'
import { FLOORS } from '../../kit/floors'
import { paintTable } from '../../kit/furniture'
import { hangingLampLit } from '../../kit/lamps'
import { write, writeMiddle } from '../../kit/letters'
import { FEET, PAPERS } from '../../kit/papers'
import { roomPicture, roomShell } from '../../kit/rooms'
import { line, oval, roundThing } from '../../kit/shapes'
import { mat, wayOut } from '../../kit/ways'
import { windowIn, windowInNight } from '../../kit/windows'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../../paint'
import { gear } from './ferry'

/** Inside the mill, 16 by 10. Everything in it is a bit white, and all of it is on the end of the same axle. */
const SHAPE = { across: 16, down: 10, tall: 66, front: 12 }
export const MILL_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = MILL_PICTURE

const WINDOW = { x: 143, y: -56, wide: 34, tall: 36 }
export const MILL_LAMP = { x: 62, y: 14, drop: 20 }

export function paintMill() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.whitePlanks, foot: FEET.brown, floor: FLOORS.paleBoards })
    brush.translate(left, top)
    beams(brush)
    windowIn(brush, WINDOW.x, WINDOW.y, { ...WINDOW, view: 'garden', curtains: 'teal' })
    chairByTheWindow(brush)
    letters(brush, 186, -48)
    flour(brush)
    mat(brush, 124, 147, { tone: 'yellow' })
    wayOut(brush, 126, 160, { door: 'teal' })
  })
}

/** Two posts and a beam, thick enough for the job. */
function beams(brush: Brush) {
  for (const x of [68, 132]) {
    outlined(brush, '#A2683A', x, -66, 9, 66)
    box(brush, '#B87A52', x + 1, -65, 2, 64)
  }
  outlined(brush, '#8A5A3C', 0, -66, 256, 7)
  box(brush, '#A2683A', 1, -65, 254, 1)
}

/** It has a dent in it, and it is turned to face the water. */
function chairByTheWindow(brush: Brush) {
  outlined(brush, '#A2683A', 178, -20, 3, 21)
  outlined(brush, '#D6995E', 166, -6, 14, 4)
  oval(brush, '#E8604E', 166, -10, 13, 6)
  oval(brush, '#B23F3A', 169, -9, 7, 3)
  for (const leg of [166, 178])
    outlined(brush, '#A2683A', leg, -3, 3, 7)
}

/** Eleven, on a string, to a building. */
function letters(brush: Brush, x: number, y: number) {
  line(brush, '#8A5A3C', x, y, x + 32, y + 1)
  for (let letter = 0; letter < 11; letter++) {
    const [across, down] = [x + 1 + letter % 4 * 8, y + 2 + Math.floor(letter / 4) * 10]
    outlined(brush, letter % 3 === 1 ? '#FFE1B0' : CREAM, across, down, 8, 9)
    for (const row of [2, 4, 6])
      box(brush, '#A9A0B0', across + 2, down + row, row === 6 ? 2 : 4, 1)
  }
}

/** On the floor, thickest by the stones, with somebody's feet through it. */
function flour(brush: Brush) {
  for (let spot = 0; spot < 150; spot++) {
    const [x, y] = [Math.floor(scatter(spot, 1, 501) * 250), Math.floor(scatter(spot, 2, 501) ** 1.6 * 150)]
    box(brush, 'rgba(255, 253, 244, 0.6)', x, y + 3, 2 + spot % 4, 1)
  }
  for (const [x, y] of [[92, 22], [104, 30], [116, 40], [128, 52], [138, 62]] as const) {
    oval(brush, 'rgba(255, 253, 244, 0.75)', x, y, 5, 3)
    oval(brush, 'rgba(255, 253, 244, 0.75)', x + 6, y + 6, 5, 3)
  }
}

export function paintMillLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    windowInNight(brush, WINDOW.x, WINDOW.y, { ...WINDOW, view: 'garden', curtains: 'teal' })
    hangingLampLit(brush, MILL_LAMP.x, MILL_LAMP.y, { drop: MILL_LAMP.drop })
  })
}

export const WORKS_FRAMES = 6
/** The big gear on the inside of the wheel, 66 by 70, with a small one on top of it that drives the lot. `broken`, `still`, or `going` and how far round. */
export function paintWorks(look: string) {
  const [state, frame] = look.split('/')
  const turn = Number(frame) / WORKS_FRAMES
  return picture(68, 72, (brush) => {
    shade(brush, 0, 68, 66, 4)
    // What it all stands in.
    outlined(brush, '#8A5A3C', 0, 62, 66, 8)
    box(brush, '#A2683A', 1, 63, 64, 1)
    for (const post of [1, 58])
      outlined(brush, '#A2683A', post, 24, 7, 42)
    // The upright, which goes off through the ceiling.
    outlined(brush, '#98A1B3', 48, 0, 5, 26)
    if (state === 'broken') {
      // Where it ought to be, in chalk, and the axle sticking out of the wall with nothing on it.
      for (let dash = 0; dash < 30; dash++) {
        const angle = dash / 30 * Math.PI * 2
        box(brush, CREAM, Math.round(29 + Math.cos(angle) * 23), Math.round(42 + Math.sin(angle) * 23), 3, 1)
      }
      roundThing(brush, '#5A5280', 20, 33, 19, 19)
      roundThing(brush, '#98A1B3', 24, 37, 11, 11)
      box(brush, '#C9CED8', 26, 39, 4, 2)
    }
    else {
      gear(brush, 29, 42, 23, 18, turn * Math.PI * 2 / 18, '#F0EAFA')
      // Six holes, to keep the weight down, and they are what you see going round.
      for (let hole = 0; hole < 6; hole++) {
        const angle = hole / 6 * Math.PI * 2 + turn * Math.PI / 3
        roundThing(brush, '#8E99A6', Math.round(29 + Math.cos(angle) * 14) - 3, Math.round(42 + Math.sin(angle) * 14) - 3, 7, 7)
      }
      roundThing(brush, '#5A5280', 23, 36, 13, 13)
      roundThing(brush, '#E9B13F', 26, 39, 7, 7)
    }
    gear(brush, 50, 24, 7, 8, -turn * Math.PI * 2 / 8, YELLOW)
  })
}

/** Along the ceiling, from the upright to everything else, 200 by 9. The stripe is so that you can see it turning. */
export function paintShaft(turn: number) {
  return picture(196, 12, (brush) => {
    outlined(brush, '#98A1B3', 0, 3, 196, 6)
    box(brush, '#C9CED8', 1, 4, 194, 1)
    for (let stripe = turn * 4; stripe < 194; stripe += 16)
      line(brush, '#5A5280', stripe, 7, stripe + 4, 4, 1)
    for (const wheel of [40, 60, 150]) {
      outlined(brush, YELLOW, wheel, 0, 7, 12)
      box(brush, turn % 2 === 0 ? '#C98622' : '#FFE08A', wheel + 1, 3, 5, 2)
    }
  })
}

/** Two stones in a tub with a hopper over them, 50 by 60: `still`, or `going` and one of two, with flour coming down the spout. */
export function paintStones(look: string) {
  const [state, frame] = look.split('/')
  const isGoing = state === 'going'
  return picture(52, 64, (brush) => {
    shade(brush, 1, 60, 48, 4)
    // The hopper, on four legs.
    for (const leg of [9, 36])
      outlined(brush, '#8A5A3C', leg, 10, 4, 22)
    for (let row = 0; row < 15; row++) {
      const inset = Math.round(row * 0.85)
      box(brush, PLUM, 6 + inset, 1 + row, 38 - inset * 2, 1)
      if (row > 0)
        box(brush, row < 4 ? '#E3B878' : '#C99A5B', 7 + inset, 1 + row, 36 - inset * 2, 1)
    }
    oval(brush, '#EBCB7A', 11, 0, 28, 5)
    if (isGoing)
      box(brush, '#EBCB7A', 24, 16, 2, 10)
    // The tub, the top stone going round in it, and the bottom one minding its own business.
    roundThing(brush, '#A9A0B0', 4, 24, 42, 16)
    for (let groove = 0; groove < 6; groove++) {
      const angle = (groove + (isGoing ? Number(frame) / 2 : 0)) / 6 * Math.PI * 2
      line(brush, '#6E6286', 25, 31, 25 + Math.cos(angle) * 16, 31 + Math.sin(angle) * 5)
    }
    outlined(brush, '#A2683A', 2, 36, 46, 22)
    box(brush, '#B87A52', 3, 37, 44, 2)
    for (const stave of [11, 20, 29, 38])
      box(brush, '#7A4A33', stave, 39, 1, 18)
    box(brush, '#98A1B3', 3, 42, 44, 2)
    outlined(brush, '#C99A5B', 18, 46, 13, 8)
    if (isGoing) {
      box(brush, '#FFFDF4', 20, 52, 9, 8)
      for (const puff of [0, 1, 2])
        oval(brush, 'rgba(255, 253, 244, 0.8)', 8 + puff * 11 + Number(frame) * 3, 52 - puff % 2 * 4 - Number(frame) * 2, 9, 5)
      oval(brush, '#FFFDF4', 12, 57, 25, 6)
    }
    else {
      line(brush, '#D8C9AC', 32, 47, 38, 52)
      line(brush, '#D8C9AC', 32, 52, 38, 47)
    }
  })
}

/** 1998, and it has stayed 1998. FERRY is on it with a line through, until it is jam all the way down. */
export function paintOldCalendar(isJam: boolean) {
  return picture(22, 32, (brush) => {
    outlined(brush, CREAM, 0, 2, 22, 30)
    box(brush, CORAL, 1, 3, 20, 9)
    box(brush, PLUM, 10, 0, 2, 3)
    write(brush, '1998', 4, 4, CREAM)
    for (let row = 0; row < 4; row++) {
      for (let day = 0; day < 5; day++)
        box(brush, isJam && row * 5 + day > 7 ? '#E8604E' : '#C6BAAD', 2 + day * 4, 14 + row * 4, 2, 2)
    }
    if (!isJam) {
      box(brush, '#4B6BE0', 9, 17, 6, 4)
      line(brush, PLUM, 7, 21, 17, 17)
    }
  })
}

/** A barrel on legs with a handle, 28 by 38. `broken`, `mended`, or `going` and which of four. */
export function paintChurn(look: string) {
  const [state, frame] = look.split('/')
  const angle = Number(frame ?? 0) * Math.PI / 2
  return picture(34, 40, (brush) => {
    shade(brush, 2, 36, 24, 4)
    for (const leg of [3, 21])
      outlined(brush, '#7A4A33', leg, 24, 4, 14)
    outlined(brush, '#C99A5B', 1, 8, 26, 21)
    box(brush, '#E3B878', 2, 9, 24, 2)
    for (const hoop of [13, 23])
      box(brush, '#98A1B3', 2, hoop, 24, 2)
    if (state === 'broken') {
      // The lid is off, and there is a jar on it.
      outlined(brush, '#5B3426', 4, 5, 20, 5)
      outlined(brush, '#D3EEF6', 9, 0, 8, 9)
      box(brush, '#FFF3DC', 10, 3, 6, 5)
      line(brush, '#5A5280', 27, 18, 32, 25, 2)
      return
    }
    outlined(brush, '#F0EAFA', 3, 4, 22, 6)
    box(brush, '#FFFFFF', 4, 5, 20, 1)
    gear(brush, 14, 5, 4, 6, angle / 2, YELLOW)
    roundThing(brush, '#5A5280', 24, 14, 7, 7)
    const [x, y] = [27 + Math.round(Math.cos(angle) * 3), 17 + Math.round(Math.sin(angle) * 6)]
    line(brush, PLUM, 27, 17, x, y, 2)
    outlined(brush, CORAL, x - 1, y - 1, 5, 4)
  })
}

/** Two cups, 50 by 32. One has dust in and a label by it, until they have both got tea in. */
export function paintTwoCups(isForTwo: boolean) {
  return picture(50, 34, (brush) => {
    brush.drawImage(paintTable({ wide: 48, deep: 18, tone: 'honey', cloth: 'blue' }), 0, 3)
    brush.drawImage(paintCup({ tone: 'cream' }), 4, 3)
    brush.drawImage(paintCup({ tone: isForTwo ? 'blue' : 'steel' }), 33, 3)
    if (isForTwo) {
      // Jam. This year's.
      outlined(brush, '#D3EEF6', 21, 2, 9, 11)
      box(brush, '#B23F3A', 22, 6, 7, 6)
      outlined(brush, '#F093B4', 20, 0, 11, 4)
      return
    }
    outlined(brush, CREAM, 21, 10, 11, 6)
    box(brush, '#6F677B', 23, 12, 7, 1)
  })
}

/** Corn that is waiting, or flour with a white hand on it, 34 by 40. */
export function paintSacks(isFlour: boolean) {
  return picture(36, 42, (brush) => {
    shade(brush, 0, 38, 34, 4)
    for (const [x, y] of [[1, 2], [17, 0], [0, 18], [17, 17]] as const) {
      roundThing(brush, isFlour ? '#F6E7C8' : '#C99A5B', x, y + 3, 17, 20)
      outlined(brush, isFlour ? '#FFFDF4' : '#E3B878', x + 5, y, 7, 5)
      box(brush, '#8A5A3C', x + 5, y + 4, 7, 1)
      box(brush, isFlour ? '#FFFFFF' : '#E3B878', x + 3, y + 8, 3, 9)
      if (!isFlour)
        writeMiddle(brush, 'X', x, y + 11, 18, '#8A5A3C')
      else
        box(brush, '#D8C9AC', x + 7, y + 11, 5, 6)
    }
  })
}

/** Facing the wall. It knows what it did. 12 by 38. */
export function paintBroom() {
  return picture(14, 40, (brush) => {
    shade(brush, 1, 37, 12, 3)
    box(brush, PLUM, 5, 0, 4, 28)
    box(brush, '#C99A5B', 6, 1, 2, 27)
    outlined(brush, '#EBCB7A', 1, 26, 12, 12)
    box(brush, '#B23F3A', 2, 29, 10, 1)
    for (const straw of [4, 7, 10])
      box(brush, '#B98F3E', straw, 31, 1, 6)
  })
}
