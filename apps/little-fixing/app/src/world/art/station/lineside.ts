import type { Brush } from '../paint'
import { SNOW, snowNow } from '../kit/months'
import { oval, roundThing, within } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade } from '../paint'

/** What is on the line and beside it. */

/** Three shallow steps up on to the platform from the side, 12 wide. `up` is the way they climb. */
export function sideSteps(brush: Brush, x: number, y: number, height: number, up: 'left' | 'right') {
  for (let step = 0; step < 3; step++) {
    const left = up === 'right' ? x + step * 4 : x + 8 - step * 4
    box(brush, ['#B9ADA0', '#C6BAAD', '#DAD1C6'][step]!, left, y, 4, height)
    box(brush, '#9C8F80', up === 'right' ? left : left + 3, y, 1, height)
  }
}

const RUST = { rail: '#B9714F', side: '#6E3F31' }

/** The siding: out of the big door, round a bend and away to the right, and nothing has been along it since. */
export function oldRails(brush: Brush, x: number, y: number, end: number) {
  const bend = 60
  for (const rail of [x, x + 11]) {
    box(brush, RUST.rail, rail, y, 1, 24)
    box(brush, RUST.side, rail + 1, y, 2, 24)
  }
  for (const [colour, shift] of [[RUST.side, 1], [RUST.rail, 0]] as const) {
    for (const reach of [bend, bend - 11]) {
      for (let step = 0; step <= 200; step++) {
        const angle = step / 200 * Math.PI / 2
        box(brush, colour, x + bend - Math.round(reach * Math.cos(angle)) + shift, y + 23 + Math.round(reach * Math.sin(angle)) + shift, 1 + shift, 1 + shift)
      }
      box(brush, colour, x + bend, y + 23 + reach + shift, end - x - bend, 1 + shift)
    }
  }
}

/** The end of the line, side on: a sprung beam on a slanting frame, 22 wide, with a red lamp nobody lights. */
export function buffers(brush: Brush, x: number, feet: number) {
  shade(brush, x - 2, feet - 4, 30, 6, 0.3)
  for (let step = 0; step < 18; step++)
    box(brush, step % 6 === 0 ? '#8A4A39' : '#7A4A33', x + 1 + Math.floor(step * 0.7), feet - 4 - step, 5, 2)
  outlined(brush, '#7A4A33', x + 13, feet - 27, 6, 26)
  box(brush, '#9C6242', x + 14, feet - 26, 1, 24)
  // A flat top the size of a cat.
  outlined(brush, '#B23F3A', x - 1, feet - 30, 22, 6)
  box(brush, CORAL, x, feet - 29, 20, 1)
  for (const stripe of [3, 11])
    box(brush, CREAM, x + stripe, feet - 29, 4, 4)
  outlined(brush, '#C9CED8', x + 18, feet - 22, 6, 5)
  outlined(brush, '#C9CED8', x + 23, feet - 24, 4, 9)
}

const LETTERS = ['#.# ### #.. #.. .##.', '#.# #.. #.. #.. #..#', '### ##. #.. #.. #..#', '#.# #.. #.. #.. #..#', '#.# ### ### ### .##.']

/** HELLO in whitewashed stones, 80 by 20, on the grass where a train would see it. In snow somebody has swept round them. */
export function hello(brush: Brush, x: number, y: number) {
  const isSwept = snowNow() === 2
  LETTERS.forEach((row, down) => [...row].forEach((letter, across) => {
    if (letter !== '#')
      return
    const [left, top] = [x + across * 4, y + down * 4]
    box(brush, isSwept ? SNOW.dark : '#4F9A4A', left, top + 4, isSwept ? 5 : 4, 1)
    if (isSwept)
      box(brush, SNOW.dark, left + 4, top, 1, 4)
    box(brush, isSwept ? '#8C93B4' : '#D8C9AC', left, top, 4, 4)
    box(brush, scatter(across, down, 311) < 0.3 ? '#FFF3DC' : '#FFFFFF', left, top, 3 + (across + down) % 2, 3)
  }))
}

/** What twenty-two years does to a railway: rust along the rails, grass between them, and daisies. Laid over the shiny one. */
export function paintRust(width: number) {
  return picture(width, 30, (brush) => {
    for (const rail of [8, 20]) {
      box(brush, '#A8623F', 0, rail, width, 2)
      box(brush, '#6E3F31', 0, rail + 2, width, 1)
      for (let x = 0; x < width; x += 9)
        box(brush, '#CF8B68', x + Math.floor(scatter(x, rail, 313) * 8), rail, 3, 1)
    }
    for (let clump = 0; clump < width / 11; clump++) {
      const x = Math.floor(clump * 11 + scatter(clump, 1, 317) * 9)
      const y = 4 + Math.floor(scatter(clump, 2, 317) * 20)
      const wide = 5 + Math.floor(scatter(clump, 3, 317) * 7)
      oval(brush, '#4F9A4A', x, y + 1, wide, 5)
      oval(brush, '#6DB85C', x, y, wide, 4)
      for (const blade of [1, 3])
        box(brush, '#93D67D', x + blade, y - 2, 1, 3)
      if (scatter(clump, 4, 317) < 0.62)
        daisy(brush, x + 2 + Math.floor(scatter(clump, 5, 317) * wide * 0.6), y - 3)
    }
  })
}

