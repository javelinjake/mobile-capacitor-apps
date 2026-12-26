import type { Brush } from '../paint'
import { line, oval, pick, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, stamp, YELLOW } from '../paint'

/** What September, October and November leave about. */

/** Two crates, one on the other, and one apple that got away: 34 by 26. */
export function paintAppleCrates() {
  return picture(38, 27, (brush) => {
    shade(brush, 0, 23, 36, 4)
    crate(brush, 0, 14, 28)
    crate(brush, 5, 3, 24)
    apple(brush, 31, 20, 0)
  })
}

function crate(brush: Brush, x: number, y: number, width: number) {
  for (let fruit = 0; fruit * 5 < width - 6; fruit++)
    apple(brush, x + 2 + fruit * 5, y - 3 + fruit % 2, fruit)
  outlined(brush, '#C99A5B', x, y, width, 11)
  box(brush, '#E0B87C', x + 1, y + 1, width - 2, 1)
  box(brush, PLUM, x + 1, y + 5, width - 2, 1)
  box(brush, '#A2784A', x + 1, y + 9, width - 2, 1)
  for (const post of [x + 1, x + width - 4])
    box(brush, '#A2784A', post, y + 1, 3, 9)
}

function apple(brush: Brush, x: number, y: number, which: number) {
  box(brush, PLUM, x, y - 1, 6, 6)
  box(brush, which % 3 === 1 ? '#A5CC4A' : CORAL, x + 1, y, 4, 4)
  box(brush, which % 3 === 1 ? '#D8EE94' : '#FF9A86', x + 1, y, 2, 1)
  box(brush, '#5B3426', x + 3, y - 2, 1, 2)
}

/** Under a big tree, and in every pocket: 30 by 12, flat on the ground. */
export function paintConkers() {
  return picture(30, 12, (brush) => {
    for (const [index, [x, y]] of ([[2, 2], [11, 0], [21, 3], [6, 7], [16, 7], [25, 8]] as const).entries()) {
      box(brush, 'rgba(32, 18, 58, 0.3)', x, y + 3, 5, 2)
      if (index % 3 === 1) {
        // Still in its case.
        box(brush, PLUM, x - 1, y - 1, 7, 5)
        box(brush, '#8FB04A', x, y, 5, 3)
        box(brush, '#7A3A1E', x + 1, y + 1, 3, 2)
      }
      else {
        box(brush, PLUM, x, y, 4, 4)
        box(brush, '#8A3F1C', x, y, 3, 3)
      }
      box(brush, '#F0C9A0', x + 1, y, 1, 1)
    }
  })
}

/** Where each thread is tied, going round from the top left. */
const TIED = [[1, 1], [9, 0], [17, 2], [16, 10], [13, 17], [5, 17], [0, 9]] as const

/** Between two things that were hoping to be left alone, 18 square, with the dew on it. For something dark: it hardly shows on white. */
export function paintWeb() {
  return picture(18, 18, (brush) => {
    const thread = 'rgba(255, 255, 255, 0.6)'
    for (const [x, y] of TIED)
      line(brush, thread, 9, 8, x, y)
    for (const share of [0.38, 0.7, 0.98]) {
      for (const [index, [fromX, fromY]] of TIED.entries()) {
        const [toX, toY] = TIED[(index + 1) % TIED.length]!
        line(brush, thread, Math.round(9 + (fromX - 9) * share), Math.round(8 + (fromY - 8) * share), Math.round(9 + (toX - 9) * share), Math.round(8 + (toY - 8) * share))
      }
    }
    for (const [x, y] of [[4, 3], [14, 5], [12, 14], [3, 11]] as const)
      box(brush, '#FFFFFF', x, y, 1, 1)
    box(brush, PLUM, 8, 9, 3, 3)
    box(brush, '#8A5A3C', 9, 10, 1, 1)
  })
}

const PUMPKIN = {
  big: ['.......GG.......', '......DGG.......', '...KKKKDDKKKK...', '.KKOYYoOOoOOOKK.', 'KOOYYOoOOoOOOooK', 'KOYYOOoOOoOOOOoK', 'KOYOOOoOOoOOOOoK', 'KOOOOOoOOoOOOooK', 'KoOOOOoOOoOOOooK', '.KoOOOoOOoOOooK.', '..KKKKKKKKKKKK..'],
  small: ['....G.....', '...DG.....', '..KKDKKK..', '.KOYoOoOK.', 'KOYOoOoOoK', 'KOOOoOoOoK', 'KoOOoOoOoK', '.KKKKKKKK.'],
}
const PUMPKIN_INK = { K: PLUM, O: '#EE8A34', o: '#C4603C', Y: '#FFC46B', G: '#7FA04A', D: '#4F7036' }

/** Three, as they were carried here: 38 by 20. */
export function paintPumpkins() {
  return picture(40, 22, (brush) => {
    shade(brush, 1, 18, 38, 4)
    stamp(brush, PUMPKIN.small, PUMPKIN_INK, 13, 1)
    stamp(brush, PUMPKIN.big, PUMPKIN_INK, 0, 8)
    stamp(brush, PUMPKIN.small, PUMPKIN_INK, 18, 11)
    stamp(brush, PUMPKIN.big, { ...PUMPKIN_INK, O: '#F2A64A', o: '#D9803A' }, 24, 8)
  })
}

/** One by itself, for a step or a ledge: 16 by 11. */
export function paintPumpkin() {
  return picture(16, 13, (brush) => {
    shade(brush, 1, 10, 15, 3)
    stamp(brush, PUMPKIN.big, PUMPKIN_INK)
  })
}

