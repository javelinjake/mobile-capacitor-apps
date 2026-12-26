import type { Draw } from './shape'
import type { Bits } from './things'
import { writeMiddle } from '../kit/letters'
import { DEEP, GLINT, STUFF } from '../mat/carve'
import { box, PLUM } from '../paint'
import { BLUE, BRASS, CORAL, CREAMY, gear, IRON, mainspring, marked, PINK, PLUMMY, RUBBER, screw, SCREW_DOWN, screwDown, screwHole, shiny, slots, STEEL, TEAL, wire, YELLOW } from './bits'
import { along, either, oval, part, rounded, solid, without } from './shape'

/** The desk lamp, the alarm clock and the reading light, and everything in them. */

const GLOW = '#FFF1B8'
const GLASSY = [...STUFF.glass] as const

export const deskLamp: Bits = {
  // Upside down, so that you are looking up into the shade.
  base: solid(either(part(oval, 0.08, 0.34, 0.6, 0.97), part(oval, 0.56, 0.06, 0.94, 0.54)), BLUE, (brush) => {
    box(brush, PLUM, 14, 35, 41, 35)
    box(brush, BLUE[3], 15, 36, 39, 33)
    box(brush, BLUE[2], 15, 36, 39, 2)
    screwHole(24, 52)(brush, 100, 80)
    // The hole where the clip goes, and the socket.
    box(brush, DEEP, 44, 49, 8, 6)
    box(brush, PLUM, 66, 14, 18, 20)
    box(brush, BRASS[2], 67, 15, 16, 18)
    box(brush, BRASS[0], 67, 15, 16, 2)
    box(brush, DEEP, 72, 21, 6, 6)
  }),
  pieces: {
    bulb: solid(either(part(oval, 0.24, 0, 1, 1), part(rounded(2), 0, 0.24, 0.42, 0.76)), [GLINT, GLOW, YELLOW[0], YELLOW[2]], (brush, _width, height) => {
      for (let x = 2; x < 7; x += 2)
        box(brush, STEEL[2], x, 2, 1, height - 4)
      box(brush, YELLOW[2], 11, height / 2 - 2, 1, 4)
      box(brush, YELLOW[2], 12, height / 2 - 3, 4, 1)
      box(brush, YELLOW[2], 16, height / 2 - 2, 1, 4)
      box(brush, GLINT, 10, 3, 3, 2)
    }),
    shade: solid(without(oval, part(oval, 0.42, 0.42, 0.58, 0.58)), CORAL, (brush, width, height) => {
      // Looking up into it: rings of light, and whoever is asleep in there.
      const bowl = (inset: number, colour: string) => {
        const [wide, high] = [width - inset * 2, height - inset * 2]
        for (let row = 0; row < high; row++) {
          const lean = (row + 0.5 - high / 2) / (high / 2)
          const from = Math.round(wide / 2 * (1 - Math.sqrt(1 - lean * lean)))
          box(brush, colour, inset + from, inset + row, wide - from * 2, 1)
        }
      }
      bowl(5, CORAL[3])
      bowl(6, CREAMY[2])
      bowl(9, CREAMY[1])
      bowl(14, GLOW)
      for (const [x, y, wide, high] of [[8, 27, 7, 4], [10, 25, 4, 7], [11, 26, 2, 6]] as const)
        box(brush, wide === 2 ? PLUMMY[3] : PLUMMY[0], x, y, wide, high)
    }),
    screw: screw(),
    plate: solid(oval, IRON, (brush, width, height) => {
      for (const [x, y] of [[11, 9], [28, 9], [7, 30], [32, 30]] as const) {
        box(brush, PLUM, x - 1, y - 1, 7, 7)
        box(brush, RUBBER[1], x, y, 5, 5)
        box(brush, RUBBER[0], x, y, 5, 1)
      }
      writeMiddle(brush, 'down', 0, height - 9, width, IRON[0])
    }),
    clip: clip(),
    weight: solid(rounded(5), STEEL, marked(shiny, (brush, width, height) => {
      writeMiddle(brush, '2 KG', 0, height / 2, width, PLUM)
    })),
    flex: wire(CREAMY, 4, [0, 0.9], [0.3, 0.75], [0.46, 0.1], [0.66, 0.35], [0.38, 0.75], [0.44, 0.3], [0.75, 0.6], [1, 0]),
  },
  laid: { screw: SCREW_DOWN },
  failed: {
    draw: solid(along(9, [0, 0.8], [0.3, 0.2], [0.62, 0.75], [1, 0.2]), YELLOW, (brush, width, height) => {
      for (let x = 5; x < width; x += 5)
        box(brush, YELLOW[2], x, 0, 1, height)
    }),
    at: 0.5,
    goes: 'right',
  },
}

