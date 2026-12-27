import type { Brush } from '../../paint'
import type { CloseUp } from './parts'
import { line, oval, roundThing } from '../../kit/shapes'
import { clockHands } from '../../kit/wall-things'
import { box, CORAL, CREAM, outlined, PLUM, TEAL, YELLOW } from '../../paint'
import { paintKey, round, writeBigMiddle } from './parts'

/** The three with somebody standing beside them: Tomasz’s, Mr Cole’s and Cyril’s, close to. */

export const tomaszsClock: CloseUp = {
  paint: (brush, x, y, { minute, at }) => {
    // The crate it is on, and the shoes he keeps by it, in case.
    outlined(brush, '#A2683A', x - 56, y + 28, 112, 17)
    for (const plank of [33, 39])
      box(brush, '#7A4A33', x - 55, y + plank, 110, 1)
    for (const [across, colour] of [[-50, CORAL], [-36, CORAL]] as const) {
      outlined(brush, colour, x + across, y + 21, 13, 7)
      box(brush, '#FFFFFF', x + across + 1, y + 26, 11, 1)
      box(brush, '#FFFFFF', x + across + 4, y + 22, 1, 3)
    }
    const hop = Math.round(Math.abs(Math.sin(at.jump * Math.PI * 2)) * 5)
    const top = y - 34 - hop
    for (const across of [-20, 13])
      outlined(brush, '#5A5280', x + across, top + 53, 7, 9)
    for (const across of [-27, 6])
      roundThing(brush, '#EBCB7A', x + across, top - 8, 21, 19)
    outlined(brush, '#98A1B3', x - 2, top - 11, 4, 11)
    roundThing(brush, '#4F8FCB', x - 28, top, 56, 56)
    oval(brush, '#7DB2E0', x - 24, top + 2, 36, 12)
    oval(brush, CREAM, x - 23, top + 5, 46, 46)
    for (let mark = 0; mark < 12; mark++) {
      const spot = round(x, top + 28, mark / 12, 20)
      box(brush, PLUM, spot.x - (mark % 3 === 0 ? 1 : 0), spot.y - (mark % 3 === 0 ? 1 : 0), mark % 3 === 0 ? 2 : 1, mark % 3 === 0 ? 2 : 1)
    }
    const shows = minute + at.one * 60
    clockHands(brush, x - 23, top + 5, { hours: Math.floor(shows / 60), minutes: Math.floor(shows) % 60, size: 47 })
    // It has been dropped, more than the once.
    outlined(brush, '#F6E7C8', x + 14, top + 38, 11, 7)
    box(brush, '#D8C9AC', x + 16, top + 41, 7, 1)
    outlined(brush, YELLOW, x + 30, y + 14, 22, 14)
    writeBigMiddle(brush, 'T', x + 41, y + 16, PLUM)
  },
}