const HEAPS = {
  October: ['#C4622D', '#E09A3A', '#D9762E', '#9A4527', '#E8B84A'],
  November: ['#8A5A3C', '#A9703E', '#C08A48', '#6E4530', '#B5602E'],
}

/** Raked up, and about to be jumped in: 40 by 24, with the rake. */
export function paintLeafHeap(month: keyof typeof HEAPS) {
  return picture(44, 30, (brush) => {
    shade(brush, 0, 25, 42, 5)
    // The rake, left where somebody will find it.
    line(brush, PLUM, 30, 0, 37, 26, 3)
    line(brush, '#C99A5B', 31, 1, 38, 26)
    oval(brush, PLUM, 0, 9, 38, 34)
    oval(brush, '#7A4A2E', 1, 10, 36, 32)
    brush.clearRect(0, 28, 44, 2)
    for (let leaf = 0; leaf < 170; leaf++) {
      const across = scatter(leaf, 3, 861) * 2 - 1
      const top = 10 + 16 * (1 - Math.sqrt(1 - across * across))
      const y = Math.round(top + scatter(leaf, 5, 862) * (26 - top))
      box(brush, pick(HEAPS[month], leaf, 7, 863), Math.round(17 + across * 16), y, 3, 1)
      if (leaf % 3 === 0)
        box(brush, pick(HEAPS[month], leaf, 9, 864), Math.round(18 + across * 16), y - 1, 1, 1)
    }
    for (const [x, y] of [[36, 26], [40, 24], [1, 27]] as const)
      box(brush, HEAPS[month][1]!, x, y, 3, 1)
  })
}

/** Red with white spots. Look, and leave them alone: 20 by 14. */
export function paintToadstools() {
  return picture(22, 15, (brush) => {
    shade(brush, 1, 12, 20, 3, 0.2)
    for (const [x, y, wide] of [[1, 5, 9], [9, 0, 12]] as const) {
      outlined(brush, CREAM, x + Math.floor(wide / 2) - 2, y + 4, 5, 14 - y - 4)
      oval(brush, PLUM, x - 1, y, wide + 2, 12)
      oval(brush, CORAL, x, y + 1, wide, 10)
      brush.clearRect(x - 1, y + 6, wide + 2, 7)
      outlined(brush, CREAM, x + Math.floor(wide / 2) - 2, y + 5, 5, 14 - y - 5)
      box(brush, PLUM, x - 1, y + 5, wide + 2, 1)
      box(brush, '#FFFFFF', x + 2, y + 2, 2, 1)
      box(brush, '#FFFFFF', x + wide - 3, y + 3, 2, 1)
    }
  })
}

/** Everybody has brought something: a chair, a pallet, a door. It is bigger every day, 4 sizes, up to 58 by 52. */
export function paintBonfire(size: number) {
  const tall = [18, 30, 40, 48][size - 1]!
  return picture(62, 54, (brush) => {
    shade(brush, 2, 46, 58, 8)
    const reach = 14 + size * 4
    const woods = ['#8A5A3C', '#A9703E', '#C99A5B', '#6E4530', '#7FA6B8', '#B98F5A']
    for (let stick = 0; stick < 5 + size * 3; stick++) {
      const side = stick % 2 === 0 ? -1 : 1
      const from = Math.round(31 + side * reach * (0.35 + 0.65 * scatter(stick, 1, 865)))
      const to = Math.round(31 - side * 5 * scatter(stick, 2, 866))
      const top = Math.round(50 - tall * (0.55 + 0.45 * scatter(stick, 3, 867)))
      const wood = pick(woods, stick, 4, 868)
      line(brush, PLUM, from, 49, to, top - 1, 4)
      line(brush, wood, from + 1, 49, to + 1, top, 2)
      line(brush, 'rgba(255, 255, 255, 0.28)', from + 1, 49, to + 1, top)
    }
    if (size > 1)
      chair(brush, 6, 34)
    if (size > 2) {
      outlined(brush, '#5B8FA4', 42, 28, 11, 21)
      box(brush, '#7FB4C8', 43, 29, 9, 1)
      box(brush, PLUM, 44, 32, 7, 6)
      box(brush, '#4A7488', 45, 33, 5, 4)
      box(brush, YELLOW, 50, 40, 1, 2)
    }
  })
}

function chair(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x, y, 12, 9)
  box(brush, '#C4603C', x + 1, y + 1, 2, 14)
  box(brush, '#C4603C', x + 3, y + 1, 8, 2)
  box(brush, '#C4603C', x + 3, y + 5, 8, 1)
  box(brush, PLUM, x, y + 9, 15, 3)
  box(brush, '#E08055', x + 1, y + 10, 13, 1)
  for (const leg of [x, x + 12]) {
    box(brush, PLUM, leg, y + 12, 3, 5)
    box(brush, '#C4603C', leg + 1, y + 12, 1, 4)
  }
}

/** Enough to see out the winter, or that is the idea: 40 by 21. */
export function paintLogs() {
  return picture(42, 23, (brush) => {
    shade(brush, 0, 19, 42, 4)
    for (const [row, count] of [3, 4, 5].entries()) {
      for (let log = 0; log < count; log++) {
        const [x, y] = [8 - row * 4 + log * 8, 1 + row * 6]
        roundThing(brush, '#7A4A33', x, y, 9, 9)
        oval(brush, '#E0B87C', x + 2, y + 2, 5, 5)
        box(brush, '#B98F5A', x + 4, y + 4, 1, 1)
        box(brush, '#9C6242', x + 2, y + 1, 4, 1)
      }
    }
  })
}
