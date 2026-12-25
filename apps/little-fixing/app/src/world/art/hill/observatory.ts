import type { Brush } from '../paint'
import { line, oval, roundThing, within } from '../kit/shapes'
import { doorstep, wall } from '../kit/walls'
import { box, outlined, picture, PLUM, shade, YELLOW } from '../paint'
import { DOME } from './layout'

/**
 * The observatory from outside: stone below and the dome on top. Stuck, it has its back to you and the telescope looks
 * out of the far side. Mended, it has come round, and it goes on coming round.
 */

const WIDE = 136
const TALL = 118
/** Where the wall starts in the picture, which is wider than the wall so that there is room for the telescope. */
const WALL = { x: 8, y: 72, wide: DOME.wide, tall: 44 }
const MIDDLE = WALL.x + WALL.wide / 2
/** Round, with a cross in, one each side: the left edges. */
const WINDOWS = [WALL.x + 8, WALL.x + WALL.wide - 25]
const RIM = { x: WALL.x - 5, y: 67, wide: WALL.wide + 10 }
const SHELL = { half: 60, tall: 47 }

export const OBSERVATORY = { x: DOME.x - WALL.x, feet: DOME.feet }

const SKIN = { face: '#B4B8DE', light: '#D3D8F2', shine: '#EDF0FC', shade: '#979CCB', dark: '#7D82B4' }

/** `north` until the wheel is in. Then a number from 0 to 2: how far round it is. */
export function paintObservatory(look: string) {
  const isStuck = look === 'north'
  return picture(WIDE, TALL, (brush) => {
    shade(brush, WALL.x - 2, TALL - 4, WALL.wide + 8, 4, 0.3)
    if (isStuck)
      telescopeBehind(brush)
    shell(brush)
    if (isStuck)
      ribs(brush, MIDDLE)
    else
      slit(brush, MIDDLE - 7 + Number(look) * 8)
    outlined(brush, '#33456E', RIM.x, RIM.y, RIM.wide, 7)
    box(brush, '#4F6FA8', RIM.x + 1, RIM.y + 1, RIM.wide - 2, 1)
    front(brush)
    if (!isStuck)
      telescope(brush, MIDDLE - 1 + Number(look) * 8)
  })
}

/** Half a ball, lit from the left, in plates. */
function shell(brush: Brush) {
  for (let row = 0; row < SHELL.tall; row++) {
    const y = RIM.y - SHELL.tall + row + 1
    const half = Math.round(SHELL.half * Math.sqrt(1 - ((SHELL.tall - row) / (SHELL.tall + 0.5)) ** 2))
    const left = MIDDLE - half
    box(brush, PLUM, left - 1, y, half * 2 + 2, 1)
    if (row === 0)
      continue
    box(brush, SKIN.face, left, y, half * 2, 1)
    box(brush, SKIN.light, left + Math.round(half * 0.12), y, Math.round(half * 0.5), 1)
    box(brush, SKIN.shine, left + Math.round(half * 0.22), y, Math.round(half * 0.12), 1)
    box(brush, SKIN.shade, MIDDLE + Math.round(half * 0.62), y, half - Math.round(half * 0.62), 1)
    box(brush, SKIN.dark, MIDDLE + Math.round(half * 0.88), y, half - Math.round(half * 0.88), 1)
    if (row % 12 === 10)
      box(brush, SKIN.dark, left + 1, y, half * 2 - 2, 1)
  }
}

/** The seams that run up to the top, on the side with no way through it. */
function ribs(brush: Brush, middle: number) {
  for (const across of [-41, -15, 15, 41]) {
    for (let row = 4; row < SHELL.tall; row++) {
      const half = Math.sqrt(1 - ((SHELL.tall - row) / (SHELL.tall + 0.5)) ** 2)
      box(brush, SKIN.dark, Math.round(middle + across * half), RIM.y - SHELL.tall + row + 1, 1, 1)
    }
  }
}

/** The way through to the sky, 17 wide, up over the top. */
function slit(brush: Brush, x: number) {
  const top = RIM.y - SHELL.tall + 1 + Math.round(Math.abs(x + 8 - MIDDLE) * 0.1)
  outlined(brush, PLUM, x - 2, top, 21, RIM.y - top + 1)
  box(brush, SKIN.shine, x - 1, top + 1, 2, RIM.y - top)
  box(brush, SKIN.shade, x + 16, top + 1, 2, RIM.y - top)
  box(brush, '#263557', x + 1, top + 2, 15, RIM.y - top - 2)
  box(brush, '#1C2742', x + 1, top + 2, 4, RIM.y - top - 2)
}