function daisy(brush: Brush, x: number, y: number) {
  box(brush, '#FFFFFF', x, y + 1, 3, 1)
  box(brush, '#FFFFFF', x + 1, y, 1, 3)
  box(brush, '#FFD877', x + 1, y + 1, 1, 1)
  box(brush, '#4F9A4A', x + 1, y + 3, 1, 2)
}

/** One bee, 6 by 5, two frames. */
export function paintBee(frame: number) {
  return picture(6, 5, (brush) => {
    box(brush, '#EAF8FA', frame === 0 ? 2 : 1, 0, 2, 2)
    box(brush, PLUM, 1, 2, 4, 2)
    box(brush, '#F2B53A', 2, 2, 1, 2)
    box(brush, '#F2B53A', 4, 2, 1, 2)
  })
}

export const BRIDGE = { width: 58, height: 156 }

/** The footbridge from above, 46 across its rails and a shadow at the right: up from the yard, over the line, and down to the grass. */
export function paintBridge() {
  return picture(BRIDGE.width, BRIDGE.height, (brush) => {
    box(brush, 'rgba(32, 18, 58, 0.3)', 44, 34, 12, 84)
    // Boards.
    box(brush, PLUM, 5, 12, 36, 106)
    for (let board = 12; board < 114; board += 6) {
      box(brush, scatter(board, 3, 331) < 0.3 ? '#B98F5A' : '#A9805C', 6, board, 34, 5)
      box(brush, '#C99A5B', 6, board, 34, 1)
      box(brush, '#6A4A36', 9, board + 2, 1, 1)
      box(brush, '#6A4A36', 36, board + 2, 1, 1)
    }
    // Down to the yard, away from you, so only the edges of the steps show.
    for (const [index, y] of [0, 4, 8].entries())
      box(brush, ['#7E5A40', '#8A6B4A', '#9B7350'][index]!, 6, y, 34, 4)
    // Down towards you.
    outlined(brush, '#2B8C7E', 4, 113, 38, 7)
    box(brush, '#48BDAA', 5, 114, 36, 1)
    for (let step = 0; step < 4; step++) {
      const y = 119 + step * 8
      box(brush, '#C99A5B', 6, y, 34, 5)
      box(brush, '#E3B878', 6, y, 34, 1)
      box(brush, '#6E4530', 6, y + 5, 34, 3)
    }
    shade(brush, 6, 150, 34, 4)
    for (const side of [0, 40])
      railing(brush, side)
  })
}

/** Green iron down one side, with a post each 22 or so and a ball on the end ones. */
function railing(brush: Brush, x: number) {
  box(brush, PLUM, x, 4, 6, 146)
  box(brush, '#2B8C7E', x + 1, 5, 4, 144)
  box(brush, '#48BDAA', x + 1, 5, 1, 144)
  for (let bar = 10; bar < 146; bar += 5)
    box(brush, '#1E6B62', x + 2, bar, 3, 2)
  for (const post of [3, 32, 60, 88, 113, 143]) {
    outlined(brush, '#2B8C7E', x - (x > 0 ? 0 : 0), post, 6, 9)
    box(brush, '#8FDFCC', x + 1, post + 1, 4, 2)
  }
}

/** A post with an arm: down for stop and up for go, 26 by 64, with a ladder up the back. */
export function paintSignal(isGo: boolean) {
  return picture(26, 66, (brush) => {
    shade(brush, 0, 62, 15, 4)
    for (let rung = 14; rung < 62; rung += 5)
      box(brush, '#8E8598', 9, rung, 4, 1)
    box(brush, '#6F677B', 13, 12, 1, 51)
    outlined(brush, '#FFF3DC', 4, 5, 6, 58)
    box(brush, '#D8C9AC', 8, 6, 1, 56)
    outlined(brush, '#33456E', 3, 56, 8, 8)
    box(brush, PLUM, 5, 1, 4, 4)
    box(brush, '#E9B13F', 6, 0, 2, 4)
    // The arm swings from the post. Each step along it is a slice.
    for (let along = 0; along < 18; along++) {
      const lift = isGo ? Math.round(along * 0.75) : 0
      const [x, y] = [8 + along, 15 - lift]
      box(brush, PLUM, x, y - 1, 1, 8)
      if (along < 17)
        box(brush, along > 11 && along < 15 ? CREAM : '#D8463C', x, y, 1, 6)
      if (along < 17)
        box(brush, along > 11 && along < 15 ? '#FFFFFF' : '#F0826E', x, y, 1, 1)
    }
    roundThing(brush, isGo ? '#5BE0A0' : '#D8463C', 0, 14, 8, 8)
  })
}

/** The signal's lamp after dark. */
export function paintSignalLit(isGo: boolean) {
  return picture(8, 8, brush => within(brush, 0, 0, 8, 8, () => {
    oval(brush, isGo ? '#5BE0A0' : '#FF8A76', 1, 1, 6, 6)
    box(brush, '#FFFFFF', 2, 2, 2, 2)
  }))
}
