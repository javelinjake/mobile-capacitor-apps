import type { Draw } from './shape'
import type { Bits } from './things'
import { writeMiddle } from '../kit/letters'
import { DEEP, GLINT } from '../mat/carve'
import { box, PLUM } from '../paint'
import { CHESTNUT, CORAL, CREAMY, crumbs, gear, HONEY, IRON, marked, screw, SCREW_DOWN, screwHole, shiny, STEEL, TEAL, wire, YELLOW } from './bits'
import { either, oval, part, ringed, rounded, solid, stacked } from './shape'

/** The toaster, the whisk and the bread bin, and everything in them. */

const HOT = '#F6A15A'
const CRUST = ['#D08A4A', '#B3692F', '#8A4A24', '#5E2F1B'] as const
const CRUMB = '#E8BE7C'

export const toaster: Bits = {
  base: solid(rounded(12), CORAL, (brush) => {
    // Two rows of hot wire either side of where the toast goes.
    box(brush, PLUM, 9, 9, 82, 36)
    box(brush, IRON[3], 10, 10, 80, 34)
    for (const y of [12, 39]) {
      for (let x = 13; x < 86; x += 4) {
        box(brush, HOT, x, y, 2, 1)
        box(brush, CORAL[2], x + 1, y + 1, 2, 1)
      }
    }
    screwHole(20, 20)(brush, 100, 80)
    screwHole(68, 28)(brush, 100, 80)
    box(brush, PLUM, 13, 51, 74, 20)
    box(brush, IRON[3], 14, 52, 72, 18)
    crumbs(CRUMB, 9)(brush, 0, 0)
    for (const [x, y] of [[20, 64], [33, 58], [47, 66], [60, 60], [74, 65]] as const)
      box(brush, CRUMB, x, y, 2, 1)
  }),
  pieces: {
    'sticker': solid(rounded(2), CREAMY, (brush, width) => {
      box(brush, CORAL[1], 0, 0, width, 2)
      writeMiddle(brush, 'Nothing', 0, 3, width, PLUM)
      writeMiddle(brush, 'in here', 0, 9, width, CORAL[2])
    }),
    'screw-left': screw(),
    'screw-right': screw(),
    'cover': solid(rounded(6), STEEL, marked(shiny, screwHole(12, 12), screwHole(60, 20), (brush, width) => {
      for (const y of [9, 24]) {
        box(brush, PLUM, 22, y, width - 34, 7)
        box(brush, DEEP, 23, y + 1, width - 36, 5)
        // What is left of somebody’s breakfast, just showing.
        box(brush, CRUST[1], 24, y + 3, 24, 3)
        box(brush, CRUST[0], 24, y + 3, 24, 1)
        box(brush, GLINT, 22, y + 7, width - 34, 1)
      }
    })),
    'tray': solid(rounded(4), STEEL, (brush, width, height) => {
      box(brush, STEEL[2], 6, 4, width - 12, height - 8)
      crumbs(CRUMB, 6)(brush, width, height)
      crumbs(CRUST[1], 11)(brush, width, height)
      box(brush, PLUM, width / 2 - 9, height - 6, 18, 4)
      box(brush, STEEL[0], width / 2 - 8, height - 5, 16, 2)
    }),
    'toast': solid(either(part(rounded(8), 0, 0, 0.56, 0.5), part(rounded(8), 0.44, 0, 1, 0.5), part(rounded(3), 0.06, 0.2, 0.94, 1)), CRUST, (brush, width, height) => {
      box(brush, CRUMB, 6, 6, width - 12, height - 11)
      box(brush, CRUST[0], 8, 8, width - 16, height - 15)
      crumbs(CRUST[2], 5)(brush, width, height)
      box(brush, CRUST[3], 12, 10, 12, 9)
      box(brush, DEEP, 14, 12, 7, 4)
    }),
  },
  laid: { 'screw-left': SCREW_DOWN, 'screw-right': SCREW_DOWN },
  failed: {
    // A plain bar, with a red end to press.
    draw: solid(part(rounded(3), 0, 0.1, 1, 0.68), CREAMY, (brush, width, height) => {
      for (let x = 4; x < width * 0.4; x += 4)
        box(brush, CREAMY[2], x, height * 0.24, 1, height * 0.3)
      box(brush, CORAL[1], width * 0.72, 0, width, height)
      box(brush, CORAL[0], width * 0.72, height * 0.17, width, 1)
      box(brush, CORAL[2], width * 0.72, height * 0.5, width, 2)
    }),
    at: 0.3,
    goes: 'right',
  },
}

