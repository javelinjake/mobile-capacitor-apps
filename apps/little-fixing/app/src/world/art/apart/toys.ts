import type { Bits } from './things'
import { writeMiddle } from '../kit/letters'
import { DEEP, GLINT } from '../mat/carve'
import { box, PLUM } from '../paint'
import { BLUE, BRASS, CHESTNUT, coil, CORAL, CREAMY, crumbs, HONEY, IRON, marked, PINK, RUBBER, screw, screwDown, screwHole, STEEL, TEAL, wire, YELLOW } from './bits'
import { along, corners, either, oval, part, rounded, solid, without } from './shape'

/** The wind-up mouse, the toy train and the bath toy, and everything in them. */

const FUR = ['#C6BFD6', '#A79EBE', '#7F759C', '#5A5280'] as const
/** A mouse with its nose to the left, seen from above, and from the side as well, as mice in toy boxes are. */
const mousey = either(part(oval, 0.06, 0.04, 1, 0.96), part(corners([0, 0.56], [0.3, 0.18], [0.3, 0.88]), 0, 0, 1, 1))

export const mouse: Bits = {
  base: solid((x, y, width, height) => mousey(x - 8, y - 10, 74, 58) || along(3, [0, 0.4], [1, 0.55])(x - 78, y - 34, 18, 14) || (width + height < 0), STEEL, (brush) => {
    for (let y = 15; y < 64; y++) {
      const lean = (y + 0.5 - 39) / 25
      const from = Math.round(31 * Math.sqrt(1 - lean * lean))
      box(brush, PLUM, 47 - from - 1, y, from * 2 + 2, 1)
      box(brush, y < 18 ? PLUM : IRON[2], 47 - from, y, from * 2, 1)
    }
    screwHole(22, 30)(brush, 100, 80)
    for (const x of [28, 60]) {
      box(brush, PLUM, x, 41, 4, 24)
      box(brush, STEEL[1], x + 1, 42, 2, 22)
    }
  }),
  pieces: {
    key: solid(either(part(without(oval, part(oval, 0.3, 0.26, 0.7, 0.74)), 0, 0, 0.52, 0.72), part(without(oval, part(oval, 0.3, 0.26, 0.7, 0.74)), 0.48, 0, 1, 0.72), part(rounded(1), 0.38, 0.5, 0.62, 1)), BRASS, undefined, { light: 1, dark: 1 }),
    eye: solid(oval, IRON, (brush, width, height) => {
      box(brush, DEEP, 2, 2, width - 4, height - 4)
      box(brush, GLINT, 3, 3, 3, 3)
      box(brush, STEEL[2], 6, 7, 4, 1)
      box(brush, STEEL[2], 7, 6, 1, 4)
    }),
    tail: wire(PINK, 4, [0, 0.4], [0.3, 0.05], [0.6, 0.7], [1, 0.5]),
    coat: solid(mousey, FUR, (brush, _width, height) => {
      // Two ears, a nose, whiskers, and a stripe of rubbing where somebody has held it.
      for (const y of [6, height - 20]) {
        for (let row = 0; row < 14; row++) {
          const from = Math.round(7 * (1 - Math.sqrt(1 - ((row + 0.5 - 7) / 7) ** 2)))
          box(brush, PLUM, 24 + from, y + row, 14 - from * 2, 1)
          if (row > 0 && row < 13)
            box(brush, row > 3 && row < 11 ? PINK[1] : FUR[0], 25 + from, y + row, 12 - from * 2, 1)
        }
      }
      box(brush, PINK[1], 0, height * 0.46, 6, 9)
      box(brush, PINK[0], 2, height * 0.48, 2, 2)
      for (const y of [24, 40])
        box(brush, FUR[3], 8, y, 9, 1)
      for (const [x, y] of [[48, 14], [56, 22], [44, 28], [60, 36], [50, 42], [64, 26]] as const)
        box(brush, FUR[2], x, y, 5, 1)
      screwHole(14, 20)(brush, 0, 0)
    }),
    wheels: solid(either(part(rounded(4), 0, 0, 0.3, 1), part(rounded(4), 0.7, 0, 1, 1), part(rounded(0), 0.2, 0.4, 0.8, 0.6)), RUBBER, (brush, width, height) => {
      for (const x of [3, width - 12]) {
        for (let line = 0; line < 10; line += 3)
          box(brush, RUBBER[3], x + line, 2, 1, height - 4)
      }
      box(brush, STEEL[1], width * 0.32, height / 2 - 1, width * 0.36, 2)
    }),
    spring: coil(),
  },
  failed: {
    draw: solid(either(part(rounded(3), 0, 0, 0.4, 1), part(rounded(0), 0.34, 0.22, 1, 0.78)), CORAL, (brush, width, height) => {
      box(brush, CORAL[0], width * 0.42, height * 0.3, width * 0.5, 1)
      box(brush, CORAL[3], width * 0.42, height * 0.5, width * 0.5, 1)
    }),
    at: 0.5,
    goes: 'right',
  },
}

