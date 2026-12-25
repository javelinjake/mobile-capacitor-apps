import { writeMiddle } from '../kit/letters'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'
import { piledBooks, standingBooks } from './bits'

/** What the side quests leave along the high street. */

/** Twenty books in a wet box, 24 by 22. SWA?: the rain has had the P. */
export function paintBoxOfBooks() {
  return picture(24, 22, (brush) => {
    oval(brush, 'rgba(60, 90, 140, 0.35)', 0, 17, 24, 5)
    piledBooks(brush, 3, 12, 3, 1)
    standingBooks(brush, 12, 12, 3, 2)
    outlined(brush, '#C99257', 1, 9, 21, 11)
    box(brush, '#8A5A3C', 2, 15, 19, 4)
    box(brush, '#E2B07A', 2, 10, 19, 1)
    writeMiddle(brush, 'Swa', 1, 12, 21, PLUM)
  })
}

/** By the post office, 34 by 34, with a bit of a roof. Until the brackets are on, it is a plank and a lot of hope. */
export function paintSwapShelf(isUp: boolean) {
  return picture(34, 34, (brush) => {
    shade(brush, 1, 31, 32, 3)
    if (!isUp) {
      piledBooks(brush, 4, 26, 4)
      piledBooks(brush, 18, 26, 3, 2)
      outlined(brush, '#D6995E', 0, 26, 34, 6)
      box(brush, '#E9B479', 1, 27, 32, 1)
      return
    }
    for (const post of [2, 28])
      outlined(brush, '#A2683A', post, 8, 4, 25)
    outlined(brush, '#4F6FD0', 0, 2, 34, 9)
    box(brush, '#8FA3E8', 1, 3, 32, 1)
    writeMiddle(brush, 'Swap', 0, 4, 34, CREAM)
    // Every one of them turned to face out.
    for (const [index, colour] of ['#F2B53A', '#E8604E', '#48BDAA'].entries()) {
      outlined(brush, colour, 6 + index * 8, 13, 7, 9)
      box(brush, CREAM, 8 + index * 8, 15, 3, 2)
    }
    for (const plank of [22, 30])
      outlined(brush, '#D6995E', 1, plank, 32, 3)
    standingBooks(brush, 6, 30, 5, 3)
    for (const [x, way] of [[6, 1], [27, -1]] as const) {
      for (let step = 0; step < 4; step++)
        box(brush, TEAL, way === 1 ? x : x - 3 + step, 24 + step, 4 - step, 1)
    }
  })
}

/** Up the lane, 26 by 40: one post, one shelf, one thriller, and what somebody left for it. */
export function paintLaneShelf(isUp: boolean) {
  return picture(26, 40, (brush) => {
    shade(brush, 5, 37, 16, 3)
    if (!isUp) {
      piledBooks(brush, 6, 31, 4, 1)
      outlined(brush, '#D6995E', 1, 31, 24, 6)
      box(brush, '#E9B479', 2, 32, 22, 1)
      return
    }
    outlined(brush, '#A2683A', 11, 10, 5, 29)
    outlined(brush, '#2F8A57', 1, 3, 24, 8)
    box(brush, '#7FD48E', 2, 4, 22, 1)
    writeMiddle(brush, 'Swap', 1, 5, 24, CREAM)
    outlined(brush, '#D6995E', 0, 24, 26, 4)
    standingBooks(brush, 2, 24, 3, 4)
    // A courgette. It was a fair swap.
    outlined(brush, '#2F8A57', 13, 19, 12, 5)
    box(brush, '#7FD48E', 14, 20, 9, 1)
    box(brush, YELLOW, 23, 20, 2, 3)
    for (const [x, way] of [[5, 1], [21, -1]] as const) {
      for (let step = 0; step < 4; step++)
        box(brush, TEAL, way === 1 ? x + step : x - 3, 28 + step, 4 - step, 1)
    }
  })
}