const cakey = crumbs(CRUMB, 7)

export const whisk: Bits = {
  base: solid(either(part(rounded(14), 0.32, 0.12, 0.98, 0.88), part(rounded(3), 0.26, 0.2, 0.42, 0.8)), TEAL, (brush) => {
    box(brush, PLUM, 36, 16, 56, 48)
    box(brush, TEAL[3], 37, 17, 54, 46)
    box(brush, TEAL[2], 37, 17, 54, 2)
    screwHole(56, 24)(brush, 100, 80)
    screwHole(84, 56)(brush, 100, 80)
    // Where the two gears sit.
    for (const y of [30, 51]) {
      box(brush, PLUM, 48, y - 2, 6, 4)
      box(brush, STEEL[1], 49, y - 1, 4, 2)
    }
  }),
  pieces: {
    'beater-left': beater(),
    'beater-right': beater(),
    'screw-top': screw(),
    'screw-bottom': screw(),
    'cover': solid(rounded(16), CREAMY, marked(shiny, screwHole(22, 12), screwHole(50, 44), (brush, _width, height) => {
      // The handle, which is over the top of it, with grooves for your fingers.
      box(brush, CREAMY[2], 5, height - 10, 37, 4)
      box(brush, PLUM, 4, height - 19, 38, 11)
      box(brush, TEAL[1], 5, height - 18, 36, 9)
      box(brush, TEAL[0], 5, height - 18, 36, 2)
      for (let x = 10; x < 38; x += 5)
        box(brush, TEAL[3], x, height - 15, 2, 6)
      // Three speeds: folding, whisking, and the ceiling.
      box(brush, PLUM, 30, 15, 26, 9)
      box(brush, TEAL[3], 31, 16, 24, 7)
      box(brush, YELLOW[1], 40, 16, 7, 7)
      box(brush, YELLOW[0], 40, 16, 7, 2)
      writeMiddle(brush, '1 2 3', 30, 27, 27, CREAMY[3])
    })),
    // Twice round, and the end of it left where it was dropped.
    'cable': stacked(
      solid(ringed(0, 0.34, 0.9, 0.86, 4), IRON, undefined, { light: 0, dark: 1 }),
      solid(ringed(0.1, 0, 1, 0.52, 4), IRON, undefined, { light: 0, dark: 1 }),
      wire(IRON, 5, [0.9, 0.3], [0.96, 0.62], [0.5, 0.86], [0.96, 1]),
    ),
    'motor': solid(rounded(5), STEEL, (brush, width, height) => {
      for (let y = 4; y < height - 4; y += 3)
        box(brush, '#C46A3A', 7, y, width - 14, 2)
      box(brush, '#E8955A', 7, 4, 2, height - 8)
      box(brush, PLUM, 6, 3, 1, height - 6)
      box(brush, PLUM, width - 7, 3, 1, height - 6)
    }),
    'cog': gear(12, STEEL),
  },
  laid: { 'screw-top': SCREW_DOWN, 'screw-bottom': SCREW_DOWN },
  failed: { draw: gear(12, YELLOW), at: 0.42, goes: 'right' },
}