const wheelPair = solid(either(part(oval, 0, 0, 1, 0.42), part(oval, 0, 0.58, 1, 1), part(rounded(1), 0.42, 0.2, 0.58, 0.8)), IRON, (brush, width, height) => {
  for (const y of [height * 0.21, height * 0.79]) {
    box(brush, CORAL[1], width / 2 - 8, y - 1, 16, 2)
    box(brush, CORAL[1], width / 2 - 1, y - 5, 2, 10)
    box(brush, BRASS[1], width / 2 - 2, y - 2, 4, 4)
  }
})

export const train: Bits = {
  base: solid(either(part(rounded(3), 0.02, 0.2, 1, 0.78), part(rounded(2), 0, 0.12, 0.06, 0.86)), CORAL, (brush) => {
    box(brush, PLUM, 8, 22, 45, 34)
    box(brush, CORAL[3], 9, 23, 43, 32)
    box(brush, PLUM, 55, 20, 41, 38)
    box(brush, CORAL[3], 56, 21, 39, 36)
    screwHole(30, 36)(brush, 100, 80)
    for (const y of [18, 60])
      box(brush, YELLOW[1], 6, y, 90, 1)
  }),
  pieces: {
    driver: solid(either(part(oval, 0.1, 0.22, 0.9, 1), part(rounded(3), 0.16, 0, 0.84, 0.5)), BLUE, (brush, width) => {
      // The back of his cap, because he is in backwards.
      box(brush, IRON[2], 3, 1, width - 6, 5)
      box(brush, '#E8AE86', 4, 6, width - 8, 4)
      box(brush, CHESTNUT[3], 4, 6, width - 8, 2)
    }),
    coal: solid((x, y, width, height) => oval(x, y, width, height) || part(rounded(4), 0.06, 0.1, 0.94, 0.9)(x, y, width, height), IRON, (brush, width, height) => {
      for (let row = 0; row < 5; row++) {
        for (let column = 0; column < 4; column++) {
          const [x, y] = [column * 6 - (row % 2) * 3, row * 7 - 1]
          box(brush, PLUM, x, y, 7, 8)
          box(brush, IRON[3], x + 1, y + 1, 5, 6)
          box(brush, IRON[1], x + 1, y + 1, 4, 2)
          box(brush, IRON[0], x + 1, y + 1, 2, 1)
        }
      }
      box(brush, GLINT, width / 2, height / 3, 1, 1)
    }),
    spanner: solid(either(part(without(oval, part(rounded(0), 0, 0.3, 0.52, 0.7)), 0, 0, 0.66, 0.5), along(5, [0.5, 0.3], [0.9, 0.94])), STEEL),
    nut: screw(BRASS, 'nut'),
    engine: solid(either(part(rounded(10), 0, 0.12, 1, 0.88), part(rounded(3), 0.68, 0, 1, 1)), TEAL, (brush, width, height) => {
      box(brush, TEAL[0], 6, 10, width - 24, 3)
      for (const x of [14, 30]) {
        box(brush, YELLOW[1], x, 6, 2, height - 12)
        box(brush, YELLOW[3], x + 2, 6, 1, height - 12)
      }
      // The funnel, looking down it.
      for (const [inset, colour] of [[0, PLUM], [1, IRON[0]], [3, DEEP]] as const)
        box(brush, colour, 4 + inset, height / 2 - 6 + inset, 12 - inset * 2, 12 - inset * 2)
      screwHole(26, 22)(brush, width, height)
      box(brush, TEAL[2], width - 15, 2, 1, height - 4)
      box(brush, IRON[3], width - 12, 7, 8, 12)
      box(brush, IRON[3], width - 12, height - 19, 8, 12)
      box(brush, BLUE[0], width - 11, 8, 6, 10)
      box(brush, BLUE[0], width - 11, height - 18, 6, 10)
    }),
    floor: solid(rounded(2), HONEY, (brush, width, height) => {
      for (let y = 7; y < height; y += 7)
        box(brush, HONEY[2], 1, y, width - 2, 1)
      // The sandwich.
      box(brush, PLUM, 5, 29, 10, 7)
      box(brush, CREAMY[1], 6, 30, 8, 2)
      box(brush, '#48B06E', 6, 32, 8, 1)
      box(brush, CREAMY[1], 6, 33, 8, 2)
    }),
    axle: wheelPair,
  },
  failed: {
    draw: solid(either(part(rounded(2), 0, 0.2, 0.34, 0.8), part(rounded(1), 0.28, 0.4, 0.84, 0.66), part(without(rounded(4), part(rounded(2), 0, 0, 0.6, 0.62)), 0.66, 0, 1, 0.66)), YELLOW, (brush, width, height) => {
      box(brush, PLUM, width * 0.1, height * 0.4, width * 0.12, height * 0.2)
      box(brush, YELLOW[0], width * 0.36, height * 0.46, width * 0.4, 1)
    }),
    at: 0.66,
    goes: 'right',
  },
}

const SEA = ['#8FD0EE', '#5BA9DC', '#3A7FB8', '#285E90'] as const
const whale = either(part(oval, 0, 0, 0.94, 1), part(corners([0.7, 0.24], [1, 0.38], [1, 0.62], [0.7, 0.76]), 0, 0, 1, 1))