const BRASS = ['#FFE08A', '#E9B13F', '#C1902E'] as const

/** Out through the slit, up and to the right, as far as it will go. */
function telescope(brush: Brush, x: number) {
  const long = 40
  for (let along = 0; along < long; along++) {
    const wide = along > long - 8 ? 13 : 9
    const y = 50 - along - Math.floor(wide / 2)
    const isEnd = along > long - 8
    box(brush, PLUM, x + along, y - 1, 1, wide + 2)
    box(brush, isEnd ? '#8B6A3A' : BRASS[0], x + along, y, 1, 2)
    box(brush, isEnd ? '#7A5A30' : BRASS[1], x + along, y + 2, 1, wide - 4)
    box(brush, isEnd ? '#5B4226' : BRASS[2], x + along, y + wide - 2, 1, 2)
  }
  box(brush, PLUM, x + long, 4, 1, 15)
  box(brush, '#A9D6E8', x + long - 2, 6, 2, 9)
  box(brush, '#E8F8FF', x + long - 2, 6, 1, 4)
}

/** All you can see of it from this side: the very end, looking at the same bit of sky it always has. */
function telescopeBehind(brush: Brush) {
  line(brush, PLUM, MIDDLE - 16, 26, MIDDLE - 26, 9, 11)
  line(brush, BRASS[1], MIDDLE - 15, 26, MIDDLE - 25, 10, 8)
  line(brush, BRASS[0], MIDDLE - 15, 26, MIDDLE - 25, 10, 2)
  line(brush, BRASS[2], MIDDLE - 9, 26, MIDDLE - 19, 10, 2)
  outlined(brush, '#7A5A30', MIDDLE - 29, 6, 14, 6)
}

function front(brush: Brush) {
  const { x, y, wide, tall } = WALL
  wall(brush, x, y, wide, tall, 'stone', 'blocks')
  for (const left of WINDOWS)
    roundWindow(brush, left, 88)
  // The door, with a lamp over it.
  outlined(brush, '#FFF8EA', MIDDLE - 14, 82, 28, 34)
  outlined(brush, '#33456E', MIDDLE - 12, 84, 24, 32)
  for (const leaf of [MIDDLE - 9, MIDDLE + 2]) {
    box(brush, '#263557', leaf, 88, 7, 10)
    box(brush, '#4F6FA8', leaf, 88, 7, 1)
    box(brush, '#263557', leaf, 101, 7, 12)
    box(brush, '#4F6FA8', leaf, 101, 7, 1)
  }
  box(brush, PLUM, MIDDLE - 1, 85, 1, 30)
  outlined(brush, YELLOW, MIDDLE + 1, 98, 4, 4)
  doorstep(brush, MIDDLE - 16, TALL - 3, 32)
  outlined(brush, '#33456E', MIDDLE - 4, 74, 8, 4)
  box(brush, '#DCE8EE', MIDDLE - 3, 77, 6, 4)
}

function roundWindow(brush: Brush, x: number, y: number) {
  roundThing(brush, '#FFF8EA', x, y, 17, 17)
  oval(brush, '#6FA9C9', x + 3, y + 3, 11, 11)
  within(brush, x + 3, y + 3, 6, 5, () => oval(brush, '#A9D6E8', x + 3, y + 3, 11, 11))
  box(brush, '#FFF8EA', x + 8, y + 2, 1, 13)
  box(brush, '#FFF8EA', x + 2, y + 8, 13, 1)
}

/** The two windows and the lamp after dark, the same size, for a sprite that shines. */
export function paintObservatoryLit() {
  return picture(WIDE, TALL, (brush) => {
    for (const x of WINDOWS) {
      oval(brush, '#FFD98A', x + 3, 91, 11, 11)
      box(brush, '#FFF3C4', x + 5, 92, 3, 4)
      box(brush, '#C98622', x + 8, 91, 1, 11)
      box(brush, '#C98622', x + 3, 96, 11, 1)
    }
    box(brush, '#FFE9A8', MIDDLE - 3, 77, 6, 4)
    box(brush, '#FFFFFF', MIDDLE - 1, 78, 2, 2)
  })
}
