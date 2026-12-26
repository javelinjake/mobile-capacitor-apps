import type { Draw, Marks, Outline } from './shape'
import type { Bits } from './things'
import { writeMiddle } from '../kit/letters'
import { DEEP, GLINT, STUFF } from '../mat/carve'
import { box, PLUM } from '../paint'
import { BLUE, BRASS, CORAL, CREAMY, gear, IRON, marked, PINK, PLUMMY, RUBBER, screw, SCREW_DOWN, screwDown, screwHole, shiny, STEEL, TEAL, wire, YELLOW } from './bits'
import { along, corners, either, oval, part, rounded, solid, stacked, tilted } from './shape'

/** The cassette player, the joke box and the bee radio, and everything in them. */

/** Two wheels with teeth on the inside, as on every tape there ever was. */
function reels(brush: CanvasRenderingContext2D, y: number, ...middles: number[]) {
  for (const x of middles) {
    box(brush, PLUM, x - 5, y - 4, 10, 8)
    box(brush, PLUM, x - 4, y - 5, 8, 10)
    box(brush, CREAMY[1], x - 4, y - 4, 8, 8)
    box(brush, PLUM, x - 2, y - 3, 4, 6)
    box(brush, PLUM, x - 3, y - 2, 6, 4)
    box(brush, CREAMY[1], x - 1, y - 3, 2, 1)
    box(brush, CREAMY[1], x - 1, y + 2, 2, 1)
  }
}

export const cassettePlayer: Bits = {
  base: solid(rounded(7), BLUE, (brush) => {
    box(brush, PLUM, 13, 7, 74, 48)
    box(brush, BLUE[3], 14, 8, 72, 46)
    // Play, stop, and the two for finding your place, which nobody ever has.
    for (const [index, colour] of [YELLOW, STEEL, STEEL].entries()) {
      const x = 10 + index * 19
      box(brush, PLUM, x, 60, 18, 14)
      box(brush, colour[1], x + 1, 61, 16, 12)
      box(brush, colour[0], x + 1, 61, 16, 2)
      box(brush, colour[2], x + 1, 71, 16, 2)
      if (index === 0) {
        for (let step = 0; step < 4; step++)
          box(brush, PLUM, x + 7 + step, 64 + step, 1, 7 - step * 2)
      }
      else {
        box(brush, PLUM, x + 6, 64, index === 1 ? 6 : 2, 6)
        if (index === 2)
          box(brush, PLUM, x + 10, 64, 2, 6)
      }
    }
    box(brush, DEEP, 70, 61, 18, 12)
    for (const [x, y] of [[36, 26], [64, 26]] as const)
      screwHole(x, y)(brush, 100, 80)
  }),
  pieces: {
    'eject': solid(rounded(2), CORAL, (brush, width) => {
      for (let step = 0; step < 4; step++)
        box(brush, CREAMY[1], width / 2 - 1 - step, 3 + step, 2 + step * 2, 1)
      box(brush, CREAMY[1], width / 2 - 4, 8, 8, 2)
    }),
    'door': solid(rounded(4), BLUE, marked(shiny, (brush, width, height) => {
      box(brush, PLUM, 9, 8, width - 18, 17)
      box(brush, '#5B4636', 10, 9, width - 20, 15)
      reels(brush, 16, width / 2 - 13, width / 2 + 13)
      box(brush, STUFF.glass[1], 11, 9, 9, 1)
      box(brush, STUFF.glass[1], 11, 10, 6, 1)
      writeMiddle(brush, 'Stereo', 0, height - 9, width, BLUE[0])
    })),
    'tape': solid(rounded(3), CREAMY, (brush, width) => {
      box(brush, CORAL[1], 3, 3, width - 6, 10)
      writeMiddle(brush, 'for driving', 0, 5, width, CREAMY[0])
      box(brush, PLUM, 8, 14, width - 16, 12)
      box(brush, '#5B4636', 9, 15, width - 18, 10)
      reels(brush, 20, width / 2 - 10, width / 2 + 10)
    }),
    'screw-left': screw(),
    'screw-right': screw(),
    'deck': solid(rounded(3), STEEL, (brush, width, height) => {
      screwHole(24, 20)(brush, width, height)
      screwHole(52, 20)(brush, width, height)
      for (const x of [24, 52]) {
        box(brush, PLUM, x - 5, 31, 10, 10)
        box(brush, CREAMY[1], x - 4, 32, 8, 8)
        box(brush, PLUM, x - 1, 32, 2, 8)
        box(brush, PLUM, x - 4, 35, 8, 2)
      }
      box(brush, STEEL[2], 6, 6, 8, 2)
      box(brush, STEEL[2], width - 14, 6, 8, 2)
      box(brush, BRASS[1], width / 2 - 4, height - 9, 8, 5)
      box(brush, BRASS[3], width / 2 - 1, height - 9, 2, 5)
    }),
    'belt': wire(RUBBER, 4, [0.14, 0.95], [0, 0.55], [0.12, 0.08], [0.5, 0], [0.88, 0.08], [1, 0.5], [0.86, 0.92], [0.5, 1], [0.14, 0.95]),
  },
  laid: { 'screw-left': SCREW_DOWN, 'screw-right': SCREW_DOWN },
  failed: { draw: gear(9, CREAMY, 0.16), at: 0.8, goes: 'right' },
}