/** The lamp at the last stop, 24 by 60. With no shade it lights up the sky, and a moth. With one, the light goes over the bench or along the path. */
export function paintStopLamp(look: 'broken' | 'bench' | 'path', frame = 0) {
  return picture(24, 60, (brush) => {
    shade(brush, 5, 57, 12, 3)
    outlined(brush, '#33456E', 6, 54, 9, 5)
    outlined(brush, '#33456E', 8, 14, 5, 42)
    box(brush, '#4F6FA8', 9, 15, 1, 39)
    roundThing(brush, '#FFF3B0', 6, 6, 9, 9)
    if (look === 'broken') {
      const [x, y] = [[1, 3], [17, 5], [18, 11], [2, 12]][frame % 4] as [number, number]
      box(brush, PLUM, x, y, 5, 2)
      box(brush, '#E6D9B8', x + 1, y - 1, 1, 2)
      box(brush, '#E6D9B8', x + 3, y - 1, 1, 2)
      return
    }
    if (look === 'bench') {
      // A bell, straight down.
      outlined(brush, TEAL, 6, 2, 9, 5)
      outlined(brush, TEAL, 2, 6, 17, 6)
      box(brush, '#48BDAA', 3, 7, 14, 1)
      box(brush, '#FFF3B0', 5, 11, 11, 3)
      return
    }
    // A hood, with its back to the road and its mouth to the path.
    outlined(brush, TEAL, 3, 2, 14, 6)
    outlined(brush, TEAL, 11, 5, 13, 7)
    box(brush, '#48BDAA', 4, 3, 12, 1)
    box(brush, '#FFF3B0', 14, 10, 9, 3)
  })
}

/** The lamp after dark, the same size: all round, or only out of the bottom of its shade. */
export function paintStopLampLit(look: 'broken' | 'bench' | 'path') {
  return picture(24, 60, (brush) => {
    if (look === 'broken') {
      oval(brush, 'rgba(255, 243, 176, 0.25)', 0, 0, 21, 21)
      oval(brush, '#FFF9D8', 7, 7, 7, 7)
      return
    }
    const [x, y, wide] = look === 'bench' ? [5, 11, 11] : [14, 10, 9]
    box(brush, '#FFF9D8', x, y, wide, 3)
    box(brush, 'rgba(255, 243, 176, 0.35)', x - 1, y + 3, wide + 2, 4)
  })
}

/** Beside it, 34 by 26, with a cushion, a book, and half a scarf still on its needles. */
export function paintLitBench() {
  return picture(34, 26, (brush) => {
    shade(brush, 2, 23, 30, 3)
    for (const leg of [3, 27])
      outlined(brush, '#33456E', leg, 14, 4, 11)
    for (const slat of [2, 6])
      outlined(brush, '#D6995E', 0, slat, 34, 5)
    outlined(brush, '#D6995E', 0, 13, 34, 5)
    box(brush, '#E9B479', 1, 14, 32, 1)
    outlined(brush, CORAL, 2, 6, 10, 9)
    box(brush, '#F78E7C', 3, 7, 8, 2)
    outlined(brush, '#4F6FD0', 14, 10, 7, 5)
    box(brush, CREAM, 15, 11, 5, 1)
    outlined(brush, YELLOW, 23, 11, 8, 11)
    for (const stripe of [14, 18])
      box(brush, TEAL, 24, stripe, 6, 2)
    line(brush, PLUM, 22, 12, 32, 8)
    line(brush, PLUM, 22, 8, 32, 12)
  })
}

/** What the light does after dark: a round pool under the bench, or a long strip to the corner. Laid on the ground. */
export function paintStopLight(look: 'bench' | 'path') {
  const [wide, tall] = look === 'bench' ? [76, 30] : [136, 18]
  return picture(wide, tall, (brush) => {
    if (look === 'bench') {
      for (const [inset, alpha] of [[0, 0.22], [8, 0.22], [18, 0.24]] as const)
        oval(brush, `rgba(255, 233, 150, ${alpha})`, inset, Math.round(inset * 0.4), wide - inset * 2, tall - Math.round(inset * 0.8))
      return
    }
    for (let across = 0; across < wide; across += 2) {
      const spread = Math.min(1, 0.45 + across / 90)
      const deep = Math.round(tall * spread)
      box(brush, `rgba(255, 233, 150, ${0.6 * (1 - across / wide * 0.55)})`, across, Math.floor((tall - deep) / 2), 2, deep)
    }
  })
}