export const bathToy: Bits = {
  base: solid((x, y) => whale(x - 6, y - 10, 78, 60), SEA, (brush) => {
    for (let y = 14; y < 66; y++) {
      const lean = (y + 0.5 - 40) / 26
      const from = Math.round(33 * Math.sqrt(1 - lean * lean))
      box(brush, PLUM, 43 - from - 1, y, from * 2 + 2, 1)
      box(brush, y < 17 ? PLUM : SEA[3], 43 - from, y, from * 2, 1)
    }
    crumbs(YELLOW[0], 17)(brush, 70, 62)
    screwHole(44, 36)(brush, 100, 80)
  }),
  pieces: {
    plug: solid(oval, CREAMY, (brush, width, height) => {
      box(brush, PLUM, width / 2 - 2, height / 2 - 2, 4, 4)
      box(brush, YELLOW[1], width / 2 - 1, height / 2 - 1, 2, 2)
    }),
    water: solid(either(part(oval, 0, 0.12, 0.78, 1), part(oval, 0.4, 0, 1, 0.7), part(oval, 0.5, 0.5, 0.92, 0.94)), ['#E8F8FF', '#B9E4F6', '#8CC8E6', '#5E9FC6'], (brush, width, height) => {
      for (const [x, y, size] of [[8, 14, 5], [30, 8, 6], [22, 26, 4], [14, 30, 3], [34, 22, 3], [27, 17, 2]] as const) {
        box(brush, '#6FB4D8', x, y, size, size)
        box(brush, GLINT, x, y, size - 1, size - 1)
        box(brush, '#D3F0FB', x + 1, y + 1, Math.max(1, size - 2), Math.max(1, size - 2))
      }
      box(brush, GLINT, width / 2 - 8, height - 8, 9, 1)
    }),
    sock: solid(either(part(rounded(2), 0, 0, 0.5, 0.86), part(rounded(4), 0, 0.42, 1, 1)), PINK, (brush, width) => {
      for (const y of [2, 5])
        box(brush, CREAMY[1], 1, y, width / 2 - 2, 2)
      box(brush, CREAMY[1], width - 4, 7, 3, 6)
    }),
    screw: screw(['#B8E0C8', '#7DBE9C', '#4C8E74', '#2F6B57']),
    fin: solid(either(corners([0, 0.38], [0.7, 0], [1, 0.12], [0.72, 0.5]), corners([0, 0.62], [0.72, 0.5], [1, 0.88], [0.7, 1]), part(oval, 0, 0.3, 0.7, 0.7)), SEA, (brush, _width, height) => {
      box(brush, SEA[3], 5, height / 2, 6, 1)
    }),
    top: solid(whale, SEA, marked((brush, width, height) => {
      // Two eyes, and what whales have instead of cheeks. The plug goes where it blows.
      for (const y of [13, height - 18]) {
        box(brush, PLUM, 13, y, 5, 6)
        box(brush, GLINT, 14, y + 1, 2, 2)
        box(brush, PINK[1], 18, y + (y < 20 ? 6 : -4), 6, 3)
      }
      box(brush, SEA[3], 3, height / 2, 14, 1)
      box(brush, SEA[3], 17, height / 2 - 2, 1, 2)
      box(brush, SEA[3], 17, height / 2 + 1, 1, 2)
      box(brush, SEA[0], 30, 7, 20, 2)
      box(brush, SEA[0], 53, 9, 6, 2)
      screwHole(32, 40)(brush, width, height)
      screwHole(38, 26)(brush, width, height)
    })),
    band: wire(CORAL, 4, [0, 0.5], [0.12, 0], [0.5, 0.35], [0.88, 0], [1, 0.5], [0.88, 1], [0.5, 0.65], [0.12, 1], [0, 0.5]),
  },
  laid: {
    // Mopped up. It is in the cloth.
    water: { width: 26, height: 18, draw: solid(rounded(3), CREAMY, (brush, width, height) => {
      for (let x = 3; x < width; x += 6)
        box(brush, '#8CC8E6', x, 0, 2, height)
      for (let y = 4; y < height; y += 6)
        box(brush, '#8CC8E6', 0, y, width, 1)
      writeMiddle(brush, 'wet', 0, height - 8, width, '#285E90')
    }) },
    screw: { width: 13, height: 8, draw: screwDown(['#B8E0C8', '#7DBE9C', '#4C8E74', '#2F6B57']) },
  },
  failed: {
    draw: solid(either(part(rounded(3), 0, 0.06, 0.4, 0.94), part(rounded(1), 0.32, 0.24, 1, 0.76)), CREAMY, (brush, width, height) => {
      box(brush, PLUM, width * 0.12, height * 0.36, width * 0.14, height * 0.28)
      for (const x of [0.52, 0.64, 0.76, 0.88])
        box(brush, CREAMY[2], width * x, height * 0.3, 1, height * 0.4)
    }),
    at: 0.5,
    goes: 'right',
  },
}
