import type { mendingGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { BrokenAt } from '../../icons/breaks'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, PLUM, TEAL, YELLOW } from '../../paint'

/**
 * The twenty things in the bags, whole. Each is painted lying on a table, as big as your hand. Only its `bit` ever breaks, and
 * `paint.ts` does that to it, in whichever way it went: so each of these is drawn once, as it was the day it was new.
 */

export interface ThingArt {
  wide: number
  tall: number
  /** What is still as good as new, if there is any more of it than the bit that broke. It goes on top of that. */
  rest?: (brush: Brush) => void
  /** What broke, on a picture of its own, and where on the thing that goes. `where` is where it went. */
  bit: { x: number, y: number, wide: number, tall: number, paint: (brush: Brush) => void, where: BrokenAt }
  /** How far down it there is something to see, for one with nothing in its middle. */
  look?: number
}

const LIT = 'rgba(255, 255, 255, 0.45)'
const SHADED = 'rgba(32, 18, 58, 0.22)'
const [STEEL, BLUE, GREEN, WOOD, PINK] = ['#C9CED8', '#4F8FCB', '#48B06E', '#C98A4E', '#F093B4']

/** All of it can break: the whole thing is the bit. */
function allOfIt(wide: number, tall: number, where: BrokenAt, paint: (brush: Brush) => void, look?: number): ThingArt {
  return { wide, tall, look, bit: { x: 0, y: 0, wide, tall, paint, where } }
}

/** A bar with a light along the top and a shadow under it. */
function bar(brush: Brush, colour: string, x: number, y: number, wide: number, tall: number) {
  outlined(brush, colour, x, y, wide, tall)
  box(brush, LIT, x + 2, y + 1, wide - 4, Math.max(1, Math.floor(tall / 5)))
  box(brush, SHADED, x + 1, y + tall - 1 - Math.ceil(tall / 5), wide - 2, Math.ceil(tall / 5))
}

/** A wheel with teeth, or without. `across` is all of it. */
function wheel(brush: Brush, colour: string, across: number, teeth: number) {
  const middle = across / 2
  for (let tooth = 0; tooth < teeth; tooth++) {
    const turn = tooth / teeth * Math.PI * 2
    outlined(brush, colour, Math.round(middle + Math.cos(turn) * (middle - 3)) - 3, Math.round(middle + Math.sin(turn) * (middle - 3)) - 3, 6, 6)
  }
  const inset = teeth > 0 ? 3 : 0
  roundThing(brush, colour, inset, inset, across - inset * 2, across - inset * 2)
  oval(brush, LIT, inset + 3, inset + 2, Math.floor(across / 2), Math.floor(across / 4))
}

const screw = (brush: Brush, x: number, y: number) => {
  roundThing(brush, STEEL, x, y, 5, 5)
  box(brush, PLUM, x + 1, y + 2, 3, 1)
}

