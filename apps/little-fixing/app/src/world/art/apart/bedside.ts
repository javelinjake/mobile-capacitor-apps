import type { Draw } from './shape'
import type { Bits } from './things'
import { writeMiddle } from '../kit/letters'
import { DEEP, GLINT, STUFF } from '../mat/carve'
import { box, picture, PLUM } from '../paint'
import { BLUE, BRASS, CORAL, CREAMY, gear, IRON, mainspring, marked, PINK, PLUMMY, RUBBER, screw, SCREW_DOWN, screwDown, screwHole, shiny, slots, STEEL, TEAL, wire, YELLOW } from './bits'
import { along, dome, either, oval, part, ringed, rounded, solid, stacked, without } from './shape'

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
      screwHole(14, 22)(brush, 0, 0)
    }),
    clip: clip(),
    weight: solid(rounded(5), STEEL, marked(shiny, (brush, width, height) => {
      writeMiddle(brush, '2 KG', 0, height / 2, width, PLUM)
    })),
    // In at one end, round the loop, and out at the other over the top of it.
    flex: stacked(
      wire(CREAMY, 4, [0, 1], [0.24, 0.9], [0.5, 0.62], [0.68, 0.24]),
      solid(ringed(0.24, 0.1, 0.8, 0.92, 4), CREAMY, undefined, { light: 0, dark: 1 }),
      wire(CREAMY, 4, [0.36, 0.3], [0.56, 0.62], [0.82, 0.56], [1, 0]),
    ),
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

/** A bell on its stalk, with a lip round the bottom of it. And whatever has been stuffed up inside. */
function bell(isStuffed: boolean): Draw {
  const outside = [part(rounded(1), 0.42, 0, 0.6, 0.2), part(dome, 0.06, 0.1, 0.94, 0.72), part(rounded(2), 0, 0.6, 1, 0.8)]
  const rung = solid(either(...outside), BRASS, (brush, width, height) => {
    const lip = Math.round(height * 0.6)
    box(brush, BRASS[3], 2, lip - 1, width - 4, 1)
    box(brush, BRASS[0], 2, lip, width - 4, 1)
    for (const [x, y, wide, high] of [[7, 6, 2, 3], [5, 9, 2, 3], [9, 4, 4, 2]] as const)
      box(brush, GLINT, x, y, wide, high)
  })
  if (!isStuffed)
    return stacked(solid(part(rounded(1), 0.4, 0.7, 0.6, 1), IRON), rung)
  // Somebody’s sock.
  return stacked(solid(either(part(rounded(2), 0.3, 0.66, 0.72, 1), part(rounded(2), 0.3, 0.8, 0.86, 1)), TEAL, (brush, width, height) => {
    for (let x = 0; x < width; x += 4)
      box(brush, CREAMY[1], x, 0, 2, height)
  }), rung)
}

const face = solid(oval, CREAMY, (brush, width, height) => {
  const [middleX, middleY] = [width / 2, height / 2]
  for (let hour = 0; hour < 12; hour++) {
    const turn = hour / 12 * Math.PI * 2
    const isQuarter = hour % 3 === 0
    const size = isQuarter ? 3 : 2
    box(brush, isQuarter ? CORAL[1] : PLUM, Math.round(middleX + Math.cos(turn) * 20 - size / 2), Math.round(middleY + Math.sin(turn) * 20 - size / 2), size, size)
  }
  // Over the hands, which have not moved for months.
  writeMiddle(brush, 'Early', 0, height / 2 - 15, width, CREAMY[3])
  box(brush, PLUM, middleX - 1, middleY - 1, 3, 3)
})

/** Glass, in a ring. You can see through it, so whatever is under it shows. */
const clockGlass: Draw = (width, height) => picture(width, height, (brush) => {
  brush.globalAlpha = 0.26
  brush.drawImage(solid(oval, [GLASSY[1], GLASSY[1], GLASSY[1], GLASSY[1]])(width, height), 0, 0)
  brush.globalAlpha = 0.75
  for (let step = 0; step < 14; step++) {
    box(brush, GLINT, 11 + step, 26 - step, 3, 1)
    box(brush, GLINT, 17 + step, 27 - step, 1, 1)
  }
  // Somebody’s thumb.
  for (const [across, down, wide] of [[2, 0, 5], [0, 2, 9], [1, 4, 7], [0, 6, 9], [2, 8, 5]] as const)
    box(brush, GLINT, 38 + across, 42 + down, wide, 1)
  brush.globalAlpha = 1
  brush.drawImage(solid(ringed(0, 0, 1, 1, 4), GLASSY)(width, height), 0, 0)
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
    'bell-left': bell(false),
    'bell-right': bell(true),
    'glass': clockGlass,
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
  base: solid(either(part(rounded(6), 0.04, 0.5, 0.52, 0.95), part(oval, 0.44, 0.03, 0.98, 0.68), along(16, [0.2, 0.55], [0.3, 0.42], [0.6, 0.36])), YELLOW, (brush) => {
    box(brush, PLUM, 10, 45, 36, 27)
    box(brush, YELLOW[3], 11, 46, 34, 25)
    for (const y of [47, 59]) {
      box(brush, STEEL[1], 11, y + 3, 2, 5)
      box(brush, STEEL[1], 43, y + 3, 2, 5)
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
      for (const x of [width - 11, width - 7])
        box(brush, YELLOW[2], x, 5, 2, height - 11)
      // A plaster, for its bad day.
      for (let step = 0; step < 24; step++) {
        box(brush, '#E8AE86', 4 + step, 21 - Math.floor(step / 2), 1, 7)
        box(brush, '#B97650', 4 + step, 28 - Math.floor(step / 2), 1, 1)
      }
      box(brush, '#F8D2B4', 12, 16, 8, 6)
    })),
    'battery-top': battery(true),
    'battery-bottom': battery(false),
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