function lid(stuff: typeof CORAL, words: string): Draw {
  return solid(rounded(3), stuff, marked(shiny, (brush, width, height) => {
    for (const [x, y] of [[4, height - 9], [width - 9, 4], [width - 9, height - 9]] as const) {
      box(brush, BRASS[2], x, y, 5, 5)
      box(brush, BRASS[0], x, y, 4, 1)
      box(brush, BRASS[1], x, y + 1, 4, 3)
    }
    writeMiddle(brush, words, 0, Math.round(height / 2) - 2, width, stuff[3])
  }))
}

const PAPER = [CORAL[1], YELLOW[1], TEAL[1]]

export const jokeBox: Bits = {
  base: solid(rounded(5), PLUMMY, (brush) => {
    box(brush, PLUM, 7, 7, 82, 62)
    box(brush, PLUMMY[3], 8, 8, 80, 60)
    // The boxes in the box, with their lids off.
    box(brush, PLUM, 17, 13, 62, 50)
    box(brush, TEAL[2], 18, 14, 60, 48)
    box(brush, TEAL[3], 21, 17, 54, 42)
    box(brush, PLUM, 26, 20, 44, 36)
    box(brush, YELLOW[2], 27, 21, 42, 34)
    box(brush, YELLOW[3], 30, 24, 36, 28)
    box(brush, BRASS[2], 89, 34, 9, 8)
    box(brush, DEEP, 91, 36, 5, 4)
  }),
  pieces: {
    'catch': solid(either(part(rounded(2), 0, 0, 1, 0.62), part(rounded(2), 0.26, 0.4, 0.74, 1)), BRASS, (brush, width) => {
      box(brush, DEEP, width / 2 - 1, 3, 2, 4)
    }),
    'handle': stacked(solid(either(part(rounded(1), 0, 0.1, 0.5, 0.4), part(rounded(2), 0.34, 0, 0.72, 0.9)), STEEL), solid(part(oval, 0.22, 0.46, 0.94, 1), YELLOW)),
    'lid-big': lid(CORAL, 'Ha ha ha'),
    'lid-middle': lid(TEAL, 'Ha ha'),
    'lid-small': lid(YELLOW, 'Ha'),
    'snake': solid(either(along(7, [0.02, 0.96], [0.14, 0.12], [0.32, 0.92], [0.5, 0.08], [0.66, 0.86], [0.84, 0.3]), part(oval, 0.68, 0.06, 1, 0.5)), TEAL, (brush, width, height) => {
      for (let x = 0; x < width * 0.7; x += 3)
        box(brush, PAPER[x / 3 % PAPER.length]!, x, 0, 2, height)
      box(brush, PLUM, width - 6, 5, 2, 2)
      box(brush, GLINT, width - 6, 5, 1, 1)
    }),
  },
  failed: {
    // A drum with pins on it, like a musical box, only for jokes.
    draw: solid(either(part(rounded(3), 0.06, 0, 0.94, 1), part(rounded(0), 0, 0.36, 1, 0.64)), BRASS, (brush, width, height) => {
      for (let row = 1; row < 6; row++) {
        for (let column = 1; column < 8; column++) {
          if ((row * 3 + column * 5) % 4 < 2)
            box(brush, BRASS[3], width * (0.08 + column * 0.105), height * row / 6, Math.max(1, width / 32), Math.max(1, height / 22))
        }
      }
    }),
    at: 0.66,
    goes: 'right',
  },
}

const STRIPE = '#3A2B2A'
const FUZZ = ['#FFE08A', '#F2B53A', '#C98622', '#8A661A'] as const

/** Dark bands across a round back, bending as they go round it. */
function stripes(...at: number[]): Marks {
  return (brush, width, height) => {
    for (const left of at) {
      for (let y = 0; y < height; y++)
        box(brush, STRIPE, left * width + Math.round(4 * (1 - ((y / height) * 2 - 1) ** 2)), y, 8, 1)
    }
  }
}

const WING = ['#FFFFFF', '#DFF1F8', '#B4D6E6', '#86AFC6'] as const
const VEIN = '#8FBDD3'