/** THE FAST ONE, 34 by 36, leaning on the wall. With its two new runners on it stands on the pavement, ready. */
export function paintSledge(look: 'broken' | 'fast' | 'steers') {
  return picture(34, 36, (brush) => {
    if (look === 'broken') {
      shade(brush, 6, 33, 22, 3)
      outlined(brush, '#A2683A', 11, 2, 13, 32)
      for (const slat of [6, 14, 22])
        box(brush, '#6E4530', 12, slat, 11, 1)
      outlined(brush, CORAL, 12, 9, 11, 8)
      outlined(brush, '#98A1B3', 23, 0, 4, 35)
      box(brush, YELLOW, 13, 26, 9, 2)
      return
    }
    // The wall behind has the records on it, or where it has been so far.
    outlined(brush, CREAM, 13, 0, 11, 14)
    for (const row of [3, 6, 9])
      box(brush, row === 3 ? CORAL : '#8B83B0', 15, row, row === 9 ? 4 : 7, 1)
    shade(brush, 1, 33, 31, 3)
    const isBent = look === 'steers'
    outlined(brush, CORAL, 5, 30, 27, 4)
    outlined(brush, CORAL, isBent ? 0 : 1, isBent ? 20 : 25, 6, isBent ? 8 : 7)
    if (isBent)
      outlined(brush, CORAL, 3, 26, 5, 7)
    for (const post of [9, 24])
      outlined(brush, '#6E4530', post, 25, 3, 6)
    outlined(brush, '#D6995E', 5, 21, 26, 6)
    box(brush, '#E9B479', 6, 22, 24, 1)
    outlined(brush, YELLOW, 13, 16, 13, 6)
    box(brush, '#FFE08A', 14, 17, 11, 1)
    if (isBent) {
      // Something to hold on to, and a bell.
      line(brush, PLUM, 8, 22, 4, 12, 2)
      outlined(brush, '#4F8FCB', 0, 10, 12, 4)
      return
    }
    // Go-faster stripes.
    for (const [x, y] of [[0, 17], [2, 20]] as const)
      box(brush, '#FFFFFF', x, y, 5, 1)
  })
}

/** Where the punched ones lie. */
const LEAVES = [[1, 32], [24, 31], [5, 27], [28, 26]] as const
const HOLES = {
  tram: ['.######.', '#.##.##.', '########', '.#....#.'],
  lighthouse: ['..##..', '.####.', '..##..', '.####.', '######'],
} as const

/** A brass stand by the tram stop, 34 by 38. Then the punch on its chain, what its hole is, and leaves for a yard round it. */
export function paintPunch(look: 'broken' | 'tram' | 'lighthouse') {
  return picture(34, 38, (brush) => {
    shade(brush, 8, 35, 16, 3)
    outlined(brush, '#C1902E', 9, 33, 13, 4)
    outlined(brush, '#E9B13F', 13, 12, 5, 22)
    box(brush, '#FFE08A', 14, 13, 1, 20)
    if (look === 'broken') {
      outlined(brush, '#C1902E', 9, 10, 13, 4)
      for (const link of [14, 17, 20])
        box(brush, '#6B748A', 20, link, 2, 2)
      return
    }
    outlined(brush, look === 'tram' ? '#2F8A57' : '#33456E', 5, 0, 21, 13)
    HOLES[look].forEach((row, down) => [...row].forEach((dot, across) => {
      if (dot === '#')
        box(brush, look === 'tram' ? CREAM : '#FFE9A8', 5 + Math.floor((21 - row.length * 2) / 2) + across * 2, 2 + down * 2 - (look === 'lighthouse' ? 1 : 0), 2, 2)
    }))
    for (const link of [13, 16, 19])
      box(brush, '#6B748A', 21, link, 2, 2)
    outlined(brush, '#C9CED8', 19, 21, 10, 4)
    outlined(brush, '#C9CED8', 21, 24, 9, 4)
    box(brush, CORAL, 27, 22, 4, 2)
    box(brush, CORAL, 27, 26, 3, 1)
    for (const [index, [x, y]] of LEAVES.entries()) {
      outlined(brush, ['#F2B53A', '#E8904E', '#7FD48E'][index % 3]!, x, y, 6, 4)
      box(brush, look === 'tram' ? CREAM : PLUM, x + 2, y + 1, 2, 1)
    }
  })
}

/** After dark, a very small light in every leaf. */
export function paintLeavesLit(frame: number) {
  return picture(34, 38, (brush) => {
    for (const [index, [x, y]] of LEAVES.entries()) {
      if ((frame + index) % 3 !== 0)
        continue
      box(brush, 'rgba(255, 233, 150, 0.5)', x, y - 1, 6, 6)
      box(brush, '#FFF9D8', x + 2, y + 1, 2, 1)
    }
  })
}