/** Four loops of wire on a stalk, with some cake on them. */
function beater() {
  const loops = either(part(oval, 0, 0, 0.66, 1), part(rounded(1), 0.6, 0.36, 1, 0.64))
  return solid(loops, STEEL, (brush, width, height) => {
    const wide = width * 0.66
    for (const [inset, colour] of [[3, DEEP], [6, STEEL[1]], [8, DEEP]] as const) {
      const high = height - inset * 2
      for (let row = 0; row < high; row++) {
        const lean = (row + 0.5 - high / 2) / (high / 2)
        const from = Math.round((wide / 2 - inset) * (1 - Math.sqrt(1 - lean * lean)))
        box(brush, colour, inset + from, inset + row, wide - inset * 2 - from * 2, 1)
      }
    }
    box(brush, STEEL[0], 2, height / 2 - 1, wide, 2)
    brush.save()
    brush.beginPath()
    brush.rect(3, height * 0.55, wide * 0.5, height * 0.4)
    brush.clip()
    cakey(brush, width, height)
    brush.restore()
  })
}

function slat(carved: string, isHandled = false): Draw {
  return solid(rounded(3), HONEY, (brush, width, height) => {
    for (const [y, from] of [[4, 6], [8, 20], [11, 2]] as const)
      box(brush, HONEY[2], from, y, width - from * 2 - 9, 1)
    box(brush, CHESTNUT[3], 12, 5, 3, 1)
    box(brush, CHESTNUT[3], width - 17, 8, 4, 1)
    if (isHandled)
      screwHole(width / 2, 10)(brush, width, height)
    writeMiddle(brush, carved, width - 14, height - 9, 10, CHESTNUT[2])
  })
}

export const breadBin: Bits = {
  base: solid(rounded(6), CHESTNUT, (brush) => {
    box(brush, PLUM, 7, 5, 86, 62)
    box(brush, CHESTNUT[3], 8, 6, 84, 60)
    box(brush, '#4A2C20', 13, 8, 74, 56)
    crumbs(CRUMB, 13)(brush, 86, 62)
    // The grooves that the slats run in.
    for (const x of [9, 89]) {
      box(brush, PLUM, x, 6, 2, 60)
      box(brush, CHESTNUT[0], x - 1, 6, 1, 60)
    }
    box(brush, CHESTNUT[0], 10, 70, 80, 1)
    box(brush, CHESTNUT[3], 10, 74, 80, 1)
  }),
  pieces: {
    'knob': screw(CORAL, 'slot'),
    'slat-1': slat('1'),
    'slat-2': slat('2'),
    'slat-3': slat('3'),
    'slat-4': slat('4', true),
    'bun': solid(oval, CRUST, (brush, width, height) => {
      box(brush, CRUMB, 9, 5, 8, 2)
      box(brush, '#F6DCA4', 7, 7, 4, 2)
      box(brush, DEEP, width / 2, height / 2 - 2, 3, 3)
      box(brush, CRUST[3], width / 2 - 8, height / 2 + 3, 2, 2)
      box(brush, CRUST[3], width / 2 + 7, height / 2 + 5, 2, 1)
    }),
    'board': solid(either(part(rounded(5), 0, 0, 0.86, 1), part(rounded(5), 0.8, 0.34, 1, 0.66)), HONEY, (brush, width, height) => {
      for (const y of [6, 11, 39, 45])
        box(brush, HONEY[2], 5, y, width * 0.72, 1)
      box(brush, HONEY[2], 9, height / 2 - 7, 38, 14)
      box(brush, HONEY[0], 9, height / 2 + 7, 38, 1)
      writeMiddle(brush, 'BREAD', 9, height / 2 - 2, 38, CHESTNUT[3])
      box(brush, PLUM, width - 9, height / 2 - 2, 4, 4)
      // Every loaf since it was new.
      for (const [x, y] of [[14, 15], [24, 34], [36, 14], [40, 36]] as const)
        box(brush, CHESTNUT[1], x, y, 8, 1)
    }),
  },
  failed: {
    draw: solid(either(part(rounded(3), 0, 0.12, 0.46, 0.88), part(rounded(1), 0.36, 0.34, 0.9, 0.66), part(rounded(1), 0.76, 0.34, 0.94, 0.94)), TEAL, (brush, width, height) => {
      box(brush, PLUM, width * 0.14, height * 0.36, width * 0.16, height * 0.28)
    }),
    at: 0.44,
    goes: 'right',
  },
}
