import type { Brush } from '../paint'
import { line, roundThing } from '../kit/shapes'
import { box, CORAL, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'
import { SLIT } from './dome'

/** The parts of the dome that move, or ought to: the way through to the sky, the wheel under it, and the telescope. */

export type SkyTime = 'day' | 'gold' | 'dusk' | 'night'

const SKIES: Record<SkyTime, readonly string[]> = {
  day: ['#79BFE8', '#8CCBEF', '#A7DBF4', '#C0E8F7'],
  gold: ['#A9B8F2', '#C3BAEC', '#F2CACB', '#FFDDBE'],
  dusk: ['#8C8FE0', '#B29CE0', '#FFC9C0', '#FFE0A8'],
  night: ['#3A3F98', '#444AA8', '#4E55B2', '#5A62C2'],
}

/** The frame of the slit and what is outside it: 46 by 50. */
export function paintSlit(time: SkyTime) {
  return picture(SLIT.wide + 8, SLIT.tall + 2, (brush) => {
    outlined(brush, '#33456E', 0, -1, SLIT.wide + 8, SLIT.tall + 3)
    box(brush, '#8FA9D8', 1, 0, 2, SLIT.tall + 1)
    box(brush, '#4F6FA8', SLIT.wide + 5, 0, 2, SLIT.tall + 1)
    const bands = SKIES[time]
    const deep = SLIT.tall / bands.length
    bands.forEach((colour, band) => {
      box(brush, colour, 4, Math.round(band * deep), SLIT.wide, Math.ceil(deep) + 1)
      for (let x = 0; x < SLIT.wide; x += 3) {
        if (band > 0 && scatter(x, band, 681) < 0.5)
          box(brush, colour, 4 + x, Math.round(band * deep) - 2, 3, 2)
      }
    })
    box(brush, PLUM, 3, 0, 1, SLIT.tall)
    box(brush, PLUM, SLIT.wide + 4, 0, 1, SLIT.tall)
    shade(brush, 4, 0, 4, SLIT.tall, 0.18)
  })
}

/** The stars through it, for a sprite that shines. They creep past, because the dome does. `look` is the way the telescope leans, which is in front of some of them, and 0 to 7: "left/3". */
export function paintSlitStars(look: string) {
  const [leans, step] = look.split('/')
  const frame = Number(step)
  const isBehindIt = (x: number, y: number) => y > 18 && (leans === 'left' ? x > 22 : x < 20)
  return picture(SLIT.wide + 8, SLIT.tall + 2, (brush) => {
    for (let star = 0; star < 44; star++) {
      const x = 5 + (Math.floor(scatter(star, 1, 683) * 72) + frame * 9) % 72
      const y = 1 + Math.floor(scatter(star, 2, 683) * (SLIT.tall - 4))
      if (x > SLIT.wide + 2 || isBehindIt(x, y))
        continue
      const roll = scatter(star, 3, 683)
      box(brush, roll < 0.6 ? '#FFFFFF' : '#C9CBF0', x, y, roll < 0.2 ? 2 : 1, roll < 0.2 ? 2 : 1)
      if (roll > 0.05 || x < 7 || x > SLIT.wide)
        continue
      for (const [across, down] of [[-1, 0], [2, 1], [0, 2], [1, -1]] as const)
        box(brush, '#B9BEF6', x + across, y + down, 1, 1)
    }
  })
}

/** A cloud going by the slit in the daytime, 46 by 50. `frame` 0 to 11, and mostly there isn’t one. */
export function paintSlitCloud(frame: number) {
  return picture(SLIT.wide + 8, SLIT.tall + 2, (brush) => {
    const x = -26 + frame * 6
    for (const [across, down, wide, colour] of [[2, 20, 22, '#DCEFF8'], [0, 17, 24, '#FFFFFF'], [5, 13, 13, '#FFFFFF']] as const) {
      const from = Math.max(4, x + across)
      const to = Math.min(SLIT.wide + 4, x + across + wide)
      if (to > from)
        box(brush, colour, from, down, to - from, 4)
    }
  })
}

/** Where the light comes in and lands on the floor. 96 by 178, falling to the right or to the left. */
export function paintShaft(goesRight: boolean) {
  return picture(96, 178, (brush) => {
    for (let down = 0; down < 178; down += 2) {
      const lean = Math.round(down * 0.22)
      const wide = SLIT.wide + Math.round(down * 0.1)
      const x = goesRight ? lean : 96 - lean - wide
      box(brush, '#FFFFFF', x, down, wide, 2)
    }
  })
}

/**
 * One of the four wheels the dome runs on, under the rail: 34 by 58. Broken, there is a pile of books where it was.
 * Mended, it turns: `look` is 0 to 3.
 */
export function paintWheel(look: string) {
  return picture(34, 60, (brush) => {
    shade(brush, 2, 55, 30, 5, 0.3)
    // The bracket that holds it, bolted to the wall.
    outlined(brush, '#33456E', 4, 38, 26, 20)
    box(brush, '#4F6FA8', 5, 39, 24, 2)
    for (const cheek of [3, 26]) {
      outlined(brush, '#33456E', cheek, 14, 5, 34)
      box(brush, '#8FA9D8', cheek + 1, 15, 1, 32)
    }
    if (look === 'broken') {
      books(brush)
      return
    }
    roundThing(brush, YELLOW, 5, 4, 24, 24)
    roundThing(brush, '#C98622', 11, 10, 12, 12)
    spokes(brush, 17, 16, Number(look))
    box(brush, '#FFE9A8', 9, 7, 5, 1)
    outlined(brush, '#8FA9D8', 14, 13, 6, 6)
  })
}

function spokes(brush: Brush, x: number, y: number, frame: number) {
  for (let spoke = 0; spoke < 5; spoke++) {
    const turn = (spoke + frame / 4) / 5 * Math.PI * 2
    line(brush, '#FFE08A', x + Math.round(Math.cos(turn) * 4), y + Math.round(Math.sin(turn) * 4), x + Math.round(Math.cos(turn) * 9), y + Math.round(Math.sin(turn) * 9), 2)
  }
}

/** A dome weighs four tons. These are the ones she had finished. */
function books(brush: Brush) {
  const pile = [['#B23F3A', 0, 20], ['#4F6FD0', 2, 17], [YELLOW, 1, 19], ['#2B8C7E', 3, 16], [CORAL, 0, 18], ['#7A5F8E', 2, 17]] as const
  pile.forEach(([colour, across, wide], book) => {
    outlined(brush, colour, 7 + across, 33 - book * 5, wide, 6)
    box(brush, '#FFF8EA', 9 + across, 35 - book * 5, wide - 5, 2)
  })
}

const BRASS = { light: '#FFE08A', main: '#E9B13F', shade: '#C1902E' }
const STEEL = { light: '#F0EAFA', main: '#BFB6D8', shade: '#8B83B0' }
const BIG = { wide: 118, tall: 176, foot: 164 }

/** Enormous, 118 by 176. It leans `right` until the dome comes round, and then `left`. You look in at the left. */
export function paintBigTelescope(leans: 'left' | 'right') {
  return picture(BIG.wide, BIG.tall, (brush) => {
    const middle = BIG.wide / 2
    pillar(brush, middle)
    for (let along = 0; along < 146; along++)
      slice(brush, middle, along, leans === 'right' ? 1 : -1)
    eyepiece(brush, middle)
    // The big gear it tips on.
    roundThing(brush, '#33456E', middle - 13, 92, 26, 26)
    roundThing(brush, BRASS.main, middle - 9, 96, 18, 18)
    box(brush, BRASS.light, middle - 5, 98, 6, 1)
    outlined(brush, STEEL.main, middle - 3, 102, 6, 6)
  })
}

function pillar(brush: Brush, middle: number) {
  outlined(brush, '#33456E', middle - 20, BIG.foot - 8, 40, 10)
  box(brush, '#4F6FA8', middle - 19, BIG.foot - 7, 38, 2)
  outlined(brush, '#33456E', middle - 9, 112, 18, 46)
  box(brush, '#8FA9D8', middle - 7, 113, 2, 43)
  box(brush, '#4F6FA8', middle - 5, 113, 5, 43)
  outlined(brush, '#33456E', middle - 13, 126, 26, 6)
  box(brush, '#8FA9D8', middle - 12, 127, 24, 1)
}

/** One row of the tube, from the bottom up. It gets fatter twice on the way. */
function slice(brush: Brush, middle: number, along: number, way: number) {
  const y = 146 - along
  const wide = along < 22 ? 14 : along < 76 ? 22 : along < 136 ? 28 : 34
  const x = Math.round(middle + way * (along - 44) * 0.34 - wide / 2)
  const isBand = along < 4 || (along > 19 && along < 25) || (along > 72 && along < 79) || along > 130
  const { light, main, shade: dark } = isBand ? STEEL : BRASS
  box(brush, PLUM, x - 1, y, wide + 2, 1)
  if (along === 0 || along === 145)
    return
  box(brush, main, x, y, wide, 1)
  box(brush, light, x + 2, y, Math.round(wide * 0.2), 1)
  box(brush, dark, x + Math.round(wide * 0.7), y, Math.ceil(wide * 0.3), 1)
}

/** At the height of an eye, on the side where she stands, with a red knob for the rings of Saturn. */
function eyepiece(brush: Brush, middle: number) {
  outlined(brush, STEEL.main, middle - 32, 130, 28, 7)
  box(brush, STEEL.light, middle - 31, 131, 26, 1)
  outlined(brush, '#33456E', middle - 38, 128, 8, 11)
  box(brush, '#4F6FA8', middle - 37, 129, 6, 2)
  roundThing(brush, CORAL, middle - 21, 134, 9, 8)
  box(brush, '#F78E7C', middle - 19, 135, 3, 1)
}