/** A loop of springy steel. */
function clip() {
  return solid(without(rounded(3), part(rounded(1), 0.3, 0.3, 0.72, 0.62)), YELLOW, (brush, width, height) => {
    box(brush, YELLOW[3], 3, height - 4, width - 6, 1)
  })
}

const bell = solid(oval, BRASS, marked(shiny, (brush, width, height) => {
  box(brush, PLUM, width / 2 - 3, height / 2 - 3, 6, 6)
  box(brush, BRASS[0], width / 2 - 2, height / 2 - 2, 4, 4)
  box(brush, BRASS[2], width / 2, height / 2, 2, 2)
}))

const face = solid(oval, CREAMY, (brush, width, height) => {
  const [middleX, middleY] = [width / 2, height / 2]
  for (let hour = 0; hour < 12; hour++) {
    const turn = hour / 12 * Math.PI * 2
    const isQuarter = hour % 3 === 0
    const size = isQuarter ? 3 : 2
    box(brush, isQuarter ? CORAL[1] : PLUM, Math.round(middleX + Math.cos(turn) * 20 - size / 2), Math.round(middleY + Math.sin(turn) * 20 - size / 2), size, size)
  }
  writeMiddle(brush, 'Early', 0, height / 2 + 7, width, CREAMY[3])
  box(brush, PLUM, middleX - 1, middleY - 1, 3, 3)
})

export const alarmClock: Bits = {
  base: solid(either(part(oval, 0.14, 0.09, 0.86, 0.97), part(rounded(3), 0.16, 0.82, 0.32, 1), part(rounded(3), 0.68, 0.82, 0.84, 1), part(rounded(2), 0.3, 0.02, 0.7, 0.2)), PINK, (brush) => {
    for (let y = 14; y < 72; y++) {
      const lean = (y + 0.5 - 42) / 29
      const from = Math.round(30 * Math.sqrt(1 - lean * lean))
      box(brush, PLUM, 50 - from - 1, y, from * 2 + 2, 1)
      box(brush, y < 17 ? PLUM : '#5E2E50', 50 - from, y, from * 2, 1)
    }
    for (const [x, y] of [[34, 30], [66, 34], [44, 60], [62, 56]] as const) {
      box(brush, BRASS[1], x, y, 4, 4)
      box(brush, BRASS[3], x + 1, y + 1, 2, 2)
    }
  }),
  pieces: {
    'bell-left': bell,
    'bell-right': solid(oval, BRASS, marked(shiny, (brush, _width, height) => {
      // Somebody’s sock, stuffed in the end of it.
      box(brush, PLUM, 5, height - 11, 16, 9)
      box(brush, TEAL[1], 6, height - 10, 14, 7)
      for (let x = 7; x < 20; x += 4)
        box(brush, CREAMY[1], x, height - 10, 2, 7)
    })),
    'glass': solid(oval, GLASSY, (brush, width, height) => {
      // You can see the face through it.
      const [w, h] = [width - 8, height - 8]
      brush.drawImage(face(w, h), 4, 4)
      brush.globalAlpha = 0.38
      box(brush, GLASSY[1], 0, 0, width, height)
      brush.globalAlpha = 0.6
      for (let step = 0; step < 18; step++) {
        box(brush, GLINT, 10 + step, 28 - step, 3, 1)
        box(brush, GLINT, 17 + step, 30 - step, 1, 1)
      }
      // A thumb print.
      for (const y of [40, 42, 44, 46])
        box(brush, GLINT, 38 + (y % 4), y, 7, 1)
      brush.globalAlpha = 1
    }),
    'hands': solid(either(along(4, [0.5, 0.52], [0.06, 0.34]), along(4, [0.5, 0.52], [0.5, 0.98]), part(oval, 0.34, 0.36, 0.66, 0.66)), CORAL, undefined, { light: 0, dark: 1 }),
    face,
    'cog-big': gear(16, BRASS),
    'cog-small': gear(11, STEEL),
    'spring': mainspring(BLUE),
  },
  failed: {
    draw: solid(either(part(rounded(4), 0, 0, 1, 0.34), part(rounded(1), 0.36, 0.3, 0.64, 1)), PLUMMY, (brush, width, height) => {
      box(brush, PLUMMY[0], width * 0.12, height * 0.09, width * 0.5, 1)
      box(brush, PLUMMY[3], width * 0.4, height * 0.88, width * 0.2, 1)
    }),
    at: 0.6,
    goes: 'down',
  },
}