export const THING_ART: Record<mendingGame.ThingId, ThingArt> = {
  'coat-hook': {
    wide: 34,
    tall: 34,
    rest: (brush) => {
      bar(brush, WOOD, 0, 0, 34, 12)
      screw(brush, 3, 3)
      screw(brush, 26, 3)
    },
    bit: {
      x: 9,
      y: 8,
      wide: 16,
      tall: 26,
      where: { at: 11, goes: 'down' },
      paint: (brush) => {
        outlined(brush, BLUE, 4, 0, 7, 22)
        outlined(brush, BLUE, 4, 18, 12, 8)
        outlined(brush, BLUE, 10, 12, 6, 14)
        box(brush, BLUE, 5, 19, 10, 6)
        box(brush, LIT, 5, 1, 2, 22)
        roundThing(brush, BLUE, 9, 8, 7, 7)
      },
    },
  },
  'mixer-gear': allOfIt(36, 36, { at: 21, goes: 'right' }, (brush) => {
    wheel(brush, CREAM, 36, 10)
    roundThing(brush, STEEL, 12, 12, 12, 12)
    outlined(brush, PLUM, 16, 16, 4, 4)
  }),
  'soap-dish': allOfIt(46, 24, { at: 33, goes: 'right' }, (brush) => {
    outlined(brush, TEAL, 0, 6, 46, 18)
    box(brush, LIT, 2, 7, 42, 2)
    outlined(brush, '#7FD4CC', 4, 9, 38, 11)
    for (let slot = 0; slot < 5; slot++)
      box(brush, PLUM, 8 + slot * 7, 12, 3, 5)
    // What is left of the soap.
    roundThing(brush, PINK, 7, 0, 20, 12)
    oval(brush, LIT, 10, 2, 10, 3)
  }),
  'points-roller': allOfIt(44, 22, { at: 25, goes: 'right' }, (brush) => {
    outlined(brush, PLUM, 0, 8, 44, 6)
    box(brush, STEEL, 1, 9, 42, 3)
    bar(brush, YELLOW, 5, 0, 36, 22)
    for (const ring of [12, 21, 30])
      box(brush, SHADED, ring, 1, 2, 20)
  }),
  'cab-visor': allOfIt(48, 22, { at: 15, goes: 'right' }, (brush) => {
    bar(brush, '#5FA37A', 4, 1, 44, 20)
    box(brush, LIT, 9, 5, 24, 2)
    outlined(brush, STEEL, 0, 0, 8, 22)
    screw(brush, 1, 2)
    screw(brush, 1, 15)
  }),
  'basket-clip': allOfIt(44, 24, { at: 17, goes: 'right' }, (brush) => {
    bar(brush, CORAL, 0, 0, 44, 8)
    bar(brush, CORAL, 0, 16, 44, 8)
    outlined(brush, CORAL, 0, 0, 11, 24)
    box(brush, LIT, 2, 1, 2, 21)
    screw(brush, 4, 10)
  }, 18),
  'satchel-loop': allOfIt(42, 28, { at: 22, goes: 'right' }, (brush) => {
    outlined(brush, '#B8583C', 0, 0, 42, 28)
    box(brush, LIT, 2, 1, 38, 2)
    // Right through the middle, with an edge to it.
    brush.clearRect(8, 8, 26, 12)
    outlined(brush, PLUM, 7, 7, 28, 14)
    brush.clearRect(8, 8, 26, 12)
    for (let stitch = 3; stitch < 38; stitch += 5) {
      box(brush, CREAM, stitch, 4, 3, 1)
      box(brush, CREAM, stitch, 24, 3, 1)
    }
  }, 4),
  'trolley-wheel': allOfIt(36, 36, { at: 21, goes: 'right' }, (brush) => {
    wheel(brush, '#5A5280', 36, 0)
    roundThing(brush, CORAL, 7, 7, 22, 22)
    for (const [x, y] of [[16, 10], [16, 22], [10, 16], [22, 16]] as const)
      box(brush, PLUM, x, y, 4, 4)
    roundThing(brush, STEEL, 14, 14, 8, 8)
  }),
  'dinosaur': {
    wide: 50,
    tall: 36,
    rest: (brush) => {
      for (const leg of [13, 24])
        outlined(brush, '#3A9660', leg, 25, 7, 11)
      roundThing(brush, GREEN, 8, 13, 28, 18)
      outlined(brush, GREEN, 8, 4, 9, 18)
      box(brush, GREEN, 9, 14, 12, 10)
      roundThing(brush, GREEN, 0, 0, 18, 11)
      box(brush, '#FFFFFF', 5, 3, 3, 3)
      box(brush, PLUM, 5, 4, 2, 2)
      box(brush, PLUM, 1, 7, 6, 1)
      oval(brush, LIT, 14, 15, 14, 4)
      for (const plate of [15, 21, 27])
        roundThing(brush, YELLOW, plate, 10, 6, 6)
    },
    bit: {
      x: 30,
      y: 18,
      wide: 20,
      tall: 12,
      where: { at: 9, goes: 'right' },
      paint: (brush) => {
        outlined(brush, GREEN, 0, 0, 10, 11)
        outlined(brush, GREEN, 7, 2, 8, 9)
        outlined(brush, GREEN, 12, 5, 8, 6)
        box(brush, GREEN, 1, 3, 17, 5)
        box(brush, LIT, 2, 2, 10, 1)
      },
    },
  },
  'castle': {
    wide: 44,
    tall: 38,
    rest: (brush) => {
      bar(brush, '#B9AFC4', 3, 18, 38, 20)
      for (const [x, y] of [[8, 23], [20, 25], [31, 23], [13, 32], [27, 32]] as const)
        box(brush, SHADED, x, y, 5, 2)
      roundThing(brush, PLUM, 17, 25, 10, 13)
      box(brush, PLUM, 17, 31, 10, 6)
      for (const x of [0, 11, 22])
        tower(brush, x, x === 0 ? 4 : 0)
    },
    bit: { x: 33, y: 0, wide: 11, tall: 28, where: { at: 19, goes: 'up' }, paint: brush => tower(brush, 0, 4) },
  },
  'frog': {
    wide: 46,
    tall: 30,
    rest: (brush) => {
      roundThing(brush, '#58B07A', 5, 6, 32, 22)
      oval(brush, '#C9E8A4', 9, 16, 18, 11)
      roundThing(brush, '#58B07A', 6, 0, 11, 11)
      roundThing(brush, '#58B07A', 17, 0, 11, 11)
      for (const eye of [9, 20]) {
        box(brush, '#FFFFFF', eye, 3, 5, 4)
        box(brush, PLUM, eye + 1, 4, 2, 3)
      }
      box(brush, PLUM, 10, 14, 14, 1)
      oval(brush, LIT, 25, 9, 8, 3)
      roundThing(brush, '#3A9660', 0, 23, 13, 7)
      roundThing(brush, '#3A9660', 14, 23, 12, 7)
    },
    bit: {
      x: 27,
      y: 13,
      wide: 19,
      tall: 17,
      where: { at: 7, goes: 'right' },
      paint: (brush) => {
        roundThing(brush, '#58B07A', 0, 0, 13, 15)
        roundThing(brush, '#3A9660', 4, 10, 15, 7)
      },
    },
  },
  'tongs': allOfIt(50, 22, { at: 25, goes: 'right' }, (brush) => {
    bar(brush, '#F0EDE4', 0, 0, 44, 7)
    bar(brush, '#F0EDE4', 0, 15, 44, 7)
    outlined(brush, BLUE, 0, 0, 13, 22)
    box(brush, LIT, 2, 1, 2, 19)
    outlined(brush, BLUE, 38, 0, 12, 9)
    outlined(brush, BLUE, 38, 13, 12, 9)
  }, 17),
  'gate-pin': allOfIt(48, 14, { at: 26, goes: 'right' }, (brush) => {
    bar(brush, STEEL, 6, 2, 42, 10)
    for (let groove = 14; groove < 46; groove += 5)
      box(brush, SHADED, groove, 3, 2, 8)
    outlined(brush, CORAL, 0, 0, 10, 14)
    box(brush, LIT, 2, 1, 2, 11)
  }),
  'clock-foot': {
    wide: 34,
    tall: 38,
    rest: (brush) => {
      outlined(brush, '#D94F6A', 3, 31, 7, 7)
      roundThing(brush, YELLOW, 1, 0, 13, 9)
      roundThing(brush, YELLOW, 20, 0, 13, 9)
      box(brush, PLUM, 16, 1, 2, 5)
      roundThing(brush, '#D94F6A', 0, 4, 34, 31)
      roundThing(brush, CREAM, 4, 8, 26, 23)
      for (const [x, y] of [[16, 10], [16, 27], [6, 19], [26, 19]] as const)
        box(brush, PLUM, x, y, 2, 2)
      box(brush, PLUM, 16, 13, 2, 8)
      box(brush, PLUM, 16, 19, 7, 2)
      oval(brush, LIT, 5, 6, 12, 4)
    },
    bit: { x: 23, y: 27, wide: 8, tall: 11, where: { at: 5, goes: 'down' }, paint: brush => outlined(brush, '#D94F6A', 0, 0, 8, 11) },
  },
  'fridge-pull': allOfIt(48, 20, { at: 25, goes: 'right' }, (brush) => {
    for (const post of [3, 36])
      outlined(brush, STEEL, post, 8, 9, 12)
    bar(brush, '#F0EDE4', 0, 0, 48, 12)
    box(brush, CORAL, 5, 5, 38, 2)
  }),
  'chess-queen': {
    wide: 24,
    tall: 40,
    rest: (brush) => {
      outlined(brush, CREAM, 8, 14, 8, 20)
      outlined(brush, CREAM, 5, 14, 14, 5)
      outlined(brush, CREAM, 4, 29, 16, 6)
      outlined(brush, CREAM, 1, 34, 22, 6)
      box(brush, SHADED, 13, 19, 2, 10)
      box(brush, '#FFFFFF', 9, 19, 2, 10)
      box(brush, '#D9486A', 3, 38, 18, 1)
    },
    bit: {
      x: 3,
      y: 0,
      wide: 18,
      tall: 16,
      where: { at: 12, goes: 'up' },
      paint: (brush) => {
        outlined(brush, CREAM, 3, 5, 12, 11)
        for (const point of [0, 6, 12])
          outlined(brush, CREAM, point, 2, 6, 7)
        box(brush, CREAM, 2, 6, 14, 4)
        for (const point of [1, 7, 13])
          roundThing(brush, YELLOW, point - 1, 0, 6, 5)
      },
    },
  },
  // On its side, the way you would put a hat down.
  'gnome-hat': allOfIt(46, 32, { at: 19, goes: 'right' }, (brush) => {
    for (let along = 0; along < 38; along++) {
      const half = Math.max(2, Math.round(15 - along * 0.36))
      box(brush, PLUM, 8 + along, 16 - half, 1, half * 2)
      box(brush, '#C8323C', 8 + along, 17 - half, 1, half * 2 - 2)
      box(brush, LIT, 8 + along, 18 - half, 1, Math.max(1, Math.floor(half / 3)))
    }
    box(brush, PLUM, 45, 15, 1, 3)
    outlined(brush, CREAM, 0, 0, 11, 32)
    box(brush, LIT, 2, 2, 2, 28)
    box(brush, YELLOW, 14, 4, 3, 24)
  }),
  'blind-acorn': {
    wide: 26,
    tall: 38,
    rest: brush => box(brush, PLUM, 12, 0, 2, 9),
    bit: {
      x: 0,
      y: 6,
      wide: 26,
      tall: 32,
      where: { at: 18, goes: 'down' },
      paint: (brush) => {
        roundThing(brush, '#D9A25A', 3, 4, 20, 24)
        outlined(brush, '#D9A25A', 11, 26, 4, 6)
        box(brush, LIT, 7, 14, 3, 9)
        roundThing(brush, '#8A5A3C', 0, 0, 26, 14)
        for (const [x, y] of [[5, 4], [11, 3], [17, 4], [8, 8], [14, 8], [20, 8]] as const)
          box(brush, SHADED, x, y, 3, 2)
      },
    },
  },
  'pepper-mill': allOfIt(46, 26, { at: 27, goes: 'right' }, (brush) => {
    outlined(brush, STEEL, 0, 9, 12, 8)
    bar(brush, '#8A5A3C', 8, 0, 38, 26)
    for (let ridge = 13; ridge < 44; ridge += 5) {
      box(brush, PLUM, ridge, 1, 1, 24)
      box(brush, LIT, ridge + 1, 2, 1, 20)
    }
  }),
  'pan-handle': allOfIt(50, 20, { at: 19, goes: 'right' }, (brush) => {
    outlined(brush, STEEL, 0, 3, 12, 14)
    screw(brush, 3, 7)
    bar(brush, '#3E3856', 9, 0, 41, 20)
    roundThing(brush, CREAM, 39, 6, 8, 8)
    box(brush, LIT, 14, 6, 20, 1)
  }),
}

function tower(brush: Brush, x: number, y: number) {
  outlined(brush, '#D3CBDC', x, y + 4, 11, 20)
  for (const top of [0, 4, 8])
    outlined(brush, '#D3CBDC', x + top - (top === 8 ? 1 : 0), y, 4, 7)
  box(brush, '#D3CBDC', x + 1, y + 5, 9, 3)
  box(brush, LIT, x + 2, y + 6, 2, 16)
  box(brush, PLUM, x + 5, y + 11, 2, 5)
}