/** Every one of its numbers is on the wrong side, and so is where it is going. */
export const mrColesClock: CloseUp = {
  paint: (brush, x, y, { minute, at }) => {
    outlined(brush, '#2B2140', x - 30, y - 44, 60, 88)
    box(brush, '#4A3A66', x - 28, y - 42, 56, 2)
    box(brush, '#4A3A66', x - 28, y - 42, 2, 84)
    // Two horns and a pair of wings. He says that it came like that.
    for (const side of [-1, 1]) {
      for (let step = 0; step < 14; step++)
        box(brush, step % 5 === 4 ? '#5A5280' : '#7D74A8', x + side * (31 + step) - 1, y - 34 + Math.abs(step - 5) + (step > 9 ? 3 : 0), 2, 15 - step)
    }
    const [cx, cy] = [x, y - 14]
    roundThing(brush, '#E8641C', cx - 25, cy - 25, 50, 50)
    oval(brush, '#F6E7C8', cx - 22, cy - 22, 44, 44)
    // Round the wrong way: 1 is where 11 ought to be.
    for (let hour = 1; hour <= 12; hour++) {
      const spot = round(cx, cy, -hour / 12, 18)
      box(brush, PLUM, spot.x - 1, spot.y - 1, hour % 3 === 0 ? 3 : 2, hour % 3 === 0 ? 3 : 2)
    }
    const shows = minute - 60 + at.one * 60
    const [hour, hand] = [round(cx, cy, -shows / 720, 10), round(cx, cy, -shows / 60, 16)]
    line(brush, PLUM, cx, cy, hour.x, hour.y, 2)
    line(brush, '#B23F3A', cx, cy, hand.x, hand.y, 2)
    outlined(brush, YELLOW, cx - 2, cy - 2, 5, 5)
    // The bottom of it, with something looking out as it swings.
    outlined(brush, '#1E1A2E', x - 18, y + 16, 36, 24)
    const swing = Math.round(Math.sin(at.jump * Math.PI * 2) * 8)
    line(brush, '#EBCB7A', x, y + 16, x + swing, y + 27, 1)
    roundThing(brush, '#F2B53A', x - 6 + swing, y + 24, 13, 13)
    for (const eye of [-3, 2])
      box(brush, PLUM, x + eye + swing, y + 28, 2, 3)
    box(brush, PLUM, x - 2 + swing, y + 33, 5, 1)
  },
}

/** From the inside: the works, the back of the big face with the light coming through it, and the handle. */
export const cyrilsClock: CloseUp = {
  paint: (brush, x, y, { toy, at, isYours }) => {
    roundThing(brush, '#33456E', x - 12, y - 44, 74, 74)
    oval(brush, '#FFF3DC', x - 8, y - 40, 66, 66)
    for (let mark = 0; mark < 12; mark++) {
      const spot = round(x + 25, y - 7, mark / 12, 29)
      box(brush, '#D8C9AC', spot.x - 1, spot.y - 1, 3, 3)
    }
    const turn = at.one * 0.5
    paintWheel(brush, x + 25, y - 7, 21, 12, turn, '#F2B53A')
    paintWheel(brush, x - 6, y + 14, 16, 9, -turn * 1.33, '#C98622')
    paintWheel(brush, x + 52, y + 21, 13, 8, -turn * 1.6, '#EBCB7A')
    // The handle: yours or his, going round with it.
    const grip = round(x - 6, y + 14, -turn * 2, 9)
    paintKey(brush, grip.x - 26, grip.y - 6, isYours)
    // His slate, with how many he has done.
    outlined(brush, '#8A5A3C', x - 64, y - 42, 42, 30)
    box(brush, '#2B3036', x - 61, y - 39, 36, 24)
    writeBigMiddle(brush, `${85 + (toy.parts[0] ?? 0)}`, x - 43, y - 34, '#FFF3DC', 3)
    outlined(brush, TEAL, x - 62, y + 34, 124, 10)
    box(brush, '#7FD48E', x - 61, y + 35, 122, 1)
  },
}

function paintWheel(brush: Brush, x: number, y: number, reach: number, teeth: number, turn: number, colour: string) {
  for (let tooth = 0; tooth < teeth; tooth++) {
    const spot = round(x, y, tooth / teeth + turn, reach)
    outlined(brush, colour, spot.x - 3, spot.y - 3, 7, 7)
  }
  roundThing(brush, colour, x - reach, y - reach, reach * 2, reach * 2)
  oval(brush, '#FFE09A', x - reach + 3, y - reach + 2, reach, Math.round(reach / 2))
  for (let spoke = 0; spoke < 4; spoke++) {
    const spot = round(x, y, spoke / 4 + 0.125 + turn, reach * 0.58)
    oval(brush, PLUM, spot.x - Math.round(reach / 5), spot.y - Math.round(reach / 5), Math.round(reach / 2.5), Math.round(reach / 2.5))
  }
  outlined(brush, CREAM, x - 2, y - 2, 5, 5)
}