function battery(isUpsideDown: boolean): Draw {
  return solid(either(part(rounded(2), 0.05, 0, 0.95, 1), part(rounded(1), 0, 0.25, 1, 0.75)), TEAL, (brush, width, height) => {
    const split = isUpsideDown ? width - 13 : 4
    box(brush, BRASS[1], split, 0, 9, height)
    box(brush, BRASS[0], split, 1, 9, 2)
    box(brush, BRASS[2], split, height - 3, 9, 2)
    box(brush, GLINT, isUpsideDown ? 7 : width - 10, height / 2 - 1, 5, 1)
    box(brush, GLINT, isUpsideDown ? 9 : width - 8, height / 2 - 3, 1, 5)
  })
}

export const readingLight: Bits = {
  // A clip for the book at the bottom, a neck, and a round light at the top.
  base: solid(either(part(rounded(6), 0.04, 0.5, 0.58, 0.95), part(oval, 0.44, 0.03, 0.98, 0.68), along(16, [0.2, 0.55], [0.3, 0.42], [0.6, 0.36])), YELLOW, (brush) => {
    box(brush, PLUM, 10, 45, 42, 27)
    box(brush, YELLOW[3], 11, 46, 40, 25)
    for (const y of [47, 59]) {
      box(brush, STEEL[1], 11, y + 3, 2, 5)
      box(brush, STEEL[1], 49, y + 3, 2, 5)
    }
    for (let y = 8; y < 48; y++) {
      const lean = (y + 0.5 - 28) / 20
      const from = Math.round(22 * Math.sqrt(1 - lean * lean))
      box(brush, PLUM, 71 - from - 1, y, from * 2 + 2, 1)
      box(brush, YELLOW[3], 71 - from, y, from * 2, 1)
    }
    screwHole(78, 18)(brush, 100, 80)
    // The bulb, which was never the trouble.
    box(brush, PLUM, 63, 23, 10, 8)
    box(brush, PLUM, 64, 22, 8, 10)
    box(brush, GLOW, 64, 23, 8, 8)
    box(brush, GLINT, 65, 24, 3, 2)
  }),
  pieces: {
    'screw': screw(BRASS, 'slot'),
    'door': solid(rounded(4), YELLOW, marked(shiny, (brush, width, height) => {
      for (const x of [width - 13, width - 9])
        box(brush, YELLOW[2], x, 5, 2, height - 11)
      // A plaster, for its bad day.
      for (let step = 0; step < 24; step++) {
        box(brush, '#E8AE86', 8 + step, 21 - Math.floor(step / 2), 1, 7)
        box(brush, '#B97650', 8 + step, 28 - Math.floor(step / 2), 1, 1)
      }
      box(brush, '#F8D2B4', 16, 16, 8, 6)
    })),
    'battery-top': battery(true),
    'battery-bottom': battery(true),
    'hood': solid(oval, CORAL, marked(shiny, slots(CORAL[3], 3, [0.3, 0.62], [0.7, 0.8]), (brush) => {
      screwHole(30, 12)(brush, 0, 0)
    })),
    'glass': solid(oval, GLASSY, (brush, width, height) => {
      for (let step = 0; step < 11; step++) {
        box(brush, GLINT, 6 + step, 16 - step, 3, 1)
        box(brush, GLINT, 13 + step, 17 - step, 1, 1)
      }
      box(brush, GLASSY[2], width / 2 + 2, height - 8, 6, 1)
    }),
    'wire': wire(CORAL, 4, [0, 1], [0.2, 0.3], [0.5, 0.7], [0.72, 0.1], [1, 0.4]),
  },
  laid: { screw: { ...SCREW_DOWN, draw: screwDown(BRASS) } },
  failed: {
    draw: solid(without(oval, part(oval, 0.26, 0.26, 0.74, 0.74)), CREAMY, (brush, width, height) => {
      for (const [x, y] of [[0.5, 0.06], [0.06, 0.5], [0.5, 0.84]] as const)
        box(brush, CREAMY[3], width * x - 1, height * y, 3, 2)
    }),
    at: 0.42,
    goes: 'right',
  },
}