/** Two of them a side, a big one and a small one behind it, with veins running out from where they join on. */
function wing(isBottom: boolean): Draw {
  const up = isBottom ? 1 : -1
  const [small, big] = [tilted(0.95, 0.46, up * 0.21), tilted(1.32, 0.62, up * 0.095)]
  const from = (one: number) => isBottom ? 1 - one : one
  const placed = (outline: Outline, left: number, top: number, right: number, bottom: number) =>
    part(outline, left, Math.min(from(top), from(bottom)), right, Math.max(from(top), from(bottom)))
  return stacked(
    solid(placed(small, 0, 0.1, 0.6, 1), WING),
    solid(placed(big, 0.1, 0, 1, 0.96), WING, (brush, width, height) => {
      for (const [across, down] of [[0.9, 0.24], [0.86, 0.46], [0.62, 0.12]] as const) {
        for (let step = 0.2; step < 0.8; step += 0.5 / width)
          box(brush, VEIN, width * (0.24 + (across - 0.24) * step), height * from(0.84 + (down - 0.84) * step), 1, 1)
      }
    }),
  )
}

const RED_SCREW_DOWN = { ...SCREW_DOWN, draw: screwDown(CORAL) }

export const beeRadio: Bits = {
  base: solid(either(part(oval, 0.06, 0.13, 0.94, 0.87), along(4, [0.1, 0.4], [0.02, 0.26], [0, 0.1]), along(4, [0.1, 0.6], [0.02, 0.74], [0, 0.9]), part(oval, 0, 0.06, 0.05, 0.14), part(corners([0, 0], [1, 0.5], [0, 1]), 0.9, 0.42, 1, 0.58)), FUZZ, (brush) => {
    for (let y = 16; y < 65; y++) {
      const lean = (y + 0.5 - 40) / 24.5
      const from = Math.round(39 * Math.sqrt(1 - lean * lean))
      box(brush, PLUM, 50 - from - 1, y, from * 2 + 2, 1)
      box(brush, y < 19 ? PLUM : '#6B4A1E', 50 - from, y, from * 2, 1)
    }
    // Honey, on nearly everything.
    for (const [x, y, high] of [[24, 20, 10], [31, 18, 6], [60, 17, 14], [66, 19, 7], [46, 56, 5], [74, 50, 8]] as const) {
      box(brush, FUZZ[2], x, y, 5, high)
      box(brush, FUZZ[1], x, y, 3, high - 1)
      box(brush, FUZZ[0], x + 1, y + 1, 1, high - 3)
    }
    screwHole(23, 37)(brush, 100, 80)
    screwHole(73, 37)(brush, 100, 80)
  }),
  pieces: {
    'bee': solid(either(part(oval, 0.06, 0.34, 0.94, 1), part(oval, 0.3, 0, 0.62, 0.6), part(oval, 0.52, 0.04, 0.84, 0.6)), FUZZ, (brush, _width, height) => {
      box(brush, '#EAF6FB', 5, 1, 4, 5)
      box(brush, '#EAF6FB', 9, 2, 4, 4)
      for (const x of [6, 10])
        box(brush, STRIPE, x, 6, 2, height)
      box(brush, PLUM, 3, 8, 1, 1)
    }),
    'screw-left': screw(CORAL),
    'screw-right': screw(CORAL),
    'wing-top': wing(false),
    'wing-bottom': wing(true),
    'back': solid(oval, FUZZ, marked(stripes(0.3, 0.5, 0.68, 0.84), (brush, width, height) => {
      // Its face, which has always been pleased to see you.
      box(brush, PLUM, 7, 18, 4, 5)
      box(brush, PLUM, 7, 33, 4, 5)
      box(brush, GLINT, 8, 19, 1, 2)
      box(brush, GLINT, 8, 34, 1, 2)
      box(brush, PLUM, 4, 26, 1, 5)
      box(brush, PLUM, 5, 25, 1, 1)
      box(brush, PLUM, 5, 31, 1, 1)
      screwHole(15, 25)(brush, width, height)
      screwHole(65, 25)(brush, width, height)
    }, shiny)),
    'dial': gear(18, CREAMY, 0.1),
    'speaker': solid(oval, IRON, (brush, width, height) => {
      const [middle, across] = [height / 2, width / 2]
      for (const [reach, colour] of [[13, PLUM], [12, IRON[3]], [7, PLUM], [6, IRON[1]]] as const) {
        for (let row = -reach; row < reach; row++) {
          const from = Math.round(Math.sqrt(reach ** 2 - (row + 0.5) ** 2))
          box(brush, colour, across - from, middle + row, from * 2, 1)
        }
      }
      box(brush, IRON[0], across - 3, middle - 4, 4, 2)
    }),
  },
  laid: { 'screw-left': RED_SCREW_DOWN, 'screw-right': RED_SCREW_DOWN },
  failed: {
    draw: solid(either(part(rounded(3), 0, 0.2, 0.36, 0.8), part(rounded(1), 0.28, 0.36, 1, 0.64)), PINK, (brush, width, height) => {
      box(brush, PLUM, width * 0.1, height * 0.42, width * 0.14, height * 0.18)
      for (const x of [0.5, 0.66, 0.82])
        box(brush, PINK[2], width * x, height * 0.4, 1, height * 0.2)
    }),
    at: 0.52,
    goes: 'right',
  },
}
